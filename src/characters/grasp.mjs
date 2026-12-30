import {Euler,Quaternion} from '../../vendor/three.module.min.js';

// Local Z spans the four fingers. The opening in the palm is 46 mm
// below the wrist. All three controls are in the shared roll-pivot frame.
const e=new Euler(),target=new Quaternion(),parent=new Quaternion();
// The 31 mm rise and 27 mm setback match the inverse-kinematics target.
const bar=[1,-1].map(s=>new Quaternion().setFromEuler(e.set(-Math.atan2(.027,.031),s*Math.PI/2,0)));
// Roll the palm around the horizontal lantern handle, thumb inboard, knuckles up. Counter the swim
// pitch so the free arm can stroke independently of the carrying hand.
const carryBar=new Quaternion().setFromEuler(e.set(-Math.PI/2,-Math.PI/2,0));
// The roll pivot turns with the character. Cancel that rotation in the
// root frame so both palms face the local ground, including on Aster.
const support=[1,-1].map(s=>new Quaternion().setFromEuler(e.set(-Math.PI/2,s*Math.PI/2,s*.14)));
export function braceHands(actor,phase,dt){
 const rig=actor.rig;
 if(!rig.sides[0].knuckle)return;
 const press=phase<.22;
 for(let i=0;i<2;i++){
  const l=rig.sides[i],q=l.hand.quaternion;
  if(press){
   parent.setFromEuler(e.set(actor.rollAngle,0,0)).multiply(rig.chest.quaternion)
    .multiply(l.arm.quaternion).multiply(l.elbow.quaternion).invert();
   target.copy(parent).multiply(support[i]);
  }else target.identity();
  q.rotateTowards(target,17*dt);
 }
}
const toggle=new Quaternion().setFromEuler(e.set(-Math.PI/2,0,0));
const board=[0,1].map(i=>{
 const az=Math.atan2(.59,.90)+Math.PI/2+(i?Math.PI:0);
 return new Quaternion().setFromEuler(e.set((i?1:-1)*Math.atan2(.05,Math.hypot(.59,.90)),az,0,'YXZ'));
});
export function poseGrips(actor,mode,gear,dt,lantern,fresh,land,motion){
 const rig=actor.rig;
 if(!rig.sides[0].knuckle)return;
 const sail=mode==='sail',glide=mode==='glide',wing=glide&&gear===0;
 // Keep the thumb up until the brake actually leaves the palm.
 const braking=actor.brakeSeated;
 const hold=sail||braking?1:glide?Math.max(0,Math.min(1,wing?(actor.deployment-.73)/.24:(actor.deployment-.46)/.37)):0;
 // Turn thumbs in while the bar rises. Curl only when it reaches the palms.
 const aim=wing?Math.max(0,Math.min(1,(actor.deployment-.34)/.21)):hold;
 for(let i=0;i<2;i++){
  const l=rig.sides[i],side=i?1:-1;
  const carry=lantern&&i===1&&!glide&&!sail&&!braking;
  // Keep the lamp seated across a shore or dive transition. The
  // turn limit is for picking it up or coming off another control.
  const reaching=carry&&!fresh&&(!actor.lampInHand||actor.releaseTime>0);
  if(i===1)actor.retrievingLamp=false;
  if(carry||aim){
   parent.copy(rig.chest.quaternion).multiply(l.arm.quaternion).multiply(l.elbow.quaternion).invert();
   // The shoulder harness tips with the diver. Counter it before
   // closing the thumb so the lantern handle stays horizontal.
   if(carry&&(actor.coastPitch||actor.coastBank)){
    parent.multiply(target.copy(actor.rollPivot.quaternion).invert());
   }
   if(carry&&actor.flightPivot&&(mode==='swim'||mode==='dive')){
    parent.multiply(target.copy(actor.flightPivot.quaternion).invert());
   }
   target.copy(parent).multiply(carry?carryBar:sail?board[i]:wing?bar[i]:toggle);
   if(reaching){
    l.hand.quaternion.rotateTowards(target,17*dt);
    actor.retrievingLamp=l.hand.quaternion.angleTo(target)>.01;
   }else l.hand.quaternion.slerp(target,carry?1:aim);
  }
  if(actor.takeTime>0){
   // Interpolate the final solved pose, never the intermediate Euler turn.
   const q=l.hand.quaternion,prev=l.lastGrip,angle=prev.angleTo(q);
   if(angle>17*dt)q.slerp(prev,1-17*dt/angle);
  }
  if(i===1)actor.lampInHand=carry&&!actor.retrievingLamp;
  const press=actor.rollRemaining>.75*actor.rollDuration;
  const open=mode==='swim'||mode==='dive'||mode==='jump';
  // Approach the boom with open fingers and close them as the palm seats.
  const reach=sail?Math.max(0,Math.min(1,(actor.takeTime-.064)/.076)):0;
  const step=actor.characterMotion;
  const brim=i?0:Math.max(step.touch,step.windGrip);
  const free=!brim&&!press&&!hold&&!carry&&!actor.rollRemaining;
  const stride=free&&(mode==='walk'||mode==='run')?step.boost*(1-land):0;
  // Gather into the upswing, then let the leather unroll past the hip.
  const swing=stride?side*motion*Math.cos((actor.gait||0)+.78):0;
  const gather=stride*(.76+.24*swing);
  const fan=free&&mode==='jump'?motion*Math.max(0,Math.min(1,(Math.abs(l.arm.rotation.z)-.28)*1.5)):0;
  const bend=brim?.44+.34*brim:press?.12:hold?(wing?0:sail?-.18+.94*reach:-.29):carry?-.21:open?.76:.44-.45*gather+.21*land;
  const t=fresh||sail?1:1-Math.exp(-dt*25);
  if(l.thumb&&(press||gather||fan||l.thumb.rotation.x)){
   // Open the thumb out of its handle-shaped curl. The last three
   // finger rings then reach the ground beside it as the wrist rolls.
   const spread=press?1:.23*fan;
   const ease=!spread&&!gather&&Math.abs(l.thumb.rotation.x)<.001?1:t;
   l.thumb.rotation.x+=(-spread*.64-.23*gather-l.thumb.rotation.x)*ease;
   l.thumb.rotation.y+=(side*(spread*.39+.13*gather)-l.thumb.rotation.y)*ease;
   l.thumb.rotation.z+=(side*(spread*.44+.15*gather)-l.thumb.rotation.z)*ease;
  }
  const pads=l.tip.children;
  const curl=free?side*(open?.54:1-.29*gather):0;
  for(let j=0;j<3;j++){
   const q=pads[j].rotation;
   q.x+=((j===0?.22:j===1?.09:-.12)*fan-q.x)*t;
   q.z+=((j===0?-.28:j===1?-.14:.13)*curl-q.z)*t;
  }
  l.knuckle.rotation.z+=(side*bend-l.knuckle.rotation.z)*t;
  l.tip.rotation.z+=(side*(press?1.22:bend*1.26-.026*gather)-l.tip.rotation.z)*t;
 }
}

// The boom and toggles solve all three wrist axes. A direct assignment to
// two Euler angles can turn the fingers over in one frame as the grip opens.
export function releaseJoint(node,x,y,z,response,dt){
 target.setFromEuler(e.set(x,y,z));
 const q=node.quaternion;
 q.slerp(target,Math.min(response,17*dt/Math.max(.001,q.angleTo(target))));
}
