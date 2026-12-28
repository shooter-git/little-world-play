import {Vector3,MathUtils} from '../../../../vendor/three.module.min.js';

// A close view into the outer corners shortens the normal boom severely.
// Slide toward the open aisle, keeping the explorer and the control in shot.
// render.mjs still clips this boom against the solid shell and terrain.
export function millCamera(frame){
 const axis=i=>new Vector3().setFromMatrixColumn(frame,i);
 const origin=new Vector3().setFromMatrixPosition(frame),side=axis(0),up=axis(1),inward=axis(2);
 const delta=new Vector3(),offset=new Vector3(),push=new Vector3(),desired=new Vector3();
 let manual=false,oldYaw,oldPitch;
 const smooth=MathUtils.smoothstep;
 const sites=[[-5,-2.4,3.1,2.69,1.84],[6,3.6,-3.34,4.32,2.2],[0,14.79,3.87,4.08,1.45]];
 return function compose(target,eye,forward,yaw,pitch,range,dt,enabled,reset){
  const orbit=oldYaw!=null&&yaw!=null&&(oldYaw!==yaw||oldPitch!==pitch);
  oldYaw=yaw;oldPitch=pitch;
  if(reset||!enabled){manual=false;offset.setScalar(0);push.setScalar(0);if(!enabled)return false;}
  if(target.distanceToSquared(origin)>24*24){manual=false;return false;}
  delta.subVectors(target,origin);
  const x=delta.dot(side),z=delta.dot(inward);
  let mix=0,near=false;
  for(const [cx,cz,shift,behind,lift] of sites){
   const dx=cx-x,dz=cz-z,d=Math.hypot(dx,dz);
   if(d>4.4)continue;
   near=true;
   if(orbit&&!reset)manual=true;
   if(yaw==null)manual=false;
   if(manual)break;
   const facing=(dx*forward.dot(side)+dz*forward.dot(inward))/Math.max(.01,d);
   mix=smooth(dz,.28,1.04)*smooth(facing,.06,.45)*(1-smooth(d,2.32,4.2))*(1-smooth(pitch,.31,.6))*(1-smooth(range,8,12));
   if(mix<.001)break;
   desired.copy(target).addScaledVector(side,shift).addScaledVector(inward,-behind).addScaledVector(up,lift);
   desired.sub(eye).multiplyScalar(mix);
   delta.copy(side).multiplyScalar(dx*.76+(cx<0?.092:.033)*shift).addScaledVector(inward,dz*.71).addScaledVector(up,cz>10?-.48:-.35);
   delta.multiplyScalar(mix);
   break;
  }
  if(!mix){desired.setScalar(0);delta.setScalar(0);}
  if(!near)manual=false;
  const blend=1-Math.exp(-dt*(manual?14:7));
  offset.lerp(desired,blend);push.lerp(delta,blend);
  if(offset.lengthSq()+push.lengthSq()<1e-6)return false;
  eye.add(offset);target.add(push);return true;
 };
}
