// Scene 01. Everything here is local presentation. The expedition owns the handoff.
import {Mesh,MeshStandardMaterial,MeshBasicMaterial,PlaneGeometry,DoubleSide,Group,Vector3,Quaternion,Matrix4,Float32BufferAttribute} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {trailCoat} from '../../../characters/trail-coat.mjs';
import {unfold} from './sprig.mjs';
import {LOAM} from './loam-art.mjs';
const yaw=-2.26,up=new Vector3(0,1,0),ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const shin=[[.192,-.27,1.57],[.16,-.19,1.57],[.142,-.16,1.57],[.136,-.128,1.57],[.13,-.094,1.57],[.113,.022,1.53],[.108,.089,1.23],[.112,.155,.49],[.225,.084,-.63],[.342,-.077,-.53]];
// One boot is planted beside the seedling, the other trails behind the knee.
// The front leg bends back under the raised corner of her apron.
const bent=[[.24,.286,0,.286],[.306,.302,0,.277],[.34,.319,.05,.267],[.377,.319,.13,.259],[.416,.309,.31,.25],[.453,.283,.92,.242],[.464,.222,1.53,.224],[.456,.141,1.89,.195],[.431,.027,1.93,.156],[.402,-.085,1.91,.129]];
function tailor(mesh){
 const geo=mesh.geometry.clone(),p=geo.attributes.position,{regions:r,splitStart,parents}=mesh.userData;
 const delta=new Float32BufferAttribute(new Float32Array(p.count*3),3);
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart],x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(k>=r['leg-1']&&k<r.belt||k>=r['lace-1']){
   const left=k<r.leg1||k>=r['lace-1']&&k<r.lace1;
   const ring=Math.floor((k-(k<r.leg1?r['leg-1']:r.leg1))/12);
   if(left){
    if(ring<10){
     const [h,d,a,w]=bent[ring];
     p.setXYZ(i,x+.129-w,h-z*Math.sin(a),d+z*Math.cos(a));
    }else{
     const u=x+.129;
     p.setXYZ(i,-.286+u*.866-z*.5,y,.286+z*.866+u*.5);
    }
   }else if(ring<10){
    const [h,d,a]=shin[ring];
    p.setXYZ(i,x*(ring>=5&&ring<=8?1.14:1),h-z*Math.sin(a),d+z*Math.cos(a));
   }else p.setXYZ(i,x,.206-z,-.507+y);
  }else{
   const low=ease((.98-y)/.30),raised=low*ease((.048-x)/.24)*ease((z+.08)/.19);
   const h=y-.815+.227*raised,d=z*(1+.23*low)+.064*raised;
   const a=.84-.61*low,b=.15+.08*low;
   const Y=.405+h*Math.cos(a)-d*Math.sin(a),Z=-.085+h*Math.sin(a)+d*Math.cos(a);
   p.setXYZ(i,x*(1+.052*low)-.033*raised,Y,Z);
   delta.setXYZ(i,0,.405+h*Math.cos(b)-d*Math.sin(b)-Y,-.085+h*Math.sin(b)+d*Math.cos(b)-Z);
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
 point.set(s*(.142+.014*press),.141+.011*press,.596+.012*s);
 point.lerp(right?aim.set(.162,.334,.243):aim.set(-.233,.539,.353),rest);
 palm.set(0,-1,.05);
 if(right)palm.lerp(aim.set(-.67,-.52,-.43),rest*(1-wipe));
 if(!right)palm.lerp(aim.set(.23,-.88,-.35),rest);
 if(wipe){
  point.lerp(aim.set(-.124,1.369,.258),wipe);
  point.z+=.13*Math.sin(wipe*Math.PI);
  palm.lerp(aim.set(0,.08,-1),wipe);
 }
 const span=.32,hand=.388,d=Math.min(.707,point.distanceTo(arm.position)),a=(d*d+span*span-hand*hand)/(2*d);
 axis.subVectors(point,arm.position).normalize();
 hinge.set(.44*s,-.7,-.49).lerp(aim.set(.32*s,-.92,-.04),rest).lerp(aim.set(-.085,.182,.251),wipe);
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
 let lastPage=-1,fromStrap=false;
 return {pose(w,reduced,time){
  const page=w?.page??-1,t=reduced?0:w?.clock||0;
  const rest=page<1?0:page===1&&!reduced?ease(t/.52):1;
  const wipe=page===1&&!reduced?ease((t-.18)/.65)*(1-ease((t-1.2)/.61)):0;
  const look=page<0?0:page===0&&!reduced?ease((t-.19)/.64):1;
  if(lastPage!==page){
   fromStrap=lastPage===3;
   lastPage=page;
  }
  const pack=page===2?(reduced?1:ease(t/.65)):page===3?1:page===4&&fromStrap&&!reduced?1-ease((t-.44)/.71):0;
  g.wave=0;g.pending=false;g.stepping=-1;g.planted.fill(yaw);g.pivot.rotation.y=yaw;
  g.soles.fill(0);g.soles[0]=rest;
  for(let i=0;i<3;i++){
   const p=joints[i].position,h=homes[i].y-.815;
   p.x=homes[i].x*(i?.873:1);p.y=.405+h*(.66746+.32131*rest);p.z=-.085+h*(.74464-.5952*rest)+(i?.016:0);
  }
  g.head.rotation.set(.72-.65*look+.39*pack+.006*wipe,-.05+1.05*pack,-.055+.052*look);
  // She follows the strap with her eyes, then looks back to the
  // visitor as she remembers when Rowan was last here.
  if(page===4||page===5){
   const pause=page===4;
   const glint=reduced||(pause&&!fromStrap)?1:ease((t-.38)/.73);
   const nod=reduced?0:Math.sin(Math.PI*t/.94)*ease(t/.32)*(1-ease((t-.42)/.52));
   g.head.rotation.x+=.068*nod+.034*pause*glint;
   g.head.rotation.z+=glint*(pause?-.075:.083);
   g.head.rotation.y+=glint*(pause?.09:.03);
   const gaze=g.eyes?.morphTargetInfluences,face=g.face?.morphTargetInfluences;
   if(gaze)gaze[0]=pause?.55*(1-glint):-.16;
   if(face){
    face[1]=(pause?.85:.25)*glint;
    face[2]=pause?-.79*glint:-.79+1.25*glint;
   }
  }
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
export function opening(root,actors,loader,glow,kit,coat=trailCoat(actors)){
 let lift,rig,dead=false,active=false,material,portrait=0,lastTime=0,session;
 const field=new Group(),shelf=coat.shelf;
 // The performance profile omits solar shadows. Anchor the knees and the pack.
 const occlusion=glow&&new MeshBasicMaterial({map:glow,color:0x301929,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 if(glow)for(const [x,z,w,d] of [[.128,.106,.55,.63],[-.31,.32,.54,.49],[0,-.056,1.12,1.34],[.865,-.18,1.23,1.24]]){
  const shade=new Mesh(new PlaneGeometry(w,d),occlusion);
  shade.rotation.x=-Math.PI/2;shade.position.set(x,.009,z);field.add(shade);
 }
 field.rotation.y=yaw;field.name='Nursery';shelf.position.set(.865,-.012,.023);field.add(shelf);
 function clear(){
  lift?.reset();
  rig?.restore();rig=null;
  coat.clear();
  field.removeFromParent();active=false;portrait=lastTime=0;session=null;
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
  if(q&&!(w?.intro&&w.mode==='talk')){if(active)clear();else coat.clear();return}
  active=true;
  coat.unpack();
  // The coat, pack and kneeling rig already exist. Stream the bed and
  // stump directly into this group without switching Mira's stance.
  if(!field.parent)root.add(field);
 },draw(w,camera,reduced,time=w?.clock||0){
  if(!active||!field.parent)return;
  const g=root.userData.guideRig;
  if(!g?.pivot||!g.pivot.visible||!root.visible)return;
  if(!rig)rig=stage(root,g);
  const focus=rig.pose(w?.intro?w:null,reduced,time);
  if(!w?.intro)return;
  field.updateWorldMatrix(true,false);
  const pack=coat.pack;
  // Keep the same focus across page turns. A fast tap or a step back
  // reverses the dolly from its current position instead of restarting.
  const close=w.page===4||w.page===5;
  if(session!==w){portrait=lastTime=0;session=w}
  const dt=Math.max(0,Math.min(.1,(w.time||0)-lastTime));
  lastTime=w.time||0;
  portrait=reduced||w.lifting?0:Math.max(0,Math.min(1,portrait+dt*(close?1.04:-1.75)));
  const dolly=ease(portrait);
  if(lift&&pack&&lift.draw(w,camera,pack,reduced))return true;
  const matrix=field.matrixWorld,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const short=!w.side&&aspect>.86;
  // At 320 × 568 the bun must stay below the name when she turns
  // towards the pack. Leave room for the outer toe at the same time.
  const compact=!w.side&&w.shift>.22;
  const wide=Math.max(short?1.42:1.12,(compact?1.029:.96)/(aspect*(w.side?.51:1)))*(1-(short?.03:compact?.035:.08)*focus);
  const span=wide+(Math.max(.64,.356/(aspect*(w.side?.51:1)))-wide)*dolly;
  const x=(.34+.135*focus)*(1-dolly)+(w.side?span*aspect*.45:0);
  const y=short?.55:.718-(w.side?0:wide*(w.shift-(compact?.069:.021)));
  const target=w.side?1.069:1.105-span*(compact?.134:.112);
  camera.up.copy(up).transformDirection(matrix);
  camera.position.set(x+.27-.206*dolly,1.15+.036*dolly,span/tan+.23+.096*dolly).applyMatrix4(matrix);
  camera.lookAt(aim.set(x,y+(target-y)*dolly,.21+.088*dolly).applyMatrix4(matrix));
  camera.updateMatrixWorld(true);
  return true;
 },dispose(){
  dead=true;clear();lift?.dispose();coat.dispose();field.traverse(o=>o.geometry?.dispose());material?.dispose();occlusion?.dispose();
 }};
}
