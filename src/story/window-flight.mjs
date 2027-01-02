import {shiftWeight,finishPause,carry} from '../characters/actor-art.mjs';
import {speakLine,wristCount} from '../characters/atelier-motion.mjs';
import {TextureLoader,SRGBColorSpace,Float32BufferAttribute,Quaternion,Group,Vector3,MeshBasicMaterial,DoubleSide,Sprite,SpriteMaterial,AdditiveBlending,Color} from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {trailCoat} from '../characters/trail-coat.mjs';
import {MOTH,PANES} from '../art/window-art.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const local=new Vector3(),palm=new Vector3(),aim=new Vector3();
const colors={fernwood:0xffda57,clover:0xff96b9,sunstone:0xff8938,shell:0x4cf6b7,tideglass:0x68acff,ember:0xf54925,northlight:0xc599ff};

// Balance, lead side, reach, spread, elbow pitch, palm opening,
// rise, fall, inward rotation and forearm sweep in the guide’s frame.
const delivery={
 'clover-npc':   [-.77,-1,.39,.26,1.03,.88,.54,.74,.29,.23], // open both hands
 'sunstone-npc': [.64,-1,.14,.19,1.82,.58,.34,.48,.28,.12],  // a quick measure
 'shell-npc':    [0,1,.34,.49,1.02,.90,.62,.74,-.42,.10],    // out to sea
 'tideglass-npc':[0,1,.09,.12,1.19,.54,.44,.58,.20,.35],     // cup a sample
 'ember-npc':    [-.55,1,.18,.32,1.04,.26,.42,.52,.60,.46],  // across the belt
 'northlight-npc':[.72,1,.22,.21,1.65,.53,.72,.93,.65,.36]   // towards the heart
};
// Five independent folds, index to thumb. Leave the hand holding
// the ledger or railing entirely to the corresponding prop.
const curls={
 'clover-npc':[.04,.14,.28,.44,.32],
 'sunstone-npc':[.04,.68,.88,.9,.61],
 'shell-npc':[.02,.06,.12,.21,.16],
 'tideglass-npc':[.28,.48,.62,.63,.68],
 'ember-npc':[.18,.4,.6,.72,.54],
 'northlight-npc':[.06,.1,.22,.37,.33]
};
function articulate(hand,shape,amount){
 for(let j=0;j<5;j++){
  const delay=j===4?1:j;
  hand[j+3]=shape[j]*amount*(1+.21*delay*(1-amount));
 }
}
function ordinary(w){
 // Dedicated performances already own both grips and the view.
 return !(w.orchard||w.margin||w.chart||w.handoff||w.nightAtPier||
    w.bezel||w.dayglass||w.siphon||w.shallows||w.smith||w.vellum||w.basin||w.slip);
}
function converse(g,w,weight,reduced){
 const profile=delivery[w.id];
 if(!profile||!g.right||!ordinary(w))return;
 const lean=profile[0],lead=profile[1],attack=profile[6],release=profile[7];
 const talking=w.mode==='talk'&&w.speech?.length&&(!w.lower||w.time-w.lower>.4);
 // Keep the arm in flight across a quick page turn. Only the speech
 // clock resets there. Lower the hand before the moth touches down.
 const dt=Math.max(0,Math.min(.1,w.time-(w.lastGestureTime??w.time)));
 w.lastGestureTime=w.time;
 const t=w.clock,word=talking?w.speech[Math.min(w.speech.length-1,4)]:null;
 const peak=word?Math.min(attack+.36,Math.max(attack,word.t)):0;
 const finish=word?Math.min(peak+.57,w.speech.at(-1).t+.08):0;
 const amount=word&&!reduced?ease(t/peak)*(1-ease((t-finish)/release)):0;
 const previous=w.emphasis??amount;
 w.emphasis=reduced?0:previous+Math.max(-dt*2.65,Math.min(dt*2.65,(amount-previous)*(1-Math.exp(-dt*16))));
 const strength=weight*(w.mode==='talk'?(w.lower?ease((w.time-w.lower-.4)/.32):1):
  w.mode==='watch'&&!w.repeat&&!reduced?1-ease(t/.5):0);
 if(!strength)return;
 const accent=w.emphasis*strength;
 // Carry the fading idle across the first word instead of snapping
 // the shoulders to the dialogue stance on frame one.
 const rest=g.remaining>0&&g.balanced?g.soles[6]:0;
 const shift=rest+lean*(.64*strength+.36*accent);
 shiftWeight(g,shift);
 if(!reduced&&g.chest!==undefined){
  const side=g.variant===1||g.variant===6?-1:1;
  const rest=g.remaining>0?g.soles[g.chest]:0;
  const reach=lead*side*(.17*strength+.77*accent);
  carry(g,rest+(1-Math.abs(rest))*reach);
 }
 const upper=g[lead>0?'arm-R':'arm-L'].rotation;
 const lower=g[lead>0?'elbow-R':'elbow-L'].rotation;
 const hand=lead>0?g.right:g.left;
 upper.x-=profile[2]*accent;
 upper.z+=lead*profile[3]*accent;
 upper.y-=lead*profile[8]*accent;
 lower.x-=profile[4]*accent;
 lower.z-=lead*profile[9]*accent;
 hand[0]*=1-profile[5]*accent;
 articulate(hand,curls[w.id],accent);
 if(w.id==='clover-npc'){
  const answer=accent*accent;
  g['arm-R'].rotation.z+=.29*answer;
  g['elbow-R'].rotation.x-=.98*answer;
  g.right[0]*=1-.83*answer;
  articulate(g.right,curls[w.id],answer*.65);
 }
 g.head.rotation.z-=.06*shift;
 g.head.rotation.y+=lead*.115*accent;
 if(reduced||!talking)return;
 // Cache one pose per speaker, even if the player skips mid-sentence.
 const saved=g.departure??=new Float32Array(24);
 saved[0]=shift;
 saved[23]=g.soles[g.chest]||0;
 for(let i=0;i<2;i++){
  const k=1+6*i,r=g[i?'arm-R':'arm-L'].rotation,e=g[i?'elbow-R':'elbow-L'].rotation;
  saved[k]=r.x;saved[k+1]=r.y;saved[k+2]=r.z;
  const digits=i?g.right:g.left;
  for(let j=3;j<wristCount;j++)saved[13+5*i+j-3]=digits[j];
  saved[k+3]=e.x;saved[k+4]=e.z;saved[k+5]=(i?g.right:g.left)[0];
 }
 g.settle=1;
}


