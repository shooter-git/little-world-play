import {plateShell} from './shipwright.mjs';
import {createDepartureFleet} from './departure-fleet.mjs';
import * as T from './vendor/three.module.min.js';
import {departureSites} from './departure.mjs';
import {tangentBasis} from './world-data.mjs';
const V=v=>new T.Vector3().fromArray(v),up=new T.Vector3(0,1,0);
const frame=p=>{const b=tangentBasis(p.normal);return new T.Matrix4().makeBasis(V(b.right),V(p.normal),V(b.forward).negate()).setPosition(V(p.position).addScaledVector(V(p.normal),-.165));};
const mounts={
 'journey-yard':'yardTrim','tidal-works':'tideTrim','ridge-station':'ridgeTrim',
 'wayfarer-cabin':'fairing','wayfarer-drive':'driveTrim'
};
export function createDepartureScene(scene,world,loader,prepare=async()=>{},decor=null){
 const fleet=createDepartureFleet(scene,loader,decor);const root=new T.Group();scene.add(root);const models=new Map(),pending=new Map(),failures=new Map(),sites=departureSites(world).map(site=>({...site}));let disposed=false,lastNear=0;
 const pilot=new T.Vector3(),transform=new T.Matrix4();
 for(const site of sites){site.centre=V(site.position);site.matrix=frame(site);}

 function free(model){const geometries=new Set(),materials=new Set(),textures=new Set();model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 function load(name){if(disposed||models.has(name)||pending.has(name)||failures.has(name))return;const promise=loader.loadAsync('./assets/'+name+'.task').then(async g=>{if(disposed){free(g.scene);return;}plateShell(g.scene,name);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});const attachment=mounts[name];
  if(attachment&&decor){
   // This scene unloads independently of the shared decorations.
   const trim=decor.getObjectByName(attachment).clone();
   trim.geometry=trim.geometry.clone();trim.material=trim.material.clone();
   if(name==='wayfarer-cabin')trim.position.y=-.65;
   g.scene.add(trim);
  }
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
  const pieces=[['forming-jig',true,[-5,0,0]],['forming-stock',!d.workshop.formed,[-5,1.55,0]],['loaded-cradle',d.workshop.hoisted&&!d.workshop.rolled,[d.workshop.cradle.x,0,d.workshop.cradle.z]],['launch-marks',true,[3,0,0]],['journey-instruments',true,[-6.18,1.27,-4.5]],['trailjet-course',d.flags.includes('pack-rig'),[4,0,-6]],['wayfarer-frame',d.flags.includes('frame')||d.bench.brace>0&&!d.workshop.hoisted,[3,0,0]],['wayfarer-cabin',d.flags.includes('frame'),[3,.65,0]],['wayfarer-drive',d.flags.includes('frame'),[4.7,1.6,0]],['wayfarer-cooler',d.flags.includes('cooler'),[3,1.1,1]],['trailjet',d.flags.includes('pack-rig'),[-4.56,1.55,-4.15]],['breathing-mantle',d.flags.includes('air-bench'),[-7.72,1.69,-4.3]]];
  const occupied=Object.keys(d.flight.players).length>0;
  for(const [name,show,position]of pieces){if(show)void load(name);const obj=models.get(name);if(obj){if(name==='wayfarer-drive'&&!obj.userData.paired){const twin=obj.clone(true);twin.position.set(-3.4,0,0);obj.add(twin);obj.userData.paired=true;}obj.visible=show&&!(occupied&&name.startsWith('wayfarer'));obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(...position));if(name==='loaded-cradle')obj.matrix.multiply(transform.makeRotationY(-d.workshop.cradle.yaw));if(name==='forming-stock')for(let i=0;i<3;i++){const joint=obj.getObjectByName('rib-bend-'+i);if(joint)joint.rotation.y=d.workshop.bends[i]*Math.PI/180;}obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;}}
 }else if(near.id==='departure-ridge'){
 for(const [name,pos]of [['suspended-nose',[0,1.3,-3]],['trailjet',[1.5,2,-3]]]){void load(name);const obj=models.get(name);if(obj){obj.visible=name!=='trailjet'||d.flags.includes('guidance');const tilt=name==='suspended-nose'?Math.sin(time*2.4)*Math.min(.65,d.machine.sway+.03):Math.sin(time)*.04;obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(...pos)).multiply(transform.makeRotationZ(tilt));obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;}}
 }else if(near.id==='departure-tidal'){
  void load('condenser-load');const obj=models.get('condenser-load');if(obj){obj.visible=!d.flags.includes('condenser');obj.matrix.copy(near.matrix).multiply(transform.makeTranslation(d.machine.cargoX,d.machine.float,d.machine.cargoZ));obj.matrixAutoUpdate=false;obj.matrixWorldNeedsUpdate=true;}
 }
 }
 return {update,get cameraObjects(){return [...models.entries()].filter(([name,obj])=>obj.visible&&(sites.some(s=>s.model===name)||name==='journey-carriage')).map(([,obj])=>obj);},stats:()=>({fleet:fleet.stats(),loaded:[...models.keys()],pending:pending.size,errors:Object.fromEntries(failures)}),dispose(){disposed=true;fleet.dispose();unload();scene.remove(root);},retry(){failures.clear();}};
}
