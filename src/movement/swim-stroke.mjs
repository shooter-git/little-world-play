// Metres from the shoulder in the local sea frame. The last columns steer the
// point of the elbow and the twist of the gauntlet. One loop per arm, led
// by the fingertips, from first contact to the next reach.
import {releaseJoint} from '../characters/grasp.mjs';
import {Vector3,Matrix4,Quaternion,Euler} from '../../vendor/three.module.min.js';
// Roll the fitted palm down on entry and aft on the pull.
const key=[
 [.09,-.025,.622,.98,.34,.28],
 [.087,-.204,.556,1,.54,.31],
 [.065,-.412,.331,.88,.26,.02],
 [.053,-.496,.003,.76,.07,-.43],
 [.066,-.363,-.337,.83,.11,-.62],
 [.127,-.187,-.496,.93,.39,-.58],
 [.235,-.033,-.365,.83,.91,-.39],
 [.393,.032,-.154,.47,1,-.27],
 [.471,.019,.117,.44,.99,-.18],
 [.406,.057,.344,.64,.95,.01],
 [.236,.085,.503,.93,.67,.16],
 [.126,.064,.592,.99,.41,.23]
];
const TAU=2*Math.PI;
function curve(k,t,i){
 const a=key[(k+11)%12][i],b=key[k][i],c=key[(k+1)%12][i],d=key[(k+2)%12][i];
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
const dir=new Vector3(),bend=new Vector3(),y=new Vector3(),x=new Vector3(),z=new Vector3();
const palm=new Euler();
const basis=new Matrix4(),inverse=new Quaternion(),target=new Quaternion();
export function crawl(limb,phase,speed,effort,dt,fresh,quiet,pitch,carry,releasing=false,turning=false){
 const side=Math.sign(limb.arm.position.x),pulse=Math.sin(phase),kick=Math.cos(phase);
 const position=Math.min(11.99999999,((phase/TAU%1+1)%1)*12),k=Math.floor(position),t=position-k;
 const power=Math.min(1,speed/3.6),u=power*power*(3-2*power),v=1-u;
 const mx=(.23+.094*kick)*v+curve(k,t,0)*u;
 const my=(-.351+.043*pulse)*v+curve(k,t,1)*u*(1+effort*.13);
 const mz=(.135+.089*pulse)*v+curve(k,t,2)*u;
 if(carry){
  dir.set(.105+.022*pulse,-.275+.036*kick,.372+.033*pulse);
 }else dir.set(side*mx,my,mz);
 const c=Math.min(.997,dir.length()/.64),s=Math.sqrt(1-c*c);
 dir.normalize();
 bend.set(side*curve(k,t,3),v*.04+curve(k,t,4)*u,-.27);
 if(carry)bend.set(.62,-.75,-.86);
 bend.addScaledVector(dir,-bend.dot(dir)).normalize();
 // In the shoulder frame, -Y runs to the elbow and +Z points into
 // flexion. Both limb lengths stay fixed while the bend plane turns.
 y.copy(dir).multiplyScalar(-c).addScaledVector(bend,-s);
 z.copy(dir).multiplyScalar(s).addScaledVector(bend,-c);
 x.crossVectors(y,z);
 target.setFromRotationMatrix(basis.makeBasis(x,y,z));
 target.premultiply(inverse.setFromAxisAngle(x.set(1,0,0),-pitch));
 target.premultiply(inverse.copy(limb.arm.parent.quaternion).invert());
 const f=fresh?1:1-Math.exp(-dt*(carry?15:27));
 const step=17*dt;
 if(releasing){
  limb.arm.quaternion.rotateTowards(target,step);
  target.setFromEuler(palm.set(-2*Math.acos(c),0,0));
  limb.elbow.quaternion.rotateTowards(target,step);
 }else{
  limb.arm.quaternion.slerp(target,f);
  limb.elbow.rotation.x+=(-2*Math.acos(c)-limb.elbow.rotation.x)*f;
 }
 if(!carry){
  const flex=(quiet?0:.115)*kick,twist=side*(u*curve(k,t,5)-.48*v),tilt=side*.081;
  if(releasing||turning)releaseJoint(limb.hand,flex,twist,tilt,releasing?1:f,dt);
  else limb.hand.quaternion.slerp(target.setFromEuler(palm.set(flex,twist,tilt)),f);
 }
}