export function poseKeeper(g,w,reduced){
 const u=reduced?1:ease(w.time/.52),t=w.clock;
 const raised=w.mode==='talk'?(w.lower&&!reduced?1-ease((w.time-w.lower)/.4):0):
  reduced||w.repeat||w.mode!=='watch'?1:ease(t/.64);
 const nod=reduced?0:Math.sin(Math.min(1,t/.88)*Math.PI);
 const blink=w.beat>=0?1:0;
 const arm=g['arm-R'].rotation,elbow=g['elbow-R'].rotation;
 const weight=u*(w.mode==='visit'?1-.67*ease((t-.52)/.78):1);
 const mix=(a,b)=>a+(b-a)*weight;
 arm.x=mix(arm.x,-.19-.60*raised);
 arm.y=mix(arm.y,-.035);
 arm.z=mix(arm.z,.17+.041*raised);
 elbow.x=mix(elbow.x,-.27-.52*raised);
 if(raised)elbow.y*=1-raised;
 elbow.z=mix(elbow.z,-.12+.13*raised);
 if(g.right){g.right[0]=mix(g.right[0],1-raised);g.right[1]*=1-u;g.right[2]*=1-u;}
 const study=w.mode==='talk'?0:w.mode==='visit'?1-ease(t/.9):1;
 g.head.rotation.y=mix(g.head.rotation.y,.51*study);
 g.head.rotation.x+=weight*(.44*study+nod*g.dip);
 g.head.rotation.z+=weight*g.tilt*(.68+nod);
 if(!reduced&&ordinary(w))finishPause(g);
 converse(g,w,weight,reduced);
 const face=g.face?.morphTargetInfluences;
 if(face){
  speakLine(g.face,w.speech,t,reduced);
  face[0]+=weight*(blink*.38+.12);
  face[1]=mix(face[1],w.mode==='visit'?.8:.32+.18*nod);
  face[2]=mix(face[2],w.mode==='visit'?.97:.44+.18*nod);
 }
 if(g.eyes?.morphTargetInfluences)g.eyes.morphTargetInfluences[0]=mix(g.eyes.morphTargetInfluences[0],.52*study);
}

