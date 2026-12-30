import {plateShell} from '../workshop/shipwright.mjs';
import * as T from '../../../../vendor/three.module.min.js';
const up=new T.Vector3(0,1,0);
// A painted tongue of light with three expansion cells. No depth pass or glow buffer.
export function lightDrive(root){
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(o.userData.detail)o.visible=o.userData.detail==='near';
  const m=o.material;
  m.transparent=true;m.depthWrite=false;m.blending=T.NormalBlending;m.side=T.FrontSide;
  m.onBeforeCompile=s=>{
   s.vertexShader='varying float plumeAxial;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    plumeAxial=clamp(-position.y,0.,1.);`);
   s.fragmentShader='varying float plumeAxial;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float axial=plumeAxial;
    float core=pow(max(0.,dot(normalize(normal),normalize(vViewPosition))),1.21);
    float cell=.5+.5*cos(axial*26.-.3);
    float hot=(1.-smoothstep(.04,.81,axial))*(.45+.55*core);
    outgoingLight=mix(vec3(.29,.12,1.),vec3(.025,.64,1.7),1.-smoothstep(.26,.87,axial));
    outgoingLight=mix(outgoingLight,vec3(1.6,2.6,2.9),hot*hot+hot*cell*.41);
    diffuseColor.a=(.50+.44*core+.06*cell)*(1.-smoothstep(.47,1.,axial));
    #include <opaque_fragment>`);
  };
 });
 return root;
}
export function burn(plumes,p,time,reduced=false){
 plumes.visible=p.stage==='attached'&&p.thrust>0&&p.mode!=='excursion';
 if(!plumes.visible)return;
 for(const [i,flame] of plumes.children.entries()){
  const pulse=reduced?1:1+.046*Math.sin(time*19+i*2)+.023*Math.cos(time*31+i*3);
  const length=p.mode==='landed'?.18:.78+Math.min(1,p.thrust)*1.82;
  flame.scale.set(1.36,length*pulse,1.36);
 }
}
export function chooseRig(group,distance){
 const far=distance>(group.userData.far?32:37);
 if(group.userData.far===far)return;
 group.userData.far=far;
 group.traverse(o=>{if(o.userData.detail)o.visible=(o.userData.detail==='far')===far;});
}
// The garage, orbit and the shore use the same fitting positions. Both
// half-yokes face inward and clear the central sustainer after release.
export const mountPoints={
 'wayfarer-frame':[0,0,0],'wayfarer-cabin':[0,.6,0],'wayfarer-cooler':[0,1.1,-1.1],
 'wayfarer-hatch':[1.07,1.85,0],'wayfarer-drive':[1.7,1.6,0]
};
export function twinDrive(drive){
 const twin=drive.clone(true);
 twin.position.set(-3.4,0,0);twin.rotation.y=Math.PI;drive.add(twin);
}
export function fitVessel(scene,library){
 const root=new T.Group(),parts={};
 for(const [name,offset]of Object.entries(mountPoints)){
  const part=library.get(name).clone(true);
  part.position.fromArray(offset);parts[name]=part;
  if(name==='wayfarer-drive')twinDrive(part);
  root.add(part);
 }
 const drives=parts['wayfarer-drive'],stage=new T.Group(),plumes=new T.Group(),sustain=new T.Group();
 stage.add(drives.clone(true));stage.visible=false;
 const rig=library.get('drogue')?.clone(true);
 if(rig){
  rig.position.y=2.87;rig.visible=false;
  stage.add(rig);
 }
 for(const x of [-1.7,1.7,0]){
  const jet=library.get('drive-plume').clone(true);jet.position.set(x,x?.25:.27,0);
  (x?plumes:sustain).add(jet);
 }
 lightDrive(plumes);lightDrive(sustain);
 root.add(plumes,sustain);scene.add(root,stage);
 return {root,parts,drives,stage,plumes,sustain,rig,
  cloth:rig?.getObjectByName('canopy'),distant:rig?.getObjectByName('canopy-far')};
}
const roll=new T.Quaternion(),upright=new T.Quaternion(),axis=new T.Vector3(.24,0,.97).normalize();
const center=new T.Vector3(),normal=new T.Vector3(),direction=new T.Vector3();
export function flyVessel(model,p,flags,time,reduced,observer,upAt,crew){
 const {root,drives,parts,stage,plumes,sustain}=model;
 const mount=p.parkedPosition||p.position;
 center.fromArray(mount);normal.fromArray(upAt(mount));
 root.position.copy(center).addScaledVector(normal,-2);
 root.quaternion.setFromUnitVectors(up,p.mode==='excursion'?normal:direction.fromArray(p.heading));
 chooseRig(root,observer.distanceTo(center));
 parts['wayfarer-cooler'].visible=flags.includes('cooler');
 drives.visible=p.stage==='attached';
 burn(plumes,p,time,reduced);
 const upper=crew?.flightTest===6&&crew.restart;
 if(upper)plumes.visible=false;
 sustain.visible=(!drives.visible||upper)&&p.mode==='flight'&&p.thrust>0;
 if(sustain.visible)sustain.children[0].scale.set(1.42,.62+1.34*p.thrust+(reduced?0:.055*Math.cos(time*23)),1.42);
 stage.visible=!drives.visible&&p.parts.length>0;
 if(!stage.visible){model.detached=false;return;}
 const unit=p.parts[0];
 center.fromArray(unit.position);normal.fromArray(upAt(unit.position));
 // The physical part rests one metre above terrain. Its bell ends at .25.
 const resting=unit.rested||unit.age==null&&unit.velocity&&Math.hypot(...unit.velocity)<.001;
 const fill=unit.fill||0,age=unit.age||0;
 if(model.rig){
  model.rig.visible=fill>0&&!resting;
  if(model.rig.visible){
   // The riser beam remains seated on the two orange caps as the skirt rounds out.
   model.rig.scale.y=.22+.78*fill;
   model.cloth.visible=observer.distanceToSquared(center)<55*55;
   model.distant.visible=!model.cloth.visible;
  }
 }
 stage.position.copy(center).addScaledVector(normal,resting?-1.25:-2);
 if(!model.detached){stage.quaternion.copy(root.quaternion);model.detached=true;}
 if(unit.axis&&!resting){
  const trim=T.MathUtils.smoothstep(age,.5,2.2);
  const tumble=reduced?0:Math.sin(2.1*age)*.52*(1-trim)+Math.sin(1.8*age)*.09*fill;
  upright.setFromUnitVectors(up,normal);
  stage.quaternion.setFromUnitVectors(up,direction.fromArray(unit.axis)).slerp(upright,trim);
  stage.quaternion.multiply(roll.setFromAxisAngle(axis,tumble));
  // Turn about the yoke's centre of mass, not the point below its bells.
  stage.position.addScaledVector(normal,1.6).addScaledVector(direction.copy(up).applyQuaternion(stage.quaternion),-1.6);
 }
 if(resting)stage.quaternion.setFromUnitVectors(up,normal);
 chooseRig(stage,observer.distanceTo(center));
}
const localUp=(p)=>normal.fromArray(p).normalize().toArray();
export function createDepartureFleet(scene,loader,decor=null){const templates=new Map(),ships=new Map();let pending=null,disposed=false,error=null,idle=0;
 let silk,fx;
 function free(){for(const {root,stage,silk}of ships.values()){silk?.release();scene.remove(root,stage);}ships.clear();const geo=new Set(),mats=new Set(),tex=new Set();for(const o of [...templates.values(),silk].filter(Boolean))o.traverse(n=>{if(n.geometry)geo.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:n.material?[n.material]:[]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});for(const x of geo)x.dispose();for(const x of mats)x.dispose();for(const x of tex)x.dispose();templates.clear();silk=null;}
 function load(){if(pending||disposed||error||templates.size===6)return;const extra=typeof document==='undefined'?null:Promise.all([import('../workshop/firstfire-effects.mjs'),loader.loadAsync('./assets/sky-silk.task')]).then(([code,asset])=>{fx=code;silk=asset.scene;}).catch(e=>{console.warn('Recovery rig',e)});
 pending=Promise.all(['wayfarer-frame','wayfarer-cabin','wayfarer-drive','wayfarer-cooler','wayfarer-hatch','drive-plume'].map(async name=>{if(!templates.has(name))templates.set(name,plateShell((await loader.loadAsync('./assets/'+name+'.task')).scene,name));}).concat(extra)).then(()=>{if(disposed)free();}).catch(e=>error=e.message).finally(()=>pending=null);}
 function make(id){const ship=fitVessel(scene,templates);ships.set(id,ship);return ship;}
 const eye=new T.Vector3(),pos=new T.Vector3(),n=new T.Vector3();
 function update(sim,observer,time,reduced=false){
  const players=sim.departure?.flight?.players;
  if(ships.size)for(const [key,model]of ships){
   model.root.visible=model.stage.visible=false;
   if(!players?.[key]){model.silk?.release();scene.remove(model.root,model.stage);ships.delete(key);}
  }
  let active=false;
  eye.fromArray(observer.position);
  for(const id in players){
   const p=players[id];
   if(p.world!=='little-world'||pos.fromArray(p.parkedPosition||p.position).distanceToSquared(eye)>=110*110)continue;
   active=true;
   if(templates.size<6){load();break;}
   const model=ships.get(id)||make(id);
   model.root.visible=true;
   flyVessel(model,p,sim.departure.flags,time,reduced,eye,localUp);
   if(silk)fx.update(model,p,time,reduced,eye.distanceTo(pos),silk);
  }
  if(active)idle=time;
  else if(time-idle>12&&!pending&&templates.size)free();
 }
 return {preload(time){idle=time??idle;load();},update,dispose(){disposed=true;free();},stats:()=>({ships:ships.size,templates:templates.size,loading:!!pending,error})};
}
