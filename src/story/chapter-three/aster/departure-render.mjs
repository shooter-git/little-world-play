import {makeBindery} from './bindery.mjs';
import {poseRib,rollWheels} from '../workshop/copperbend-rig.mjs';
import {plateShell} from '../workshop/shipwright.mjs';
import {createDepartureFleet,mountPoints,twinDrive,chooseRig} from '../flight/departure-fleet.mjs';
import * as T from '../../../../vendor/three.module.min.js';
import {departureSites} from '../departure.mjs';
import {tangentBasis} from '../../../world/world-data.mjs';
const V=v=>new T.Vector3().fromArray(v),up=new T.Vector3(0,1,0);
const frame=p=>{const b=tangentBasis(p.normal);return new T.Matrix4().makeBasis(V(b.right),V(p.normal),V(b.forward).negate()).setPosition(V(p.position).addScaledVector(V(p.normal),-.165));};
const mounts={
 'journey-yard':'yardTrim','tidal-works':'tideTrim','ridge-station':'ridgeTrim'
};
// The loose end travels downwind, towards the one-bar end of the deck.
function ripple(flag,time,reduced){
 if(!flag||!flag.visible)return;
 const tick=reduced?-1:Math.floor(time*30);
 if(flag.tick===tick)return;
 flag.tick=tick;
 const attr=flag.geometry.attributes.position,rest=flag.cut;
 for(let i=0;i<attr.count;i++){
  const k=i*3,x=rest[k],run=Math.abs(x)>0?(x>0?3:-3)-x:0;
  const phase=time*5.1-5.6*run+(x<0?1:0);
  const drag=reduced?0:run*(.065+.015*Math.sin(time*2.3));
  attr.setY(i,rest[k+1]+drag*.59*Math.sin(phase+.79));
  attr.setZ(i,rest[k+2]+drag*Math.sin(phase));
 }
 attr.needsUpdate=true;
}
export function createDepartureScene(scene,world,loader,prepare=async()=>{},decor=null){
 const fleet=createDepartureFleet(scene,loader,decor);const root=new T.Group();scene.add(root);const models=new Map(),pending=new Map(),failures=new Map(),sites=departureSites(world).map(site=>({...site}));let disposed=false,lastNear=0;
 const pilotScale=new T.Vector3(),pilot=new T.Vector3(),transform=new T.Matrix4();
 for(const site of sites){site.centre=V(site.position);site.matrix=frame(site);}

 const high=sites.find(q=>q.id==='departure-ridge');
 const lee=V(tangentBasis(high.normal).right).negate();
 // Return the projection in each actor's own frame. Fade at the boundary.
 function crosswind(position,axis){
  const r2=position.distanceToSquared(high.centre);
  return r2>=576?0:lee.dot(axis)*Math.min(1,(576-r2)/400);
 }
 function free(model){if(model.bellows)model.bellows.skin='disposed';const geometries=new Set(),materials=new Set(),textures=new Set();model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){if(m===bindery?.surface)continue;materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 let gustRig,bellowsRig,bindery;
 async function loadPiece(name){
  // Fetch the matching controls in parallel with the physical instrument.
  // If a module fails, release the decoded model without mounting half a rig.
  const rig=name==='gust'?import('../../chapter-two/heights/gust-rig.mjs'):name==='bellows'?import('../workshop/bellows.mjs'):null;
  if(!rig)return loader.loadAsync('./assets/'+name+'.task');
  const [asset,controls]=await Promise.allSettled([loader.loadAsync('./assets/'+name+'.task'),rig]);
  if(asset.status==='rejected')throw asset.reason;
  if(controls.status==='rejected'){free(asset.value.scene);throw controls.reason;}
  if(name==='gust')gustRig=controls.value;
  else bellowsRig=controls.value;
  return asset.value;
 }
 function load(name){if(disposed||models.has(name)||pending.has(name)||failures.has(name))return;const promise=loadPiece(name).then(async g=>{if(disposed){free(g.scene);return;}plateShell(g.scene,name);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});const attachment=mounts[name];
  if(attachment&&decor){
   // This scene unloads independently of the shared decorations.
   const trim=decor.getObjectByName(attachment).clone();
   trim.geometry=trim.geometry.clone();trim.material=trim.material.clone();
   if(name==='tidal-works'||name==='ridge-station'){
    trim.userData.detail='near';
    // Three's clone skips the custom shader hook on the shared phosphor.
    trim.material.onBeforeCompile=decor.getObjectByName(attachment).material.onBeforeCompile;
   }
   g.scene.add(trim);
  }
  if(name==='journey-yard'||name==='journey-instruments'){
   const shop=bindery??=makeBindery();
   shop.dress(g.scene);
   if(attachment&&decor){const trim=g.scene.getObjectByName(attachment);trim.userData.detail='near';}
  }
  if(name==='ridge-station'){
   const flag=g.scene.pennants=g.scene.getObjectByName('swallowtails');
   if(flag){
    const attr=flag.geometry.attributes.position;
    flag.cut=attr.array.slice();attr.setUsage(T.DynamicDrawUsage);
   }
  }
  if(name==='trailjet-course'&&g.scene.getObjectByName('heartwood')){
   const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82});
   g.scene.traverse(o=>{if(o.isMesh)o.material=mat;});
   g.scene.trim=g.scene.getObjectByName('chasing');
   const tail=g.scene.tail=g.scene.getObjectByName('streamer');
   const pos=tail.geometry.attributes.position;
   tail.cut=pos.array.slice();pos.setUsage(T.DynamicDrawUsage);
  }
  if(name==='gust')gustRig.mountGust(g.scene);
  if(name==='bellows')bellowsRig.mountPump(g.scene);
  if(name==='journey-carriage'){
   const node=n=>g.scene.getObjectByName(n);
   g.scene.hoist={wheel:node('winder'),line:node('painter'),bell:node('sounding'),hook:node('shackle')};
  }
  if(name==='condenser-load')g.scene.dial=g.scene.getObjectByName('haul-dial');
  await prepare(g.scene);if(disposed){free(g.scene);return;}models.set(name,g.scene);root.add(g.scene);}).catch(e=>failures.set(name,e.message)).finally(()=>pending.delete(name));pending.set(name,promise);}
 function unload(){for(const m of models.values()){root.remove(m);free(m);}models.clear();bindery?.dispose();bindery=null;}
 function update(sim,p,time,reduced=false,gesture=null){if(disposed||!p)return;if(!p.flightScene)fleet.update(sim,p,time,reduced);pilot.fromArray(p.position);
 let near,distance=90*90;
 for(const site of sites){
  const d=site.centre.distanceToSquared(pilot);
  if(d<distance){distance=d;near=site;}
 }
 root.visible=!!near;if(!near){if(models.size&&time-lastNear>10)unload();return;}lastNear=time;void load(near.model);const base=models.get(near.model);if(base){base.matrix.copy(near.matrix);base.matrixAutoUpdate=false;base.matrixWorldNeedsUpdate=true;}
 for(const [name,obj]of models)obj.visible=name===near.model;
 const d=sim.departure;if(!d)return;
 if(near.id==='departure-yard'){if(d.flags.includes('frame'))fleet.preload(time);
  if(base)chooseRig(base,Math.sqrt(distance));
  void load('journey-carriage');const carriage=models.get('journey-carriage');if(carriage){carriage.visible=true;
   chooseRig(carriage,Math.sqrt(distance));
   carriage.matrix.copy(near.matrix).multiply(transform.makeTranslation(0,6.8,Object.values(d.crew).some(c=>c.active)?-4.5:0));
   carriage.matrixAutoUpdate=false;carriage.matrixWorldNeedsUpdate=true;
   const {wheel,line,bell,hook}=carriage.hoist;
   const test=!d.flags.includes('yard'),lift=d.machine.load;
   const angle=test?(d.bench.line-2)*.115+(reduced?0:Math.sin(time*2.3)*d.machine.sway*.095):0;
   const span=test?2.47-1.44*lift:2.72;
   wheel.position.set(.65,-.13,.59);wheel.rotation.z=-lift*5.2;
   line.position.set(0,-.28,0);line.rotation.z=angle;line.scale.y=span;
   hook.position.set(Math.sin(angle)*span,-.28-Math.cos(angle)*span,0);
   bell.position.copy(hook.position);bell.rotation.z=angle*.42;bell.visible=test;
  }
  // The proof rig occupies the same worktop as the old paper recorder.
  const testing=d.flags.includes('condenser')&&!d.flags.includes('air-proof');
  const pieces=[['bellows',testing,[-5.86,2.24,-4.24]],['forming-jig',true,[-5,0,0]],['forming-stock',!d.workshop.formed,[-5,1.55,0]],['loaded-cradle',d.workshop.hoisted&&!d.workshop.rolled,[d.workshop.cradle.x,0,d.workshop.cradle.z]],['launch-marks',true,[3,0,0]],['journey-instruments',!testing||!models.has('bellows'),[-6.18,1.27,-4.5]],['trailjet-course',d.flags.includes('pack-rig'),[4,0,-6]],...Object.entries(mountPoints).map(([name,[x,y,z]])=>[name,name==='wayfarer-frame'?d.flags.includes('frame')||d.bench.brace>0&&!d.workshop.hoisted:d.flags.includes(name==='wayfarer-cooler'?'cooler':'frame'),[3+x,y,z]]),['trailjet',d.flags.includes('pack-rig'),[-4.414,1.493,-4.15]],['breathing-mantle',d.flags.includes('air-bench'),[-7.72,1.446,-4.69]]];
  const occupied=Object.keys(d.flight.players).length>0;
  for(const [name,show,position]of pieces){if(show)void load(name);const obj=models.get(name);if(obj){if(name==='wayfarer-drive'&&!obj.userData.paired){twinDrive(obj);obj.userData.paired=true;}if(name.startsWith("wayfarer-"))chooseRig(obj,Math.sqrt(distance));obj.visible=show&&!(occupied&&name.startsWith('wayfarer'));obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(...position));if(name==='loaded-cradle')obj.matrix.multiply(transform.makeRotationY(-d.workshop.cradle.yaw));if(show){
   // These are bench copies only. Use the same model scales as the
   // chest rig and keep the loose chart rolls clear of the nozzles.
   if(name==='trailjet'||name==='breathing-mantle'){
    const k=name==='trailjet'?.72:.43;obj.matrix.scale(pilotScale.setScalar(k));
   }
   if(obj.tail&&name==='trailjet-course'){
    obj.trim.visible=distance<22*22;
    const tail=obj.tail;
    if((tail.visible=distance<32*32)&&(!reduced||tail.moving)){
     const pos=tail.geometry.attributes.position;
     for(let i=0;i<pos.count;i++){
      const k=Math.max(0,pos.getX(i)-.98);
      pos.setZ(i,tail.cut[3*i+2]+(reduced?0:k*.16*Math.sin(time*5-10*k)));
     }
     pos.needsUpdate=true;tail.moving=!reduced;
    }
   }
   if(name==='bellows')bellowsRig.setBench(obj,d,distance<20*20);
   if(name==='journey-instruments')obj.visible=distance<32*32;
   if(name==='forming-stock')poseRib(obj,d.workshop);
   if(name==='forming-jig'){
    chooseRig(obj,Math.sqrt(distance));
    const lever=obj.getObjectByName('press-arm');
    lever.position.set(0,1.53,-.49);
    lever.rotation.z=.86-d.workshop.bends[d.workshop.jaw]*.018;
   }
   if(name==='loaded-cradle'){
    chooseRig(obj,Math.sqrt(distance));
    rollWheels(obj,d.workshop.cradle);
   }
  }
  obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;}}
 }else if(near.id==='departure-ridge'){
  const range=Math.sqrt(distance);
  if(base){chooseRig(base,range);ripple(base.pennants,time,reduced);}
  void load('suspended-nose');
  const nose=models.get('suspended-nose');
  if(nose){
   nose.visible=true;chooseRig(nose,range);
   const amplitude=d.flags.includes('coast')?.078:.206;
   const tilt=reduced||d.flags.includes('guidance')?0:Math.sin(time*2.4)*Math.min(amplitude,d.machine.sway*.26);
   // Rotate about the eye in the crossbeam. The pivot is 3 m above the origin.
   nose.userData.testTilt=tilt;
   nose.matrix.copy(near.matrix).multiply(transform.makeTranslation(0,4.3,-3))
    .multiply(transform.makeRotationZ(tilt)).multiply(transform.makeTranslation(0,-3,0));
   nose.matrixAutoUpdate=false;nose.matrixWorldNeedsUpdate=true;
  }
  if(d.flags.includes('guidance')){
   void load('trailjet');
   const pack=models.get('trailjet');
   if(pack){
    pack.visible=true;
    pack.matrix.copy(near.matrix).multiply(transform.makeTranslation(1.5,2,-3));
    pack.matrixAutoUpdate=false;pack.matrixWorldNeedsUpdate=true;
   }
  }
  const fitted=range<26&&d.flags.includes('coast');
  if(fitted)void load('gust');
  const rig=models.get('gust')?.gust;
  if(rig){
   rig.proved=d.flags.includes('pack-rig');
   rig.powered=rig.loaded=false;
   for(const id in d.crew){
    const work=d.crew[id].working;
    if(work==='steer')rig.powered=true;
    if(work==='pack')rig.loaded=true;
   }
   gustRig.fitGust(rig,nose,d.flags.includes('guidance')?models.get('trailjet'):null,d.bench,fitted,time,reduced,gesture,d.observations.drive,sim.wingTier);
  }
 }else if(near.id==='departure-tidal'){
  if(base)chooseRig(base,Math.sqrt(distance));
  if(!d.flags.includes('condenser')){
   void load('condenser-load');
   const obj=models.get('condenser-load');
   if(obj){
    const m=d.machine;
    obj.visible=true;
    obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(m.cargoX,m.float,m.cargoZ));
    obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;
    // The sled moves between exits. Use its own distance for the detail switch.
    const e=obj.matrix.elements;
    chooseRig(obj,Math.hypot(e[12]-pilot.x,e[13]-pilot.y,e[14]-pilot.z));
    if(obj.dial)obj.dial.rotation.z=(2-m.float)*1.09;
   }
  }
 }
 }
 // An independent work camera leaves the explorer's orbit and input basis intact.
 const lens=new T.OrthographicCamera(-1,1,1,-1,.04,24),aim=new T.Vector3();
 const floor=sites.find(q=>q.id==='departure-yard').matrix;
 function workshopView(mode,w,aspect){
  if(!mode)return null;
  const form=mode==='form',c=w.cradle;
  const width=form?Math.max(4.1,3.62*aspect):Math.max(Math.abs(c.x-3)+5.25,(Math.abs(c.z)+7)*aspect);
  lens.right=width*.5;lens.left=-lens.right;
  lens.top=lens.right/aspect;lens.bottom=-lens.top;lens.updateProjectionMatrix();
  if(form){
   lens.up.set(0,1,0);
   aim.set(-5,1.61,0);
   lens.position.set(-4.72,3.1,4.5);
  }else{
   // A plan view below the crane shows both ends of the long load.
   lens.up.set(0,0,-1);
   aim.set((c.x+3)*.5,0,c.z*.5);
   lens.position.copy(aim);lens.position.y=5.4;
   const crane=models.get('journey-carriage');if(crane)crane.visible=false;
  }
  lens.position.applyMatrix4(floor);lens.up.transformDirection(floor);lens.lookAt(aim.applyMatrix4(floor));
  return lens;
 }
 return {get gust(){return models.get('gust')?.gust},get pump(){return models.get('bellows')},update,crosswind,workshopView,get cameraObjects(){return [...models.entries()].filter(([name,obj])=>obj.visible&&(sites.some(s=>s.model===name)||name==='journey-carriage')).map(([,obj])=>obj);},stats:()=>({fleet:fleet.stats(),loaded:[...models.keys()],pending:pending.size,errors:Object.fromEntries(failures)}),dispose(){disposed=true;fleet.dispose();unload();scene.remove(root);},retry(){failures.clear();}};
}
