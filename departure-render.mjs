import {plateShell} from './shipwright.mjs';
import {createDepartureFleet,mountPoints,twinDrive,chooseRig} from './departure-fleet.mjs';
import * as T from './vendor/three.module.min.js';
import {departureSites} from './departure.mjs';
import {tangentBasis} from './world-data.mjs';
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
 const pilot=new T.Vector3(),transform=new T.Matrix4();
 for(const site of sites){site.centre=V(site.position);site.matrix=frame(site);}

 const high=sites.find(q=>q.id==='departure-ridge');
 const lee=V(tangentBasis(high.normal).right).negate();
 // Return the projection in each actor's own frame. Fade at the boundary.
 function crosswind(position,axis){
  const r2=position.distanceToSquared(high.centre);
  return r2>=576?0:lee.dot(axis)*Math.min(1,(576-r2)/400);
 }
 function free(model){const geometries=new Set(),materials=new Set(),textures=new Set();model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 function load(name){if(disposed||models.has(name)||pending.has(name)||failures.has(name))return;const promise=loader.loadAsync('./assets/'+name+'.task').then(async g=>{if(disposed){free(g.scene);return;}plateShell(g.scene,name);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});const attachment=mounts[name];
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
  if(name==='ridge-station'){
   const flag=g.scene.pennants=g.scene.getObjectByName('swallowtails');
   if(flag){
    const attr=flag.geometry.attributes.position;
    flag.cut=attr.array.slice();attr.setUsage(T.DynamicDrawUsage);
   }
  }
  if(name==='condenser-load')g.scene.dial=g.scene.getObjectByName('haul-dial');
  await prepare(g.scene);if(disposed){free(g.scene);return;}models.set(name,g.scene);root.add(g.scene);}).catch(e=>failures.set(name,e.message)).finally(()=>pending.delete(name));pending.set(name,promise);}
 function unload(){for(const m of models.values()){root.remove(m);free(m);}models.clear();}
 function update(sim,p,time,reduced=false){if(disposed||!p)return;if(!p.flightScene)fleet.update(sim,p,time,reduced);pilot.fromArray(p.position);
 let near,distance=90*90;
 for(const site of sites){
  const d=site.centre.distanceToSquared(pilot);
  if(d<distance){distance=d;near=site;}
 }
 root.visible=!!near;if(!near){if(models.size&&time-lastNear>10)unload();return;}lastNear=time;void load(near.model);const base=models.get(near.model);if(base){base.matrix.copy(near.matrix);base.matrixAutoUpdate=false;base.matrixWorldNeedsUpdate=true;}
 for(const [name,obj]of models)obj.visible=name===near.model;
 const d=sim.departure;if(!d)return;
 if(near.id==='departure-yard'){if(d.flags.includes('frame'))fleet.preload(time);
  void load('journey-carriage');const carriage=models.get('journey-carriage');if(carriage){carriage.visible=true;carriage.matrix.copy(near.matrix).multiply(transform.makeTranslation(Math.sin(d.machine.sway)*.8,6.8,Object.values(d.crew).some(c=>c.active)?-4.5:0));carriage.matrixAutoUpdate=false;carriage.matrixWorldNeedsUpdate=true;}
  const pieces=[['forming-jig',true,[-5,0,0]],['forming-stock',!d.workshop.formed,[-5,1.55,0]],['loaded-cradle',d.workshop.hoisted&&!d.workshop.rolled,[d.workshop.cradle.x,0,d.workshop.cradle.z]],['launch-marks',true,[3,0,0]],['journey-instruments',true,[-6.18,1.27,-4.5]],['trailjet-course',d.flags.includes('pack-rig'),[4,0,-6]],...Object.entries(mountPoints).map(([name,[x,y,z]])=>[name,name==='wayfarer-frame'?d.flags.includes('frame')||d.bench.brace>0&&!d.workshop.hoisted:d.flags.includes(name==='wayfarer-cooler'?'cooler':'frame'),[3+x,y,z]]),['trailjet',d.flags.includes('pack-rig'),[-4.56,1.55,-4.15]],['breathing-mantle',d.flags.includes('air-bench'),[-7.72,1.69,-4.3]]];
  const occupied=Object.keys(d.flight.players).length>0;
  for(const [name,show,position]of pieces){if(show)void load(name);const obj=models.get(name);if(obj){if(name==='wayfarer-drive'&&!obj.userData.paired){twinDrive(obj);obj.userData.paired=true;}if(name.startsWith("wayfarer-"))chooseRig(obj,Math.sqrt(distance));obj.visible=show&&!(occupied&&name.startsWith('wayfarer'));obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(...position));if(name==='loaded-cradle')obj.matrix.multiply(transform.makeRotationY(-d.workshop.cradle.yaw));if(name==='forming-stock')for(let i=0;i<3;i++){const joint=obj.getObjectByName('rib-bend-'+i);if(joint)joint.rotation.y=d.workshop.bends[i]*Math.PI/180;}obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;}}
 }else if(near.id==='departure-ridge'){
  const range=Math.sqrt(distance);
  if(base){chooseRig(base,range);ripple(base.pennants,time,reduced);}
  void load('suspended-nose');
  const nose=models.get('suspended-nose');
  if(nose){
   nose.visible=true;chooseRig(nose,range);
   const tilt=reduced||d.flags.includes('guidance')?0:Math.sin(time*2.4)*Math.min(.206,d.machine.sway*.26);
   // Rotate about the eye in the crossbeam. The pivot is 3 m above the origin.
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
 return {update,crosswind,get cameraObjects(){return [...models.entries()].filter(([name,obj])=>obj.visible&&(sites.some(s=>s.model===name)||name==='journey-carriage')).map(([,obj])=>obj);},stats:()=>({fleet:fleet.stats(),loaded:[...models.keys()],pending:pending.size,errors:Object.fromEntries(failures)}),dispose(){disposed=true;fleet.dispose();unload();scene.remove(root);},retry(){failures.clear();}};
}
