import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {YOKE} from './yoke-art.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

export async function loadMount(loader,keep,dead){
 const kit=await loadSculpture(loader,YOKE,'yoke.task');
 for(const mesh of kit.children){
  mesh.material.dispose();
  if(dead())mesh.geometry.dispose();else keep(mesh.geometry);
 }
 if(!dead())return props=>assemble(kit,props);
}

export function assemble(kit,{reader,hero,metal,glow,keep,key,hand,blink}){
 const motor=reader.getObjectByName('explorer-paramotor');
 const clamp=kit.getObjectByName('clamp'),bolt=kit.getObjectByName('fastener');
 const petals=kit.getObjectByName('petals'),stone=kit.getObjectByName('prism');
 const lit=keep(new T.MeshBasicMaterial({vertexColors:true}));
 clamp.material=bolt.material=petals.material=metal;stone.material=lit;
 motor.add(clamp);clamp.add(bolt,petals);petals.add(stone);
 clamp.position.set(-.645,1.25,-.899);bolt.position.x=.105;
 const original=reader.position.clone(),yaw=reader.rotation.y;
 const axis=new T.Vector3(0,-1,0),elbow=new T.Vector3();
 const solve=new T.Quaternion(),upright=new T.Quaternion(),spin=new T.Quaternion();
 const zAxis=new T.Vector3(0,0,1),offset=new T.Vector3(),joint=new T.Vector3();
 // Solve the elbow pitch from the length of the upper arm. The wrench
 // rotates about the centre of its jaw, keeping the original grip throughout.
 function reach(arm,fore,turn,depth,tool){
  spin.setFromAxisAngle(zAxis,turn);
  joint.set(tool?.355:.25,1.25,depth);
  if(tool)joint.add(offset.set(0,.003,0).applyQuaternion(spin));
  let lo=-2.4,hi=-1.48;
  for(let i=0;i<14;i++){
   const angle=(lo+hi)/2;
   upright.setFromAxisAngle(xAxis,angle);
   solve.copy(spin).multiply(upright);
   offset.set(tool?.167:0,-.398,tool?.0375:.089).applyQuaternion(solve);
   elbow.copy(joint).sub(offset).sub(arm.position);
   if(elbow.lengthSq()>.32*.32)lo=angle;else hi=angle;
  }
  arm.quaternion.setFromUnitVectors(axis,elbow.normalize());
  fore.quaternion.copy(arm.quaternion).invert().multiply(solve);
  if(tool)key.quaternion.copy(solve).invert().multiply(spin);
 }
 const xAxis=new T.Vector3(1,0,0);
 const pole=new T.Vector3(),wrist=new T.Vector3(),line=new T.Vector3(),chain=new T.Quaternion();
 // The two shoulder straps are 318 mm apart. Bring the wrist to each
 // buckle without stretching either sleeve, then let the fingers settle.
 function shoulder(side,sign,lift){
  wrist.set(sign*.174,.186,.261);
  line.copy(wrist).sub(side.arm.position);
  const length=line.length();
  line.normalize();
  pole.set(sign*.48,-1,-.22);
  pole.addScaledVector(line,-line.dot(pole)).normalize();
  elbow.copy(line).multiplyScalar(length*.5).addScaledVector(pole,Math.sqrt(.32**2-length**2*.25));
  chain.setFromUnitVectors(axis,elbow.normalize());
  side.arm.rotation.set(-.17,0,sign*.17);
  side.arm.quaternion.slerp(chain,lift);
  wrist.sub(side.arm.position).addScaledVector(elbow,-.32);
  solve.setFromUnitVectors(axis,wrist.normalize());
  chain.invert().multiply(solve);
  side.elbow.rotation.set(-.32,0,0);side.elbow.quaternion.slerp(chain,lift);
  chain.setFromAxisAngle(xAxis,-Math.PI/2);
  side.hand.quaternion.identity().slerp(solve.invert().multiply(chain),lift);
  side.knuckle.rotation.z=-sign*(.39-.34*lift);side.tip.rotation.z=-sign*.24*(1-lift);
 }
 function cross(arm,fore,s){
  const right=s===1;
  elbow.set(s*.014,right?-.191:-.271,right?.257:.169).normalize();
  arm.quaternion.setFromUnitVectors(axis,elbow);
  line.set(-s,right?.286:.097,right?.078:.305).normalize();
  fore.quaternion.copy(arm.quaternion).invert().multiply(solve.setFromUnitVectors(axis,line));
 }

 // Compute the touch path with the same camera and surface basis as the
 // rendered prop. The pole, screen aspect and device tilt can all vary.
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),guide={a,b,hit(x,y){
  const dx=a.x-c.x,dy=a.y-c.y;
  const f=Math.min(1,Math.max(0,((x-c.x)*dx+(y-c.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(c.x+dx*f-x,c.y+dy*f-y)<48;
 }};
 function project(p,camera,pivot){
  p.applyMatrix4(pivot.matrixWorld).project(camera);
  p.x=(p.x+1)*innerWidth*.5;p.y=(1-p.y)*innerHeight*.5;
 }
 const particles=keep(new T.BufferGeometry()),dust=new T.BufferAttribute(new Float32Array(54),3);
 particles.setAttribute('position',dust);
 const sparks=keep(new T.PointsMaterial({size:.029,map:glow,color:0xffb350,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 const scatter=new T.Points(particles,sparks);scatter.frustumCulled=false;bolt.add(scatter);
 function burst(t){
  scatter.visible=t>0&&t<.46;
  if(!scatter.visible)return;
  sparks.opacity=Math.min(1,1.2-2.6*t);
  for(let i=0;i<dust.count;i++){
   const a=i*2.4,d=(.35+.68*((i*23)%13)/13)*t;
   dust.setXYZ(i,d*Math.cos(a),d*Math.sin(a)+.47*t-2.7*t*t,-.057-d*.46);
  }
  dust.needsUpdate=true;
 }
 return {active:false,reset(){
  this.active=false;motor.visible=false;
  for(const side of hero.sides){side.hand.quaternion.identity();side.knuckle.rotation.z=side.tip.rotation.z=0}
  reader.position.copy(original);reader.rotation.y=yaw;key.quaternion.identity();
 },pose(w,g,quiet,frame,camera,pivot){
  this.active=true;
  const page=w.page,t=quiet?3:w.clock,tool=page===0,work=page<2;
  const lift=work?0:page===2?ease(t/.76):1;
  w.quiet=quiet;
  const stroke=w.stroke??1;
  const pull=stroke,clutch=ease((stroke-.52)/.48);
  reader.visible=motor.visible=true;
  reader.position.set(.895+.14*lift,0,1.5-.49*lift);
  reader.rotation.y=-1.05*lift;
  hero.chest.rotation.x=.06*(1-lift);
  hero.head.rotation.set(.13-.16*lift,-.37*lift,.07*lift);
  hero.wrap?.(hero.head.rotation.x);blink(hero.eyes,w.time,.1,quiet);
  shoulder(hero.sides[0],-1,lift);
  shoulder(hero.sides[1],1,lift);
  key.visible=tool;petals.visible=!tool;
  const twist=tool?-.38+.74*pull:.36;
  bolt.rotation.z=twist;
  const seat=work?ease(stroke/.67):1;
  petals.position.z=-.103*(1-seat);petals.rotation.z=work?-.45+.85*clutch:.4;
  lit.color.setScalar(work?.63+.78*clutch:1.38);
  burst(tool&&!quiet&&w.struck!==undefined?w.time-w.struck:-1);
  const arm=g['arm-R'],fore=g['elbow-R'],left=g['arm-L'],low=g['elbow-L'];
  g.right.fill(0);g.left.fill(0);g.left[0]=.63;
  if(work){
   reach(arm,fore,tool?twist:petals.rotation.z,tool?.555:.505+petals.position.z,tool);
   if(tool)g.right[hand.slot]=1;else g.right[hand.slot+1]=1;
   left.rotation.set(-.31,0,-.19);low.rotation.set(-.39,0,.18);
  }else{
   g.right[0]=.71;
   cross(arm,fore,1);cross(left,low,-1);
  }
  g.head.rotation.set(work?.38:.12-.17*lift,work?.47:.74+.21*lift,work?-.07:.07*lift);
  g.eyes.morphTargetInfluences[0]=.21;
  g.face.morphTargetInfluences[1]=work?-.12:.36;
  g.face.morphTargetInfluences[2]=work?-.25:.48;
  if(tool)frame(.276,1.25,.545,2.49,.51,.304,.278);
  else if(work)frame(.25,1.25,.517,-2.06,.27,.243,.225);
  else if(page===2)frame(.57,1.36,.46,-.49,.17,1.22,.96);
  else frame(1.22,1.28,.87,1.97,.19,1.01,.866);
  if(work&&w.stroke!==undefined&&typeof innerWidth==='number'){
   if(tool){
    a.set(.134,1.341,.555);b.set(.134,1.166,.555);c.set(.355,1.25,.555);
   }else{
    a.set(.25,1.25,.373);b.set(.25,1.25,.579);c.set(.25,1.25,.459);
   }
   project(a,camera,pivot);project(b,camera,pivot);project(c,camera,pivot);
   if(w.guide!==guide){w.guide=guide;w.paint?.()}
  }
 }};
}
