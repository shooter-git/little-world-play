import {Vector3,Quaternion,Euler,Matrix4} from '../../vendor/three.module.min.js';
import {WORLD_RADIUS} from '../world/world-data.mjs';
// Standing pads are 1 mm proud of the hull. A further 20 μm keeps the two
// meshes separated through round-off at the far side of the planet.
const pad=.17102;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const down=new Vector3(0,-1,0),yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-Math.PI/2),inverseYaw=yaw.clone().invert();
// Same deck motion for the vessel and its rider; no independent foot sliding.
export function sailDeckMotion(s,time,reduced=false){const u=clamp((s.hop||0)/.24,0,1);return {roll:s.active?s.bank*.45:reduced?0:Math.sin(time*.8)*.035,pitch:reduced?0:Math.sin(time*2)*.015-(s.active?.035*(s.lift||0)*u*u*(3-2*u):0)};}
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
 // Read the gust through the sail. Eyes lead, then shoulders, then
 // the heels take the load. Solve both wrists and both soles afterwards.
 const effort=clamp((s.speed??speed)/15,0,1),life=motion.reducedMotion?0:1;
 const curve=clamp((s.bank||0)/.35,-1,1)*life;
 const lift=clamp((s.lift||0)/4.4,-1,1)*life;
 if(motion.teleported)actor.sailPose=null;
 const state=actor.sailPose||={compression:0,catch:0,hop:0,height:-.16,look:curve,lean:curve,heel:curve,
  rise:lift,load:effort,x:.30,z:.10};
 const gain=1-Math.exp(-dt*14);
 state.look+=(curve-state.look)*(1-Math.exp(-dt*24));
 state.lean+=(curve-state.lean)*gain;
 state.heel+=(state.lean-state.heel)*(1-Math.exp(-dt*9));
 state.rise+=(lift-state.rise)*gain;
 state.load+=(effort-state.load)*(1-Math.exp(-dt*6));
 if(state.hop>0&&!s.hop)state.compression=.036+.027*life;
 state.hop=s.hop||0;state.compression*=Math.exp(-dt*9);
 // The knees touch down first. Do not feed the step in deck contact
 // straight into the neck or shoulders on a high refresh display.
 state.catch+=(state.compression-state.catch)*(1-Math.exp(-dt*19));
 const landing=state.catch*life,heel=state.heel,rise=state.rise;
 const carve=Math.abs(heel)*state.load;
 const crouch=-.16-state.load*.041-.036*carve-.025*Math.min(1,state.hop*5)-state.compression+
   .021*rise+Math.sin(time*2)*.006*life;
 state.height+=(crouch-state.height)*gain;
 state.x=.30+.023*heel-.037*landing;
 state.z=.10+.048*heel-.044*rise-.37*landing;
 // On a slow heelside turn the forward knee can straighten completely.
 // Lower the hips by the remaining few millimetres instead of lifting
 // a boot. The rider faces across the deck, so hip X runs along deck Z.
 actor.bodyOffset=state.height;
 for(let i=0;i<2;i++){
  const l=rig.sides[i];
  const x=state.x-(i?.025:-.025),z=state.z+l.leg.position.x-(i?.60:-.22);
  const reach=-l.knee.position.y-l.ankle.position.y-.0002;
  const hip=l.leg.position.y+(actor.rollPivot?.position.y||0)+(actor.flightPivot?.position.y||0);
  const limit=pad-l.soleFloor-.17-hip+Math.sqrt(Math.max(0,reach*reach-x*x-z*z));
  actor.bodyOffset=Math.min(actor.bodyOffset,limit);
 }
 offset.set(state.x,.17+actor.bodyOffset,state.z);
 const chest=rig.chest;
 if(chest){
  chest.rotation.set(-.331-.053*state.load+.047*state.lean-.041*rise+.98*landing,
   .28-.131*state.lean+.057*rise,.123*state.lean-.075*rise-.65*landing);
  chest.scale.y=1;
 }
 // The live actor includes the landing-roll pivot between root and chest/hips.
 // Solve each target in its joint parent's frame, not in the avatar root frame.
 // Sailing has already cancelled any roll; clear the previous frame's rotation
 // before reading matrices, just as applyExplorerRoll will after this pose.
 if(actor.rollPivot)actor.rollPivot.rotation.set(actor.rollAngle||0,0,0);
 actor.root.updateMatrixWorld(true);
 const inParent=(target,joint)=>target.applyMatrix4(rootToParent.copy(joint.parent.matrixWorld).invert().multiply(actor.root.matrixWorld));
 for(let i=0;i<2;i++){
  const limb=rig.sides[i];
  const ankle=socket.set(i===0?-.025:.025,pad-limb.soleFloor,i===0?-.22:.60).sub(offset).applyQuaternion(inverseYaw);
  solve(limb.leg,limb.knee,limb.ankle,inParent(ankle,limb.leg),pole.set(.28*heel+.14*rise,0,1));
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
  solve(limb.arm,limb.elbow,limb.hand,inParent(wrist,limb.arm),pole.set((i===0?.29:-.29)+.16*state.lean,.957+.13*rise,-.4));
 }
 if(rig.head){rig.head.rotation.set(.035-.137*rise+.54*landing,
  .92-.31*state.look-.07*rise,-.117*state.lean+.065*rise);}
 return actor.bodyOffset;
}
export function placeSailRider(actor,p,time,reduced=false){
 const rock=sailDeckMotion(p.sail,time,reduced);rotation.setFromEuler(euler.set(rock.pitch,0,rock.roll));
 offset.set(actor.sailPose?.x??.30,.17+(actor.bodyOffset||0),actor.sailPose?.z??.10).applyQuaternion(rotation).applyQuaternion(actor.root.quaternion);
 actor.root.position.fromArray(p.normal).multiplyScalar(WORLD_RADIUS-.05+(p.sail.hop||0)).add(offset);
 actor.root.quaternion.multiply(rotation).multiply(yaw);
}
