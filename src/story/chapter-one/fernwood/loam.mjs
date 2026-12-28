// Scene 01. Everything here is local presentation. The expedition owns the handoff.
import {Mesh,MeshStandardMaterial,MeshBasicMaterial,PlaneGeometry,DoubleSide,Group,Vector3,Quaternion,Matrix4,Float32BufferAttribute} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {unfold,collar} from './sprig.mjs';
import {LOAM} from './loam-art.mjs';
const yaw=-2.26,up=new Vector3(0,1,0),ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const shin=[[.192,-.27,1.57],[.16,-.19,1.57],[.142,-.16,1.57],[.136,-.128,1.57],[.13,-.094,1.57],[.113,.022,1.53],[.11,.089,1.23],[.128,.155,.49],[.225,.084,-.63],[.342,-.077,-.53]];
// Two sewn poses share a fixed hem at the knees. Keep duplicate UV seams together.
function tailor(mesh){
 const geo=mesh.geometry.clone(),p=geo.attributes.position,{regions:r,splitStart,parents}=mesh.userData;
 const delta=new Float32BufferAttribute(new Float32Array(p.count*3),3);
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart],x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(k>=r['leg-1']&&k<r.belt||k>=r['lace-1']){
   const ring=Math.floor((k-(k<r.leg1?r['leg-1']:r.leg1))/12);
   if(ring<10){
    const [h,d,a]=shin[ring];
    p.setXYZ(i,x*(ring>=5&&ring<=8?1.14:1),h-z*Math.sin(a),d+z*Math.cos(a));
   }else p.setXYZ(i,x,.206-z,-.507+y);
  }else{
   const low=ease((.98-y)/.30),h=y-.815,d=z*(1+.25*low);
   const a=.84-.61*low,b=.15+.08*low;
   const Y=.333+h*Math.cos(a)-d*Math.sin(a),Z=-.085+h*Math.sin(a)+d*Math.cos(a);
   p.setXYZ(i,x*(1+.08*low),Y,Z);
   delta.setXYZ(i,0,.333+h*Math.cos(b)-d*Math.sin(b)-Y,-.085+h*Math.sin(b)+d*Math.cos(b)-Z);
  }
 }
 geo.morphAttributes={position:[delta]};geo.morphTargetsRelative=true;
 geo.computeVertexNormals();geo.computeBoundingSphere();
 return geo;
}
const inverse=new Quaternion(),axis=new Vector3(),hinge=new Vector3(),back=new Vector3(),side=new Vector3(),normal=new Vector3(),frame=new Matrix4();
const point=new Vector3(),palm=new Vector3(),aim=new Vector3();
function armPose(g,s,t,rest,wipe){
 const right=s>0,arm=g[right?'arm-R':'arm-L'],fore=g[right?'elbow-R':'elbow-L'];
 const press=.5+.5*Math.cos(t*3+s);
 point.set(s*(.142+.014*press),.132+.011*press,.596+.012*s);
 point.lerp(aim.set(s*.186,.284,.247),rest);
 palm.set(0,-1,.05);
 if(wipe){
  point.lerp(aim.set(-.124,1.297,.254),wipe);
  point.z+=.13*Math.sin(wipe*Math.PI);
  palm.lerp(aim.set(0,.08,-1),wipe);
 }
 const span=.32,hand=.388,d=Math.min(.707,point.distanceTo(arm.position)),a=(d*d+span*span-hand*hand)/(2*d);
 axis.subVectors(point,arm.position).normalize();
 hinge.set(.68*s,-.7,-.49).lerp(aim.set(-.085,.182,.251),wipe);
 hinge.addScaledVector(axis,-hinge.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,span*span-a*a))).addScaledVector(axis,a);
 arm.quaternion.setFromUnitVectors(back.set(0,-1,0),normal.copy(hinge).normalize());
 back.copy(arm.position).add(hinge).sub(point).normalize();
 side.crossVectors(back,palm).normalize();
 normal.crossVectors(side,back);
 fore.quaternion.setFromRotationMatrix(frame.makeBasis(side,back,normal)).premultiply(inverse.copy(arm.quaternion).invert());
 (right?g.right:g.left).fill(0);
}
function stage(root,g){
 const cloth=root.getObjectByName('costume-fernwood'),old=cloth.geometry,cut=tailor(cloth);
 const joints=[g.head,g['arm-R'],g['arm-L']],homes=joints.map(j=>j.position.clone());
 cloth.geometry=cut;
 const hands=['L','R'].map(k=>{
  const o=root.getObjectByName('keeper-elbow-'+k),geo=o.geometry,work=geo.clone(),{color,position}=work.attributes;
  for(let i=0;i<color.count;i++){
   const c=ease((-position.getY(i)-.312+.018*Math.cos(position.getX(i)*155))/.066);
   color.setXYZ(i,color.getX(i)*(1-.83*c),color.getY(i)*(1-.83*c),color.getZ(i)*(1-.72*c));
  }
  o.geometry=work;
  return ()=>{o.geometry=geo;work.dispose()};
 });
 return {pose(w,reduced,time){
  const page=w?.page??-1,t=reduced?0:w?.clock||0;
  const rest=page<1?0:page===1&&!reduced?ease(t/.52):1;
  const wipe=page===1&&!reduced?ease((t-.18)/.65)*(1-ease((t-1.2)/.61)):0;
  const look=page<0?0:page===0&&!reduced?ease((t-.19)/.64):1;
  const pack=page===2?(reduced?1:ease(t/.65)):page===3?1:page===4&&!reduced?1-ease((t-.44)/.71):0;
  g.wave=0;g.pending=false;g.stepping=-1;g.planted.fill(yaw);g.pivot.rotation.y=yaw;
  g.soles.fill(0);g.soles[0]=rest;
  for(let i=0;i<3;i++){
   const p=joints[i].position,h=homes[i].y-.815;
   p.y=.333+h*(.66746+.32131*rest);p.z=-.085+h*(.74464-.5952*rest);
  }
  g.head.rotation.set(.72-.65*look+.39*pack+.006*wipe,-.05+1.05*pack,-.055+.052*look);
  const knead=reduced?0:time;
  armPose(g,-1,knead,rest,0);armPose(g,1,knead,rest,wipe);
  if(!reduced&&g.eyes&&page===0)g.eyes.scale.y*=1-.39*Math.sin(Math.PI*ease((t-.23)/.97));
  return pack;
 },restore(){
  hands.forEach(fn=>fn());cloth.geometry=old;cut.dispose();g.soles.fill(0);
  joints.forEach((j,i)=>j.position.copy(homes[i]));
  for(const k of ['L','R'])g['elbow-'+k].rotation.y=0;
 }};
}
export function opening(root,actors,loader,glow,kit){
 let lift,rig,dead=false,active=false,material,pack;
 const field=new Group(),shelf=new Group(),saved=new Map();
 // The performance profile omits solar shadows. Anchor the knees and the pack.
 const occlusion=glow&&new MeshBasicMaterial({map:glow,color:0x301929,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 if(glow)for(const [x,z,w,d] of [[0,-.056,1.12,1.34],[.865,-.18,1.23,1.24]]){
  const shade=new Mesh(new PlaneGeometry(w,d),occlusion);
  shade.rotation.x=-Math.PI/2;shade.position.set(x,.009,z);field.add(shade);
 }
 field.rotation.y=yaw;field.name='Nursery';shelf.position.set(.865,-.012,.023);field.add(shelf);
 function release(mesh,entry){
  if(mesh.geometry===entry.fit)mesh.geometry=entry.geo;
  if(entry.ties)for(const chain of entry.ties)chain[0].position.z=-.373;
  delete mesh.worn;entry.fit.dispose();saved.delete(mesh);
 }
 function unpack(){
  for(const record of saved.values())record.live=false;
  for(const actor of actors.values()){
   const o=actor.rig?.scarf;
   if(!o)continue;
   if(!saved.has(o)){
    const suit=actor.partySuit;
    const source=suit?.medium?.find(m=>m.part===o)?.original;
    const geo=source||o.geometry,first=13314;
    if(geo.index.count!==30222)continue;
    if(!pack){
     const bag=geo.clone();bag.setDrawRange(first,geo.index.count-first);
     pack=new Mesh(bag,o.material);pack.rotation.y=Math.PI;pack.position.set(0,-.995,-.26);
     pack.castShadow=pack.receiveShadow=true;shelf.add(pack);
    }
    // The shoulder loops on the coat would end in midair without the pack.
    // Keep the shirt buttons, diagonal satchel, kerchief and waist belt.
    const {splitStart,parents}=o.userData,trim=[];
    for(let i=0;i<first;i+=3){
     const a=geo.index.array[i],k=a<splitStart?a:parents[a-splitStart];
     if(k>=676&&k<889||k>=972&&k<1185)continue;
     trim.push(a,geo.index.array[i+1],geo.index.array[i+2]);
    }
    const fit=geo.clone().setIndex(trim);fit.setDrawRange(0,trim.length);
    o.worn=geo;collar(actor.rig);saved.set(o,{geo:o.geometry,fit,ties:actor.rig.ties});
   }
   const coat=saved.get(o);coat.live=true;
   if(o.geometry!==coat.fit){
    coat.geo=o.geometry;o.geometry=coat.fit;
   }
   const suit=actor.partySuit;
   if(suit?.bag&&!saved.has(suit.low)){
    const [start,n]=suit.bag,geo=suit.low.geometry,idx=Array.from(geo.index.array);
    idx.splice(start,n);const fit=geo.clone().setIndex(idx);saved.set(suit.low,{geo,fit});suit.low.geometry=fit;
   }
   if(suit?.bag)saved.get(suit.low).live=true;
  }
  for(const [mesh,entry] of saved)if(!entry.live)release(mesh,entry);
 }
 function clear(){
  lift?.reset();
  rig?.restore();rig=null;
  for(const [mesh,entry] of saved)release(mesh,entry);
  field.removeFromParent();active=false;
 }
 const detail=kit?unfold(kit,field,shelf,loader).then(value=>{
  if(dead)value.dispose();else lift=value;
 }).catch(()=>{}):null;
 const ready=loadSculpture(loader,LOAM,'loam.task').then(model=>{
  material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.91});
  for(const o of [...model.children]){
   o.material.dispose();o.castShadow=o.receiveShadow=true;
   if(dead){o.geometry.dispose();continue}
   o.material=material;(o.name==='splinter'?shelf:field).add(o);
  }
  if(dead)material.dispose();
 // If scenery cannot stream, still keep every explorer in the right coat.
 }).catch(()=>{});
 return {ready,detail,set(q,w){
  if(dead)return;
  if(q&&!(w?.intro&&w.mode==='talk')){if(active)clear();return}
  active=true;
  unpack();
  if(material&&!field.parent)root.add(field);
 },draw(w,camera,reduced,time=w?.clock||0){
  if(!active||!field.parent)return;
  const g=root.userData.guideRig;
  if(!g?.pivot||!g.pivot.visible||!root.visible)return;
  if(!rig)rig=stage(root,g);
  const focus=rig.pose(w?.intro?w:null,reduced,time);
  if(!w?.intro)return;
  field.updateWorldMatrix(true,false);
  if(lift&&pack&&lift.draw(w,camera,pack,reduced))return true;
  const matrix=field.matrixWorld,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const short=!w.side&&aspect>.86;
  const span=Math.max(short?1.42:1.12,.96/(aspect*(w.side?.51:1)))*(1-(short?.03:.08)*focus);
  const x=.34+.135*focus+(w.side?span*aspect*.45:0);
  camera.up.copy(up).transformDirection(matrix);
  camera.position.set(x,1.19,span/tan+.23).applyMatrix4(matrix);
  camera.lookAt(aim.set(x,short?.51:.67-(w.side?0:span*(w.shift-.021)),.21).applyMatrix4(matrix));
  camera.updateMatrixWorld(true);
  return true;
 },dispose(){
  dead=true;clear();lift?.dispose();field.traverse(o=>o.geometry?.dispose());material?.dispose();occlusion?.dispose();
 }};
}
