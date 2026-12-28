import * as THREE from '../../vendor/three.module.min.js';
import {SPECIES,wildlifePosition,nearbyScenery} from './wildlife.mjs';
import {WORLD_RADIUS,WATER_LEVEL} from '../world/world-data.mjs';

export function articulation(root){
 const joints=[];
 root.traverse(o=>{
  if(o.isMesh)return;
  if(o.name==='fox-spine')joints.spine=o;
  if(o.name==='stag-throat')joints.neck=o;
  const kind=o.name.match(/leg|arm|wing|tail|head|flipper|ear/i)?.[0]?.toLowerCase();
  if(!kind)return;
  const name=o.name.toLowerCase();
  const knee=kind==='leg'&&o.children.find(c=>c.name==='stag-knee');
  joints.push({node:o,knee,hoof:knee?.children?.[0],name,kind,rest:o.rotation.clone(),origin:o.position.clone(),
   side:/(?:^|[-_.])l(?:[-_.]|$)|ear--1/.test(name)?-1:1,back:name.includes('back')});
 });
 return joints;
}

const target=new THREE.Vector3(),normal=new THREE.Vector3(),slope=new THREE.Vector3();
const delta=new THREE.Vector3(),right=new THREE.Vector3(),heading=new THREE.Vector3();
const facing=new THREE.Quaternion(),basis=new THREE.Matrix4(),direction=[];
const sole=new THREE.Vector3(),radial=[],axisY=new THREE.Vector3();
// Height residual relative to the animal's tangent plane, in model metres.
function support(actor,ground,x,z,project=false){
 const root=actor.root,scale=root.scale.x;
 sole.set(x,0,z).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position);
 const r=sole.length();
 sole.multiplyScalar(1/r);
 // A support point sampled on the radial ray must be projected onto
 // the foot normal when shifting a paw along the slope normal.
 const height=(ground.radiusAt(sole.toArray(radial))-r)/scale;
 return project?height*sole.dot(axisY):height/Math.max(.6,sole.dot(axisY));
}
// Oak skirts flare past the trunk collider. A resting stag stands
// broadside beside a buttress, bringing its inside feet under its hips.
// Stay on the chosen flank as the animal turns to watch a visitor.
const bark=new THREE.Vector3(),tangent=new THREE.Vector3(),toward=new THREE.Vector3();
function besideTree(a,state,speed,reset){
 if(!a.world)return;
 if(!a.treeProbe)a.treeProbe=new THREE.Vector3();
 if(reset||a.treeProbe.distanceToSquared(a.display)>.0225){
  a.treeProbe.copy(a.display);
  let closest=.85,near=null;
  for(const o of nearbyScenery(a.world,state.position)){
   if(o.kind!=='tree')continue;
   const gap=bark.fromArray(o.position).distanceTo(a.display)-o.radius;
   if(gap<closest){closest=gap;near=o;}
  }
  if(reset||near!==a.tree)a.flank=0;
  a.tree=near;
 }
 a.tuck=0;a.look=0;
 if(!a.tree)return;
 bark.fromArray(a.tree.normal).projectOnPlane(normal).projectOnPlane(slope);
 const gap=bark.length()*WORLD_RADIUS-a.tree.radius;
 const weight=Math.max(0,Math.min(1,(.72-gap)/.24)) * Math.max(0,1-speed/1.1);
 if(!weight){a.flank=0;return;}
 tangent.crossVectors(slope,bark).normalize();
 if(!a.flank)a.flank=tangent.dot(heading)<0?-1:1;
 tangent.multiplyScalar(a.flank);
 const yaw=Math.atan2(toward.crossVectors(tangent,heading).dot(slope),tangent.dot(heading));
 a.look=Math.max(-.48,Math.min(.48,yaw))*weight;
 heading.copy(tangent).applyAxisAngle(slope,yaw*(1-weight));
 // Inside feet clear the curling edge of the new root plate. Keep
 // the outside pair in place and release the tuck as the stag moves.
 a.tuck=weight*Math.min(.215,Math.max(0,(.55-gap)*1.10));
}
// Some original animal homes share ground with a trunk or an outcrop.
// Keep the network anchor and interpolation chord exactly where they are.
// The body braces sideways at the edge, then straightens as it steps away.
const across=new THREE.Vector3(),footing=new THREE.Vector3(),post=new THREE.Vector3();
function shelter(a,state,ground,reset){
 if(!a.world?.scenery||!ground||a.afloat)return;
 const turtle=a.descriptor.kind==='turtle';
 if(!a.probe)a.probe=new THREE.Vector3();
 if(reset||a.probe.distanceToSquared(a.display)>.0225){
  a.probe.copy(a.display);
  let gap=1.32,near;
  for(const item of nearbyScenery(a.world,state.position)){
   if(item.kind!==(turtle?'palm':'rock'))continue;
   const d=post.fromArray(item.position).distanceTo(a.display)-item.radius;
   if(d<gap){gap=d;near=item}
  }
  if(reset||a.shelter!==near)a.turnSide=0;
  a.shelter=near;
 }
 const obstacle=a.shelter;
 if(!obstacle)return;
 post.fromArray(obstacle.normal);
 across.copy(normal).projectOnPlane(post);
 const distance=across.length()*a.display.length();
 const clearance=obstacle.radius*(turtle?1.5:.86)+(turtle?.7:.36);
 const blend=1-THREE.MathUtils.smoothstep(distance,clearance,clearance+.44);
 if(blend<=0){a.turnSide=0;return}
 if(distance<.0001)across.crossVectors(slope,heading);
 across.projectOnPlane(slope).normalize();
 tangent.crossVectors(slope,across).normalize();
 if(!a.turnSide)a.turnSide=tangent.dot(heading)<0?-1:1;
 tangent.multiplyScalar(a.turnSide);
 const yaw=Math.atan2(toward.crossVectors(tangent,heading).dot(slope),tangent.dot(heading));
 heading.copy(tangent).applyAxisAngle(slope,yaw*(1-blend));
 if(distance<clearance){
  footing.copy(a.display).addScaledVector(across,clearance-distance).normalize();
  const hit=ground.sample(footing.toArray(radial));
  a.root.position.fromArray(hit.position);
  slope.fromArray(hit.normal).lerp(footing,.015).normalize();
  heading.projectOnPlane(slope).normalize();
 }
}
function placeHoof(a,j,stride,amount,dash,ground){
 const {knee,hoof,node,origin,side,back}=j;
 // A planted hoof retreats at the rate the body advances. Between
 // contacts, flex the joint and return the hoof on a shallow arc.
 const phase=(a.gait/(Math.PI*2)+(side<0?.5:0)+(back?.23+.24*dash:0))%1;
 const stance=.52-.11*dash,step=stride*stance;
 const swing=Math.max(0,(phase-stance)/(1-stance));
 const lift=Math.sin(swing*Math.PI)**2;
 const z=.026+step*amount*(swing>0?(3-2*swing)*swing*swing-.5:.5-phase/stance);
 const lean=a.tuck&&origin.x*a.flank<0?a.flank*a.tuck:0;
 const x=origin.x+Math.sin(lean)*(origin.y-.09);
 const floor=ground?Math.max(-.14,Math.min(.14,support(a,ground,x,origin.z+z+.028))):0;
 const down=(origin.y-.09-floor-lift*amount*(.128+.11*dash))/Math.cos(lean);
 const u=Math.hypot(knee.position.y,knee.position.z),v=Math.hypot(hoof.position.y,hoof.position.z);
 const y=Math.min(down,Math.sqrt((u+v)**2-z*z-.0001));
 node.position.y+=y-down;
 const bend=(back?-1:1)*Math.acos(Math.max(-1,Math.min(1,(y*y+z*z-u*u-v*v)/(2*u*v))));
 const angle=-Math.atan2(z,y)-Math.atan2(v*Math.sin(bend),u+v*Math.cos(bend));
 node.rotation.z+=lean;
 node.rotation.x=angle+Math.atan2(knee.position.z,-knee.position.y);
 knee.rotation.x=angle+bend+Math.atan2(hoof.position.z,-hoof.position.y)-node.rotation.x;
 hoof.rotation.x=-node.rotation.x-knee.rotation.x+lift*amount*.48;
}
// Arc the foot over the toe and heel, then measure contact at its lowest
// support point. These are the painted sole dimensions in joint space.
// Avoid a radial query for distant animals and turtles already swimming.
function settleFoot(actor,j,ground,raise){
 const {node,side,back}=j,k=actor.descriptor.kind;
 const seal=k==='turtle',bird=k==='penguin',fox=k==='fox';
 const extent=seal?.075:bird?.127:fox?.067:back?.119:.066;
 const toe=(seal?.086:bird?.069:fox?.026:back?.056:.038)+Math.sign(node.rotation.x)*extent;
 sole.set(seal?side*.181:0,-j.origin.y,toe).applyQuaternion(node.quaternion).add(node.position);
 const y=sole.y; // support reuses the probe vector in world space.
 const floor=ground?Math.max(-.105,Math.min(.105,support(actor,ground,sole.x,sole.z,true))):0;
 node.position.y+=floor+raise-y;
}
const hillUp=new THREE.Vector3(),pawUp=new THREE.Vector3(0,1,0);
const torsoTurn=new THREE.Quaternion(),localFrame=new THREE.Quaternion();
function braceOnBank(actor,amount,ground){
 const {root,joints}=actor,spine=joints.spine;
 hillUp.copy(root.position).normalize().applyQuaternion(localFrame.copy(root.quaternion).invert());
 const weight=ground?THREE.MathUtils.smoothstep(1-hillUp.y,.024,.49):0;
 spine.position.set(0,0,0);
 spine.quaternion.identity();
 if(!weight)return 0;
 // Share the lean between shoulders and neck. The uphill legs flex,
 // while the downhill pair extend. Keep the pad flat and below the hip.
 torsoTurn.setFromUnitVectors(pawUp,hillUp);
 spine.quaternion.slerp(torsoTurn,.51*weight);
 // Rotate about the shoulder line without changing the rest pose.
 spine.position.set(0,-.6,0).applyQuaternion(spine.quaternion);
 spine.position.y+=.6-weight*(.074+.026*amount);
 return weight;
}
function seatFoxLeg(actor,joint,amount,ground,lift){
 const {node,origin,side}=joint,spine=actor.joints.spine;
 // Move each shoulder socket with the spine. Toe placement is still in
 // ground coordinates on both rigs.
 node.position.set(origin.x,.6,origin.z).applyQuaternion(spine.quaternion).add(spine.position);
 node.rotation.z+=side*.13*amount;
 // The sole is an ellipse. Find its downhill rim in foot coordinates
 // instead of using a toe/heel switch that misses the side pads.
 const c=Math.cos(node.rotation.x);
 sole.copy(pawUp).applyQuaternion(localFrame.copy(node.quaternion).invert());
 const ax=.05*sole.x,az=.067*sole.z;
 const len=Math.hypot(ax,az)||1;
 const x=-.05*ax/len,toe=.026-.067*az/len;
 // Solve the leg's length along its local axis to the support plane.
 const reach=node.position.y+Math.sin(node.rotation.x)*toe;
 node.scale.y=THREE.MathUtils.clamp((reach-lift)/(.6*c),.48,1.22);
 sole.set(x,-.6*node.scale.y,toe).applyQuaternion(node.quaternion).add(node.position);
 const base=sole.y;
 const height=ground?THREE.MathUtils.clamp(support(actor,ground,sole.x,sole.z,true),-.105,.105):0;
 node.position.y+=height+lift-base;
}
// The simulation owns the choice of visitor. Use that visitor's smoothed
// position on every client, even when another explorer is nearer the camera.
const listener=new THREE.Vector3(),inverseRoot=new THREE.Quaternion();
function listen(actor,focus,mode,dt,reset,reduced){
 const kind=actor.descriptor.kind;
 const attending=focus&&(mode==='watch'||mode==='follow');
 let yaw=0,pitch=0;
 if(attending){
  listener.subVectors(focus,actor.root.position).applyQuaternion(inverseRoot.copy(actor.root.quaternion).invert());
  const range=Math.hypot(listener.x,listener.z);
  if(range>.25&&range<18){
   const limit=kind==='turtle'?.31:kind==='deer'?.56:.49;
   const angle=Math.atan2(listener.x,listener.z);
   // Release a departing visitor behind the shoulders instead of
   // changing sides abruptly at the wrap from +pi to -pi.
   const weight=1-THREE.MathUtils.smoothstep(Math.abs(angle),1.8,2.9);
   yaw=THREE.MathUtils.clamp(angle,-limit,limit)*weight;
   const eye=kind==='deer'?1.81:kind==='fox'?.82:kind==='penguin'?1.05:kind==='rabbit'?.47:.31;
   pitch=THREE.MathUtils.clamp(Math.atan2(eye*actor.root.scale.y-listener.y-.47,range),-.26,.18)*weight;
  }
 }
 const rate=kind==='turtle'?4.1:kind==='rabbit'?14:9;
 const alpha=reset?1:1-Math.exp(-dt*rate);
 actor.attention=(actor.attention||0)*(1-alpha)+yaw*alpha;
 actor.incline=(actor.incline||0)*(1-alpha)+pitch*alpha;
 actor.listening=(actor.listening||0)*(1-alpha)+(attending?1:0)*alpha;
 actor.earTurn=reset?actor.attention:(actor.earTurn||0)+(actor.attention-(actor.earTurn||0))*(1-Math.exp(-dt*6));
 actor.quiet=reduced;
}
// Close quickly, pause, then lift slowly. Phases are offset at the call
// site. A second shorter blink follows only on the occasional resting beat.
export function eyeBeat(time,kind){
 const span=kind==='turtle'?.36:kind==='rabbit'?.15:.21;
 const t=time%13.73;
 const age=t<3.27?t:t<7.68?t-3.27:t<8.04?t-7.68:t<11.8?t-8.04:t-11.8;
 if(age>=span||kind==='turtle'&&t>=8.04&&t<11.8)return 0;
 return THREE.MathUtils.smoothstep(age,0,.33*span)*(1-THREE.MathUtils.smoothstep(age,.47*span,span));
}
export function animateWildlife(actor,time,distance,speed,mode,dt=1/60,ground){
 const kind=actor.descriptor.kind,cfg=SPECIES[kind],scale=actor.descriptor.scale||1;
 actor.gait=((actor.gait||0)+distance/(cfg.stride*scale)*Math.PI*2)%(Math.PI*2);
 const phase=actor.gait,amount=Math.min(1,speed/cfg.walk),stride=Math.sin(phase),dash=Math.max(0,Math.min(1,(speed-cfg.walk)/(cfg.flee-cfg.walk)));
 const alpha=1-Math.exp(-dt*7);
 const graze=actor.graze=(actor.graze||0)+((mode==='graze'?1:0)-(actor.graze||0))*alpha;
 const alert=actor.alert=(actor.alert||0)+((mode==='watch'?1:0)-(actor.alert||0))*alpha;
 const deer=kind==='deer',fox=kind==='fox',rabbit=kind==='rabbit',turtle=kind==='turtle',penguin=kind==='penguin';
 const attending=actor.listening||0;
 const glance=actor.attention||0;
 const lids=actor.coat?.morphTargetInfluences;
 if(lids)lids[0]=actor.quiet||mode==='flee'||!actor.coat.geometry.morphAttributes.position?0:eyeBeat(time,kind);
 // The first ear hears the boot. The second turns independently before
 // the muzzle clears the grass. Keep all three in the renderer, off the wire.
 let rise=0,nibble=0,run=0;
 if(rabbit){
  const reset=actor.fresh||actor.prick===undefined;
  const target=mode==='watch'||mode==='follow'?1:0;
  const speed=mode==='flee'?7:target?2.4:1.9;
  const last=actor.prick||0;
  const t=actor.prick=reset?target:last+THREE.MathUtils.clamp(target-last,-dt*speed,dt*speed);
  if(reset||target&&last===0)actor.firstEar=glance?Math.sign(glance):Math.cos(actor.descriptor.phase||0)>0?1:-1;
  rise=THREE.MathUtils.smoothstep(t,.35,.98);
  const sprint=mode==='flee'?1:0;
  run=actor.bolt=reset?sprint:sprint+((actor.bolt||0)-sprint)*Math.exp(-dt*12);
  nibble=(1-rise)*(1-run)*(1-amount);
 }
 const hop=rabbit?Math.max(0,stride)**2*amount:0;
 if(rabbit){
  if(actor.display)actor.root.position.copy(actor.display);
  else if(actor.lastHop)actor.root.position.addScaledVector(axisY.set(0,1,0).applyQuaternion(actor.root.quaternion),-actor.lastHop);
 }
 const paddling=turtle&&actor.afloat;
 if(ground)axisY.set(0,1,0).applyQuaternion(actor.root.quaternion);
 const brace=fox&&actor.joints.spine?braceOnBank(actor,amount,ground):0;
 const throat=actor.joints.neck;
 if(throat){
  // Nibble amongst the ground cover. Keep the chin clear of a rising bank.
  const bank=ground&&graze>.04?Math.max(-.09,Math.min(.23,support(actor,ground,0,.72))):0;
  throat.rotation.x=graze*(2.12-bank*1.5+.054*Math.sin(time*4.7))-.044*alert+.042*amount*Math.cos(phase*2);
 }
 const dip=graze*(.52+.39*Math.sin(time*1.13)+.09*Math.sin(time*4.7));
 for(const joint of actor.joints){
  const {node,side,back}=joint;
  node.rotation.copy(joint.rest);node.position.copy(joint.origin);
  switch(joint.kind){
   case 'leg':case 'flipper':{
    if(joint.knee){placeHoof(actor,joint,cfg.stride,amount,dash,ground);break;}
    const lead=rabbit?(back?Math.PI:0):((side===-1)!==back?0:Math.PI);
    const beat=phase+lead+(back&&!rabbit?.26:0),wave=Math.sin(beat)*amount;
    if(turtle){
     node.rotation.y+=wave*(paddling?.86:.45);
     node.rotation.z+=side*(paddling?.32*Math.cos(beat):Math.max(0,Math.cos(beat))*.24)*amount;
     if(!paddling)settleFoot(actor,joint,ground,.04*Math.max(0,Math.cos(beat))*amount);
    }else if(penguin){
     node.rotation.x+=wave*.21;
     node.position.z-=wave*.094;
     settleFoot(actor,joint,ground,Math.max(0,Math.cos(beat))*.054*amount);
    }else if(fox||rabbit){
     // Synchronous hind legs drive the hop. The forepaws reach out
     // before the body descends. Foxes trot on diagonal pairs.
     const reach=rabbit?(back?.49:.43):.345;
     node.rotation.x+=wave*reach*(1+.14*dash);
     const swing=Math.max(0,-Math.cos(beat));
     const step=swing*swing*amount*(fox?.081:.032);
     if(brace)seatFoxLeg(actor,joint,brace,ground,step);
     else{
      if(fox)node.scale.y=1;
      settleFoot(actor,joint,ground,step);
     }
    }else{
     const angle=wave*.32*(1+.18*dash);
     node.rotation.x+=angle;
     node.position.y-=(1-Math.cos(angle))*joint.origin.y;
     node.position.y+=Math.max(0,-Math.cos(beat))*amount*.13;
    }
    break;
   }
   case 'arm':case 'wing':
    node.rotation.z+=side*(.075+.15*amount+stride*.06*amount+.11*alert);
    node.rotation.x+=side*stride*.28*amount;
    break;
   case 'head':
    node.rotation.x+=(turtle?.19:.48)*dip+.032*Math.sin(time*1.57)-.086*alert+amount*.056*Math.cos(phase*2);
    node.rotation.y+=Math.sin(time*.83)*(.16+.12*alert)*(1-amount);
    node.rotation.z+=.13*alert*Math.sin(time*.7)+stride*.09*amount*(penguin?1:0);
    if(attending){
     node.rotation.y=node.rotation.y*(1-.92*attending)+glance;
     node.rotation.x+=alert*.086*attending+actor.incline;
     node.rotation.z*=1-.7*attending;
    }
    if(throat){
     node.rotation.x=(actor.incline||0)+.038*Math.sin(time*1.57)-.04*alert-.55*graze;
     node.rotation.y=(node.rotation.y+(actor.look||0)*(1-attending))*(1-.77*graze);
     break;
    }
    node.position.y-=dip*(deer?.088:fox?.089:rabbit?.062:.025);
    if(fox||rabbit)node.position.z+=dip*(fox?.059:.037);
    if(brace){
     localFrame.identity().slerp(torsoTurn,.38*brace);
     node.quaternion.premultiply(localFrame);
    }
    if(penguin)node.position.x+=stride*.035*amount;
    if(paddling)node.rotation.x-=.17;
    if(rabbit){
     const sniff=actor.quiet?0:Math.sin(time*21)*Math.max(0,Math.sin(time*4.2));
     const chew=actor.quiet?0:Math.sin(time*8.4)*.5+.5;
     node.rotation.x=joint.rest.x+.57*nibble+.075*chew*nibble+rise*((actor.incline||0)-.041)
      +.105*run+.072*amount*Math.cos(phase+.42)-.026*sniff;
     node.rotation.y*=.43+.57*rise;
     node.rotation.z*=.36;
     node.position.y=joint.origin.y-.096*nibble+.043*rise-.018*run+.004*sniff;
     node.position.z=joint.origin.z+.086*nibble-.012*rise+.007*sniff+.032*amount;
    }
    break;
   case 'ear':{
    if(rabbit){
     const early=side===actor.firstEar;
     const lift=THREE.MathUtils.smoothstep(actor.prick,early?0:.22,early?.43:.72);
     const tick=actor.quiet?0:Math.max(0,Math.cos(time*2.17+side*1.43))**21;
     // Counter the head pitch or both ears swing through the forehead.
     node.rotation.x+=-.57*nibble-.71*(1-lift)-.41*run-.18*hop+.21*tick+.06*side;
     node.rotation.y+=(actor.earTurn||0)*.57+side*(.33*(1-lift)+.34*tick);
     node.rotation.z-=side*(.38*(1-lift)+.13*tick-.11*lift);
     break;
    }
    // Swivel the nearer ear forward and let the far one trail the head.
    if(attending)node.rotation.y+=actor.earTurn*(side*glance>0?.32:-.46);
    const flick=Math.pow(Math.max(0,Math.sin(time*2.34+side*.62)),12);
    node.rotation.x+=.23*flick-.21*alert+.22*dash+.24*hop;
    node.rotation.z+=side*(.13*flick-.07*alert+Math.cos(phase-.28)*.065*amount);
    break;
   }
   case 'tail':
    node.rotation.y+=Math.sin(time*(fox?2.53:1.72))*(fox?.24:.13)+Math.sin(phase-.8)*amount*.13;
    node.rotation.x+=Math.sin(time*1.78)*.08+.18*alert-.15*amount;
    if(rabbit)node.rotation.x+=.51*run+.19*hop;
    if(brace)node.rotation.x+=brace*(.1+.3*Math.max(0,-hillUp.z));
  }
 }
 const lift=hop*.124;
 // The simulation position is immutable. Offset along the actual
 // up axis so portrait and local (zero-origin) frames hop too.
 if(rabbit)actor.lastHop=lift*scale;
 if(lift>0)actor.root.position.addScaledVector(axisY.set(0,1,0).applyQuaternion(actor.root.quaternion),lift*scale);
}

