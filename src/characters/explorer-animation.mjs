import {canopyApproach,reel} from '../flight/canopy-landing.mjs';
import {travelBeat,followThrough} from './wayfinder-motion.mjs';
import {attachTrailwing,holdBrakes} from '../flight/flight-visual.mjs';
import {poseGrips,releaseJoint,braceHands} from './grasp.mjs';
import {express} from './atelier-motion.mjs';
import {blink} from './expedition-cast.mjs';
import {poseSailRider} from '../movement/sail-rider.mjs';
import {crawl} from '../movement/swim-stroke.mjs';
import {SURFACE_SWIM_PITCH} from '../movement/surface-swim.mjs';
import {swimEffort,swimCadence} from '../movement/swimming-motion.mjs';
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
 // Mode follows the button immediately. The gait follows actual
 // speed, including the deceleration after letting go of sprint.
 const stride=ease(5,9,speed);
 const reach=.27+.03*stride;
 const duty=Math.min(mix(.56,.24,ease(1.5,5,speed)),2*reach*2.4/Math.max(.1,speed));
 out.stride=stride;
 out.reach=reach;out.duty=duty;out.frequency=speed*duty/(2*reach*Math.max(.03,clamp(speed/.8,0,1)));return out;
}
// Hermite tangents are in strides per unit recovery time. Match the
// belt speed at both ends while giving heel and knee separate accents.
function arc(a,b,da,db,u){
 const v=1-u;
 return a*v*v*(1+2*u)+b*u*u*(1+2*v)+u*v*(v*da-u*db);
}
export function strideFoot(phase,profile,running,out={}){
 const cycle=((phase/TAU)%1+1)%1,{reach:r,duty}=profile;
 if(cycle<=duty){out.z=r*(1-2*cycle/duty);out.lift=0;out.contact=true;out.part=cycle/duty;return out;}
 const u=(cycle-duty)/(1-duty),belt=2*r*(1-duty)/duty;
 const rear=-r-.041*belt,front=r+.030*belt;
 const stride=profile.stride??Number(running),through=-.079-.058*stride;
 // Heel flicks up and stays behind as the knee passes the other boot.
 // Unfold in front, then sweep the sole back just before the plant.
 out.z=u<.10?arc(-r,rear,-.10*belt,0,u/.10)
  :u<.47?arc(rear,through,0,.61,(u-.10)/.37)
  :u<.91?arc(through,front,.725,0,(u-.47)/.44)
  :arc(front,r,0,-.09*belt,(u-.91)/.09);
 const high=.171+.26*stride,pass=.123+.124*stride;
 out.lift=u<.31?arc(0,high,.16,0,u/.31)
  :u<.65?arc(high,pass,0,-.11,(u-.31)/.34)
  :arc(pass,0,-.113,-.29,(u-.65)/.35);
 out.contact=false;out.part=u;return out;
}
// Per-boot contact is visual only. Locomotion stays on the authoritative
// sphere, and each planted foot follows the exact rendered triangle below it.
function adaptBoot(foot,limb,actor,ground,amount){
 const root=actor.root;
 const probe=limb.probe||={point:root.position.clone(),normal:root.position.clone(),input:[],inverse:root.quaternion.clone(),position:root.position.clone(),rotation:root.quaternion.clone()};
 const z=foot.z*amount;
 if(probe.lift!==ground.stoneLift||probe.z!==z||probe.ground!==ground||!root.position.equals(probe.position)||!root.quaternion.equals(probe.rotation)){
  probe.z=z;probe.ground=ground;probe.position.copy(root.position);probe.rotation.copy(root.quaternion);
  const point=probe.point.set(limb.leg.position.x,0,z).applyQuaternion(root.quaternion).add(root.position);
  if(ground.centre)point.sub(ground.centre);
  point.normalize().toArray(probe.input);
  const hit=ground.footing?ground.footing(probe.input,root.position.length()):ground.sample(probe.input);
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
  probe.lift=ground.stoneLift;
  probe.stone=probe.lift&&support>.6?probe.lift(hit.position):0;
  probe.height=delta*support-limb.soleFloor*lift+probe.stone;
 }
 foot.pitch=probe.pitch;foot.bank=probe.bank;foot.height=probe.height;foot.stone=probe.stone;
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
 const fresh=actor.poseMode===undefined,priorGear=actor.takeGear;
 if(actor.canopyRig)canopyApproach(actor,mode,gear,speed,dt,motion);
 const letGo=(actor.rollRemaining>0&&!grounded)||actor.poseMode==='sail'||actor.poseMode==='glide'||(actor.hadLamp&&!motion.lanternOn);
 actor.releaseTime=fresh||mode==='sail'||mode==='glide' ? 0 :
  letGo ? (actor.layTime?.52:.24) : Math.max(0,(actor.releaseTime||0)-dt);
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
 // A quick second push takes off from the other boot. Keep this
 // visual only. Input and collision always own the two actual jumps.
 if(mode==='jump'&&actor.poseMode!=='jump'){
  actor.boundAgain=!fresh&&age<.12&&actor.landing>0&&!actor.rollRemaining&&speed>3&&
   actor.landingDuration-actor.landing<.18&&!motion.lowGravity&&!motion.reducedMotion;
 }
 if(grounded&&(actor.poseMode==='jump'||actor.poseMode==='glide')){
  actor.impactStrength=clamp(((actor.airFallSpeed||0)-5)/25,0,1);
  const hard=actor.flightFall&&(actor.airFallSpeed||0)>=12;
  // Quiet mode absorbs the same impact on two bent legs without inverting
  // the camera-facing silhouette. Keep the sound tied to the touchdown.
  const roll=hard&&!motion.reducedMotion;
  actor.rollDuration=.94;actor.rollRemaining=roll?actor.rollDuration:0;actor.rollStartTuck=roll?(actor.rollAnticipation||0):0;
  actor.landingDuration=roll?actor.rollDuration:.28+actor.impactStrength*.38;
  actor.landing=actor.landingDuration;
  if(hard){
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
 actor.rollAnticipation=!motion.reducedMotion&&mode==='jump'&&actor.flightFall&&actor.airFallSpeed>=12&&velocity<0?.8*ease(0,1,1-clamp(clearance/(-velocity*.12),0,1)):0;
 // Load both legs on impact, hold the fold through the pack crossing,
 // then hand support to a moving stride or a planted crouch.
 const exit=actor.rollRemaining?ease(.4,5,speed):0;
 const tuck=actor.rollRemaining>0?mix(actor.rollStartTuck,1,ease(0,.125,rollProgress))*(1-ease(.54,.96-.18*exit,rollProgress)):actor.rollAnticipation;
 // Reach for the turf, round the back, then let the hands swing low as
 // the lead leg unfolds. No input delay or changes to the player's path.
 const bracing=actor.rollRemaining>0&&rollProgress<.43;
 const reachOut=actor.rollRemaining>0?1-ease(.08,.23,rollProgress):1;
 const rise=ease(.37,.59,rollProgress);
 // The hands anticipate the impact. The legs only compress under load.
 const compression=actor.rollRemaining?ease(0,.104,rollProgress):0;
 const loadLegs=tuck*(.065+.935*compression);
 actor.rollTuck=tuck;actor.rollAngle=actor.rollRemaining>0?TAU*ease(0,.64,rollProgress):0;
 actor.landing=Math.max(0,(actor.landing||0)-dt);
 const landingAge=(actor.landingDuration||.28)-actor.landing;
 // Quick compression, then a slower eased recovery: no repeated recoil bounce.
 const peak=.09+(actor.impactStrength||0)*.04;
 const recovery=clamp((landingAge-peak)/Math.max(.01,(actor.landingDuration||.28)-peak),0,1);
 const land=actor.landing>0?(landingAge<peak?Math.sin(landingAge/peak*Math.PI/2):1-recovery*recovery*(3-2*recovery)):0;
 // A clean Trailwing arrival carries much more speed than a jump.
 // Match the flared boot to the first plant. Count half cycles instead
 // of seconds so the third recovery follows the ground-speed solver.
 const stepIn=actor.layTime>0&&actor.poseMode==='glide';
 const catchStep=grounded&&actor.poseMode==='glide'&&priorGear===0&&gear===0&&speed>6&&actor.wingDetails&&!motion.reducedMotion;
 if(stepIn){
  actor.gait=0;actor.lastPlant=1;actor.moveBlend=1;
 }
 if(catchStep){
  actor.runOut=0;actor.runOutTime=0;actor.moveBlend=1;
  actor.gait=0;actor.lastPlant=1;
 }else if(!grounded||fresh||motion.reducedMotion||gear!==0){
  actor.runOut=actor.runOutTime=undefined;
 }
 const requestedAmount=grounded?clamp(speed/.8,0,1):0;
 actor.moveBlend=fresh?requestedAmount:mix(actor.moveBlend||0,requestedAmount,1-Math.exp(-dt*20));
 if(actor.moveBlend<1e-7)actor.moveBlend=0;
 const amount=grounded?actor.moveBlend:0,profile=strideProfile(speed,running,rig.profile||={});
 const advance=grounded&&speed>.03&&!catchStep&&!stepIn?profile.frequency*dt*TAU:0;
 if(advance){
  // Bring the outside boot to the beginning of stance as the hips open.
  // Continue the gait from there. No impulse or delay goes into physics.
  if(rollProgress>=.5&&rollProgress-dt/actor.rollDuration<.5){
   const lead=actor.rollSide>0?.5:0;
   const untilPlant=(.73-rollProgress)*actor.rollDuration*profile.frequency;
   actor.gait=((1+lead-untilPlant)%1)*TAU;
  }
  else actor.gait=((actor.gait||0)+advance)%TAU;
 }
 if(actor.runOutTime!==undefined){
  actor.runOutTime+=dt;
  actor.runOut+=advance/Math.PI;
  if(actor.runOutTime>=1.75)actor.runOut=actor.runOutTime=undefined;
 }
 const steps=actor.runOut??3;
 const recover=steps<3?(1-ease(2.05,3,steps))*(1-ease(.52,.88,actor.runOutTime)):0;
 const over=recover?recover*Math.exp(-steps*.48):0;
 const rockBack=over?over*Math.cos(Math.PI*(steps-.09)):0;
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
 const relief=actor.runOutTime===undefined?0:ease(.36,.83,actor.runOutTime)*(1-ease(1.04,1.75,actor.runOutTime));
 const drive=step.drive*momentum*(1-recover),brake=step.stop*momentum*(1-recover);
 const sprint=step.boost,sideBias=step.lead;
 // On a committed carve the windward hand catches the hat on the
 // inside of the turn. Keep the opposite hand free for the lantern.
 const handWind=grounded&&!actor.rollRemaining&&!motion.lanternOn&&!actor.departureWearables?.packed?
  sprint*ease(.69,.92,-turn)*(1-land)*momentum:0;
 if(step.catching&&!handWind&&!fresh)step.release=.24;
 step.catching=handWind>.08;
 step.windGrip=handWind;
 const touch=Math.max(step.touch,handWind),jet=mode==='jump'?step.jet:0;
 const roll=actor.rollRemaining>0?rollProgress:0;
 // Both palms land square. Only after they release do we thread one
 // shoulder under the pack, sweep the outside boot around, then unwind.
 const crossRoll=ease(.214,.302,roll)*(1-ease(.38,.607,roll));
 // The receiving shoulder turns under the chin while both palms
 // are still close to the ground. Let the hips follow the shoulders.
 const receive=ease(.215,.262,roll)*(1-ease(.269,.321,roll));
 const uncoil=ease(.299,.412,roll)*(1-ease(.463,.62,roll));
 const burst=ease(.45,.61,roll)*(1-ease(.62,.90,roll))*momentum;
 // Absorb the weight through bent arms instead of vaulting
 // straight up on locked elbows. Drive diagonally out of the tuck.
 const yieldArms=ease(.167,.227,roll)*(1-ease(.238,.287,roll));
 const driveOut=ease(.47,.635,roll)*(1-ease(.66,.92-.08*exit,roll));
 // Off a ledge the front knee takes the weight without a roll.
 // Keep the trailing hand out until the chest comes back up.
 const absorb=grounded&&!roll&&land&&!recover&&!stepIn&&!catchStep?
   momentum*ease(.46,.84,actor.impactStrength||0)*land:0;
 const shoulderSide=actor.rollSide||1;
 actor.rollBank=shoulderSide*(.95*crossRoll-.13*uncoil);
 actor.rollTwist=shoulderSide*(-.63*crossRoll+.15*uncoil);
 const idleOffset=-.0032;
 // Break the water with a bent knee. Keep the stance interval unchanged.
 const wade=grounded&&!tuck?ease(.04,.66,actor.wading||0):0;
 const feet=rig.feet||=[{},{}],angles=rig.angles||=[];
 // Keep a modest, upright hip height but never ask the leg solver to stretch
 // beyond its reach. That old clamp straightened the knee and slid the sole.
 const load=.5+.5*Math.cos(2*gait-TAU*profile.duty);
 let strideOffset=-.032-.025*load-profile.stride*(.012+.006*load);
 const settleFeet=roll?ease(.59,.83,roll):1;
 const adapt=grounded&&motion.ground&&settleFeet>0&&actor.root.position.lengthSq()>1;
 let descent=Infinity,rock=0;
 for(let i=0;i<2;i++){
  const foot=strideFoot(gait+i*Math.PI,profile,running,feet[i]);
  if(wade&&!foot.contact)foot.lift+=wade*(.19-.078*profile.stride)*Math.sin(Math.PI*foot.part)**2;
  foot.pitch=foot.bank=foot.height=0;
  strideOffset=Math.min(strideOffset,foot.lift+Math.sqrt(Math.max(.01,.789*.789-foot.z*foot.z))-.79-.006);
  if(adapt){
   adaptBoot(foot,rig.sides[i],actor,motion.ground,amount);
   foot.height*=settleFeet;foot.bank*=settleFeet;foot.pitch*=settleFeet;
   descent=Math.min(descent,foot.height+foot.lift*amount*.7);
   rock=Math.max(rock,foot.stone);

  }
 }
 // Let both knees flex on uneven stone. Lift the pelvis only when
 // the other leg can still reach its support.
 descent=Math.min(rock*.76,descent);
 const landingDepth=(.075+(actor.impactStrength||0)*.145)*(1-amount*.45);
 const coil=amount*(1-land)*momentum*(.068*Math.max(0,drive)+.12*brake+.05*Math.abs(turn)*sprint);
 const sink=over*(.044+.070*load)*ease(0,.15,steps);
 const settle=mode==='glide'&&velocity<0&&gear===0&&speed>6&&actor.wingDetails&&!motion.reducedMotion?
  -.072*(1-ease(.03,.37,clearance)):0;
 const targetBody=grounded?-.095*absorb-.126*driveOut*(1-.56*exit)+mix(idleOffset,strideOffset,amount)-land*landingDepth-coil-sink+descent:settle;
 actor.bodyOffset=actor.rollAnticipation?-.06*tuck:grounded||fresh?targetBody:mix(actor.bodyOffset||0,targetBody,1-Math.exp(-dt*22));
 // The wind opens the cells faster than the reel winds them in. Keep a
 // reversible travel distance so a quick redeploy resumes at the same seam.
 if(actor.canopyRig&&gear>0){
  const clear=motion.teleported||swimming||mode==='sail'||actor.rollRemaining>0;
  actor.deployment=actor.layTime?reel(actor.layTime):clear?Number(mode==='glide'):clamp((actor.deployment||0)+dt*(mode==='glide'?3.5:-2.22),0,1);
 }else if(motion.teleported||swimming||mode==='sail'||actor.rollRemaining>0){
  actor.deployment=Number(mode==='glide');
 }else{
  // Give the hinge time to swing. Reversals keep their place.
  const travel=mode==='glide'?(motion.reducedMotion?4.4:2.65):-3.25;
  actor.deployment=clamp((actor.deployment||0)+dt*travel,0,1);
 }
 for(let index=0;index<2;index++){const wing=index?actor.paraglider:actor.glider;if(!wing)continue;wing.visible=(gear===0?index===0:index===1)&&actor.deployment>.02;wing.scale.set(Math.max(.02,actor.deployment),Math.max(.08,actor.deployment),Math.max(.08,actor.deployment));}
 if(actor.motor){actor.motor.visible=gear===2&&actor.deployment>.02;const prop=actor.propeller||actor.motor.getObjectByName('Sunspindle-propeller'),spin=Number.isFinite(motion.propSpeed)?motion.propSpeed:mode==='glide'&&energy>0?45:0;if(prop)prop.rotation.z=(prop.rotation.z+dt*spin)%TAU;}
 // The folded spar retracts behind the pack before the leading edge
 // drops to shoulder height. An isotropic shrink swept through the hat.
 if(actor.wingDetails){
  const d=actor.deployment;
  // Nest the gathered sail against the bedroll while the bar is aft.
  // Clear the hat vertically before the chord opens over the pilot.
  const lift=ease(.34,.68,d);
  actor.glider.scale.set(Math.max(.028,d*ease(.15,.71,d)),.068+.932*lift,.044+.076*ease(.22,.43,d)+.88*ease(.54,.99,d));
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
 // Tuck into a dive, then let the boots swing forward as the wing
 // trades speed for lift. Use observed climb, independent of input source.
 const catchAir=flying&&!motion.reducedMotion?ease(.25,3.8,velocity):0;
 const flare=flying?Math.max(.55*catchAir,1-ease(.25,Math.max(2,-velocity*.78),clearance)):0;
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
 const spring=actor.boundAgain&&mode==='jump'?ease(.01,.19,age)*(1-ease(.32,.61,age))*(1-nearGround)*(1-jet):0;
 const freeFall=mode==='jump'&&(actor.flightFall||velocity< -12);
 // The ground arrives sooner than height / speed while accelerating.
 // Use time remaining for the flare, local release time for the recoil.
 // A walk off a ledge should also catch air before reaching terminal speed.
 const fallingFromWing=freeFall&&actor.flightFall;
 const seconds=actor.dropAge=mode==='jump'&&velocity<0?
  (actor.poseMode==='jump'&&!fresh?actor.dropAge||0:0)+dt:0;
 const down=Math.max(0,-velocity),height=Math.max(0,clearance);
 const airTime=mode==='jump'&&down?2*height/(down+Math.sqrt(down*down+(motion.lowGravity?32.4:54)*height)):0;
 const freeAir=mode==='jump'&&down&&!jet?momentum*(gear>0?1-ease(.015,.27,actor.deployment||0):1):0;
 const open=freeAir*ease(.04,.175,airTime);
 const sailAir=open*step.density*ease(3,19,down);
 const early=fallingFromWing?ease(.03,.14,seconds)*(1-ease(.11,.285,seconds)):0;
 const liftOff=open*early*step.density;
 const wind=sailAir*ease(18,24,down);
 // A rolling shoulder checks the air first. Let the trailing calf and
 // boot float up a beat later, then draw them through under the pack.
 const check=seconds*.94+sideBias*.08;
 const drift=sailAir?clamp(.8*step.side+.54*Math.sin(check*4.3-.8)+.22*Math.sin(check*7.7),-1,1):0;
 const weightShift=wind?Math.sin(check*4.3-1.5):0;
 const balance=wind*ease(.18,.44,airTime);
 const flareAir=freeAir*step.density*ease(10,21,down)*(1-ease(.205,.39,airTime))*ease(.07,.20,airTime);
 const reachDown=freeAir*ease(7,17,down)*(1-ease(.062,.177,airTime));
 const braceAir=wind*(.68+.32*ease(1,6,speed));
 const dipAir=wind*(.63+.37*weightShift);
 const checkStep=open*ease(4,10,down)*(1-ease(12,17,down));
 // A drop past the lip is different from the way down from a hop.
 // Transfer the weight off the reaching boot, open one arm first, then
 // catch up with the other as the trailing heel folds behind the pack.
 // Blend across the jump / fall boundary before air pressure takes over.
 const ledge=open&&!fallingFromWing?open*ease(.18,.36,airTime)*ease(1,7,down)
   *ease(2.1,4.8,height+down*down/(motion.lowGravity?32.4:54))*(1-ease(16,24,down)):0;
 const recoil=ledge?ease(7,19,down):0;
 // A folded wing has its own recoil. Keep the arms out as the spars
 // clear instead of returning to a rest pose between release and drag.
 const released=fallingFromWing?open*step.density*ease(.12,.3,seconds)*(1-ease(15,23,down)):0;
 const airCheck=ledge+released;
 // After the spars clear, swing the hips behind the chest. With
 // less height, the feet come through sooner.
 const pitchOver=freeAir*step.density*ease(.09,.28,airTime)*ease(6,22,down)*(fallingFromWing?Math.max(ease(.115,.34,seconds),ease(15,23,down)):1);
 // Once clear of the wing, tip into the slipstream, then catch it
 // across the opposite forearm. The hips follow the shoulders and
 // the heels follow the hips. Leave enough time to get the boots down.
 const room=balance*ease(.32,.55,seconds);
 const fold=room*(1-ease(.82,1.15,seconds));
 const sweepBack=room*ease(.71,1.09,seconds);
 const heelLag=room*ease(.75,1.2,seconds);
 const buffet=sweepBack?Math.sin((seconds-1.12)*5.7+step.side*.7):0;
 // The chest falls through the reaching arms. The boot tops trail
 // the pelvis, then swing back under it as he spots the landing.
 // Use the predicted time left rather than looping a skydiving pose.
 const plunge=pitchOver*ease(.28,.56,seconds)*ease(.21,.5,airTime);
 const trailBoot=plunge*ease(.38,.72,seconds);
 const scoop=open*step.density*ease(13,23,down)*ease(.11,.23,airTime)*(1-ease(.28,.53,airTime));
 const spot=freeAir*ease(11,22,down)*ease(.01,.105,airTime)*(1-ease(.14,.31,airTime));
 const spill=.53*plunge+.17*scoop+pitchOver*(.29+.18*drift)+.255*fold+.11*sweepBack*(1+.55*buffet);
 actor.dropPitch=spill;
 actor.dropBank=sideBias*(pitchOver*(.17+.13*weightShift)-sweepBack*(.29+.14*buffet));
 // Centre of mass travels over the hands even on a standing landing.
 // Existing world motion supplies the travel at a run. Only offset the
 // visual root, never the input frame, collision shape or camera.
 if(roll){
  const transfer=ease(.085,.43,roll);
  const rock=ease(.34,.57,roll);
  actor.rollReach=(1-exit)*(-.24+.44*transfer-.20*ease(.54,.96,roll))
    +exit*(.14*ease(.04,.135,roll)-.20*rock+.06*ease(.57,.8,roll));
 }else{
  actor.rollReach=actor.flightFall&&down>=12?-momentum*(1-ease(1,5,speed))*.24*(1-ease(.03,.43,airTime)):0;
 }
 actor.fallPose=actor.rollRemaining>0?'roll':freeFall?'fall':mode==='jump'?'jump':grounded&&land>0?'landing':mode;
 for(let index=0;index<2;index++){
  const limb=rig.sides[index],phase=(gait+index*Math.PI)%TAU;
  let hip=0,knee=0,ankle=0,shoulder=0,elbow=-.22,spread=0,hipSpread=0;
  if(grounded){
   const foot=feet[index],swing=!foot.contact,part=foot.part;
   const brace=land*(1-amount*.7)*(1-recover);
   const z=mix(amount*foot.z,index===0?.08:-.08,brace);
   // Fold the heel earlier in the return, then place the boot toe-first.
   // Keep the planted leg on its exact velocity-matched support path.
   const pull=foot.contact?0:Math.sin(Math.PI*part);
   const lift=foot.lift*amount*(1-brace);
   const footPitch=(swing?mix(.22,-.16,ease(0,1,part)):-.16*(1-ease(0,.18,part))+.22*ease(.72,1,part))*amount*(1-brace);
   const bootRise=rockSole(limb,footPitch)/(foot.pitch?Math.cos(foot.pitch):1)+(foot.height||0);
   [hip,knee]=solveLimb(-.79-actor.bodyOffset+lift+bootRise,z,.39,.40,1,angles);
   ankle=-hip-knee+footPitch+(foot.pitch||0)+pull*(.18+.66*sprint)*(1-ease(.31,.74,part))*amount*momentum;
   // The free boot has no ground constraint yet. Carry the actual
   // incoming angles into its first swing rather than snapping to a
   // mid-stride knee bend when the opposite heel hits the grass.
   if(index===1&&(steps<.51||actor.layTime>0&&actor.layTime<.15)&&swing){
    const carry=1-(actor.layTime?ease(0,.15,actor.layTime):ease(0,.48,steps));
    const weight=carry*Math.exp(-dt*12);
    hip=mix(hip,limb.leg.rotation.x,weight);
    knee=mix(knee,limb.knee.rotation.x,weight);
    ankle=mix(ankle,limb.ankle.rotation.x,weight);
   }
   // Once the toe clears the trail let it point behind the knee.
   // This anatomical limit also holds when reduced motion drops the
   // accent above. Leave heel strike and toe-off to the support solver.
   if(swing&&ankle<-.43){
    const flex=ankle+.43;
    ankle=mix(ankle,-.43+flex/(1-4*flex),ease(.024,.132,lift));
   }
   // Swing the upper arm back as the same-side foot advances. The old
   // forward bias left both hands in front of the chest during a sprint.
   const side=index?1:-1;
   // Wind the arms before each plant. The forward fist crosses up
   // towards the strap. The returning elbow opens past the pack.
   const reach=Math.cos(phase+.94);
   const outside=Math.max(0,-side*turn)*amount;
   const cut=ease(.68,.99,outside)*sprint;
   const pump=amount*(.61+.45*sprint);
   shoulder=pump*reach+amount*(.14+.06*sprint)-.035+.19*drive-.32*brake;
   elbow=-.25-amount*(.38+.57*sprint-.39*reach);
   shoulder=mix(shoulder,.61,cut*.84);
   elbow=mix(elbow,-.32,cut);
   const check=brake*momentum*sideBias*side;
   shoulder+=.83*check;
   shoulder=mix(shoulder,-.5-(actor.impactStrength||0)*.4,land);
   elbow=mix(elbow,-.7-(actor.impactStrength||0)*.5,land);
   spread=.058+amount*(.063+.098*Math.max(0,reach))+.30*brake+.78*cut+land*(.15+(actor.impactStrength||0)*.25);
   // Elbow leads the return. Fold across the strap on the way up,
   // then release past the hip, with room for the pack and lantern.
   const pumpBeat=sprint*amount*momentum*(1-land)*(1-wade)*(1-cut)*(1-recover)*(1-touch);
   const gather=ease(-.5,.93,-reach)*pumpBeat;
   spread-=.235*gather;
   elbow+=.33*pumpBeat-.57*gather;
   shoulder+=.13*gather+.085*pumpBeat*Math.sin(phase+.94);
   if(wade){
    const balance=wade*(.32+.68*amount);
    spread+=balance*(.59+.12*reach);
    shoulder=mix(shoulder,-.15+.44*reach,.61*balance);
    elbow-=.28*balance;
   }
   // Push off the outside leg after the roll. Let one hand skim low
   // and the other sweep clear of the ground before the first stride.
   if(burst){
    shoulder+=side*shoulderSide*.97*burst;
    spread+=burst*(side===shoulderSide?.75:.16);
    elbow=mix(elbow,-.35,burst);
   }
   if(recover&&!(index===1&&motion.lanternOn)){
    // Cast the trailing hand wide, catch the other shoulder, then
    // pull both elbows in. Leave a lantern or a brim grip in control.
    const balance=side*rockBack;
    shoulder=mix(shoulder,.11+.68*side*Math.cos(gait+.44),.68*recover);
    spread+=.48*over+.59*Math.max(0,balance);
    elbow=mix(elbow,-.37-.19*side*Math.sin(gait),.74*recover);
   }
   // Lean the elbow inward a little further as the head banks into a gust.
   if(index===0&&touch>0){
    const [up,fold]=solveLimb(.265,.236,.32+.008*handWind,.32-.008*handWind,-1,angles);
    shoulder=mix(shoulder,up,touch);
    elbow=mix(elbow,fold,touch);
    spread=mix(spread,-.141-.042*handWind,touch);
   }
   if(!motion.lanternOn&&land>0&&!roll){
    const lead=(index===0?1:-1)*sideBias;
    shoulder+=land*lead*.48*momentum;
    spread+=land*(lead>0?.11:.045)*momentum;
    spread+=absorb*(lead>0?.81:.25);
    shoulder+=absorb*(lead>0?.34:-.39);
    elbow=mix(elbow,lead>0?-.31:-.65,absorb);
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
   if(hang&&velocity<0&&!motion.reducedMotion&&speed>6&&actor.wingDetails){
    // Pre-position the heel before the runner takes the load. Flex
    // the rear knee into the recovery arc, avoiding a two-foot stop.
    const plant=1-ease(.03,.87,clearance);
    hip=mix(hip,index===0?-.60:-.38,plant);
    knee=mix(knee,index===0?.46:1.02,plant);
    ankle=mix(ankle,index===0?-.04:-.49,plant);
    if(index===1){
     const fold=1-ease(.05,.31,clearance);
     hip-=.10*fold;
     knee+=1.28*fold;
     ankle-=.61*fold;
    }
    hipSpread*=1-plant;
   }
   if(hang){
    // Invert the chest pitch before solving the two-link chain. The
    // wrist sits slightly above the bar so the knuckles wrap over it.
    const c=Math.cos(glidePitch),s=Math.sin(glidePitch);
    const dy=1.081-(rig.chest?1.02:0),z=.523;
    [shoulder,elbow]=solveLimb(c*dy+s*z-limb.arm.position.y,-s*dy+c*z,.32,.32,-1,angles);
   }else if(actor.canopyRig){
    const powered=gear===2,brake=clamp(side*bank,0,1);
    const pull=actor.brakePull||0;
    const drop=.21*brake*(1-.64*pull)+.135*flare+pull*(.19+.055*flare);
    if(pull){
     const step=pull*(1-ease(.01,1.7,clearance));
     hip=mix(hip,index===0?-.48:-.31,step);
     knee=mix(knee,index===0?.46:.91,step);
     ankle=mix(ankle,index===0?-.035:-.43,step);
     hipSpread*=1-step;
    }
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
   const side=(index?1:-1)*sideBias;
   const lead=side<0;
   const lag=balance?Math.sin(check*4.3-2.18):0;
   // Lift at the elbows, give at the wrists. Offset both legs in
   // depth without swapping their lead or pedalling against the air.
   hip=(lead?-.32:.10)+liftOff*(lead?-.61:.12)+sailAir*(lead?-.10:.05)-spill*(lead?1.48:.43)
      +balance*(lead?-.31+.24*weightShift:.22+.15*weightShift);
   knee=(lead?.58:.82)+liftOff*(lead?.32:.55)+sailAir*.09+.14*pitchOver
      +balance*(lead?.31+.19*lag:.24+.26*lag);
   hipSpread=.05+sailAir*(.12-.04*side)+balance*(.13+.075*side*drift);
   ankle=-.14+.35*liftOff+.22*sailAir+balance*(.21*lag+.16*side);
   shoulder=.19-.09*side+.37*liftOff+sailAir*(.07-.17*side-.20*drift)
      -wind*(.30-.45*side+.26*weightShift);
   elbow=-.87+.09*side-.27*liftOff+wind*(.46-.13*side*drift);
   spread=.287+.012*side+.64*liftOff+wind*(1.05+side*(.23+.35*drift));
   if(down>18)spread+=sailAir*(1-ease(18,24,down))*ease(18,21,down)*(.77-.24*side);
   // Let one elbow yield while the other reaches out into the
   // turn. No alternating stride. Keep the forward knee tucked until
   // the trailing foot has risen, then let that boot fall through.
   if(room){
    shoulder+=side*(.33*fold-.64*sweepBack);
    elbow-=(lead?.43*fold:.58*sweepBack)+.13*sweepBack*buffet;
    spread+=side*(.49*sweepBack-.2*fold)-.12*fold;
    hip+=lead?.26*fold+.35*heelLag:-.17*fold-.37*heelLag;
    hipSpread+=side*(.1*fold-.14*heelLag);
    knee+=lead?-.26*fold+.16*heelLag:.26*fold-.47*heelLag;
    ankle+=side*(.26*fold-.35*heelLag);
   }
   if(plunge){
    // The pack rolls after the leading elbow. Both feet stream
    // behind him, with one knee loose, before the soles come down.
    hip=mix(hip,lead?-.87+.25*buffet:-.19-.14*buffet,plunge);
    knee=mix(knee,lead?.78+.38*buffet:1.14-.34*lag,trailBoot);
    hipSpread+=plunge*(lead?.10:.18);
    ankle=mix(ankle,.39+.18*side*lag,trailBoot);
    shoulder=mix(shoulder,lead?-1.47+.54*lag:.62-.35*lag,.83*plunge);
    elbow=mix(elbow,lead?-.58-.37*buffet:-.78+.44*lag,.79*plunge);
    spread=mix(spread,1.19+side*.33*weightShift,.78*plunge);
    hip-=scoop*(lead?.87:.47);
    knee+=scoop*(lead?.33:.18);
    ankle-=.4*scoop;
   }
   const bankOut=-(actor.coastBank||0)*Math.sign(limb.arm.position.x)*open;
   spread+=.7*Math.max(bankOut,0);
   hip+=.38*bankOut;knee-=.31*bankOut;
   // Catch the air once, then bring the soles level and the hands
   // forward. Keep the leading heel lower until the other catches up.
   spread=mix(spread,1.54-.21*side,flareAir);
   shoulder-=.67*flareAir;
   elbow+=.37*flareAir;
   // Sweep the elbows back, then down and forward for the landing.
   shoulder+=scoop*(lead?.85:1.28)-.29*spot;
   elbow-=.35*scoop;
   const gather=Math.max(nearGround,reachDown);
   hip=mix(hip,lead?-.53:-.16,gather);
   knee=mix(knee,lead?.61:.65,gather);
   ankle=mix(ankle,lead?-.06:-.39,gather);
   hipSpread=mix(hipSpread,.1,gather);
   spread=mix(spread,.32+.09*side,gather);
   shoulder=mix(shoulder,-.86+.22*side,gather);
   elbow=mix(elbow,-.72,gather);
   hip-=spot*(lead?.38:.11);
   knee+=spot*(lead?.29:.08);
  }else{
   // Vault from the actual stride. The folded toe follows a beat
   // behind the leading knee and the empty arm opens like a wing.
   const launch=motion.lowGravity?age*.838:age;
   const float=ease(.005,.175,launch)*(1-ease(.33,.625,launch))*(1-nearGround);
   const flight=ease(.01,.13,launch)*(1-ease(.39,.63,launch))*(1-nearGround);
   const lead=(index===0?1:-1)*sideBias;
   const stride=clamp(speed/5,0,1);
   const split=.57+.43*stride;
   const reach=lead>0;
   // Over the crest the lead boot reaches out, the other folds
   // underneath. Counter-rotate into a wide catch on the way down.
   const crest=ease(.13,.36,launch)*(1-ease(.40,.60,launch))*(1-nearGround);
   const fan=(.29+.71*stride)*ease(.22,.42,launch)*(1-ease(.45,.68,launch))*momentum;
   hip=-.06-.055*falling+float*(reach?-1.58*split-.25:.48*split-.24)-crest*(reach?.045:.65);
   knee=.22+.11*falling+float*(reach?1.38:1.69)-crest*(reach?.62:.18);
   ankle=mix(-hip-knee,reach?.22:-.69,flight);
   shoulder=.24-.38*falling+flight*(reach?.86*split:-.33-.94*stride)-fan*(reach?.96:-.47);
   elbow=-.51-flight*(reach?.02:.32+.33*stride)+fan*(reach?.19:.73)-.18*nearGround;
   spread=.093+flight*(reach?.54:.25)*split+fan*(reach?.76:.64)+.11*falling;
   hipSpread=flight*(reach?.13:.105)+fan*(reach?.115:.18);
   if(checkStep){
    // On a short step into space the outside hand checks the drop
    // while the forward boot tests for ground.
    hip+=checkStep*(reach?-.57:.16);
    knee+=checkStep*(reach?.42:.67);
    ankle+=checkStep*(reach?.05:.31);
    spread+=checkStep*(reach?.65:.39);
    shoulder+=checkStep*(reach?.28:-.34);
    elbow-=.22*checkStep;
   }
   if(spring){
    // Gather both heels to one side before reaching down to land.
    hip-=spring*(reach?.05:.92);
    knee+=spring*(reach?.66:.37);
    hipSpread+=spring*(reach?.24:-.23);
    shoulder+=spring*(reach?-.27:.38);
    spread+=spring*(reach?-.23:.59);
   }
  }
  if(airCheck){
   const front=(index?1:-1)*sideBias<0;
   const sweep=ledge?recoil:ease(.22,.65,seconds);
   const drag=step.density*sweep;
   // Planting side stays long while the other hip and knee fold.
   // No alternating stride in the air.
   hip=mix(hip,front?-.53-.43*sweep:.17-.16*sweep,airCheck);
   knee=mix(knee,front?.36+.54*sweep:.82+.56*sweep,airCheck);
   hipSpread=mix(hipSpread,front?.12+.16*sweep:.23+.09*sweep,airCheck);
   ankle=mix(ankle,front?.33-.43*sweep:.43-.24*sweep,airCheck);
   shoulder=mix(shoulder,front?.58-.95*sweep:-.85+1.26*sweep,airCheck);
   elbow=mix(elbow,front?-.61+.19*sweep:-.95+.56*sweep,airCheck);
   spread=mix(spread,front?1.22+.16*drag:.58+1.02*drag,airCheck);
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
   const lead=side*shoulderSide<0;
   if(roll&&compression<1){
    hip=lead?-.56:-.19;knee=lead?.73:.8;ankle=lead?-.14:-.44;
   }
   hip=mix(hip,-1.76+.31*rise+.065*side*rise,loadLegs);
   knee=mix(knee,2.38-.24*rise-.08*side*rise,loadLegs);
   ankle=mix(ankle,-.62,loadLegs);
   const sweep=ease(.29,.515,rollProgress);
   // Plant both hands together before one shoulder takes the load.
   shoulder=mix(shoulder,-1.83-.41*reachOut+1.29*sweep+.09*side*rise,tuck*(.47+.53*compression));
   elbow=mix(elbow,-1.64+1.04*reachOut+1.13*sweep,tuck);
   spread=mix(spread,.29+.20*sweep,tuck);
   const outside=side*shoulderSide;
   // Send one heel out along the ground before drawing the other
   // under the seat. The front knee opens before the torso rises.
   const heel=ease(.35,.47,roll)*(1-ease(.49,.74,roll));
   hip+=outside*(.20*crossRoll+.68*uncoil)+.58*uncoil-.10*heel;
   // Reach with the outside boot as the pack rocks over. Keep the
   // toe low until the other knee has come forward.
   if(outside>0)hip+=.42*ease(.344,.433,roll)*(1-ease(.444,.533,roll));
   knee-=heel*(outside>0?.05:.21);
   // Keep the leading foot underneath the shoulder and the other
   // knee bent, even when no running stride follows the roll.
   const plant=ease(.47,.611,roll)*(1-ease(.66,.91-.13*exit,roll));
   hip-=plant*(outside>0?-.36:.28);
   knee+=plant*(outside>0?.08:-.19);
   ankle+=plant*(outside>0?-.41:.40);
   // Unfold the receiving leg early enough to meet the ground before
   // the pack leaves it. The other heel stays folded under the hips.
   knee=clamp(knee-.16*uncoil*(1+outside)-.11*crossRoll*(1+outside),.13,2.52);
   ankle+=uncoil*(.19+.14*outside);
   shoulder+=outside*(.29*crossRoll+.64*uncoil);
   elbow+=.21*uncoil;
   spread+=.07*crossRoll+.12*uncoil;
   hipSpread=.21*crossRoll+.19*uncoil;
   shoulder+=driveOut*(outside>0?.54:-.27);
   spread+=driveOut*(outside>0?.58:.055);
   elbow-=driveOut*(outside>0?.17:.44);
  }
  // Blend the arms across mode boundaries; feet use the solved contacts without rotational lag.
  const response=fresh?1:1-Math.exp(-dt*(grounded&&!roll?31:22));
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
  const driveHand=grounded&&!roll&&limb.knuckle&&!(index===1&&motion.lanternOn)?
    amount*sprint*(1-land)*(1-wade)*(1-touch)*momentum:0;
  const flick=driveHand*Math.cos(phase+.3);
  const handTurn=flying&&actor.canopyRig&&!hang?-Math.sign(limb.arm.position.x)*.45:hang?-Math.sign(limb.arm.position.x)*1.55:relaxedHand?-Math.sign(limb.arm.position.x)*(limb.knuckle ? .17 : 1.15)*(grounded?land:1):scull+(index?1:-1)*.095*flick;
  if(hang&&actor.wingDetails){
   const grip=ease(.72,.98,actor.deployment);
   limb.arm.rotation.x=mix(limb.arm.rotation.x,shoulder,grip);
   limb.arm.rotation.z*=1-grip;
   limb.elbow.rotation.x=mix(limb.elbow.rotation.x,elbow,grip);
  }
  const cup=scull?-Math.sign(limb.arm.position.x)*strokePower*(.15-.15*Math.sin(swimPhase+index*Math.PI)):0;
  const flex=index===0&&touch>0?-.62*touch:relaxedHand?.10-balance*(.23+.10*(index?1:-1)*weightShift):grounded?Math.sin(phase-.6)*amount*.07-.16*flick:0;
  const tilt=grounded&&!motion.lanternOn?Math.sin(phase-1)*amount*.035
    -(roll?0:Math.sign(limb.arm.position.x)*Math.max(0,Math.abs(limb.arm.rotation.z)-.23)*.88):cup;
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
 // Let the lids lead the brace and soften after touchdown. Apply to the
 // open portion of the blink so the timing and full closure stay intact.
 if(rig.eyes?.morphTargetDictionary?.close===1){
  const gust=Number.isFinite(motion.wind)?clamp(motion.wind,0,1):0;
  const air=flying?ease(4,18,speed)*(.095+.12*gust+.045*Math.abs(bank))
   :mode==='jump'?.17*ease(4,16,-velocity)
   :grounded?sprint*(.045+.052*gust)+.05*handWind
   :mode==='sail'?.14*ease(3,13,speed)*gust:0;
  const brace=Math.max(.34*tuck,land*(.18+.34*(actor.impactStrength||0)));
  const narrow=Math.max(air,brace);
  const prior=actor.squint||0;
  const weight=actor.squint=motion.reducedMotion?0:fresh?narrow:
   mix(prior,narrow,1-Math.exp(-dt*(narrow>prior?26:10)));
  const eyes=rig.eyes.morphTargetInfluences;
  eyes[1]+=(1-eyes[1])*weight;
  // The inner brow rises with curiosity at rest but settles against wind.
  if(rig.face?.morphTargetDictionary?.crosswind===3){
   const face=rig.face.morphTargetInfluences;
   face[1]-=Math.min(.68,weight*2.8);
   if(rig.face.morphTargetDictionary.breath===5){
    // A quick intake on leaving the ground, a broad grin in free air,
    // and a shorter exhale after landing. No breathing underwater.
    const joy=flying?.24+.38*ease(.12,.85,Math.abs(bank))+.14*Math.sin(beat*2.32):
     mode==='jump'?.68*ease(0,.16,age)*(1-ease(.26,.6,age)):0;
    const pant=grounded?sprint*(.29+.18*Math.sin(beat*6.7))+.34*land:0;
    const breath=swimming?0:Math.max(joy,pant)*(1-tuck);
    actor.breath=motion.reducedMotion||swimming?0:fresh?breath:
     mix(actor.breath||0,breath,1-Math.exp(-dt*15));
    face[5]=actor.breath;
   }
  }
 }
 if(relief&&rig.face?.morphTargetDictionary?.smile===2){
  const face=rig.face.morphTargetInfluences;
  face[2]=mix(face[2],.94,relief);
 }
 if(rig.chest){
  const active=grounded*(1-tuck),response=fresh?1:1-Math.exp(-dt*12);
  const airLean=mode==='jump'?(freeFall?mix(.14,.24,nearGround):mix(.21,.025,push)+.12*nearGround)*(1-tuck):0;
  const vault=mode==='jump'&&!freeFall?(1-nearGround)*ease(.015,.18,age)*(1-ease(.42,.65,age))*sideBias*momentum*(1-jet):0;
  const strideTurn=active*amount*(1-land)*(1-.73*recover)*life*(1-.76*handWind);
  const press=active*(1-.52*wade)*(amount*(.083+.29*sprint+(.034+.051*sprint)*(load-.5))+land*.16+.29*drive-.24*brake);
  const flourish=sideBias*(.23*absorb+.13*fold-.37*sweepBack)+shoulderSide*(.28*crossRoll-.26*uncoil+.15*burst+.29*driveOut)+.31*rockBack+sideBias*(.20*sailAir-.33*dipAir+.29*liftOff)+.22*drift*wind+sideBias*balance*(.23*weightShift+.12)+.21*sideBias*checkStep+sideBias*(ledge*(.26-.56*recoil)+released*.22);
  rig.chest.rotation.x=hang?glidePitch:mix(rig.chest.rotation.x,press+.35*over+.047*relief*Math.sin(11*(actor.runOutTime||0))+airLean+.084*sailAir+.21*braceAir+balance*(.055-.12*weightShift)+.14*reachDown-.34*liftOff-.25*plunge-.21*scoop+.22*spot+.14*checkStep+ledge*(-.21+.31*recoil)+jet*.26+tuck*(.52+.66*(1-reachOut)-.60*rise)+.13*crossRoll+.42*burst-.21*driveOut+.31*absorb,response);
  rig.chest.rotation.y=mix(rig.chest.rotation.y,(surface?.275*strokePower*Math.sin(swimPhase-.18)*life:swimming?.12*Math.cos(swimPhase)*life:0)-strideTurn*Math.cos(gait+1.21)*(.26+.29*sprint)+scan*.09+turn*.20+flourish-(.21+.42*ease(.4,5,speed))*vault*(1-ease(.28,.56,age)*1.61),response);
  rig.chest.rotation.z=mix(rig.chest.rotation.z,strideTurn*Math.cos(gait-.25)*(.078+.07*sprint)-turn*(.16+sprint*.26)+idle*.024*Math.sin(beat*1.09)-(.29+.46*spring)*vault+flourish*.74,response);
  if(roll){
   // Brace with the elbows still soft. Only fold the forearms in once
   // the glove pads have released. This transfers weight to the shoulder.
   const fold=ease(.126,.21,roll)*(1-ease(.28,.42,roll));
   rig.chest.rotation.x=mix(rig.chest.rotation.x,.57+.42*ease(.252,.34,roll),fold);
   rig.chest.rotation.x-=.25*yieldArms;
   const give=ease(.218,shoulderSide<0?.316:.295,roll)*(1-ease(.27,.425,roll));
   rig.chest.rotation.x=mix(rig.chest.rotation.x,(shoulderSide<0?.16:.235),receive);
   rig.chest.rotation.z=mix(rig.chest.rotation.z,shoulderSide*(shoulderSide<0?.53:.38),receive);
   rig.chest.rotation.y=mix(rig.chest.rotation.y,shoulderSide*.28,receive);
   const rock=ease(.294,.356,roll)*(1-ease(.356,.445,roll));
   rig.chest.rotation.y=mix(rig.chest.rotation.y,shoulderSide*.59,rock);
   const cushion=ease(.21,.24,roll)*(1-ease(.245,.295,roll));
   for(const l of rig.sides){
    l.arm.rotation.x=mix(l.arm.rotation.x,-1.62-.038*cushion,yieldArms);
    l.elbow.rotation.x=mix(l.elbow.rotation.x,-1.408-.042*cushion,yieldArms);
    l.elbow.rotation.x=mix(l.elbow.rotation.x,-1.956,give);
    l.arm.rotation.x=mix(l.arm.rotation.x,-1.82,give);
    if(l.arm.position.x*shoulderSide>0){
     const slip=ease(.239,.307,roll)*(1-ease(.297,.38,roll));
     l.arm.rotation.z=mix(l.arm.rotation.z,.26*shoulderSide,slip);
     l.elbow.rotation.x=mix(l.elbow.rotation.x,-2.37,slip);
     l.arm.rotation.x=mix(l.arm.rotation.x,-1.64,slip);
    }
   }
  }
  rig.chest.scale.y=1+(grounded?Math.sin(t*1.65)*.0025*(1-amount)*life:0);
 }
 if(rig.head){rig.head.rotation.z=Math.sin(t*.9)*.012*life+turn*.075*(1-handWind)+.105*crossRoll*shoulderSide-.12*sideBias*balance;const neck=surface?-.96+.047*strokePower*Math.cos(2*swimPhase)*life:swimming?-.69-step.dip*.27-.06*Math.sin(swimPhase)*life:mode==='glide'?(gear===0?-glidePitch-.055:.12):0;
  // Tuck the chin while the palms support the roll, before the shoulder takes over.
  // The off-side shoulder needs a deeper tuck to clear the brim.
  const chin=.55+.29*yieldArms+(shoulderSide<0?.57:.45)*ease(.015,.136,roll)*(1-ease(.32,.47,roll));
  rig.head.rotation.x=mix(rig.head.rotation.x,mix(neck+.24*sailAir-.23*braceAir-.17*balance-.52*spill+.18*plunge+.15*sweepBack+.24*reachDown+.27*liftOff-.09*flareAir+.21*checkStep+ledge*(.33-.47*recoil)+land*.20-amount*(.05+.13*sprint)+.11*brake-.08*drive+.095*burst+.125*touch+.18*handWind,chin,tuck),fresh?1:1-Math.exp(-dt*17));rig.head.rotation.y=mix(rig.head.rotation.y,(rig.chest?-rig.chest.rotation.y*.65*(1-handWind):0)+Math.sin(beat*.31)*.018*(1-amount)*life+scan*.26+turn*.31*(1-handWind)+bank*.37-.15*touch+.16*sideBias*(liftOff-balance*weightShift)+.26*sideBias*(fold-sweepBack)+.37*shoulderSide*ease(.184,.24,roll)*(1-ease(.27,.37,roll)),fresh?1:1-Math.exp(-dt*28));}
 if(mode==='sail')poseSailRider(actor,t,speed,dt,motion);else actor.sailPose=null;
 if(rig.head&&shoulderSide<0&&receive)rig.head.rotation.z+=.23*receive;
 rig.wrap?.(rig.head.rotation.x);
 // The lamp rides in the pack while the hands take the landing.
 followThrough(actor,beat,mode,dt,land,tuck,motion.reducedMotion,fresh);
 if(bracing)braceHands(actor,rollProgress,dt);
 poseGrips(actor,mode,gear,dt,motion.lanternOn&&!actor.rollRemaining,fresh,land,momentum);
 if(actor.bridles)attachTrailwing(actor);
 if(actor.canopyRig)holdBrakes(actor);
 actor.poseMode=mode;return actor.bodyOffset;
}

// One edge per half-cycle. Read the same clock as the legs, even when a
// long render frame misses the instant of touchdown.
export function bootPlant(actor,speed,time,skip=false){
 const phase=actor.gait||0,side=phase<Math.PI?0:1,previous=actor.lastPlant;
 const old=actor.plantTime;
 // A 120 Hz display can cross the edge between fixed simulation ticks.
 // Defer it to the next tick. Never repeat it while paused.
 if(!skip&&time===old)return -1;
 actor.plantTime=time;actor.lastPlant=side;
 if(skip||speed<.65||actor.rollRemaining>0||actor.rollAnticipation>0||
    (actor.poseMode!=='walk'&&actor.poseMode!=='run')||
    !(time>old&&time-old<.55)||previous===side)return -1;
 return side;
}
