// Short-lived, local impressions in yielding ground. All positions are world
// space. The terrain query happens on a plant, never on each particle frame.
import {Vector3,Matrix4,Group,InstancedMesh,DoubleSide,MeshBasicMaterial,DynamicDrawUsage,Color,InstancedBufferAttribute} from '../../vendor/three.module.min.js';
import {WORLD_RADIUS} from '../world/world-data.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {TREAD} from './tread-art.mjs';

export async function loadTraces(loader,ground){
 return createTraces(await loadSculpture(loader,TREAD,'tread.task'),ground);
}
const surfaces={
 snow:['grit',0x83aedc,0xf9fcff],
 sand:['grit',0xe79946,0xffbf68],
 ember:['grit',0,0x99614b],
 fernwood:['beech',0xae763d,0xffeca7],
 meadow:['chaff',0,0xfaffbc]
};
export function createTraces(art,ground){
 const root=new Group(),batches=[],capacity=24;
 root.name='Field traces';
 const print=new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1});
 // Independent fade per step, in one draw regardless of track length.
 print.onBeforeCompile=s=>{
  s.vertexShader='attribute float pressure; varying float ink;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nink=pressure;');
  s.fragmentShader='varying float ink;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=ink;');
 };
 const cover=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
 function batch(name,mat){
  const src=art.getObjectByName(name),mesh=new InstancedMesh(src.geometry,mat,capacity);
  src.material.dispose();
  mesh.name=name;mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0,new Color());mesh.instanceColor.setUsage(DynamicDrawUsage);
  root.add(mesh);batches.push(mesh);return mesh;
 }
 const stamp=batch('imprint',print),beech=batch('beech',cover),chaff=batch('chaff',cover),grit=batch('grit',cover);
 const pressure=new InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(DynamicDrawUsage);
 stamp.geometry.setAttribute('pressure',pressure);
 const pool=Array.from({length:capacity},()=>({born:-Infinity,frame:new Matrix4(),origin:new Vector3(),ink:new Color(),tint:new Color()}));
 let serial=0;
 const x=new Vector3(),up=new Vector3(),z=new Vector3(),heel=new Vector3(),tip=new Vector3(),probe=[],m=new Matrix4(),spin=new Matrix4(),shade=new Color();
 function plant(actor,side,id,speed,time){
  const ankle=actor.rig.sides[side].ankle;
  ankle.getWorldPosition(heel);
  const hit=ground.sample(heel.toArray(probe));
  if(!hit)return;
  tip.fromArray(hit.position);
  const height=tip.length()-WORLD_RADIUS;
  if(height<.06||heel.distanceTo(tip)>.33||actor.wading>.01)return;
  up.fromArray(hit.normal);
  if(up.dot(tip)<.68*WORLD_RADIUS)return;
  z.set(0,0,1).applyQuaternion(actor.root.quaternion).projectOnPlane(up).normalize();
  x.crossVectors(up,z);
  const [kind,ink,tint]=surfaces[id==='northlight'||id==='ember'&&height>60?'snow':
   height<1.1||id==='sunstone'||id==='shell'?'sand':id==='ember'||id==='fernwood'?id:'meadow'];
  const q=pool[serial%capacity];
  q.born=time;q.order=++serial;q.side=side?1:-1;
  q.power=Math.min(1,speed/8);q.loose=kind==='beech'?beech:kind==='chaff'?chaff:grit;
  q.ink.setHex(ink);q.tint.setHex(tint);q.print=!!ink;q.opacity=kind==='beech'?.185:.40;
  q.frame.makeBasis(x,up,z).setPosition(tip.addScaledVector(up,.009));q.origin.copy(tip);
  // A boot straddling a sharp break in the bank should not project a flat
  // hovering decal. Allow a small amount of burial and keep the loose bits.
  if(q.print)for(const offset of [-.13,.22]){
   heel.copy(tip).addScaledVector(z,offset);
   if(Math.abs(heel.length()-ground.radiusAt(heel.toArray(probe))-.009)>.022)q.print=false;
  }
 }
 function update(pos,time,day,hidden,reduced,low,wind=0){
  root.visible=!hidden;
  const stats=root.userData;
  stats.stamps=stats.bursts=0;
  for(const b of batches)b.count=0;
  if(hidden)return;
  const light=.18+.82*day,life=low?2.3:4.75;
  for(const q of pool){
   const age=time-q.born;
   if(age<0||age>=life||serial-q.order>=(low?10:capacity)||pos.distanceToSquared(q.origin)>(low?324:900))continue;
   if(q.print){
    const slot=stamp.count++;
    stamp.setMatrixAt(slot,q.frame);
    stamp.setColorAt(slot,shade.copy(q.ink).multiplyScalar(light));
    pressure.setX(slot,q.opacity*Math.min(1,(life-age)*1.5));
   }
   const batch=q.loose,leaf=batch===beech;
   const u=(age-.075)/(leaf?.61:.37);
   if(reduced||q.power<.3||u<0||u>=1||low&&q.order%3===0)continue;
   const n=batch.count++,r=Math.sin(q.order*19.23),arc=4*u*(1-u),kick=q.power;
   const lift=.03+arc*(leaf?.26:.12)*kick;
   m.makeTranslation(q.side*(.07+.21*u*kick)+u*(r*.1+wind*.13),lift,-.09-u*kick*(leaf?.64:.38));
   m.multiply(spin.makeRotationY(r*3+u*3)).multiply(spin.makeRotationX(r+u*(leaf?4:8)));
   m.scale(x.setScalar((.55+.52*kick)*Math.min(1,u*6,(1-u)*4)));
   batch.setMatrixAt(n,m.premultiply(q.frame));
   batch.setColorAt(n,shade.copy(q.tint).multiplyScalar(light));
   stats.bursts++;
  }
  stats.stamps=stamp.count;
  if(stamp.count)pressure.needsUpdate=true;
  for(const b of batches){
   b.visible=b.count>0;
   if(b.visible)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
  }
 }
 function dispose(){
  root.removeFromParent();
  for(const mesh of batches){mesh.dispose();mesh.geometry.dispose();}
  cover.dispose();print.dispose();
 }
 return {root,plant,update,dispose};
}
