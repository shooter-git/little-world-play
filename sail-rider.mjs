import {Vector3,Quaternion,Euler,Matrix4} from './vendor/three.module.min.js';
import {WORLD_RADIUS} from './world-data.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const down=new Vector3(0,-1,0),yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-Math.PI/2),inverseYaw=yaw.clone().invert();
// Same deck motion for the vessel and its rider; no independent foot sliding.
export function sailDeckMotion(s,time,reduced=false){return {roll:s.active?s.bank*.45:reduced?0:Math.sin(time*.8)*.035,pitch:reduced?0:Math.sin(time*2)*.015};}
// Reuse the solver frame. Each chain is solved serially and stores
// quaternions on the actor, never references into these work vectors.
const dir=new Vector3(),bend=new Vector3(),elbow=new Vector3(),axis=new Vector3();
const offset=new Vector3(),socket=new Vector3(),pole=new Vector3(),inverse=new Quaternion();
const rootToParent=new Matrix4(),rotation=new Quaternion(),euler=new Euler();
function solve(upper,lower,end,target,pole){
 const a=-lower.position.y,b=-end.position.y;dir.copy(target).sub(upper.position);const distance=clamp(dir.length(),.001,a+b-.0001);dir.normalize();
 bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();
 const along=(a*a+distance*distance-b*b)/(2*distance),height=Math.sqrt(Math.max(0,a*a-along*along));
 elbow.copy(dir).multiplyScalar(along).addScaledVector(bend,height);
 upper.quaternion.setFromUnitVectors(down,axis.copy(elbow).normalize());
 const forearm=dir.multiplyScalar(distance).sub(elbow).applyQuaternion(inverse.copy(upper.quaternion).invert()).normalize();
 lower.quaternion.setFromUnitVectors(down,forearm);
 // Keep the sole/palm level in this joint's parent frame.
 end.quaternion.copy(upper.quaternion).multiply(lower.quaternion).invert();
}
export function poseSailRider(actor,time,speed,dt,motion={}){
 const s=motion.sail||{speed,bank:0,hop:0,lift:0},rig=actor.rig;
 const state=actor.sailPose||={compression:0,hop:0,height:-.16};
 if(state.hop>0&&!s.hop)state.compression=.036;
 state.hop=s.hop||0;state.compression*=Math.exp(-dt*9);
 const effort=clamp((s.speed??speed)/15,0,1),life=motion.reducedMotion?0:1;
 const crouch=-.16-effort*.04-(.020*Math.min(1,(s.hop||0)*5))-state.compression+Math.sin(time*1.4)*.003*life;
 state.height+=(crouch-state.height)*(1-Math.exp(-dt*14));actor.bodyOffset=state.height;
 offset.set(.30,.17+state.height,.10);
 const chest=rig.chest;if(chest){chest.rotation.set(-.374+effort*.012,.28-(s.bank||0)*.11,(s.bank||0)*.10);chest.scale.y=1;}
 // The live actor includes the landing-roll pivot between root and chest/hips.
 // Solve each target in its joint parent's frame, not in the avatar root frame.
 // Sailing has already cancelled any roll; clear the previous frame's rotation
 // before reading matrices, just as applyExplorerRoll will after this pose.
 if(actor.rollPivot)actor.rollPivot.rotation.set(actor.rollAngle||0,0,0);
 actor.root.updateMatrixWorld(true);
 const inParent=(target,joint)=>target.applyMatrix4(rootToParent.copy(joint.parent.matrixWorld).invert().multiply(actor.root.matrixWorld));
 for(let i=0;i<2;i++){
  const limb=rig.sides[i];
  const ankle=socket.set(i===0?-.025:.025,.17-limb.soleFloor,i===0?-.22:.60).sub(offset).applyQuaternion(inverseYaw);
  solve(limb.leg,limb.knee,limb.ankle,inParent(ankle,limb.leg),pole.set(0,0,1));
  // Two positions on the actual sloping boom in chapter-one-kit, plus wrist-to-palm offset.
  const grip=i===0?.60:.10;
  const wrist=socket.set(.17-.59*grip,1.30-.05*grip+.055,.07-.90*grip).sub(offset).applyQuaternion(inverseYaw);
  if(actor.takeTime>0&&limb.knuckle){
   // Bring the open gloves in from above. Stay clear of the spar until
   // the thumbs face along it, with the forward hand leading slightly.
   const t=clamp((actor.takeTime-(i===0?.09:.07))/.15,0,1);
   const reach=t*t*(3-2*t);
   wrist.y+=.112*reach;
   wrist.z-=.076*reach;
  }
  solve(limb.arm,limb.elbow,limb.hand,inParent(wrist,limb.arm),pole.set(i===0?.29:-.29,.957,-.4));
 }
 if(rig.head){rig.head.rotation.set(.035,.85-(s.bank||0)*.15,0);}
 return actor.bodyOffset;
}
export function placeSailRider(actor,p,time,reduced=false){
 const rock=sailDeckMotion(p.sail,time,reduced);rotation.setFromEuler(euler.set(rock.pitch,0,rock.roll));
 offset.set(.30,.17+(actor.bodyOffset||0),.10).applyQuaternion(rotation).applyQuaternion(actor.root.quaternion);
 actor.root.position.fromArray(p.normal).multiplyScalar(WORLD_RADIUS-.05+(p.sail.hop||0)).add(offset);
 actor.root.quaternion.multiply(rotation).multiply(yaw);
}
