import {takeHold} from './ratchet-pose.mjs';
import * as T from '../../../../vendor/three.module.min.js';
import {turns,gateLift} from './ratchet.mjs';

// Local to the operating face of the gantry. No world-space player teleport.
export function rigWinch({kit,stand,source,single,wheel,gate,weight,paint,batches}){
 const frame=stand.getObjectByName('capstan'),roof=single('cockle',stand);
 const silhouette=single('ebb-distant',stand),teeth=single('ebb-teeth',stand);
 const rim=single('ebb-wheel',stand),cord=source.getObjectByName('ebb-link');
 rim.position.copy(wheel.position);
 const spray=new T.InstancedMesh(source.getObjectByName('spindrift').geometry,paint,27);
 spray.name='spindrift';spray.frustumCulled=false;spray.visible=false;
 batches.push(spray);stand.add(spray);
 let grip,time=0;
 const link=source.getObjectByName('link');
 const chain=new T.InstancedMesh(link.geometry,paint,72);
 chain.name='link';chain.frustumCulled=false;chain.receiveShadow=true;
 chain.instanceMatrix.setUsage(T.DynamicDrawUsage);
 batches.push(chain);stand.add(chain);
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
 const vertical=new T.Vector3(0,1,0),quarter=new T.Quaternion().setFromAxisAngle(vertical,Math.PI/2);
 let phase=-1,count=0;
 function hang(x,z,length,bow){
  // Roll links back over the pulleys instead of stretching a single cord.
  // Redistribute on the circular arc at each end of the winding stroke.
  const arc=2*bow,run=length*(arc>.0001?arc/Math.sin(arc):1);
  const n=Math.max(1,Math.round(run/.104)),radius=arc>.0001?run/(2*arc):0;
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,a=arc*(1-2*t);
   p.set(x,2.89-(radius?length/2-radius*Math.sin(a):length*t),z-radius*(Math.cos(a)-Math.cos(arc)));
   q.setFromAxisAngle(axisX,a);
   if(j%2)q.multiply(quarter);
   s.set(1,run/(.104*n),1);
   chain.setMatrixAt(count++,m.compose(p,q,s));
  }
 }
 const axisX=new T.Vector3(1,0,0);
 let lastNear,age=1;
 function splash(dt,reduced,near){
  age+=dt;
  spray.visible=near&&!reduced&&age<.72;
  if(!spray.visible)return;
  let drops=0;
  for(let i=0;i<27;i++){
   const t=age-.013*(i%9)-.026*(i%4),speed=1.6+.89*Math.sin(i*31);
   const y=t*(speed-4.92*t);
   if(t<=0||y<0)continue;
   m.makeScale(.53,.67+.38*Math.cos(10*t),.53);
   m.setPosition(.212*((i%9)-4)+.17*t*Math.cos(i*4),.23+y,-.24+.74*t*Math.sin(i*3.1));
   spray.setMatrixAt(drops++,m);
  }
  spray.count=drops;spray.instanceMatrix.needsUpdate=true;
 }
 function wind(raised,dt,reduced,preview,near){
  const local=preview!=null;
  near=near||local;
  const requested=raised?turns:local?preview:0;
  const old=phase;
  if(phase<0||reduced||(!raised&&local))phase=requested;
  else if(phase!==requested){
   const speed=raised?(phase<2?1.72:1.06):1.32;
   phase+=Math.sign(requested-phase)*Math.min(dt*speed,Math.abs(requested-phase));
  }
  const held=local;
  if(held&&kit&&!grip)grip=takeHold(kit,stand);
  if(grip){
   grip.root.visible=held;
   if(held)grip.pose(-phase*2*Math.PI,gateLift(phase),time+=dt,reduced);
  }
  if(near!==lastNear){
   silhouette.visible=teeth.visible=rim.visible=!near;
   frame.visible=roof.visible=gate.visible=wheel.visible=near;
   // Use the same moving weight and link transforms on both sides of
   // the detail boundary, even when a distant companion works the gate.
   chain.geometry=near?link.geometry:cord.geometry;
   lastNear=near;
  }
  if(reduced||!near||phase<2)age=1;
  else if(old>=0&&old<2.17&&phase>=2.17)age=0;
  splash(dt,reduced,near);
  if(old===phase)return;
  const lift=gateLift(phase);
  rim.rotation.z=wheel.rotation.z=-phase*2*Math.PI;
  weight.position.y=1.2*lift;
  teeth.position.y=gate.position.y=1.4*lift;
  count=0;
  const slack=Math.max(0,1-phase/2);
  hang(-.56,-.26,1.47-gate.position.y,.55*slack);
  hang(.56,-.26,1.47-gate.position.y,.55*slack);
  hang(-1.536,-.415,1.975-weight.position.y,0);
  chain.count=count;chain.instanceMatrix.needsUpdate=true;
 }
 wind.dispose=()=>grip?.dispose();
 return wind;
}
