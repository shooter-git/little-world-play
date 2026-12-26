import {travelBeat,followThrough} from './wayfinder-motion.mjs';
import {attachTrailwing,holdBrakes} from './flight-visual.mjs';
import {poseGrips,releaseJoint,braceHands} from './grasp.mjs';
import {express} from './atelier-motion.mjs';
import {blink} from './expedition-cast.mjs';
import {poseSailRider} from './sail-rider.mjs';
import {crawl} from './swim-stroke.mjs';
import {SURFACE_SWIM_PITCH} from './surface-swim.mjs';
import {swimEffort,swimCadence} from './swimming-motion.mjs';
// Two-bone rigid articulation for the original Blender explorer. +Y up, +Z forward.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
const noMotion=Object.freeze({});
const ease=(start,end,value)=>{const x=clamp((value-start)/(end-start),0,1);return x*x*(3-2*x);};
export function explorerRig(root){
 root.updateMatrixWorld(true);
 const scarf=root.getObjectByName('costume-explorer');
 const rig={face:root.getObjectByName('face-explorer'),eyes:root.getObjectByName('blink'),head:root.getObjectByName('explorer-head'),chest:root.getObjectByName('explorer-chest'),sides:[]};
 rig.scarf=scarf;
 if(scarf?.morphTargetDictionary?.['chin clearance']===0)rig.wrap=pitch=>{scarf.morphTargetInfluences[0]=ease(.015,.55,pitch);};
 for(const side of ['L','R']){const limb={};for(const part of ['arm','elbow','hand','leg','knee','ankle']){const node=root.getObjectByName(`explorer-${part}-${side}`);if(!node)throw Error(`Explorer artwork missing ${part} joint`);limb[part]=node;}
  const inverse=limb.ankle.matrixWorld.clone().invert(),points=[];
  limb.ankle.traverse(o=>{if(!o.isMesh)return;const e=inverse.clone().multiply(o.matrixWorld).elements,p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);points.push([e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]);}});
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const hull=[];for(const list of [points,[...points].reverse()]){const half=[];for(const p of list){while(half.length>1&&cross(half.at(-2),half.at(-1),p)<=0)half.pop();half.push(p);}hull.push(...half.slice(0,-1));}
  if(hull.length)limb.ankle.userData.contactHull=hull;
  limb.soleHull=limb.ankle.userData.contactHull||[[0,0]];
  limb.soleFloor=Math.min(...limb.soleHull.map(p=>p[0]));rig.sides.push(limb);
 }
 return rig;
}
// Planar inverse kinematics keeps feet level and real palms on the flight grips.
export function solveLimb(y,z,upper,lower,bend=1,out=[]){
 const d=clamp(Math.hypot(y,z),Math.abs(upper-lower)+.001,upper+lower-.0001);
 const direction=Math.atan2(-z,-y),offset=Math.acos(clamp((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
 const hinge=Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))*bend;
 out[0]=direction-offset*bend;out[1]=hinge;return out;
}
// The support foot travels at the avatar's speed. Shorter ground contact at
// fast travel leaves time for recovery instead of increasing cadence without limit.
export function strideProfile(speed,running,out={}){
 const reach=running?.30:.27;
 const duty=mix(.56,running?.16:.24,ease(1.5,running?9:5,speed));
 out.reach=reach;out.duty=duty;out.frequency=speed*duty/(2*reach*Math.max(.03,clamp(speed/.8,0,1)));return out;
}
export function strideFoot(phase,profile,running,out={}){
 const cycle=((phase/TAU)%1+1)%1,{reach:r,duty}=profile;
 if(cycle<=duty){out.z=r*(1-2*cycle/duty);out.lift=0;out.contact=true;out.part=cycle/duty;return out;}
 const u=(cycle-duty)/(1-duty),v=1-u;
 // Quintic recovery has matching backwards velocity at toe-off and contact.
 const tangent=2*r*(1-duty)/duty/5;
 const z=-r*v**5+5*(-r-tangent)*v**4*u+10*(-r*.35)*v**3*u*u+10*(r*.35)*v*v*u**3+5*(r+tangent)*v*u**4+r*u**5;
 out.z=z;out.lift=Math.sin(Math.PI*u)**.72*(running?.24:.18);out.contact=false;out.part=u;return out;
}
// Per-boot contact is visual only. Locomotion stays on the authoritative
// sphere, and each planted foot follows the exact rendered triangle below it.
function adaptBoot(foot,limb,actor,ground,amount){
 const root=actor.root;
 const probe=limb.probe||={point:root.position.clone(),normal:root.position.clone(),input:[],inverse:root.quaternion.clone(),position:root.position.clone(),rotation:root.quaternion.clone()};
 const z=foot.z*amount;
 if(probe.z!==z||probe.ground!==ground||!root.position.equals(probe.position)||!root.quaternion.equals(probe.rotation)){
  probe.z=z;probe.ground=ground;probe.position.copy(root.position);probe.rotation.copy(root.quaternion);
  const point=probe.point.set(limb.leg.position.x,0,z).applyQuaternion(root.quaternion).add(root.position);
  if(ground.centre)point.sub(ground.centre);
  const hit=ground.sample(point.normalize().toArray(probe.input));
  const inv=probe.inverse.copy(root.quaternion).invert();
  const normal=probe.normal.fromArray(hit.normal).applyQuaternion(inv).normalize();
  const delta=point.fromArray(hit.position).sub(root.position).applyQuaternion(inv).y;
  // When straddling a ledge, keep the dangling leg under the body.
  // The root may also be supported by an above-ground landing platform.
  const support=1-ease(.29,.52,Math.abs(delta));
  const angle=support*(1-(foot.contact?0:.48*Math.sin(foot.part*Math.PI)));
  probe.pitch=clamp(Math.atan2(normal.z,normal.y),-.64,.64)*angle;
  probe.bank=-Math.asin(clamp(normal.x,-.51,.51))*angle;
  const lift=1/(Math.cos(probe.pitch)*Math.cos(probe.bank))-1;
  probe.height=delta*support-limb.soleFloor*lift;
 }
 foot.pitch=probe.pitch;foot.bank=probe.bank;foot.height=probe.height;
}
function rockSole(limb,angle){
 const sine=Math.sin(angle),cosine=Math.cos(angle);
 let floor=Infinity;
 for(const p of limb.soleHull)floor=Math.min(floor,p[0]*cosine-p[1]*sine);
 return limb.soleFloor-floor;
}
export function animateExplorer(actor,t,speed,mode,dt=.016,gear=0,energy=1,motion=noMotion){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.08);speed=clamp(Number.isFinite(speed)?speed:0,0,30);
 const rig=actor.rig||=explorerRig(actor.root),grounded=mode==='walk'||mode==='run',running=mode==='run',swimming=mode==='swim'||mode==='dive';
 const velocity=Number.isFinite(motion.verticalVelocity)?motion.verticalVelocity:0;
 const age=Number.isFinite(motion.jumpAge)?motion.jumpAge:Math.max(0,(motion.lowGravity?6.5:9.2)-velocity)/(motion.lowGravity?16.2:27);
 const clearance=Number.isFinite(motion.clearance)?motion.clearance:10;
 if(motion.teleported){actor.poseMode=undefined;actor.airFallSpeed=0;actor.flightFall=false;actor.landing=0;actor.rollRemaining=0;actor.rollAnticipation=0;actor.rollStartTuck=0;}
 const fresh=actor.poseMode===undefined;
 const letGo=(actor.rollRemaining>0&&!grounded)||actor.poseMode==='sail'||actor.poseMode==='glide'||(actor.hadLamp&&!motion.lanternOn);
 actor.releaseTime=fresh||mode==='sail'||mode==='glide' ? 0 :
  letGo ? .24 : Math.max(0,(actor.releaseTime||0)-dt);
 const releasing=actor.releaseTime>0;
 // Preserve the last rendered wrist before the elbow solver overwrites it.
 // An arriving player or a teleport has no preceding reach to animate.
 const taking=mode==='sail'||mode==='glide';
 const newGrip=actor.poseMode!==mode||(mode==='glide'&&gear!==actor.takeGear);
 // A cancelled roll is a discontinuity too. Land already braced on the board.
 const reachDuration=mode==='sail' ? .26 : .42;
 actor.takeTime=!taking||fresh||actor.rollRemaining>0 ? 0 : newGrip ? reachDuration : Math.max(0,(actor.takeTime||0)-dt);
 actor.takeGear=gear;
 if(actor.takeTime>0)for(const limb of rig.sides){
  (limb.lastGrip||=limb.hand.quaternion.clone()).copy(limb.hand.quaternion);
 }
 // Surface recovery, underwater sculling and walking use different
 // wrist frames. Blend the change independently of the grip timer so
 // a lamp stays on its own socket and the arm keeps following the stroke.
 const strokeChanged=mode!==actor.poseMode&&(swimming||actor.poseMode==='swim'||actor.poseMode==='dive');
 actor.strokeTurn=fresh||mode==='glide'||mode==='sail' ? 0 :
  strokeChanged ? .24 : Math.max(0,(actor.strokeTurn||0)-dt);
 actor.hadLamp=!!motion.lanternOn;
 // The simulation reports tangent speed separately from diving speed.
 // Keep kick timing continuous across the waterline (three beats vs two).
 const diving=mode==='dive',wetLast=actor.poseMode==='swim'||actor.poseMode==='dive';
 const aquaticSpeed=diving?Math.hypot(speed,velocity):speed;
 const effort=swimEffort(aquaticSpeed);
 if(swimming){
  if(fresh||!wetLast){
   actor.swimPhase=(t*3.5+(motion.phase||0))%TAU;
   actor.kickPhase=actor.swimPhase*(diving?2:3);
  }else{
   const advance=dt*swimCadence(aquaticSpeed);
   actor.swimPhase+=advance;
   actor.kickPhase=(actor.kickPhase+advance*(diving?2:3))%TAU;
  }
 }
 const swimPhase=actor.swimPhase||0;
 if(grounded&&(actor.poseMode==='jump'||actor.poseMode==='glide')){
  actor.impactStrength=clamp(((actor.airFallSpeed||0)-5)/25,0,1);
  const roll=actor.flightFall&&(actor.airFallSpeed||0)>=12;
  actor.rollDuration=.94;actor.rollRemaining=roll?actor.rollDuration:0;actor.rollStartTuck=roll?(actor.rollAnticipation||0):0;
  actor.landingDuration=roll?actor.rollDuration:.28+actor.impactStrength*.38;
  actor.landing=actor.landingDuration;
  if(roll){
   actor.rollSide=actor.characterMotion?.lead||1;
   motion.onLandingRoll?.(actor.impactStrength);
  }
 }
 if(grounded||swimming||mode==='sail'){actor.airFallSpeed=0;actor.flightFall=false;}
 else if(mode==='glide'){actor.airFallSpeed=Math.max(0,-velocity);actor.flightFall=false;actor.landing=0;actor.rollRemaining=0;}
 else{
  actor.airFallSpeed=Math.max(actor.airFallSpeed||0,-velocity);
  actor.flightFall=!!(actor.flightFall||actor.poseMode==='glide'||fresh&&motion.flightCancelled&&age>.8);
  actor.landing=0;
 }
 if(!grounded)actor.rollRemaining=0;
 actor.rollRemaining=Math.max(0,(actor.rollRemaining||0)-dt);
 const rollProgress=actor.rollRemaining>0?1-actor.rollRemaining/actor.rollDuration:0;
 // Prepare in the last 120 ms of a hard folded-wing fall; rotate on contact, not after a pause.
 actor.rollAnticipation=mode==='jump'&&actor.flightFall&&actor.airFallSpeed>=12&&velocity<0?.8*ease(0,1,1-clamp(clearance/(-velocity*.12),0,1)):0;
 const tuck=actor.rollRemaining>0?Math.max(actor.rollStartTuck||0,ease(0,.13,rollProgress))*(1-ease(.56,1,rollProgress)):actor.rollAnticipation;
 // Reach for the turf, round the back, then let the hands swing low as
 // the lead leg unfolds. No input delay or changes to the player's path.
 const bracing=actor.rollRemaining>0&&rollProgress<.43;
 const reachOut=actor.rollRemaining>0?1-ease(.10,.26,rollProgress):1;
 const rise=ease(.39,.69,rollProgress);
 actor.rollTuck=tuck;actor.rollAngle=actor.rollRemaining>0?TAU*ease(0,.64,rollProgress):0;
 actor.landing=Math.max(0,(actor.landing||0)-dt);
 const landingAge=(actor.landingDuration||.28)-actor.landing;
 // Quick compression, then a slower eased recovery: no repeated recoil bounce.
 const peak=.09+(actor.impactStrength||0)*.04;
 const recovery=clamp((landingAge-peak)/Math.max(.01,(actor.landingDuration||.28)-peak),0,1);
 const land=actor.landing>0?(landingAge<peak?Math.sin(landingAge/peak*Math.PI/2):1-recovery*recovery*(3-2*recovery)):0;
 const requestedAmount=grounded?clamp(speed/.8,0,1):0;
 actor.moveBlend=fresh?requestedAmount:mix(actor.moveBlend||0,requestedAmount,1-Math.exp(-dt*20));
 if(actor.moveBlend<1e-7)actor.moveBlend=0;
 const amount=grounded?actor.moveBlend:0,profile=strideProfile(speed,running,rig.profile||={});
 if(grounded&&speed>.03)actor.gait=((actor.gait||0)+profile.frequency*dt*TAU)%TAU;
 const gait=actor.gait||0;
 // Signed turning around local gravity. The shoulders settle behind the
 // eyes, while the feet stay on the original support constraints.
 const prev=actor.travelHeading,h=motion.heading,n=motion.normal;
 let rate=0;
 if(prev&&h&&n&&dt>0&&!fresh&&(grounded&&amount>.04||swimming&&aquaticSpeed>.15)&&!motion.reducedMotion){
  const sine=(prev[1]*h[2]-prev[2]*h[1])*n[0]+(prev[2]*h[0]-prev[0]*h[2])*n[1]+(prev[0]*h[1]-prev[1]*h[0])*n[2];
  rate=clamp(Math.asin(clamp(sine,-1,1))/dt,-3,3);
 }
 if(h){const a=actor.travelHeading||=[0,0,0];a[0]=h[0];a[1]=h[1];a[2]=h[2];}
 const turn=actor.turnLean=fresh||(!grounded&&!swimming)||motion.reducedMotion?0:mix(actor.turnLean||0,rate/3,1-Math.exp(-dt*10));
 const step=travelBeat(actor,t,aquaticSpeed,mode,dt,motion,fresh,grounded,turn,land);
 const momentum=motion.reducedMotion?0:1;
 const drive=step.drive*momentum,brake=step.stop*momentum;
 const sprint=step.boost,sideBias=step.lead;
 const touch=step.touch,jet=mode==='jump'?step.jet:0;
 const roll=actor.rollRemaining>0?rollProgress:0;
 // Both palms land square. Only after they release do we thread one
 // shoulder under the pack, sweep the outside boot around, then unwind.
 const crossRoll=ease(.22,.345,roll)*(1-ease(.39,.595,roll))*momentum;
 const uncoil=ease(.38,.55,roll)*(1-ease(.60,.85,roll))*momentum;
 const burst=ease(.58,.69,roll)*(1-ease(.7,.96,roll))*momentum;
 const shoulderSide=actor.rollSide||1;
 actor.rollBank=shoulderSide*(1.03*crossRoll-.22*uncoil);
 actor.rollTwist=shoulderSide*(-.56*crossRoll+.29*uncoil);
 const idleOffset=-.0032;
 const feet=rig.feet||=[{},{}],angles=rig.angles||=[];
 // Keep a modest, upright hip height but never ask the leg solver to stretch
 // beyond its reach. That old clamp straightened the knee and slid the sole.
 let strideOffset=running?-.045:-.035;
 const adapt=grounded&&motion.ground&&!actor.rollRemaining&&actor.root.position.lengthSq()>1;
 let descent=0;
 for(let i=0;i<2;i++){
  const foot=strideFoot(gait+i*Math.PI,profile,running,feet[i]);
  foot.pitch=foot.bank=foot.height=0;
  strideOffset=Math.min(strideOffset,foot.lift+Math.sqrt(Math.max(.01,.789*.789-foot.z*foot.z))-.79-.006);
  if(adapt){
   adaptBoot(foot,rig.sides[i],actor,motion.ground,amount);
   descent=Math.min(descent,foot.height+foot.lift*amount*.7);
  }
 }
 const landingDepth=(.075+(actor.impactStrength||0)*.145)*(1-amount*.45);
 const targetBody=grounded?mix(idleOffset,strideOffset,amount)-land*landingDepth+descent:0;
 actor.bodyOffset=actor.rollAnticipation?-.42*tuck:grounded||fresh?targetBody:mix(actor.bodyOffset||0,targetBody,1-Math.exp(-dt*22));
 // The wind opens the cells faster than the reel winds them in. Keep a
 // reversible travel distance so a quick redeploy resumes at the same seam.
 if(actor.canopyRig&&gear>0){
  const clear=motion.teleported||swimming||mode==='sail'||actor.rollRemaining>0;
  actor.deployment=clear?Number(mode==='glide'):clamp((actor.deployment||0)+dt*(mode==='glide'?3.5:-2.22),0,1);
 }else if(motion.teleported&&mode!=='glide')actor.deployment=0;
 else actor.deployment=(actor.deployment||0)+((mode==='glide'?1:0)-(actor.deployment||0))*(1-Math.exp(-dt*12));
 for(let index=0;index<2;index++){const wing=index?actor.paraglider:actor.glider;if(!wing)continue;wing.visible=(gear===0?index===0:index===1)&&actor.deployment>.02;wing.scale.set(Math.max(.02,actor.deployment),Math.max(.08,actor.deployment),Math.max(.08,actor.deployment));}
 if(actor.motor){actor.motor.visible=gear===2&&actor.deployment>.02;const prop=actor.propeller||actor.motor.getObjectByName('Sunspindle-propeller'),spin=Number.isFinite(motion.propSpeed)?motion.propSpeed:mode==='glide'&&energy>0?45:0;if(prop)prop.rotation.z=(prop.rotation.z+dt*spin)%TAU;}
 // The folded spar retracts behind the pack before the leading edge
 // drops to shoulder height. An isotropic shrink swept through the hat.
 if(actor.wingDetails){
  const d=actor.deployment;
  actor.glider.scale.set(Math.max(.028,d*ease(.15,.83,d)),.09+.91*ease(.16,.65,d),Math.max(.044,d*ease(.50,.94,d)));
  actor.glider.position.z=-.30-.17*(1-ease(.72,1,d));
  actor.glider.visible=gear===0&&d>.15;
 }
 if(actor.canopyRig){
  const d=actor.deployment,rig=actor.canopyRig,wing=actor.paraglider;
  // Pull the chord behind the brim first. The cells then concertina
  // down onto the bedroll while the engine folds from the rim inward.
  wing.scale.set(1,1,1);
  wing.visible=gear>0&&d>0;
  if(wing.visible){
   const up=ease(.05,.67,d),span=ease(.24,1,d),depth=ease(.52,.93,d);
   const y=.007+.993*up,z=.013+.987*depth;
   const pocket=ease(0,.27,d);
   for(const m of wing.children){
    m.visible=actor.distantWing===m.name.endsWith('-far');
    if(m.name.startsWith('Canopywing-risers'))continue;
    m.scale.set(.008+.992*span,y,z);
    m.position.set(0,(1.24+.31*pocket)*(1-y),-(.423+.187*pocket)*(1-depth));
   }
  }
  const motor=actor.motor;
  motor.visible=gear===2&&d>.05;
  if(motor.visible){
   const hub=ease(.05,.68,d),rim=ease(.16,.97,d);
   motor.scale.set(.025+.975*rim,.03+.97*hub,.036+.964*hub);
   motor.position.copy(rig.motor);
   motor.position.y+=1.25*(1-motor.scale.y);
   motor.position.z-=.30*(1-motor.scale.z);
  }
 }
 actor.brakeSeated=!!(releasing&&gear>0&&actor.canopyRig&&actor.paraglider.visible&&actor.deployment>.83);
 const falling=ease(-1,7,-velocity),push=ease(.025,.24,age),nearGround=velocity<0?1-clamp(clearance/Math.max(.7,-velocity*.22),0,1):0;
 // The horizon is local to the wing. Settle into the yoke only after
 // takeoff and lead the front foot into the flare before ground contact.
 const flying=mode==='glide',hang=flying&&gear===0;
 const flare=flying?1-ease(.25,Math.max(2,-velocity*.78),clearance):0;
 const cruise=flying?ease(3,17,speed)*(1-flare):0;
 const bank=flying&&!motion.reducedMotion?clamp(actor.flightMotion?.turnRate||0,-1,1):0;
 const sway=flying&&!motion.reducedMotion?clamp(motion.flightSway||0,-.13,.13):0;
 const trail=hang?(.18+.41*cruise)*(1-.65*flare):0;
 const glidePitch=rig.chest&&hang?mix(rig.chest.rotation.x,trail,fresh?1:1-Math.exp(-dt*12)):0;
 const surface=mode==='swim',strokePower=ease(.1,4,aquaticSpeed);
 // Keep the camera and collision capsule independent of the diver. The
 // shoulders roll about the spine into a turn, then the feet follow.
 if(actor.flightPivot&&(swimming||wetLast&&mode!=='glide')){
  const pivot=actor.flightPivot;
  pivot.rotation.x=step.dip;
  pivot.rotation.y=swimming?-step.bank*.23*momentum:0;
 }
 const freeFall=mode==='jump'&&(actor.flightFall||velocity< -12);
 actor.fallPose=actor.rollRemaining>0?'roll':freeFall?'fall':mode==='jump'?'jump':grounded&&land>0?'landing':mode;
 for(let index=0;index<2;index++){
  const limb=rig.sides[index],phase=(gait+index*Math.PI)%TAU;
  let hip=0,knee=0,ankle=0,shoulder=0,elbow=-.22,spread=0,hipSpread=0;
  if(grounded){
   const foot=feet[index],swing=!foot.contact,part=foot.part;
   const brace=land*(1-amount*.7);
   const z=mix(amount*foot.z,index===0?.08:-.08,brace);
   // Fold the heel earlier in the return, then place the boot toe-first.
   // Keep the planted leg on its exact velocity-matched support path.
   const pull=foot.contact?0:Math.sin(Math.PI*part);
   const lift=(foot.lift+pull*(.028+sprint*.112)*(.62+.56*Math.cos(Math.PI*part))*momentum)*amount*(1-brace);
   const footPitch=(swing?mix(.22,-.16,ease(0,1,part)):-.16*(1-ease(0,.18,part))+.22*ease(.72,1,part))*amount*(1-brace);
   const bootRise=rockSole(limb,footPitch)+(foot.height||0);
   [hip,knee]=solveLimb(-.79-actor.bodyOffset+lift+bootRise,z,.39,.40,1,angles);
   ankle=-hip-knee+footPitch+(foot.pitch||0)+pull*.36*sprint*amount*momentum;
   // Swing the upper arm back as the same-side foot advances. The old
   // forward bias left both hands in front of the chest during a sprint.
   const swingArm=clamp(foot.z/profile.reach,-1,1);
   // The uphill arm punches forward while the opposite elbow drives
   // back. On a turn the outside hand opens for balance.
   const outside=Math.max(0,(index?-1:1)*turn);
   const pump=amount*(.53+.38*sprint);
   shoulder=pump*swingArm+amount*(.18+.24*sprint)-.035+.28*drive-.32*brake;
   elbow=-(.26+amount*(.28+.73*sprint)+Math.max(0,-swingArm)*.24*amount)+.24*outside*amount;
   shoulder+=.16*outside*amount;
   shoulder=mix(shoulder,-.5-(actor.impactStrength||0)*.4,land);
   elbow=mix(elbow,-.7-(actor.impactStrength||0)*.5,land);
   spread=.05+amount*(.044+.14*outside)+.12*brake+land*(.15+(actor.impactStrength||0)*.25);
   if(index===0&&touch>0){
    const [up,fold]=solveLimb(.265,.236,.32,.32,-1,angles);
    shoulder=mix(shoulder,up,touch);
    elbow=mix(elbow,fold,touch);
    spread=mix(spread,-.141,touch);
   }
   if(!motion.lanternOn&&land>0&&!roll){
    const lead=(index===0?1:-1)*sideBias;
    shoulder+=land*lead*.48*momentum;
    spread+=land*(lead>0?.11:.045)*momentum;
   }
  }else if(mode==='sail'){
   [hip,knee]=solveLimb(-.75,index===0?.18:-.18,.39,.40,1,angles);ankle=-hip-knee;shoulder=-1.05;elbow=-.5;spread=.12;
  }else if(mode==='glide'){
   const side=index===0?-1:1;
   const lead=side*(.085+.15*flare+.115*bank);
   hip=mix(hang?.33+.45*cruise:-.88-.17*cruise,-.11,flare)+lead;
   knee=mix(hang?.51-.22*cruise:1.04+.16*cruise,.36,flare)-lead*.63;
   ankle=mix(hang?.23+.26*cruise:.04,-hip-knee,flare);
   hipSpread=.055+flare*.06;
   if(hang){
    // Invert the chest pitch before solving the two-link chain. The
    // wrist sits slightly above the bar so the knuckles wrap over it.
    const c=Math.cos(glidePitch),s=Math.sin(glidePitch);
    const dy=1.081-(rig.chest?1.02:0),z=.523;
    [shoulder,elbow]=solveLimb(c*dy+s*z-limb.arm.position.y,-s*dy+c*z,.32,.32,-1,angles);
   }else if(actor.canopyRig){
    const powered=gear===2,brake=clamp(side*bank,0,1);
    const drop=.21*brake+.135*flare;
    [shoulder,elbow]=solveLimb((powered?.12:.205)-drop,(powered?.379:.426)-drop*.36,.32,.32,-1,angles);
    spread=.19+brake*.12;
    hip+=powered?.17*cruise:0;
    knee+=powered?.047*cruise:0;
   }else [shoulder,elbow]=solveLimb(-.6*Math.cos(-2),-.6*Math.sin(-2),.32,.32,-1,angles);
  }else if(swimming){
   const reach=swimPhase+index*Math.PI,cycle=Math.sin(reach);
   const kick=actor.kickPhase+index*Math.PI;
   const power=.24+.76*strokePower;
   // Lead with the thigh. The boot points back and trails each knee.
   hip=-.14-.19*(1-strokePower)+Math.sin(kick)*(.22+.105*effort)*power;
   knee=.12+(1-strokePower)*.33+(.3+.12*effort)*(.5+.5*Math.sin(kick-.94))*power;
   ankle=.81+.11*Math.sin(kick-1.27);
   hipSpread=.048+.071*(1-strokePower);
   // Under the surface, fold the forearm on the return, with no air recovery.
   spread=(.21+(.44+.12*effort)*Math.max(0,Math.cos(reach)))*power;
   shoulder=-1.48+cycle*(.85+effort*.39)*power;
   elbow=-.36-(.69+.12*effort)*(.5+.5*Math.cos(reach-.24))*power;
  }
  else if(freeFall){
   // Feet-first descent: bent elbows beside the ribs, staggered legs and a
   // slight forward chest lean. Blend out of the wing grips rather than a T-pose.
   const flutter=momentum*Math.sin(t*5.7+(motion.phase||0))*(1-nearGround);
   hip=mix(index===0?-.37:.17,-.15,nearGround)+(index?.068:-.068)*flutter;
   knee=mix(index===0?.62:.85,.38,nearGround);ankle=mix(-.15,-hip-knee,nearGround);
   shoulder=mix(index===0?.16:.28,-.55,nearGround);
   elbow=mix(index===0?-.95:-.80,-1.05,nearGround);
   spread=mix(index===0?.36:.29,.22,nearGround)+(index?-.035:.065)*flutter;hipSpread=.055*(1-nearGround);
  }else{
   // Vault from the actual stride. The folded toe follows a beat
   // behind the leading knee and the empty arm opens like a wing.
   const launch=motion.lowGravity?age*.838:age;
   const float=ease(.015,.235,launch)*(1-ease(.38,.68,launch))*(1-nearGround);
   const flight=ease(.01,.13,launch)*(1-ease(.39,.63,launch))*(1-nearGround);
   const lead=(index===0?1:-1)*sideBias;
   const stride=clamp(speed/5,0,1);
   const split=.41+.59*stride;
   const reach=lead>0;
   const soar=ease(.16,.47,launch)*(1-ease(.47,.67,launch));
   hip=-.055-.035*falling+float*(reach?-1.37*split-.23:.58*split-.24)+soar*(reach?.23:-.26);
   knee=.22+.11*falling+float*(reach?.91+.18*split:1.27+.26*split);
   ankle=mix(-hip-knee,-.35+(reach?.34:.02),flight);
   shoulder=.32-.26*falling+flight*(reach?.60*split:-.33*split-.13)+soar*split*(reach?-.44:.27);
   elbow=-.52-flight*(reach?.12:.32+.38*stride)-.18*nearGround;
   spread=.085+flight*(reach?.67:.21)*split+.18*falling;
   hipSpread=flight*(reach?.079:.054);
  }
  if(jet>0){
   // Counter the Trailjet's push. Draw the elbows clear of the
   // carriers and let the heels trail at different heights.
   const leading=(index?-1:1)===sideBias;
   hip=mix(hip,leading?-.38:.13,jet);
   knee=mix(knee,leading?.65:.94,jet);
   ankle=mix(ankle,.31,jet);
   hipSpread=mix(hipSpread,.13,jet);
   shoulder=mix(shoulder,leading?.27:.06,jet);
   spread=mix(spread,leading?.38:.49,jet);
   elbow=mix(elbow,leading?-.79:-.52,jet);
  }
  if(motion.lanternOn&&index===1&&!surface&&mode!=='glide'&&mode!=='sail'){
   // Keep the carrying hand tucked up while the free arm performs the stroke.
   if(swimming){[shoulder,elbow]=solveLimb(.228+Math.sin(swimPhase)*.021,.36+.012*Math.cos(swimPhase),.32,.32,-1,angles);spread=.23;}
   else{[shoulder,elbow]=solveLimb(-.28,.36,.32,.32,-1,angles);spread=0;}
  }
  if(tuck>0){
   const side=index===0?-1:1;
   hip=mix(hip,-1.76+.16*side*rise,tuck);
   knee=mix(knee,2.38-.16*side*rise,tuck);
   ankle=mix(ankle,-.62,tuck);
   const sweep=ease(.245,.55,rollProgress);
   // Plant both hands together. Offset the shoulders only on the rise.
   shoulder=mix(shoulder,-1.83-.41*reachOut+1.29*sweep+.09*side*rise,tuck);
   elbow=mix(elbow,-1.64+1.04*reachOut+1.13*sweep,tuck);
   spread=mix(spread,.29+.20*sweep,tuck);
   const outside=side*shoulderSide;
   hip+=outside*(.36*crossRoll+.64*uncoil);
   knee=clamp(knee-.54*uncoil*(1-outside)-.24*crossRoll*(1+outside),.13,2.52);
   ankle+=uncoil*(.22-.36*outside);
   shoulder+=outside*(.58*crossRoll+.84*uncoil);
   elbow+=.42*uncoil;
   spread+=.31*crossRoll+.33*uncoil;
   hipSpread=.23*crossRoll+.15*uncoil;
  }
  // Blend the arms across mode boundaries; feet use the solved contacts without rotational lag.
  const response=fresh?1:1-Math.exp(-dt*22);
  limb.leg.rotation.set(grounded?hip:mix(limb.leg.rotation.x,hip,response),0,grounded?Math.sign(limb.leg.position.x)*hipSpread:mix(limb.leg.rotation.z,sway+Math.sign(limb.leg.position.x)*hipSpread,response));limb.knee.rotation.set(grounded?knee:mix(limb.knee.rotation.x,knee,response),0,0);limb.ankle.rotation.set(grounded?ankle:mix(limb.ankle.rotation.x,ankle,response),0,feet[index].bank||0);
  if(surface){
   crawl(limb,swimPhase+index*Math.PI,speed,effort,dt,fresh,motion.reducedMotion,SURFACE_SWIM_PITCH,index===1&&motion.lanternOn,releasing,actor.strokeTurn>0);
   limb.crawling=true;
   continue;
  }
  const leavingBrim=index===0&&step.release>0&&!taking;
  if(releasing||leavingBrim){
   // The upright brake stays seated for the first part of the fold.
   // Ease the forearm down while the wrist counters that rotation.
   const lead=actor.brakeSeated ? .27 : 1;
   limb.crawling=false;
   releaseJoint(limb.arm,shoulder,0,Math.sign(limb.arm.position.x)*spread,response*lead,dt*lead);
   releaseJoint(limb.elbow,elbow,0,0,(1-Math.exp(-dt*14))*lead,dt*lead);
  }else if(limb.crawling&&!fresh){
   const next=limb.returnArm||=limb.arm.quaternion.clone();
   next.setFromEuler((limb.returnAngles||=limb.arm.rotation.clone()).set(shoulder,0,Math.sign(limb.arm.position.x)*spread));
   limb.arm.quaternion.slerp(next,response);
   limb.crawling=limb.arm.quaternion.angleTo(next)>.015;
  }else{
   limb.crawling=false;
   limb.arm.rotation.x=mix(limb.arm.rotation.x,shoulder,response);limb.arm.rotation.y=mix(limb.arm.rotation.y,index===0?.184*touch:0,response);limb.arm.rotation.z=mix(limb.arm.rotation.z,Math.sign(limb.arm.position.x)*spread,response);
  }
  if(!releasing&&!leavingBrim)limb.elbow.rotation.set(mix(limb.elbow.rotation.x,elbow,fresh?1:1-Math.exp(-dt*14)),0,0);
  // The fitted glove already faces the thigh in bind pose. The original
  // mitten needed a larger turn to put its palm in the same direction.
  const relaxedHand=(mode==='jump'||grounded&&land>0)&&!(motion.lanternOn&&index===1);
  // Feather the return underwater. Rotate the thumb toward the
  // centreline on extension and keep the palm cupped on the pull.
  const scull=swimming&&limb.knuckle?-Math.sign(limb.arm.position.x)*(.54+strokePower*(.55-.29*Math.cos(swimPhase+index*Math.PI-.48))):0;
  const handTurn=flying&&actor.canopyRig&&!hang?-Math.sign(limb.arm.position.x)*.45:hang?-Math.sign(limb.arm.position.x)*1.55:relaxedHand?-Math.sign(limb.arm.position.x)*(limb.knuckle ? .17 : 1.15)*(grounded?land:1):scull;
  if(hang&&actor.wingDetails){
   const grip=ease(.72,.98,actor.deployment);
   limb.arm.rotation.x=mix(limb.arm.rotation.x,shoulder,grip);
   limb.arm.rotation.z*=1-grip;
   limb.elbow.rotation.x=mix(limb.elbow.rotation.x,elbow,grip);
  }
  const cup=scull?-Math.sign(limb.arm.position.x)*strokePower*(.15-.15*Math.sin(swimPhase+index*Math.PI)):0;
  const flex=index===0&&touch>0?-.62*touch:relaxedHand?.10:grounded&&!motion.lanternOn?Math.sin(phase-.6)*amount*.07:0;
  const tilt=grounded&&!motion.lanternOn?Math.sin(phase-1)*amount*.035:cup;
  // The lantern owns the full wrist rotation. Resetting flex or roll
  // here would undo the previous frame before the hand reached the grip.
  if(bracing&&limb.knuckle)continue;
  if(index===1&&limb.knuckle&&motion.lanternOn&&!actor.rollRemaining&&!flying&&mode!=='sail')continue;
  if(releasing||leavingBrim||actor.strokeTurn>0)releaseJoint(limb.hand,flex,handTurn,tilt,response,dt);
  else limb.hand.rotation.set(flex,mix(limb.hand.rotation.y,handTurn,response),tilt);
 }
 const life=motion.reducedMotion?(flying?0:.35):1;
 blink(rig.eyes,t,motion.phase||0,motion.reducedMotion);
 const idle=grounded&&!motion.reducedMotion?(1-tuck)*(1-land)*(1-amount):0;
 const beat=t+(motion.phase||0);
 const scan=idle*Math.pow(.5+.5*Math.sin(beat*.77),3)*Math.sin(beat*.41);

 express(rig,beat,scan,turn+.6*bank,amount,grounded||swimming?0:1,land,motion.reducedMotion);
 if(rig.chest){
  const active=grounded*(1-tuck),response=fresh?1:1-Math.exp(-dt*12);
  const airLean=mode==='jump'?(freeFall?mix(.14,.24,nearGround):mix(.21,.025,push)+.12*nearGround)*(1-tuck):0;
  const vault=mode==='jump'&&!freeFall?(1-nearGround)*ease(.015,.18,age)*sideBias*momentum*(1-jet):0;
  const strideTurn=active*amount*(1-land)*life;
  const press=active*(amount*(.09+.22*sprint)+land*.16+.17*drive-.17*brake);
  const flourish=shoulderSide*(.35*crossRoll-.40*uncoil+.20*burst);
  rig.chest.rotation.x=hang?glidePitch:mix(rig.chest.rotation.x,press+airLean+jet*.26+tuck*(.60+.51*(1-reachOut)-.38*rise)+.49*crossRoll+.20*burst,response);
  rig.chest.rotation.y=mix(rig.chest.rotation.y,(surface?.275*strokePower*Math.sin(swimPhase-.18)*life:swimming?.12*Math.cos(swimPhase)*life:0)+strideTurn*Math.cos(gait-.8)*(.17+.16*sprint)+scan*.09+turn*.20+flourish-.28*vault,response);
  rig.chest.rotation.z=mix(rig.chest.rotation.z,strideTurn*Math.cos(gait-.41)*.066-turn*(.12+sprint*.13)+idle*.024*Math.sin(beat*1.09)-.15*vault+flourish*.74,response);
  rig.chest.scale.y=1+(grounded?Math.sin(t*1.65)*.0025*(1-amount)*life:0);
 }
 if(rig.head){rig.head.rotation.z=Math.sin(t*.9)*.012*life+turn*.075+.105*crossRoll*shoulderSide;const neck=surface?-.96+.047*strokePower*Math.cos(2*swimPhase)*life:swimming?-.69-step.dip*.27-.06*Math.sin(swimPhase)*life:mode==='glide'?(gear===0?-glidePitch-.055:.12):0;
  rig.head.rotation.x=mix(rig.head.rotation.x,mix(neck+land*.20-amount*(.05+.13*sprint)+.11*brake-.08*drive+.095*burst+.125*touch,.55,tuck),fresh?1:1-Math.exp(-dt*17));rig.head.rotation.y=mix(rig.head.rotation.y,(rig.chest?-rig.chest.rotation.y*.65:0)+Math.sin(beat*.31)*.018*(1-amount)*life+scan*.26+turn*.31+bank*.37-.15*touch,fresh?1:1-Math.exp(-dt*28));}
 if(mode==='sail')poseSailRider(actor,t,speed,dt,motion);else actor.sailPose=null;
 rig.wrap?.(rig.head.rotation.x);
 // The lamp rides in the pack while the hands take the landing.
 followThrough(actor,beat,mode,dt,land,tuck,motion.reducedMotion,fresh);
 if(bracing)braceHands(actor,rollProgress,dt);
 poseGrips(actor,mode,gear,dt,motion.lanternOn&&!actor.rollRemaining,fresh);
 if(actor.bridles)attachTrailwing(actor);
 if(actor.canopyRig)holdBrakes(actor);
 actor.poseMode=mode;return actor.bodyOffset;
}