// Simulation publishes wildlife in 100 ms steps. Advance along each known
// chord at constant speed, independent of how many display frames it spans.
// Coalesced guest updates get a longer segment. Never extrapolate through a
// stop or obstacle. Rebase on the displayed point after a late sample.
function trackAnimal(a,dt,reset){
 if(!a.sample)a.sample=new THREE.Vector3();
 if(reset){
  a.display.copy(target);a.sample.copy(target);
  a.age=0;a.remaining=0;a.moving=false;
  return;
 }
 a.age+=dt;
 if(!target.equals(a.sample)){
  const interval=Math.round(a.age*10)/10;
  const step=target.distanceTo(a.sample);
  const duration=step/SPECIES[a.descriptor.kind].flee;
  a.remaining=interval>=.1&&interval<=.3&&(a.moving||duration>.13)?interval:.1;
  a.sample.copy(target);a.age=0;a.moving=true;
 }
 if(a.age>.32)a.moving=false;
 if(a.remaining>0){
  if(a.remaining<=dt+1e-7){a.display.copy(target);a.remaining=0;}
  else {a.display.lerp(target,dt/a.remaining);a.remaining-=dt;}
 }
}

// Cosmetic interpolation only. Sample the displayed mesh for feet and
// shoreline flippers without changing the authoritative position or heading.
export function updateWildlifeActor(actor,state,dt,time,viewer,mapBlend,ground,focus,reduced=false){
 target.fromArray(state.position);
 if(mapBlend>=.45||target.distanceToSquared(viewer)>105*105){
  actor.root.visible=false;actor.fresh=true;actor.display.copy(target);actor.last.copy(target);
  return {distance:0,speed:0,teleported:true,culled:true};
 }
 const kind=actor.descriptor.kind,teleported=actor.fresh||actor.display.distanceToSquared(target)>625;
 trackAnimal(actor,dt,teleported);
 normal.copy(actor.display).normalize();normal.toArray(direction);
 slope.copy(normal);
 actor.afloat=kind==='turtle'&&actor.display.length()<=WORLD_RADIUS+WATER_LEVEL-.299;
 if(ground&&target.distanceToSquared(viewer)<62*62){
  const hit=ground.sample(direction);actor.display.fromArray(hit.position);
  actor.afloat=kind==='turtle'&&actor.display.length()<WORLD_RADIUS+WATER_LEVEL-.3;
  if(actor.afloat)actor.display.copy(normal).multiplyScalar(WORLD_RADIUS+WATER_LEVEL-.3);
  else slope.fromArray(hit.normal).lerp(normal,kind==='deer'?.08:.015).normalize();
 }else actor.display.fromArray(wildlifePosition(direction,kind));
 delta.subVectors(actor.display,actor.last).projectOnPlane(normal);
 const distance=teleported?0:delta.length(),speed=distance/Math.max(dt,.001);
 if(distance>1e-5)heading.copy(delta);else heading.fromArray(state.heading);
 heading.projectOnPlane(slope).normalize();
 actor.root.position.copy(actor.display);
 if(kind==='deer')besideTree(actor,state,speed,teleported);
 if(kind==='fox'||kind==='turtle')shelter(actor,state,ground,teleported);
 right.crossVectors(slope,heading).normalize();
 facing.setFromRotationMatrix(basis.makeBasis(right,slope,heading));
 // Immediately face a corrected direction after a discontinuity.
 // At normal turn rates use the species' angular limit between ticks.
 if(teleported||speed>.03&&Math.abs(actor.root.quaternion.dot(facing))<.98)actor.root.quaternion.copy(facing);
 else actor.root.quaternion.rotateTowards(facing,SPECIES[kind].turn*dt);
 actor.root.visible=mapBlend<.45&&actor.display.distanceToSquared(viewer)<10000;
 const gate=actor.coat?.userData.gate;
 if(gate){
  const d2=actor.display.distanceToSquared(viewer);
  if(d2>18*18)actor.coat.geometry=gate.far;
  else if(d2<15*15)actor.coat.geometry=gate.near;
 }
 // The far coat shares these joints. Keep support on steep rock across the LOD switch.
 listen(actor,focus,state.mode,dt,teleported,reduced);
 if(teleported&&kind==='rabbit')actor.prick=undefined;
 const brace=kind==='fox'&&slope.dot(normal)<.976;
 animateWildlife(actor,time,distance,Math.min(SPECIES[kind].flee,speed),state.mode,dt,
  ground?.radiusAt&&(brace||actor.display.distanceToSquared(viewer)<18*18)?ground:null);
 actor.last.copy(actor.display);actor.fresh=false;
 return {distance,speed,teleported};
}
