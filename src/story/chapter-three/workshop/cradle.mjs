import {speechBeats,speakLine} from '../../../characters/atelier-motion.mjs';
import {FAREWELL} from '../departure-story.mjs';
// Scene 44. A separate shot on Aven, rendered by the world's own WebGL context.
// Only the shot owns the deck, ship and offerings. Cast geometry belongs to the world.
import * as T from '../../../../vendor/three.module.min.js';
import {animateGuide} from '../../../characters/actor-art.mjs';
import {plateShell} from './shipwright.mjs';
import {mountPoints,twinDrive} from '../flight/departure-fleet.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {OFFER} from '../../chapter-one/fernwood/offer-art.mjs';
import {CRADLE} from './cradle-art.mjs';

export const cast=[
 // region, mark, facing, hand prop
 ['fernwood',-.35,.31,.06,'cedar'],
 ['clover',-1.46,.04,.26,'webbing'],
 ['tideglass',-2.52,-.43,.28,'valve'],
 ['sunstone',-3.51,-.66,.35,'glass'],
 ['shell',.81,.15,-.12,'chart'],
 ['northlight',5.06,-1.28,-.35],
 ['ember',3.67,-.83,-1.08]
];
const replies=FAREWELL.map(([,text],i)=>speechBeats(text,cast[i][0]));
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
let css;
function styles(){return css??=new Promise((ok,fail)=>{
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('../../../styles/cradle.css',import.meta.url);
 link.onload=ok;link.onerror=()=>{css=null;link.remove();fail(Error('Missing caption styles'));};document.head.append(link);
})}
function clean(models,map){
 const owned=new Set();
 for(const group of models)group.traverse(o=>{
  if(o.geometry)owned.add(o.geometry);
  if(o.material){
   owned.add(o.material);
   for(const value of Object.values(o.material))if(value?.isTexture)owned.add(value);
  }
 });
 for(const o of owned)o.dispose();
 map?.dispose();
}
function scenery(scene,people){
 const hemi=new T.HemisphereLight(0xffebea,0xb795be,1.56);
 const sun=new T.DirectionalLight(0xffdbac,2.08);
 sun.position.set(-4,4,3);
 const rim=new T.DirectionalLight(0xffa44b,4.3);
 rim.position.set(-2,3,-5);
 scene.add(hemi,sun,rim);
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 localUV;
 void main(){localUV=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
 fragmentShader:`varying vec2 localUV;void main(){
 gl_FragColor=vec4(.019,.014,.06,.77*(1.-smoothstep(.01,.25,dot(localUV,localUV))));
 #include <colorspace_fragment>
 }`});
 const plane=new T.PlaneGeometry();
 const group=new T.Group();
 for(const actor of [...people,null]){
  const mesh=new T.Mesh(plane,shade);mesh.rotation.x=-Math.PI*.5;
  mesh.position.copy(actor?actor.position:{x:1,z:-2.15,y:0});mesh.position.y=.012;
  mesh.scale.set(actor?1.32:6,actor?.87:4.8,1);group.add(mesh);
 }
 scene.add(group);return group;
}
// Each joint is relative to its parent. The palm datum is shared with the moth encounter.
const nod=[.08,-.04,.06,.02,.12,-.21,-.055];
const gestures=[
 [-.44,.14,-1.35,-.13],[-.38,.09,-1.13,-.39],[-.54,.12,-1.21,-.30],
 [-.44,.08,-1.45,-.27],[-.5,.12,-1.30,-.22],[-.04,.13,-.36,.04],[-.14,.115,-.2,-.08]
];
const palm=new T.Vector3(),hinge=new T.Vector3(),back=new T.Vector3(),aim=new T.Vector3(),wrist=new T.Vector3(),axis=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3();
const frame=new T.Matrix4(),bend=new T.Quaternion(),rotation=new T.Quaternion();
function reach(g,point,dir,weight,key='R',hullTap=false){
 // Solve shoulder, elbow and flat palm at the provided contact position.
 const arm=g['arm-'+key],fore=g['elbow-'+key];
 const span=.32,hand=hullTap?.32:.383;
 const distance=Math.min(span+hand-.001,point.distanceTo(arm.position));
 axis.subVectors(point,arm.position).normalize();
 const along=(distance*distance+span*span-hand*hand)/(2*distance);
 hinge.set(key==='R'?.62:-.62,-1,hullTap?-.15:.34);hinge.addScaledVector(axis,-hinge.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,span*span-along*along))).addScaledVector(axis,along);
 rotation.setFromUnitVectors(wrist.set(0,-1,0),back.copy(hinge).normalize());
 arm.quaternion.slerp(rotation,weight);
 back.copy(arm.position).add(hinge).sub(point).normalize();
 side.crossVectors(back,dir).normalize();
 normal.crossVectors(side,back);
 rotation.copy(arm.quaternion).invert().multiply(bend.setFromRotationMatrix(frame.makeBasis(side,back,normal)));
 fore.quaternion.slerp(rotation,weight);
 if(hullTap){
  const pitch=weight*Math.asin(Math.max(-1,Math.min(1,-back.dot(dir))));
  g.left[1]=Math.sin(pitch);
  g.left[2]=1-Math.cos(pitch);
 }

}
// The cut stem follows the pads across the four fingers. Its local up
// points out of the palm. No world-space offset as the forearm turns.
const cedarSeat=new T.Vector3(0,-.438,.0255);
const cedarGrip=new T.Quaternion(Math.SQRT1_2,0,0,Math.SQRT1_2);
// Both palms share a moving frame until the cedar clears Mira's fingertips.
const palmUp=new T.Quaternion(0,Math.SQRT1_2,Math.SQRT1_2,0);
const turnCedar=new T.Quaternion();
// Curl only beyond the proximal joints. One relative target, shared by
// the four digits, with more closure on the shorter outside fingers.
function curlGlove(mesh){
 const {geometry:geo,userData:{regions:r,splitStart,parents}}=mesh;
 const p=geo.attributes.position,delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<r.finger0||k>=r.thumb)continue;
  const digit=Math.floor((k-r.finger0)/24);
  const y=p.getY(i)+.117,z=p.getZ(i)-.008;
  const a=-[.78,.82,.81,.87][digit]*ease((-y+.006)/.043);
  delta.setXYZ(i,0,y*(Math.cos(a)-1)-z*Math.sin(a),y*Math.sin(a)+z*(Math.cos(a)-1));
 }
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[delta];
 mesh.updateMorphTargets();
}
function receiveCedar(mira,glove,s){
 const g=mira.userData.guideRig,gift=mira.gift;
 const approach=ease((s-2.4)/.78),roll=ease((s-3.14)/.55),take=ease((s-3.69)/.9);
 const look=ease((s-2.31)/.86)*(1-ease((s-3.78)/.77));
 glove.morphTargetInfluences[0]=ease((s-3.74)/.54);
 g.head.rotation.x+=.29*look;
 g.head.rotation.y+=.15*look;
 g['arm-R'].rotation.x+=.30*take;
 g['elbow-R'].rotation.x+=.53*take;
 g.right[0]=.55*take;
 const z=.139*roll;
 // Trace the rise and fall of the two sets of pads, measured in metres.
 const pad=.0048*ease(z/.02)+.0022*ease((z-.02)/.028)
  -.0013*ease((z-.054)/.011)+.0014*ease((z-.065)/.016)
  -.0043*ease((z-.083)/.04)-.0028*ease((z-.125)/.014);
 glove.quaternion.copy(gift.quaternion).multiply(palmUp);
 glove.position.copy(gift.position).add(aim.set(-.001-.33*(1-approach),-.026-.95*(1-approach),.251+.35*(1-approach)).applyQuaternion(gift.quaternion));
 gift.position.add(aim.set(0,pad,z).applyQuaternion(gift.quaternion));
 if(take){
  // Pivot around the cut stem, keeping the cedar below the eyes.
  const q=turnCedar.setFromAxisAngle(aim.set(0,1,0),-.39*take);
  glove.position.sub(gift.position).applyQuaternion(q);
  gift.quaternion.premultiply(q);
  glove.quaternion.premultiply(q);
  gift.position.add(aim.set(-.149*take,-.058*take+.05*Math.sin(Math.PI*take),.39*take));
  glove.position.add(gift.position);
 }
}
// The sleeve moves over the short edge of the paper. Both faces clear
// the folds. Only after the bottom seam takes the weight does Nori let go.
const pouchGrip=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
 new T.Vector3(0,1,0),new T.Vector3(-1,0,0),new T.Vector3(0,0,1)));
