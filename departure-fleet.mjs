import {plateShell} from './shipwright.mjs';
import * as T from './vendor/three.module.min.js';
const up=new T.Vector3(0,1,0);
// Use the original tapered drive meshes in every environment.
export function lightDrive(root){
 root.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material;
  m.transparent=true;m.depthWrite=false;m.blending=T.AdditiveBlending;m.side=T.FrontSide;
  m.onBeforeCompile=s=>{
   s.vertexShader='varying float plumeAxial;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    plumeAxial=clamp(.5-position.y,0.,1.);`);
   s.fragmentShader='varying float plumeAxial;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float axial=plumeAxial;
    float core=pow(max(0.,dot(normalize(normal),normalize(vViewPosition))),1.21);
    float cell=.8+.2*cos(axial*24.);
    outgoingLight=mix(vec3(.91,2.72,2.87),vec3(.01,.17,.92),smoothstep(0.,.73,axial));
    outgoingLight+=vec3(.45,.58,.29)*core*cell;
    diffuseColor.a=(.79+.21*core)*cell*(1.-smoothstep(.29,1.,axial));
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
export function createDepartureFleet(scene,loader,decor=null){const templates=new Map(),ships=new Map();let pending=null,disposed=false,error=null,idle=0;
 function free(){for(const {root}of ships.values())scene.remove(root);ships.clear();const geo=new Set(),mats=new Set(),tex=new Set();for(const o of templates.values())o.traverse(n=>{if(n.geometry)geo.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:n.material?[n.material]:[]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}});for(const x of geo)x.dispose();for(const x of mats)x.dispose();for(const x of tex)x.dispose();templates.clear();}
 function load(){if(pending||disposed||error||templates.size===5)return;pending=Promise.all(['wayfarer-frame','wayfarer-cabin','wayfarer-drive','wayfarer-cooler','drive-plume'].map(async name=>{if(!templates.has(name))templates.set(name,plateShell((await loader.loadAsync('./assets/'+name+'.task')).scene,name));})).then(()=>{if(disposed)free();}).catch(e=>error=e.message).finally(()=>pending=null);}
 function make(id){const root=new T.Group(),frame=templates.get('wayfarer-frame').clone(true),cabin=templates.get('wayfarer-cabin').clone(true),cooler=templates.get('wayfarer-cooler').clone(true),drives=new T.Group();cabin.position.y=.6;cooler.position.set(0,1.1,1.1);for(const x of [-1.7,1.7]){const drive=templates.get('wayfarer-drive').clone(true);if(decor)drive.add(decor.getObjectByName('driveTrim').clone());drive.position.set(x,1.6,0);drives.add(drive);}const plumes=new T.Group();for(const x of [-1.7,1.7]){const plume=templates.get('drive-plume').clone(true);plume.position.set(x,.25,0);plumes.add(plume);}lightDrive(plumes);
 if(decor)root.add(decor.getObjectByName('fairing').clone());
 root.add(frame,cabin,cooler,drives,plumes);scene.add(root);const ship={root,cooler,drives,plumes};ships.set(id,ship);return ship;}
 const eye=new T.Vector3(),pos=new T.Vector3(),n=new T.Vector3();
 function update(sim,observer,time,reduced=false){
  const players=sim.departure?.flight?.players;
  if(ships.size)for(const model of ships.values())model.root.visible=false;
  let active=false;
  eye.fromArray(observer.position);
  for(const id in players){
   const p=players[id];
   if(p.world!=='little-world'||pos.fromArray(p.parkedPosition||p.position).distanceToSquared(eye)>=110*110)continue;
   active=true;
   if(templates.size<5){load();break;}
   const model=ships.get(id)||make(id);
   model.root.visible=true;
   n.copy(pos).normalize();
   model.root.position.copy(pos).addScaledVector(n,-2);
   model.root.quaternion.setFromUnitVectors(up,p.mode==='excursion'?n:n.fromArray(p.heading));
   model.cooler.visible=sim.departure.flags.includes('cooler');
   model.drives.visible=p.stage==='attached';
   burn(model.plumes,p,time,reduced);
  }
  if(active)idle=time;
  else if(time-idle>12&&!pending&&templates.size)free();
 }
 return {preload(time){idle=time??idle;load();},update,dispose(){disposed=true;free();},stats:()=>({ships:ships.size,templates:templates.size,loading:!!pending,error})};
}
