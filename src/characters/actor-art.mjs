import {express,wristCount} from './atelier-motion.mjs';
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
export function animateGuide(root,time,viewer,dt=1/60,reduced=false,conversing=false){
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
   joints.soles=root.getObjectByName('costume-'+root.name.slice(4)).morphTargetInfluences;
   joints.planted=[0,0];joints.stepping=-1;
  }
  const sleeves=root.name==='npc-fernwood'?'keeper-elbow-':'trade-'+root.name.slice(4)+'-elbow-';
  joints.right=root.getObjectByName(sleeves+'R')?.morphTargetInfluences;
  joints.left=root.getObjectByName(sleeves+'L')?.morphTargetInfluences;
  return joints;
 })();
 if(rig.balanced)shiftWeight(rig,0);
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
  if(!conversing&&!reduced&&distance<10&&Math.hypot(local.x,local.z)>.48){
   const limit=2.35*Math.min(.08,dt);
   const step=Math.sign(error)*Math.min(limit,k*Math.max(0,Math.abs(error)-.32));
   turn.y+=step;
   error-=step;
  }
  plantFeet(rig,turn.y,dt,reduced);
  yaw=error;
  if(!near||reduced){rig.pending=false;rig.wave=0;}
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
 if(rig.settle>0){
  rig.settle=Math.max(0,rig.settle-dt/.46);
  const a=rig.settle*rig.settle*(3-2*rig.settle);
  shiftWeight(rig,rig.departure[0]*a);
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

// Conversations move the upper body with the pocket inserts. Restore the
// exact attachment coordinates before another scene takes control.
export function shiftWeight(g,amount){
 if(g.soles.length!==7)return;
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
    rig.pending=rig.near=false;rig.wave=0;rig.settle=0;
    if(rig.balanced)shiftWeight(rig,0);
    plantFeet(rig,rig.pivot.rotation.y,0,true);
   }
  }
  for(const part of root.children)part.visible=part===low?far:!far;
 }
 return !far;
}