// Offsets in millimetres for each pair of feet, heel then tip.
// The three palm profiles come from the open, posed glove meshes.
// Build the targets once when the visitor arrives, never in the draw loop.
function rigVisitor(bug){
 const mesh=bug.geometry,regions=bug.userData.regions,n=mesh.attributes.position.count;
 const target=()=>new Float32BufferAttribute(new Float32Array(n*3),3);
 const fold=target(),touch=target(),feel=target(),cuff=target();
 const glove=[-.13,.42,.56,.97,.14,.55,1.55,.63,.73,1.13,.21,.59];
 const keeper=[.58,.94,.50,.81,.63,.86,-.06,.06,-.21,0,.04,.07];
 for(const side of [-1,1]){
  const start=regions['feeler'+side],end=regions['feelerEnd'+side];
  for(let k=start;k<end;k++){
   const arc=ease((k-start)/46);
   feel.setXYZ(k,side*.004*arc,.003*arc,-.002*arc);
  }
  for(let j=0;j<3;j++){
   const i=regions['toe'+side+'-'+j];
   // The wrist slopes up towards the base of the thumb.
   const pair=(side<0?0:6)+2*j;
   for(let k=4;k<20;k++){
    const bend=k<8?.17:k<12?.5:1;
    fold.setXYZ(i+k,-side*.007*bend,.009*bend,-(.008+.002*j)*bend);
    const pad=k<16?pair:pair+1;
    touch.setY(i+k,.001*bend*glove[pad]);
    cuff.setY(i+k,.001*bend*keeper[pad]);
   }
  }
 }
 mesh.morphTargetsRelative=true;
 mesh.morphAttributes.position=[fold,touch,feel,cuff];
 bug.updateMorphTargets();
}

// Share a factory, never a renderer, actor or expedition.
let openNursery;
export async function prepareNursery(){
 try{openNursery=(await import('./chapter-one/fernwood/loam.mjs')).opening;}catch{}
}