// Fingers behind the leather, thumb over its bound edge. Separate relative
// pose for a sideways grip, keeping Mira's cupped hand untouched.
function wrapSleeve(mesh){
 const {regions:r,splitStart,parents}=mesh.userData;
 const geo=mesh.geometry,p=geo.attributes.position;
 const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(.393,.642,-.97).normalize(),new T.Vector3(-.58,.58,.91).normalize());
 for(let j=0;j<p.count;j++){
  const k=j<splitStart?j:parents[j-splitStart];
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
  if(k>=r.gauntlet||k<r.wrist){
   const h=Math.hypot(x,y,z);
   const roll=k>=r.gauntlet?ease((h-.035)/.077):ease((y+.008)/.05);
   aim.set(x,y,z).applyQuaternion(turn);
   delta.setXYZ(j,roll*(aim.x-x),roll*(aim.y-y),roll*(aim.z-z));
  }else if(k>=r.thumb){
   const ring=Math.floor((k-r.thumb)/7);
   delta.setXYZ(j,-.017*ease(ring/5),[0,.012,.021,.011,-.012,-.021][ring],[0,.014,.038,.060,.057,.049][ring]);
  }else if(k>=r.finger0){
   const ring=Math.floor((k-r.finger0)%24/6);
   delta.setZ(j,[0,.005,.0007,.001][ring]);
  }
 }
 // Recompute the glove’s wrapped normals without altering the existing cedar pose.
 const temp=new T.BufferGeometry();
 const shaped=p.clone(),n=geo.attributes.normal;
 temp.setIndex(geo.index);temp.setAttribute('position',shaped);
 geo.morphAttributes.position.push(delta);
 for(let j=0;j<p.count;j++){
  aim.fromBufferAttribute(p,j).add(back.fromBufferAttribute(delta,j));
  shaped.setXYZ(j,aim.x,aim.y,aim.z);
 }
 temp.computeVertexNormals();
 const diff=temp.attributes.normal;
 for(let j=0;j<p.count;j++){
  aim.fromBufferAttribute(diff,j).sub(back.fromBufferAttribute(n,j));
  diff.setXYZ(j,aim.x,aim.y,aim.z);
 }
 geo.morphAttributes.normal=[new T.Float32BufferAttribute(new Float32Array(p.count*3),3),diff.clone()];
 temp.dispose();
 mesh.updateMorphTargets();
}
function fileCard(nori,sleeve,glove,s){
 const card=nori.gift,g=nori.userData.guideRig;
 const rise=ease((s-1.16)/.77),seat=ease((s-2.15)/.31),release=ease((s-2.46)/.55);
 const stow=ease((s-3.02)/.74),look=ease((s-1.12)/.6)*(1-ease((s-3.28)/.63));
 g.head.rotation.x+=.26*look;g.head.rotation.y+=.16*look;
 g['arm-R'].rotation.x+=.38*release;
 g['elbow-R'].rotation.x+=.36*release;
 g.right[0]=.6*release;
 const away=ease((s-4.02)/.95);
 const x=-.256+.108*ease((s-1.92)/.23)+.044*seat+.196*stow;
 // Ease back toward the explorer. Use the unmodified hand frame throughout
 // the release, so an interrupted or replayed shot has no state to unwind.
 card.position.add(aim.set(-.11*stow-.082*ease((s-2.62)/.51),
  -.036*stow-.043*release,.115*stow+.1*release).applyQuaternion(card.quaternion));
 card.position.x-=.86*away;
 card.position.y-=1.18*away;
 sleeve.position.copy(card.position).add(aim.set(x,-.73*(1-rise)+.009*seat,.34*(1-rise)).applyQuaternion(card.quaternion));
 sleeve.quaternion.copy(card.quaternion);
 glove.quaternion.copy(card.quaternion).multiply(pouchGrip);
 glove.position.copy(sleeve.position).add(aim.set(-.391,.016,-.057).applyQuaternion(card.quaternion));
 glove.morphTargetInfluences[0]=0;glove.morphTargetInfluences[1]=1;
}
const strap=new T.Quaternion(.58597,.3289,.28205,.68477).normalize();
const paper=new T.Quaternion(.67295,.14997,.01691,.72413).normalize();
const buckleOrigin=new T.Vector3(.0868,-.44986,.0728);
const strapSeat=new T.Vector3(.034,0,-.030),paperSeat=new T.Vector3(0,-.036,.020);
function pose(actor,i,active,t,s,reduced,viewer){
 const focus=active===i;
 if(i===5){
  actor.rotation.y=focus?.36:cast[i][3];
  actor.updateMatrixWorld(true);
 }
 const beat=reduced?1:ease(s/.64),breathe=reduced?0:Math.sin(t*2.6+i);
 const lift=focus?.68+.32*beat:0;
 const g=actor.userData.guideRig;
 g.pending=false;g.near=true;g.wave=0;
 animateGuide(actor,t,viewer,.033,reduced,true);
 const turn=focus?0:Math.max(-.5,Math.min(.5,(cast[active][1]-cast[i][1])*.35));
 const x=reduced?0:Math.sin(Math.min(1,s/1.22)*Math.PI);
 g.head.rotation.set(focus?nod[i]+(i===5?-.12:.13)*x+.019*breathe:0,turn+(focus&&i===5?.61:0),focus?g.tilt*(.82+x):0);
 const face=g.face?.morphTargetInfluences;
 if(face){
  speakLine(g.face,focus?replies[i]:null,s,reduced);
  face[1]=focus?.34+.44*x:.14;
  face[2]=focus?(i===1?.95:.54)+.08*breathe:.24;
 }
 const [a,b,c,d]=gestures[i];

 g['arm-R'].rotation.set(-.085+(a+.085)*lift+.02*breathe,-.055*lift,(i===0?.181:.096)*(1-lift)+b*lift);
 g['elbow-R'].rotation.set(-.13+(c+.13)*lift-.11*x*lift,0,-.04+(d+.04)*lift);
 if(g.right)g.right[0]=1-lift;
 const two=focus&&i>=1&&i<=3?lift:0;
 g['arm-L'].rotation.set(-.06-.58*two,-.19*two,i===0?-.181:-.125-.03*two);
 g['elbow-L'].rotation.set(-.12-1.19*two-.12*x*two,0,.65*two);
 if(g.left)g.left[0]=1-two;
 if(i===6){
  g.left[1]=g.left[2]=0;
  if(focus){
   // Rook's left palm rests on the outer curve. Solve the cuff first, then
   // extend the fingers along the metal instead of driving them through it.
   const lift=reduced?1:ease(s/.46)*(1-ease((s-1.18)/.56));
   const tap=reduced?1:Math.max(0,Math.cos(Math.min(Math.PI,Math.abs(s-.57)*8)),Math.cos(Math.min(Math.PI,Math.abs(s-1.06)*8)));
   g.head.rotation.y=.83-.84*lift;
   g['arm-L'].position.x=-.273+.044*lift;
   palm.set(3.094,1.49,-1.402).addScaledVector(aim.set(.908,0,.418),.029+.134*(1-tap));
   actor.worldToLocal(palm);
   aim.negate().applyAxisAngle(wrist.set(0,1,0),-actor.rotation.y);
   reach(g,palm,aim,lift,'L',true);
   g.left[0]=1-lift;
   g.right[0]=1;
  }else g['arm-L'].position.x=-.273;
 }
 if(two){
  g['elbow-R'].rotation.z-=(i===2?.41:.49)*two;
  if(i===1)g['arm-R'].rotation.x-=.078*x;
  // Hold the fitting on the far side of the hand rather than against the wrist.
  if(i===2)g['arm-R'].rotation.x+=.11*x;
 }
 if(actor.gift){
  actor.gift.visible=focus;
  if(focus){
   if(i===4&&!reduced){
    // Nori feeds the first corner into the sleeve with her forearm.
    g['arm-R'].rotation.y-=.149*ease((s-1.91)/.55)*(1-ease((s-2.62)/.51));
   }
   const arm=g['elbow-R'];
   arm.updateWorldMatrix(true,false);
   if(i===0){
    g.right[0]=0;
    if(!reduced){
     // Lead with the elbow and turn the palm toward the waiting hand.
     const tip=ease((s-2.72)/.68)*(1-ease((s-3.64)/.81));
     arm.rotation.x+=.17*tip;
     arm.updateWorldMatrix(true,false);
    }
    actor.gift.position.copy(cedarSeat).applyMatrix4(arm.matrixWorld);
    actor.gift.quaternion.setFromRotationMatrix(arm.matrixWorld).multiply(cedarGrip);
   }else if(i===1||i===4){
    // Lock the prop in the hand's local frame through the whole lift.
    g.right[0]=0;
    const gift=actor.gift;
    const grip=i===1?strap:paper;
    gift.quaternion.setFromRotationMatrix(arm.matrixWorld).multiply(grip);
    if(i===1)gift.position.copy(buckleOrigin);
    else gift.position.set(.02165,-.40856,.1166);
    gift.position.applyMatrix4(arm.matrixWorld);
    gift.position.add(aim.copy(i===1?strapSeat:paperSeat).applyQuaternion(gift.quaternion));
   }else{
    actor.gift.position.set(.005,-.39,.027).applyMatrix4(arm.matrixWorld);
    actor.gift.position.y+=i===2?.123:.137;
    if(i===3)actor.gift.position.addScaledVector(aim.set(0,0,1).applyQuaternion(actor.quaternion),.092);
    actor.gift.rotation.set(i===3?.81:i===2?.14:-.06,cast[i][3]+(i===2?x*.45:0),i===2?.4*x:-.1);
   }
   if(two){
    // Buckle, lip of the wheel and scope casing, in prop space.
    if(i===1)palm.set(-.079-.016*(1-beat)-.009*(1-ease((s-.285)/.08)),-.013,.057+.026*(1-beat)+.018*(1-ease((s-.30)/.07)));
    if(i===2)palm.set(-.148,.09,.010);
    if(i===3)palm.set(-.090,.070,.033);
    palm.applyQuaternion(actor.gift.quaternion).add(actor.gift.position);
    actor.worldToLocal(palm);
    const release=reduced?1:ease((s-.88)/.49);
    const contact=ease(s/.32)*(1-release);
    g.left[0]=release;
    g['arm-L'].rotation.set(-.31,-.08,-.16);
    g['elbow-L'].rotation.set(-.68,0,.23);
    reach(g,palm,aim.set(.88,-.34,-.44),contact,'L');
   }
  }
 }
}
// Brief palm transient, then the two damped resonances of the hollow shell.
export function hull(rate){
 const a=new Float32Array(Math.ceil(rate*.31));
 let n=91;
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  n=(Math.imul(n,1664525)+1013904223)>>>0;
  a[i]=Math.min(1,t*1400)*(.59*Math.sin(808*t)*Math.exp(-23*t)+.18*Math.sin(2153*t)*Math.exp(-30*t)+.45*(n/2147483648-1)*Math.exp(-136*t));
 }
 return a;
}
export async function createShot({kit,loader,aster,knock}){
 const names=Object.keys(mountPoints);
 const work=await Promise.allSettled([
  styles(),new T.TextureLoader().loadAsync('./assets/lastlight.webp'),
  new T.TextureLoader().loadAsync('./assets/tideline.webp'),
  loadSculpture(loader,OFFER,'offer.task'),
  loadSculpture(loader,CRADLE,'cradle.task'),
  ...names.map(async name=>plateShell((await loader.loadAsync('./assets/'+name+'.task')).scene,name))
 ]);
 const [,sky,card,offer,art,...parts]=work.map(x=>x.value);
 const owned=[offer,art,...parts].filter(Boolean);
 const failure=work.find(x=>x.status==='rejected');
 if(failure){card?.dispose();clean(owned,sky);throw failure.reason;}
 card.colorSpace=T.SRGBColorSpace;card.flipY=false;
 art.getObjectByName('chart').material=new T.MeshBasicMaterial({map:card,vertexColors:true,side:T.DoubleSide});
 return compose({kit,parts,sky,art,offer,owned,names,aster,knock});
}
// Reuse the two wave channels for extension about the wrist crease.
function fitPalm(actor){
 const mesh=actor.getObjectByName('trade-ember-elbow-L');
 const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
 const [rest,sine,radius]=geo.morphAttributes.position;
 const normals=geo.attributes.normal;
 const sn=new T.Float32BufferAttribute(new Float32Array(3*p.count),3),cn=sn.clone();
 geo.morphAttributes.normal=geo.morphAttributes.position.map((_,i)=>i===1?sn:i===2?cn:sn.clone());
 const {regions,splitStart,parents}=mesh.userData;
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<regions.wrist)continue;
  // Ease the cupped thumb open for the slap. Preserve its resting shape.
  if(k>=regions.thumb){
   const spread=ease((k-regions.thumb)/35)*.023;
   p.setZ(i,p.getZ(i)-spread);
   rest.setZ(i,rest.getZ(i)+spread);
  }
  const y=p.getY(i)+.32,z=p.getZ(i);
  sn.setXYZ(i,0,-normals.getZ(i),normals.getY(i));
  cn.setXYZ(i,0,-normals.getY(i),-normals.getZ(i));
  sine.setXYZ(i,0,-z,y);
  radius.setXYZ(i,0,-y,-z);
 }
 return geo;
}
// Shape Jun’s pinching grip in strap space, once, including UV seam duplicates.
function strapHand(actor){
 const mesh=actor.getObjectByName('trade-clover-elbow-R');
 const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
 const {regions:r,splitStart,parents}=mesh.userData;
 const inv=strap.clone().invert(),rest=geo.morphAttributes.position[0];
 for(let j=0;j<p.count;j++){
  const k=j<splitStart?j:parents[j-splitStart];
  if(k<r.finger0)continue;
  const q=aim.fromBufferAttribute(p,j).sub(buckleOrigin).applyQuaternion(inv).sub(strapSeat);
  const start=back.copy(q);
  if(k>=r.thumb){
   const reach=ease((k-r.thumb-7)/27);
   q.z+=.0265*reach;
   q.x-=.039*ease((k-r.thumb-22)/13);
  }else{
   // Curl the index and middle fingers around the back of the leather.
   const phalanx=Math.floor((k-r.finger0)%24/6);
   if(k<r.finger1)q.z-=[0,.002,.028,.033][phalanx];
   else if(k<r.finger2)q.z-=[0,0,.014,.02][phalanx];
  }
  q.sub(start).applyQuaternion(strap);
  p.setXYZ(j,p.getX(j)+q.x,p.getY(j)+q.y,p.getZ(j)+q.z);
  rest.setXYZ(j,rest.getX(j)-q.x,rest.getY(j)-q.y,rest.getZ(j)-q.z);
 }
 // Small fold and fingertip triangles need float precision while summing
 // area-weighted normals. Keep the shared, compressed rest pose intact.
 geo.deleteAttribute('normal');
 geo.computeVertexNormals();
 return geo;
}
export function compose({kit,parts,sky,art,offer,aster,knock,owned=[offer,art,...parts],names=Object.keys(mountPoints)}){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(40,1,.035,70);
 sky.colorSpace=T.SRGBColorSpace;scene.background=sky;
 // Share the same ocean painting and geography used in Aven’s telescope.
 const pale=aster?.clone();
 if(pale){
  pale.geometry.computeBoundingSphere();
  pale.scale.setScalar(.34/pale.geometry.boundingSphere.radius);
  scene.add(pale);
 }
 const material=art.getObjectByName('landing').material;
 material.side=T.DoubleSide;material.roughness=.76;

 const glove=offer.getObjectByName('receiving-glove');
 const sleeve=offer.getObjectByName('chart-sleeve');
 sleeve.material=sleeve.material.clone();
 sleeve.material.roughness=.78;
 curlGlove(glove);wrapSleeve(glove);
 glove.material.roughness=.79;
 scene.add(art,offer);
 const ship=new T.Group();
 for(const [i,part]of parts.entries()){
  const name=names[i];part.position.fromArray(mountPoints[name]);
  if(name==='wayfarer-drive')twinDrive(part);
  ship.add(part);
 }
 ship.position.set(1,.014,-2.15);ship.rotation.y=-.3;
 scene.add(ship);
 const viewer=new T.Vector3(0,1.6,4);
 const people=cast.map(([region,x,z,yaw,prop])=>{
  const actor=kit.getObjectByName('npc-'+region).clone(true);
  actor.position.set(x,.012,z);actor.rotation.set(0,yaw,0);actor.visible=true;
  scene.add(actor);actor.updateMatrixWorld(true);
  actor.gift=prop&&art.getObjectByName(prop);
  animateGuide(actor,0,viewer,0,true,true);return actor;
 });
 const hand=fitPalm(people[6]),pinch=strapHand(people[1]);
 const shadows=scenery(scene,people);
 owned.push(shadows);
 let t=0,page=-1,s=0;
 const target=new T.Vector3();
 return {
  scene,lens,people,
  draw(renderer,aspect,dt,active,reduced,full){
   if(active!==page){s=0;page=active;}
   if(active===6&&knock){
    if(s<.57&&s+dt>=.57)knock(hull,1);
    if(s<1.06&&s+dt>=1.06)knock(hull,.94);
   }
   t+=dt;s+=dt;
   for(let i=0;i<people.length;i++)pose(people[i],i,active,t,s,reduced,viewer);
   glove.morphTargetInfluences[1]=0;
   glove.visible=active===0&&!full&&!reduced&&s>2.4;
   if(glove.visible)receiveCedar(people[0],glove,s);
   sleeve.visible=active===4&&!full&&!reduced&&s>1.16&&s<4.97;
   if(sleeve.visible){glove.visible=true;fileCard(people[4],sleeve,glove,s)}
   if(active===4&&!full&&!reduced&&s>=4.97){
    // Once stowed, keep the hand relaxed until the next speaker.
    const g=people[4].userData.guideRig;
    people[4].gift.visible=false;
    g['arm-R'].rotation.x+=.38;g['elbow-R'].rotation.x+=.36;g.right[0]=.6;
   }
   const actor=people[active],portrait=aspect<1;
   const horizontal=aspect>=1.1&&renderer.domElement.clientHeight<=520;
   const wide=full?1:active===0&&!reduced?1-ease((s-.8)/1.23):0;
   const receiving=active===0&&glove.visible?ease((s-2.4)/.94):0;
   const height=Math.max(horizontal?1.36+.31*receiving:1.73,(active===6?1.32:1.06)/aspect);
   const span=height+(Math.max(5.4,9.96/aspect)-height)*wide;
   const yaw=(active===3?-.13:active===6?-.41:actor.rotation.y*.49)*(1-wide);
   const range=.5*span/Math.tan(lens.fov*Math.PI/360);
   const shift=horizontal?-.065+.093*receiving:portrait?.04:.015+.03*receiving;
   target.copy(actor.position).multiplyScalar(1-wide);
   target.x+=.72*wide;
   target.y=1.36-shift*height+wide*(1.1-height*.07);
   // In portrait, frame the whole sprig beside Mira, including the outer tips.
   target.x+=(active===6?-.24:active===3?.05:active===0&&portrait?.119:.021)*(1-wide);
   if(active===4&&!full){
    // Leave a clear strip for the extra line of handwriting on short phones.
    const compact=portrait&&renderer.domElement.clientHeight<=685;
    const show=sleeve.visible?ease((s-1.16)/.83)*(1-ease((s-4.34)/.63)):0;
    target.y-=(compact?.142:0)+(horizontal?.046:compact?.056:.026)*show;
    target.x+=.025-.085*show;
   }
   const push=horizontal?.212*span*aspect*(1-wide):0;
   target.x+=push*Math.cos(yaw);
   target.z-=push*Math.sin(yaw);
   lens.aspect=aspect;
   lens.position.set(target.x+range*Math.sin(yaw),target.y+.11+wide*(1.1+span*.17),target.z+range*Math.cos(yaw));
   lens.lookAt(target);lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
   if(pale){
    pale.visible=active===5;
    if(pale.visible){
     // Compose Aster in the sky beyond Eira’s eyeline, clear of the captions.
     const x=horizontal?.11:portrait?.66:.5;
     pale.position.set(x,.61,.7).unproject(lens).sub(lens.position).setLength(21).add(lens.position);
    }
   }
   const width=Math.min(1,aspect/2);
   sky.repeat.set(width,width*2/aspect);sky.offset.set((1-width)*(.5-yaw*.9),.5-.5*sky.repeat.y);
   renderer.render(scene,lens);
  },
  dispose(){pinch.dispose();hand.dispose();clean(owned,sky)}
 };
}
