import {express,wristCount,carriageSockets} from './atelier-motion.mjs';
import {blink} from './expedition-cast.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {explorerRig} from './explorer-animation.mjs';
const tiles={hat:[2,2],trousers:[0,2],cloth:[0,2],leather:[1,2],canvas:[2,2],deer:[0,1],fox:[1,1],'fur-white':[2,1],shell:[0,0],feather:[1,0],skin:[2,0],ray:[0,0],fish:[1,0]};
const regions=['fernwood','clover','sunstone','shell','tideglass','ember','northlight'];
export function installActorArt(kit,cast,atlas){
 const required=['explorer','npc',...regions.map(r=>'npc-'+r),'deer','fox','turtle','rabbit','penguin','reef-fish','reef-ray','moon-jelly'];
 for(const name of required)if(!cast.getObjectByName(name))throw new Error('Expedition cast is missing '+name);
 explorerRig(cast.getObjectByName('explorer'));
 for(const name of required){kit.getObjectByName(name)?.removeFromParent();kit.add(cast.getObjectByName(name));}
 atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
 const visited=new Set();
 for(const name of required){const root=kit.getObjectByName(name);root.traverse(o=>{
  if(!o.isMesh||visited.has(o.material))return;const material=o.material;visited.add(material);
  const kind=material.name.replace(/^actor-/,''),tile=tiles[kind];if(!tile)return;
  material.roughness=kind==='skin'?.77:kind==='shell'?.66:.9;
  material.onBeforeCompile=shader=>{
   shader.uniforms.actorAtlas={value:atlas};
   shader.vertexShader='varying vec3 vActorPosition;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvActorPosition=position;');
   shader.fragmentShader='uniform sampler2D actorAtlas;varying vec3 vActorPosition;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 axis=abs(normalize(cross(dFdx(vActorPosition),dFdy(vActorPosition))));axis/=max(dot(axis,vec3(1.)),.001);
    vec3 p=vActorPosition*${kind==='skin'?'12.':kind==='shell'?'1.4':kind==='ray'||kind==='fish'?'3.':'7.'};
    vec2 tile=vec2(${tile[0].toFixed(1)},${tile[1].toFixed(1)})/3.;
    vec3 detail=texture2D(actorAtlas,tile+vec2(.008)+fract(p.yz)*.317).rgb*axis.x+texture2D(actorAtlas,tile+vec2(.008)+fract(p.xz)*.317).rgb*axis.y+texture2D(actorAtlas,tile+vec2(.008)+fract(p.xy)*.317).rgb*axis.z;
    float fibre=dot(detail,vec3(.2126,.7152,.0722));
    diffuseColor.rgb*=mix(${kind==='skin'?'.93,1.06':'.68,1.25'},clamp(fibre*2.2,0.,1.));
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float grainHeight=fibre*${kind==='skin'?'.0006':kind==='shell'?'.006':'.0015'};
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),rx=cross(dy,normal),ry=cross(normal,dx);float determinant=dot(dx,rx);
    normal=normalize(abs(determinant)*normal-sign(determinant)*(dFdx(grainHeight)*rx+dFdy(grainHeight)*ry));
   `);
   // A soft reflected edge keeps dark clothing and hats readable against sky and water.
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=diffuseColor.rgb*(.07+.23*edge)+vec3(.043,.037,.024)*edge;
    #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>`expedition-cast-v1-${kind}`;
 });}
 const wing=kit.getObjectByName('explorer-glider');
 if(wing?.getObjectByName('Trailwing-sail')){
  const cloth=cast.userData.wingCloth;
  const sail=new THREE.MeshStandardMaterial({name:'Trailwing silk',vertexColors:true,map:cloth||null,side:THREE.DoubleSide,roughness:.84,color:cloth?0xffffff:0x168b8c});
  const frame=new THREE.MeshStandardMaterial({name:'Trailwing rattan',vertexColors:true,roughness:.59});
  for(const m of wing.children){
   m.material=m.name.startsWith('Trailwing-sail')?sail:frame;
   m.visible=!m.name.endsWith('-far');m.castShadow=m.receiveShadow=true;
  }
 }
 const canopy=kit.getObjectByName('explorer-paraglider');
 if(canopy?.getObjectByName('Canopywing-silk')){
  const cloth=cast.userData.canopySilk;
  const silk=new THREE.MeshStandardMaterial({name:'Canopywing embroidery',vertexColors:true,map:cloth||null,side:THREE.DoubleSide,roughness:.82,color:cloth?0xffffff:0x147f84});
  const trim=new THREE.MeshStandardMaterial({name:'Canopywing webbing',vertexColors:true,side:THREE.DoubleSide,roughness:.65});
  const enamel=new THREE.MeshStandardMaterial({name:'Sunspindle enamel',vertexColors:true,roughness:.52});
  for(const parent of [canopy,kit.getObjectByName('explorer-paramotor')])parent.traverse(m=>{
   if(!m.isMesh)return;
   m.material=m.name.startsWith('Canopywing-silk')?silk:parent===canopy?trim:enamel;
   m.visible=!m.name.endsWith('-far');m.castShadow=m.receiveShadow=true;
  });
 }
 const coats=['#566449','#9c7242','#b09058','#7b9291','#425e69','#806052','#586c7d'];
 const skin=['#b38a68','#976b4d','#aa7753','#cca181','#b38260','#8d664f','#bb8c72'];
 regions.forEach((region,index)=>{
  const copies=new Map();kit.getObjectByName('npc-'+region).traverse(o=>{
   if(!o.isMesh||!['actor-cloth','actor-skin'].includes(o.material.name))return;
   const original=o.material;let copy=copies.get(original);if(!copy){copy=original.clone();copy.onBeforeCompile=original.onBeforeCompile;copy.customProgramCacheKey=original.customProgramCacheKey;copy.color.set(original.name==='actor-cloth'?coats[index]:skin[index]);copies.set(original,copy);}o.material=copy;
  });
 });
 kit.updateMatrixWorld(true);return {roots:required.length,materials:visited.size};
}

// Guides acknowledge a nearby explorer without moving their quest/collision anchor.
// Peak upper arm opening, elbow return, wrist travel and beat rate.
// Shared attachment points mean that a wave can settle straight into
// the original authored prop poses without moving a palm or a socket.
const greetings=[
 [1.062,1.96,.305,11], // Mira
 [1.16,1.65,.34,10],   // Jun raises a wide open hand
 [.78,2.14,.36,14],    // Safa's quick double flick
 [1.34,1.18,.26,8],    // Nori hails across the water
 [.82,1.91,.21,9],     // Iona, a closer wave
 [1.12,1.68,.14,7],    // Rook holds his palm up
 [.66,2.06,.16,6]      // Eira, small and unhurried
];
// Index first, little finger last. Small releases follow the wrist
// rather than turning each character's greeting into a clenched fist.
const waveCurl=[.63,.46,.84,.35,.72,.89,.68];
function unroll(hand,lift,clock,depth){
 for(let d=0;d<5;d++){
  const delay=d===4?.9:d;
  const open=clock*12.4-.82*delay;
  const bend=.12+.21*delay+.2*Math.cos(open);
  hand[d+3]=lift*depth*(.44*(1-lift)+Math.max(.03,bend)*.58);
 }
}
// Time from the end of the greeting: delay, reach, hold, release, breath.
// The free hand can tell a little of each guide's trade from across a path.
const pauses=[null,
 [.66,.97,.62,.91,6.7], [.48,.59,1.12,.64,5.6], [.78,1.18,1.37,.96,8.4],
 [1.06,1.07,.98,1.21,7.4], [.53,1.11,1.52,.82,8.8], [1.18,1.16,1.31,1.28,9.3]
];
function soft(u){return u<0?0:u>1?1:u*u*(3-2*u)}
function beat(p,t){
 return soft(t/p[1])*(1-soft((t-p[1]-p[2])/p[3]));
}
function reachIdle(g,side,w,pitch,spread,turn,bend,sweep,open,curl){
 const upper=g[side>0?'arm-R':'arm-L'].rotation,lower=g[side>0?'elbow-R':'elbow-L'].rotation;
 upper.x-=pitch*w;upper.y-=side*turn*w;upper.z+=side*spread*w;
 lower.x-=bend*w;lower.z-=side*sweep*w;
 const hand=side>0?g.right:g.left;
 hand[0]-=open*w;
 for(let i=0;i<5;i++)hand[3+i]+=w*curl*(i===4?.61:.24+.25*i);
}
// Full reach precedes the palm, then follows it back to rest. The
// sleeves and neck share the coat's deformation, independently of X sway.
export function carry(g,amount){
 if(g.chest===undefined)return;
 g.soles[g.chest]=amount;
 for(let i=0;i<3;i++){
  const socket=g.sockets[i],p=socket.position;
  p.y=socket.y+amount*socket.dy;
  p.z=socket.z+amount*socket.dz;
 }
}
function pauseOnTrail(g,amount,clock){
 const p=pauses[g.variant],t=clock%p[4]-p[0];
 const lead=beat(p,t+.29),lift=beat(p,t),follow=beat(p,t-.17);
 const a=amount*lift,b=amount*(.42+.58*follow);
 const head=g.head.rotation;
 // Load the back foot before reaching. Carry the pelvis across while
 // the hand is busy, then move back as the elbow drops. The dock
 // grips stay pinned to the ledger and rail throughout.
 if(g.canLean){
  const transfer=beat(p,t+.21);
  const brace=beat(p,t+.56);
  const side=g.variant===1||g.variant===6?1:-1;
  const travel=g.variant===5?.52:g.variant===6?.91:.78;
  const shift=amount*side*(.26+.39*brace-travel*transfer-.16*follow);
  shiftWeight(g,shift);
  head.z-=shift*.088;
 }
 let pan=0,nod=0,tilt=0;
 switch(g.variant){
  case 1: // Jun turns his palm over to inspect a loose seed.
   reachIdle(g,-1,b,.19,.16,.39,1.34,.36,.84,.57*follow);
   reachIdle(g,1,amount,-.075,.12,.05,.34,.19,.04,.14);
   pan=-.28;nod=.31;tilt=-.09;
   break;
  case 2: { // Safa measures a span between index and thumb, twice.
   const count=soft((t-.48)*6)*(1-soft((t-.75)*6))+soft((t-.98)*6)*(1-soft((t-1.25)*6));
   reachIdle(g,1,a,.491,.08,.379,1.975,-.027,.91,.9);
   g.right[4]*=1-count*.91;
   reachIdle(g,-1,amount,.02,.22,.28,.47,.33,.15,.2);
   pan=.19;nod=.12;tilt=.12;
   break;
  }
  case 3: // Nori sights along the horizon. The left arm carries the log.
   reachIdle(g,1,a,1.235,.731,.793,1.569,-.05,.73,.15);
   pan=.33-.61*soft((t-1)*.81);nod=-.12;tilt=-.065;
   break;
  case 4: // Iona cups the free palm while keeping her left hand on the rail.
   reachIdle(g,1,b,.12,.09,.36,1.12,.53,.76,.84);
   pan=.16;nod=.36;tilt=.165;
   break;
  case 5: // Rook sets his elbows wide and loosens a working fist.
   reachIdle(g,-1,amount,-.229,.824,.262,1.428,.785,.12,.12);
   reachIdle(g,1,b,.05,.32,.49,1.19,.52,.8,.96-.76*follow);
   pan=.21;nod=.19;tilt=-.08;
   break;
  case 6: // Eira raises a hand to trace a slow arc above the hills.
   reachIdle(g,-1,a,.823,.641,.232,1.468,-.291,1,.97);
   g.left[3]=0;
   g.left[4]=g.left[5]=g.left[6]=soft((a-.55)/.45)*.99;
   pan=-.43+.24*follow;nod=-.24;tilt=.11;
 }
 const focus=amount*lead;
 const turn=.69*beat(p,t+.135)+.31*follow;
 carry(g,amount*(turn-.22*Math.max(0,beat(p,t+.48)-turn)));
 head.x+=focus*nod;head.z+=focus*tilt;
 head.y+=(pan-head.y)*focus*.83;
 const eyes=g.eyes?.morphTargetInfluences,face=g.face?.morphTargetInfluences;
 if(eyes)eyes[0]+=(pan*1.5-eyes[0])*amount*beat(p,t+.45);
 if(face){face[1]+=.37*focus;face[2]+=(.34-face[2])*amount*follow}
}
export function animateGuide(root,time,viewer,dt=1/60,reduced=false,conversing=false,anchored=false){
 const rig=root.userData.guideRig||=(function(){
  const joints={look:0,near:false,wave:0,local:new THREE.Vector3(),phase:Math.max(0,regions.indexOf(root.name.slice(4)))*1.37};
  root.traverse(o=>{if(!o.isMesh&&/-(head|arm-[LR]|elbow-[LR])$/.test(o.name))joints[o.name.match(/-(head|arm-[LR]|elbow-[LR])$/)[1]]=o;});
  joints.eyes=joints.head?.getObjectByName('blink');
  joints.face=joints.head?.getObjectByName('face-'+root.name.slice(4));
  const variant=regions.indexOf(root.name.slice(4));
  joints.curl=waveCurl[variant]??.5;
  joints.greeting=greetings[variant]??greetings[0];
  joints.restSpread=[.181,.132,.088,.109,.126,.155,.093][variant]??.112;
  joints.dip=[.085,.076,.055,.108,.046,.122,.073][variant]??.085;
  joints.tilt=[.043,-.082,.071,-.062,.103,.032,-.049][variant]??.043;
  joints.pivot=root.getObjectByName('keeper-pivot');
  if(joints.pivot){
   const coat=root.getObjectByName('costume-'+root.name.slice(4));
   joints.soles=coat.morphTargetInfluences;
   joints.canLean=coat.morphTargetDictionary?.balance!==undefined;
   joints.tie=coat.morphTargetDictionary?.streamer;
   joints.chest=coat.morphTargetDictionary?.carriage;
   if(joints.chest!==undefined)joints.sockets=carriageSockets(coat.name,joints);
   joints.variant=variant;joints.pause=0;joints.gust=0;
   joints.planted=[0,0];joints.stepping=-1;
  }
  const sleeves=root.name==='npc-fernwood'?'keeper-elbow-':'trade-'+root.name.slice(4)+'-elbow-';
  joints.right=root.getObjectByName(sleeves+'R')?.morphTargetInfluences;
  joints.left=root.getObjectByName(sleeves+'L')?.morphTargetInfluences;
  return joints;
 })();
 if(rig.balanced)shiftWeight(rig,0);
 if(rig.chest!==undefined&&rig.soles[rig.chest])carry(rig,0);
 if(conversing||reduced)rig.settle=0;
 const local=root.worldToLocal(rig.local.copy(viewer)),distance=local.length();
 const near=distance<(rig.near?11:8);
 const k=1-Math.exp(-Math.min(.1,dt)*8);
 let yaw=Math.atan2(local.x,local.z);
 if(rig.pivot){
  // Some trails enter from behind the guide. Turn along the shorter
  // arc and wait until the player can actually see the face before greeting.
  const turn=rig.pivot.rotation;
  const delta=yaw-turn.y;
  let error=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(!anchored&&!conversing&&!reduced&&distance<10&&Math.hypot(local.x,local.z)>.48){
   const limit=2.35*Math.min(.08,dt);
   const step=Math.sign(error)*Math.min(limit,k*Math.max(0,Math.abs(error)-.32));
   if(rig.tie!==undefined)rig.gust=Math.max(rig.gust,Math.abs(step)/Math.max(.001,limit));
   turn.y+=step;
   error-=step;
  }
  plantFeet(rig,turn.y,dt,reduced);
  yaw=error;
  if(!near||reduced||anchored){rig.pending=false;rig.wave=0;}
  else if(!rig.near)rig.pending=true;
  if(rig.pending&&Math.abs(error)<.84){rig.wave=1.55;rig.pending=false;}
 }else if(near&&!rig.near&&local.z>0&&!reduced)rig.wave=1.55;
 rig.near=near;
 const track=distance<13&&(rig.pivot?Math.abs(yaw)<1.72:local.z>-.15*distance);
 const angle=track?Math.max(-.72,Math.min(.72,yaw)):0;
 rig.look+=(angle-rig.look)*k;
 const t=time+rig.phase;
 if(rig.head){
  blink(rig.eyes,time,rig.phase,reduced);
  rig.head.rotation.y=rig.look+(reduced?0:Math.sin(t*.68)*.032);
  const nod=Math.sin(Math.max(0,rig.wave-.32)*5.03)*Math.sin(rig.wave*2.02);
  rig.head.rotation.x=reduced?0:Math.sin(t*.93)*.024+nod*rig.dip;
  rig.head.rotation.z=reduced?0:Math.sin(t*.62)*.022+nod*rig.tilt;
 }
 rig.wave=reduced?0:Math.max(0,rig.wave-dt);
 // Give the elbow time to travel forward before the fingers fan out.
 const rate=rig.right?1.74:3.8;
 const lift=Math.min(1,rig.wave*rate,(1.55-rig.wave)*rate);
 const hello=lift*lift*(3-2*lift);
 if(rig.right){
  if(rig.face){
   express(rig,t,hello*.93,rig.look*.59,0,0,0,reduced);
   // Fade idle lip motion out of the wave. A downward idle phase used to
   // cancel the smile just as the hand reached its highest point.
   const weights=rig.face.morphTargetInfluences;
   if(weights)weights[2]+=(.82-weights[2])*hello;
  }
  rig.left.fill(0,3,wristCount);
  if(hello&&!conversing)unroll(rig.right,hello,rig.wave,rig.curl);
  else rig.right.fill(0,3,wristCount);
  rig.left[0]=1;
  rig.right[0]=1-hello;
  const wrist=hello ? rig.greeting[2]*hello*Math.sin(rig.greeting[3]*rig.wave-1.46) : 0;
  rig.right[1]=Math.sin(wrist);
  rig.right[2]=1-Math.cos(wrist);
 }
 for(let i=0;i<2;i++){
  const arm=i?rig['arm-R']:rig['arm-L'],elbow=i?rig['elbow-R']:rig['elbow-L'],greet=i?hello:0;
  if(rig.right){
   const arc=4*greet*(1-greet);
   arm.rotation.x=-.09-.1*greet+(reduced?0:.018*Math.sin(t*.91+i));
   arm.rotation.y=-.28*greet-.94*arc;
   arm.rotation.z=(i?1:-1)*(rig.restSpread+(rig.greeting[0]-rig.restSpread)*greet);
   elbow.rotation.x=-.115+.27*greet;
   elbow.rotation.z=(i?1:-1)*(-.05+greet*(rig.greeting[1]+.093*Math.sin(rig.greeting[3]*rig.wave-.12))+.31*arc);
   continue;
  }
  if(arm){
   arm.rotation.x=-.085+(reduced?0:Math.sin(t*.96+i)*.035)-greet*.41;
   arm.rotation.z=(i?1:-1)*(.075+greet*(1.56+.15*Math.sin(rig.wave*12)));
  }
  if(elbow){
   elbow.rotation.x=-.32-.24*greet;
   elbow.rotation.z=greet*(1.08+.3*Math.sin(rig.wave*13));
  }
 }
 if(rig.tie!==undefined){
  if(reduced){rig.pause=rig.gust=rig.remaining=0}
  else{
   // A short lift follows the turn, then the cloth drops back under gravity.
   rig.gust*=Math.exp(-dt*3.7);
   const wind=.5+.5*Math.sin(t*2.1+.56*Math.sin(t*1.37));
   const lift=Math.min(1,.05+.27*wind*wind+.3*hello+.78*rig.gust);
   rig.soles[rig.tie]+=(lift-rig.soles[rig.tie])*(1-Math.exp(-dt*8));
   if(!conversing&&hello){
    // Let the waving shoulder come round as the elbow opens.
    const side=rig.variant===1||rig.variant===6?-1:1;
    carry(rig,side*hello*(.64+.15*Math.sin(rig.wave*5.03)));
   }
   if(conversing){
    if(rig.pause>0){rig.previous=rig.pause;rig.previousStrength=rig.strength;rig.remaining=1}
    rig.pause=-.85;
    rig.remaining=Math.max(0,(rig.remaining||0)-dt/.57);
   }else if(rig.wave>0||distance>=9)rig.pause=rig.remaining=0;
   else{
    rig.pause+=dt;
    rig.strength=soft(rig.pause/.71)*soft((9-distance)/2.4);
    if(rig.strength)pauseOnTrail(rig,rig.strength,rig.pause);
   }
  }
 }
 if(rig.settle>0){
  rig.settle=Math.max(0,rig.settle-dt/.46);
  const a=rig.settle*rig.settle*(3-2*rig.settle);
  shiftWeight(rig,rig.departure[0]*a);
  carry(rig,rig.departure[23]*a);
  for(let i=0;i<2;i++){
   const k=1+6*i,from=rig.departure;
   const r=rig[i?'arm-R':'arm-L'].rotation,e=rig[i?'elbow-R':'elbow-L'].rotation;
   const hand=i?rig.right:rig.left;
   r.x+=(from[k]-r.x)*a;
   r.y+=(from[k+1]-r.y)*a;
   r.z+=(from[k+2]-r.z)*a;
   e.x+=(from[k+3]-e.x)*a;
   e.z+=(from[k+4]-e.z)*a;
   hand[0]+=(from[k+5]-hand[0])*a;
   for(let j=3;j<wristCount;j++)hand[j]+=(from[13+5*i+j-3]-hand[j])*a;
  }
 }
}

// A visitor can interrupt in the middle of a gesture. Fade that same
// local pose into ordinary speech, without borrowing a hand from a prop.
export function finishPause(g){
 if(g.remaining>0)pauseOnTrail(g,soft(g.remaining)*g.previousStrength,g.previous);
}

// Conversations move the upper body with the pocket inserts. Restore the
// exact attachment coordinates before another scene takes control.
export function shiftWeight(g,amount){
 if(!g.canLean)return;
 if(!g.balanced){
  if(!amount)return;
  g.homeHead=g.head.position.x;
  g.homeLeft=g['arm-L'].position.x;
  g.homeRight=g['arm-R'].position.x;
 }
 const x=.075*amount;
 g.soles[6]=amount;
 g.head.position.x=g.homeHead+x;
 g['arm-L'].position.x=g.homeLeft+x;
 g['arm-R'].position.x=g.homeRight+x;
 g.balanced=!!amount;
}

// Each foot takes its own short step. Follow the current turn
// and correct the last step once the body has settled.
function plantFeet(rig,yaw,dt,reduced){
 const feet=rig.planted;
 if(reduced){
  feet[0]=feet[1]=yaw;rig.stepping=-1;
  rig.soles.fill(0);return;
 }
 if(rig.stepping<0){
  const a=Math.abs(yaw-feet[0]),b=Math.abs(yaw-feet[1]);
  if(Math.max(a,b)>.075){
   const leg=a===b?Number(yaw>feet[0]):Number(b>a);
   rig.stepping=leg;rig.start=feet[leg];rig.phaseStep=0;
  }
 }
 let lift=0;
 if(rig.stepping>=0){
  const leg=rig.stepping;
  const u=rig.phaseStep=Math.min(1,rig.phaseStep+dt/.185);
  feet[leg]=rig.start+(yaw-rig.start)*u*u*(3-2*u);
  lift=Math.sin(u*Math.PI)**2*Math.min(1,Math.abs(yaw-rig.start)*2.6);
  if(u===1)rig.stepping=-1;
 }
 for(let j=0;j<2;j++){
  const offset=feet[j]-yaw;
  rig.soles[3*j]=Math.sin(offset);
  rig.soles[3*j+1]=Math.cos(offset)-1;
  rig.soles[3*j+2]=rig.stepping===j?lift:0;
 }
}

// Switch only across the dead band to avoid frame-to-frame LOD chatter.
// Distance is from the viewer to the guide's world-space anchor in metres.
const lookouts=new WeakMap();
export function updateGuideDetail(root,distance){
 let low=lookouts.get(root);
 if(!low){low=root.getObjectByName('lookout');if(low)lookouts.set(root,low);}
 if(!low)return true;
 const far=distance>(low.visible?13:16);
 if(low.visible!==far){
  const rig=root.userData.guideRig;
  if(rig?.pivot){
   low.rotation.y=rig.pivot.rotation.y;
   if(far){
    rig.pending=rig.near=false;rig.wave=0;rig.settle=0;rig.gust=rig.pause=rig.remaining=0;
    if(rig.balanced)shiftWeight(rig,0);
    carry(rig,0);
    plantFeet(rig,rig.pivot.rotation.y,0,true);
   }
  }
  for(const part of root.children)part.visible=part===low?far:!far;
 }
 return !far;
}