export function createVisits(objects,scene,loader,glow,kit){
 let art,dead=false,first,coat,loading;
 const site=objects.find(a=>a.poi?.id==='fernwood-landmark');
 let slip,slipLoad,slipRetry=0,request;
 let basin,budding,retry=0,returning,folio;
 function opening(q,actors,options,pos,bringPaper,preview=false){
  if(!q||options.reel?.intro)coat??=trailCoat(actors);
  if(!first&&coat){
   if(q&&!(options.reel?.intro&&options.reel.mode==='talk'))coat.clear();else coat.unpack();
  }
  if(preview)return;
  const w=options.reel;
  const distance=site?site.position.distanceTo(pos):Infinity;
  request=w?.slip?w:null;
  if(!slipLoad&&(w?.slip&&!w.noSheet||q===4&&bringPaper&&distance<36&&performance.now()>slipRetry)){
   const entry=guides.get('fernwood-npc');
   slipLoad=import('./chapter-two/whisperfall/slip.mjs').then(m=>dead?null:m.mount(entry.obj,loader,glow)).then(stage=>{
    if(dead)stage?.dispose();else slip=stage;
   }).catch(e=>{console.warn('Paper unavailable',e);if(request){request.noSheet=true;request.paint()}slipRetry=performance.now()+30000;slipLoad=null});
  }
  if(!basin&&!budding&&distance<45&&performance.now()>retry){
   budding=import('./chapter-one/fernwood/sap.mjs').then(m=>m.createBasin(site.obj,objects,loader)).then(art=>{
    if(dead)art.dispose();else basin=art;
   }).catch(()=>{retry=performance.now()+5000;budding=null;});
  }
  options.basin=basin;
  basin?.set(q,distance,options.map,w);

  if(!first&&!loading&&(!q||w?.intro)){
   const mount=()=>{
    const guide=guides.get('fernwood-npc');
    if(!dead&&guide&&openNursery)first=openNursery(guide.obj,actors,loader,glow,kit,coat);
   };
   if(openNursery)mount();
   else loading=prepareNursery().then(mount);
  }
  first?.set(q,w);
  if((q===3||w?.returnBook)&&distance<50&&!returning&&site){
   returning=import('./chapter-one/fernwood/ink.mjs').then(m=>dead?null:m.doorway(kit,site,loader,glow)).then(stage=>{
    if(dead)stage?.dispose();else folio=stage;
   }).catch(()=>{});
  }
  folio?.show(w);
 }
 const moth=new Group(),offset=new Vector3(),wing=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
 const body=wing.clone(),halo=new Sprite(new SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:AdditiveBlending}));
 const tone=new Color();
 const guides=new Map(objects.filter(x=>x.poi?.kind==='npc').map(x=>[x.poi.id,x]));
 const hover=new Quaternion(),tilt=new Quaternion();
 let left,right,bug;
 // Recolour the warm panes in linear space. Preserve the dark ribs,
 // turquoise eyes, cream dots and red crescents on every local variety.
 wing.onBeforeCompile=shader=>{
  shader.uniforms.paneDye={value:tone};
  shader.fragmentShader='uniform vec3 paneDye;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 paint=texture2D(map,vMapUv).rgb;
    float amber=smoothstep(.08,.39,paint.g)*smoothstep(.04,.31,paint.r-paint.b)
     *(1.-smoothstep(.45,.83,paint.b));
    diffuseColor.rgb*=mix(paint,paint.r*paneDye+paint.b*.31,amber*.89);
   #endif
  `);
 };
 function prepare(){
  if(art)return art;
  const paint=new TextureLoader().loadAsync('./assets/stream/'+PANES+'.webp').catch(()=>null);
  return art=loadSculpture(loader,MOTH,'window.task').then(async model=>{
   const map=await paint;
   model.traverse(o=>{if(o.isMesh){o.material.dispose();if(dead)o.geometry.dispose();}});
   if(dead){map?.dispose();return}
   right=model.getObjectByName('window-wing');right.material=wing;
   const mem=right.geometry,p=mem.attributes.position;
   const curl=new Float32BufferAttribute(new Float32Array(3*p.count),3);
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i),span=p.getX(i);
    const lag=ease((-z+.018)/.116);
    curl.setXYZ(i,-.09*span*lag,.018*lag+.045*span,.01*lag);
   }
   mem.morphTargetsRelative=true;mem.morphAttributes.position=[curl];
   right.updateMorphTargets();
   if(map){
    map.colorSpace=SRGBColorSpace;map.flipY=false;
    wing.map=map;wing.vertexColors=false;
   }
   left=right.clone();left.scale.x=-1;
   bug=model.getObjectByName('window-body');bug.material=body;
   rigVisitor(bug);
   moth.add(bug,left,right,halo);scene.add(moth);
  },error=>{paint.then(map=>map?.dispose());throw error;});
 }
 function update(w,camera,reduced,time){
  moth.visible=false;
  if(slip?.draw(w,camera,reduced))return true;
  if(w?.basin&&basin)return basin.draw(w,camera,reduced);
  const kneel=first?.draw(w,camera,reduced,time);
  if(!w?.keeper)return;
  const item=guides.get(w.id),g=item?.obj.userData.guideRig;
  if(!g?.pivot){w.offline=true;return;}
  if(!w.slip&&!w.margin&&!w.loaded){
   w.loaded=prepare().then(()=>{if(!dead){w.ready=true;tone.set(colors[item.poi.region]);}}).catch(()=>w.offline=true);
  }
  if(kneel||folio?.draw(w,camera,reduced))return;
  poseKeeper(g,w,reduced);
  // The keeper can be approached before its first draw. Refresh the whole arm chain.
  g.pivot.updateMatrixWorld(true);
  const matrix=g.pivot.matrixWorld,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  // The stacked dialogue header needs space above the highest feather
  // even on a short tablet. Blend out the portrait offset as width grows.
  const side=w.side;
  const tablet=side?0:ease((aspect-.66)/.34);
  const span=Math.max(side?.93:.69+.33*tablet,.69/(aspect*(side?.47:1)));
  const z=span/tan;
  camera.up.set(0,1,0).transformDirection(matrix);
  // Follow the hand up. Look down over the open wings, then ease out
  // as the visitor comes alongside the guide. Do not restart on replay.
  const watching=w.mode==='talk'?(w.lower?1-ease((w.time-w.lower)/.68):0):
   w.mode==='visit'?1-ease(w.clock/.93):
   w.repeat||w.mode==='answer'?1:ease((w.clock-.20)/.74);
  const focus=reduced?Number(w.mode==='watch'||w.mode==='answer'):watching;
  // The tilted lens sees the entire hand, including its fingertips.
  // Fit to the available half-screen in landscape and respect the near clip.
  // Leave room for the swept wing tip during the camera push. The
  // widest point comes before touchdown, and varies with stroke phase.
  const margin=focus*(1-focus);
  const perch=Math.max(.514,.192/(tan*aspect*(side?.48:1)))+.46*margin;
  const cx=w.id==='fernwood-npc'?.33:.363;
  const cy=1.204;
  const x=side?.072+span*aspect*.46:.124-.065*tablet;
  const y=side?1.48:1.51-span*(w.shift-.082*tablet);
  const frameX=cx+(side?perch*tan*aspect*.51:0);
  const frameY=cy-(side?0:perch*tan*.22);
  camera.position.set(.204+(frameX-.204)*focus,1.63+(cy+.89*perch-1.63)*focus,
   z+(.62+.456*perch-z)*focus).applyMatrix4(matrix);
  camera.lookAt(aim.set(x+(frameX-x)*focus,y+(frameY-y)*focus,
   (.62+(side?0:perch*tan*.125))*focus+.48*focus*(1-focus)).applyMatrix4(matrix));
  camera.updateMatrixWorld(true);
  if(!w.ready||w.mode==='talk')return;
  const t=w.clock,fly=w.mode==='visit'?ease((t-.16)/1.1):0;
  const arriving=w.mode==='watch'&&!w.repeat?1-ease(t/.93):0;
  const lift=reduced?0:arriving+fly,arc=Math.sin(Math.PI*lift);
  const pulse=w.glowing||w.beat>=0||w.pulse>0;
  const a=reduced?0:w.time;
  // Six feet on the palm. Local +Z is the palm normal and -Y
  // runs from wrist to fingertips. Keep the body planted through a beat.
  const elbow=g['elbow-R'];
  palm.set(0,-.389,.044055).applyMatrix4(elbow.matrixWorld);
  elbow.getWorldQuaternion(moth.quaternion);
  moth.rotateX(Math.PI/2);
  // Peel away to the outside of the wrist. Never sweep through the
  // speaker's eye line on the way to the hovering position.
  local.set(.417+.015*Math.cos(3*a),1.51+.031*Math.sin(4*a),.19*z).applyMatrix4(matrix);
  moth.position.copy(palm).lerp(local,fly);
  g.pivot.getWorldQuaternion(hover);
  offset.set(.051*arriving+.005*arc,.21*arriving+.087*arc,.018*arc).applyQuaternion(hover);
  moth.position.add(offset);
  offset.set(1,0,0);
  hover.multiply(tilt.setFromAxisAngle(offset,-1.07+.08*Math.cos(3*a)));
  offset.set(0,1,0);
  hover.multiply(tilt.setFromAxisAngle(offset,-.18+.48*arc));
  moth.quaternion.slerp(hover,lift);
  const flap=reduced?.32:.32+.13*Math.sin(4*a)+lift*(.18+.38*Math.sin(31*a));
  left.rotation.z=-flap;right.rotation.z=flap;
  left.morphTargetInfluences[0]=right.morphTargetInfluences[0]=reduced?0:
   -.15*Math.cos(4*a)-lift*.84*Math.cos(31*a);
  // Unfurl all six legs before the wings settle. Keep the antennae
  // moving after touchdown, without disturbing the feet or signal.
  const folded=ease(lift/.31);
  const keeper=w.id==='fernwood-npc';
  const glove=!(keeper||w.id==='ember-npc'||w.id==='tideglass-npc');
  bug.morphTargetInfluences[0]=folded;
  bug.morphTargetInfluences[1]=glove?1-folded:0;
  bug.morphTargetInfluences[3]=keeper?1-folded:0;
  bug.morphTargetInfluences[2]=reduced?0:.48+.29*Math.sin(5*a)+.21*Math.sin(9*a+.6);
  const intensity=w.glowing?1.45:pulse?1:.08;
  wing.color.setScalar(.74+intensity*.54);
  halo.scale.setScalar(.075+.10*intensity);halo.material.color.copy(tone);
  halo.material.opacity=.07+.38*intensity;halo.position.set(0,-.010,-.006);
  moth.visible=true;
 }
 return {opening,update,dispose(){
  slip?.dispose();folio?.dispose();basin?.dispose();if(first)first.dispose();else coat?.dispose();
  dead=true;moth.removeFromParent();right?.geometry.dispose();moth.getObjectByName('window-body')?.geometry.dispose();
  wing.map?.dispose();wing.dispose();body.dispose();halo.material.dispose();
 }};
}
