import {distantKerchief} from './wayfinder-motion.mjs';
import {freeHem} from './atelier-motion.mjs';
import {ATELIER} from '../rendering/atelier-assets.mjs';
import {tailorExplorer,stitch} from './cast-tailoring.mjs';
import {explorerRig} from './explorer-animation.mjs';
import {Group,BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,SkinnedMesh,Skeleton,Vector3,Matrix4,Euler} from '../../vendor/three.module.min.js';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// Continuous cloth across the existing hinges; weights deform on the GPU.
// Keep hands, boots and every vehicle attachment on the original joint chain.
function garment(upper,hinge,profiles,material,root){
 const positions=[],indices=[],bones=[],weights=[],N=20,rows=[];
 for(let j=0;j<profiles.length-1;j++)for(let k=0;k<4;k++){
  const t=k/4,a=profiles[Math.max(0,j-1)],b=profiles[j],c=profiles[j+1],d=profiles[Math.min(profiles.length-1,j+2)];
  rows.push(b.map((_,q)=>.5*(2*b[q]+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t*t*t)));
 }
 rows.push(profiles.at(-1));root.updateMatrixWorld(true);
 const transform=new Matrix4().copy(root.matrixWorld).invert().multiply(upper.matrixWorld),v=new Vector3();
 for(const [y,rx,rz,z] of rows)for(let i=0;i<N;i++){
  // Sleeve fullness, trouser creases and staggered gathers above each elbow.
  const angle=i/N*Math.PI*2;
  const fold=Math.exp(-Math.pow((y-hinge.position.y)/.16,2));
  const drape=1+.028*Math.sin(angle*6+y*4)+.071*fold*Math.cos(y*68+1.25*Math.sin(angle*2));
  v.set(rx*drape*Math.cos(angle),y,z+rz*drape*Math.sin(angle)).applyMatrix4(transform);positions.push(...v.toArray());
  const lower=smooth((hinge.position.y+.10-y)/.20);bones.push(0,1,0,0);weights.push(1-lower,lower,0,0);
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=b+N,d=a+N;indices.push(a,b,d,b,c,d);}
 const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 geometry.setAttribute('skinIndex',new Uint16BufferAttribute(bones,4));geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
 const mesh=new SkinnedMesh(geometry,material);mesh.name=upper.name+'-continuous-cloth';mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new Skeleton([upper,hinge]));return mesh;
}
// The artist's unbroken folds run across the hinge. Bind in model space
// after assigning the player dye, never mutate the shared GLB.
function tailoredCloth(source,upper,hinge,root){
 root.updateMatrixWorld(true);
 const geometry=source.geometry.clone(),p=geometry.attributes.position;
 const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
 for(let i=0;i<p.count;i++){
  const q=smooth((hinge.position.y+.092-p.getY(i))/.184);
  ids[4*i+1]=1;weights[4*i]=1-q;weights[4*i+1]=q;
 }
 geometry.applyMatrix4(new Matrix4().copy(root.matrixWorld).invert().multiply(source.matrixWorld));
 geometry.setAttribute('skinIndex',new Uint16BufferAttribute(ids,4));
 geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
 const mesh=new SkinnedMesh(geometry,source.material);
 mesh.name=upper.name+'-continuous-cloth';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 source.removeFromParent();root.add(mesh);root.updateMatrixWorld(true);
 mesh.bind(new Skeleton([upper,hinge]));
 return mesh;
}
// The belt stays on the torso. Below it, let each skirt panel follow its
// thigh. Keep the two sides independent during opposing strides.
function fitPanels(positions,indices,weights,first,count,chest,left,right,split=true){
 for(let i=first;i<first+count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
  const side=!split?smooth((x+.08)/.16):+(x>0);
  // The turned hem and its lining are a pair of independent panels.
  // Leave slightly more slack at the front so the hem clears the belt
  // when the knee comes up; retain centre ease for older, uncut coats.
  const span=.136+.023*smooth((z+.12)/.26);
  const share=!split?.79*smooth((1.01-y)/.245):first?smooth((1.012-y)/.2):.831*smooth((.985-y)/span);
  const start=4*i;
  indices[start]=chest;indices[start+1]=left;indices[start+2]=right;
  weights[start]=1-share;weights[start+1]=share*(1-side);weights[start+2]=share*side;
 }
}
function bindCoat(root,chest,src){
 const geo=src.geometry.clone(),p=geo.attributes.position;
 freeHem(geo);
 const indices=new Uint16Array(4*p.count),weights=new Float32Array(4*p.count);
 const legs=['L','R'].map(s=>root.getObjectByName('explorer-leg-'+s)).sort((a,b)=>a.position.x-b.position.x);
 fitPanels(p,indices,weights,0,p.count,0,1,2);
 geo.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4));
 geo.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
 const mesh=new SkinnedMesh(geo,src.material);
 mesh.name=src.name;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 src.removeFromParent();root.add(mesh);root.updateMatrixWorld(true);
 mesh.bind(new Skeleton([chest,...legs]));
 return mesh;
}
// The cross-body pouch hangs off the sling, over the left thigh. Build one
// shared outward swing, independent of each wearer's scarf and pack.
function swing(mesh,total,first,from,to){
 const {parents,splitStart}=mesh.userData,p=mesh.geometry.attributes.position;
 const fold=new Float32BufferAttribute(new Float32Array(3*total),3);
 const turn=new Matrix4().makeRotationFromEuler(new Euler(-1.48,-.37,.14,'ZYX'));
 const pivot=new Vector3(-.182,1.05,.142),at=new Vector3(),delta=new Vector3();
 fold.name='satchel';
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<from||k>=to)continue;
  at.fromBufferAttribute(p,i).sub(pivot);
  delta.copy(at).applyMatrix4(turn).sub(at);
  fold.setXYZ(first+i,delta.x,delta.y+.034,delta.z+.017);
 }
 return fold;
}
function liftSatchel(rig){
 const {scarf,wrap,chest,sides}=rig;
 const r=scarf?.userData.regions;
 if(!wrap||!(r?.pouch<r?.endPouch))return;
 const attrs=scarf.geometry.morphAttributes.position,p=scarf.geometry.attributes.position;
 if(attrs.length===2){
  attrs.push(swing(scarf,p.count,0,r.pouch,r.endPouch));
 }
 scarf.updateMorphTargets();
 const left=sides.find(s=>s.leg.position.x<0).leg;
 // Account for torso lean into turns. Keep a little space for the folded
 // cloth even when the leg trails behind; no new draw or per-frame vectors.
 rig.wrap=pitch=>{
  wrap(pitch);
  const weight=chest.rotation.x-left.rotation.x;
  const lift=Math.min(1,.11+Math.max(0,weight+.6*chest.rotation.z)*.57);
  scarf.morphTargetInfluences[2]=lift;
  if(rig.farPouch)rig.farPouch[0]=lift;
 };
}
export function installExplorerSkin(actor){
 const root=actor.root;if(root.getObjectByName('explorer-chest'))return actor;
 // Legacy fallback artwork keeps its own meshes.
 if(!root.getObjectByName('explorer__actor-cloth'))return actor;
 const chest=new Group();chest.name='explorer-chest';chest.position.y=1.02;
 const upper=root.children.filter(o=>/^explorer-(head|arm-[LR])$/.test(o.name)||o.isMesh&&o.material?.name!=='actor-trousers');
 root.add(chest);for(const child of upper){chest.add(child);child.position.y-=1.02;}
 if(root.getObjectByName('tailored-breeches'))actor.coat=bindCoat(root,chest,root.getObjectByName('explorer__actor-cloth'));
 actor.skinMeshes=[];
 for(const side of ['L','R'])for(const arm of [false,true]){
  const upper=root.getObjectByName(`explorer-${arm?'arm':'leg'}-${side}`),hinge=root.getObjectByName(`explorer-${arm?'elbow':'knee'}-${side}`),name=arm?'actor-cloth':'actor-trousers';
  const cut=upper.children.find(o=>o.name===(arm?'tailored-sleeve':'tailored-breeches'));
  if(cut){actor.skinMeshes.push(tailoredCloth(cut,upper,hinge,root));continue;}
  const pieces=[...upper.children,...hinge.children].filter(o=>o.isMesh&&o.material?.name===name);
  if(!pieces.length)continue;
  const profiles=arm?[[.045,.045,.05,0],[0,.097,.094,0],[-.14,.089,.084,0],[-.30,.066,.065,0],[-.36,.077,.075,0],[-.48,.062,.062,0],[-.565,.053,.049,0]]:[[.045,.106,.124,0],[-.04,.118,.123,0],[-.18,.104,.105,0],[-.34,.081,.084,0],[-.40,.076,.074,0],[-.49,.084,.082,-.006],[-.60,.066,.060,-.008],[-.735,.053,.05,0]];
  const mesh=garment(upper,hinge,profiles,pieces[0].material,root);actor.skinMeshes.push(mesh);for(const p of pieces)p.removeFromParent();
 }
 if(root.getObjectByName('costume-explorer')){
  // Capture the authored sole hull before packing its vertices in the shared trim.
  actor.rig=explorerRig(root);
  tailorExplorer(actor);
  liftSatchel(actor.rig);
 }
 return actor;
}
export function disposeExplorerSkin(actor){actor.coat?.skeleton.dispose();actor.coat?.geometry.dispose();actor.partySuit?.low.geometry.dispose();actor.partySuit?.low.skeleton.dispose();actor.partySuit=null;actor.trim?.skeleton.dispose();actor.trim?.geometry.dispose();for(const mesh of actor.skinMeshes||[]){mesh.geometry.dispose();mesh.skeleton.dispose();}}

// Build a low-density weighted suit once when a companion joins. The original
// rig still animates every socket, so crossing the detail boundary preserves
// limb timing, glider grips, the lantern and independent multiplayer colours.
const farSwings=new WeakMap();
export function installPartySkin(actor,wardrobe){
 const {root,rig}=actor;
 if(!rig?.chest||!wardrobe?.getObjectByName('party-head'))return;
 const near=[],parts=[],coat=root.getObjectByName('explorer__actor-cloth').material.color;
 root.traverse(m=>{
  if(!m.isMesh)return;
  for(let n=m;n&&n!==root;n=n.parent){
   if(n===actor.glider||n===actor.motor||n===actor.paraglider)return;
  }
  near.push(m);
 });
 function attach(joint,name,dy=0){
  const sample=wardrobe.getObjectByName('party-'+name).clone();
  sample.position.y=dy;
  // The low shoulder is symmetric front to back. Turn the whole pattern
  // around so the dipped outer binding faces out on either arm.
  if(name==='shoulder'&&joint.position.x<0)sample.rotation.y=Math.PI;
  joint.add(sample);
  parts.push(sample);
  return sample;
 }
 const head=attach(rig.head,'head'),panels=attach(rig.chest,'coat');
 const bag=attach(rig.chest,'pack');
 const waist=attach(rig.chest,'waist',-1.02);
 for(const limb of rig.sides){
  attach(limb.arm,'shoulder');attach(limb.arm,'sleeve').seam=limb.elbow;
  attach(limb.elbow,'forearm').seam=limb.arm;
  // The keeper studs belong on the outside of each forearm.
  const cuff=attach(limb.elbow,'cuff');
  if(limb.arm.position.x<0)cuff.rotation.y=Math.PI;
  const palm=attach(limb.hand,'palm');
  if(palm.userData.regions&&limb.arm.position.x<0)palm.scale.x=-1;
  attach(limb.leg,'thigh').seam=limb.knee;
  attach(limb.knee,'calf').seam=limb.leg;attach(limb.ankle,'boot');
 }
 distantKerchief(rig,parts);
 root.updateMatrixWorld(true);
 const low=stitch(root,parts,'Distant companion',undefined,true,coat);
 // The suit and close coat share their skirt weights. Positions in the
 // stitched mesh are in root space even with the roll pivot installed.
 const {position,skinIndex,skinWeight}=low.geometry.attributes,bones=low.skeleton.bones;
 const [left,right]=rig.sides.map(s=>s.leg).sort((a,b)=>a.position.x-b.position.x);
 const first=head.geometry.attributes.position.count;
 fitPanels(position,skinIndex.array,skinWeight.array,first,panels.geometry.attributes.position.count,
  bones.indexOf(rig.chest),bones.indexOf(left),bones.indexOf(right),panels.userData.regions?.vents!==undefined);
 // The proxy's belt follows the same chest pivot as the sling. Its pouch
 // is the final group in stirrup.py, stitched after the companion pack.
 const start=waist.userData.regions?.satchel;
 if(start!==undefined&&rig.scarf?.morphTargetDictionary?.satchel===2){
  let fold=farSwings.get(waist.geometry);
  if(!fold){
   const offset=first+panels.geometry.attributes.position.count+bag.geometry.attributes.position.count;
   fold=swing(waist,position.count,offset,start,waist.userData.splitStart);
   farSwings.set(waist.geometry,fold);
  }
  low.geometry.morphAttributes.position=[fold];low.geometry.morphTargetsRelative=true;
  low.updateMorphTargets();rig.farPouch=low.morphTargetInfluences;
 }
 low.visible=false;
 // The loaned pack ends before the wearer's collar, neck and sling.
 const {regions,splitStart,parents}=bag.userData;
 const end=regions?.collar===undefined?-1:bag.geometry.index.array.findIndex(i=>(i<splitStart?i:parents[i-splitStart])>=regions.collar);
 actor.partySuit={low,near,bag:[head.geometry.index.count+panels.geometry.index.count,end<0?bag.geometry.index.count:end]};
}

// Alternate triangle lists share all vertex data. Never change an index on
// the original geometry, as the player and other companions share its face.
export async function decodeCompanionDetail(bytes){
 const {MeshoptDecoder}=await import('../../vendor/meshopt_decoder.mjs');
 await MeshoptDecoder.ready;
 const parts=new Map();
 let offset=0;
 for(const [name,vertices,count,size] of ATELIER.parts){
  if(offset+size>bytes.length)throw Error('Short companion stream');
  const indices=new Uint16Array(count);
  MeshoptDecoder.decodeGltfBuffer(new Uint8Array(indices.buffer),count,2,bytes.subarray(offset,offset+size),'TRIANGLES');
  if(indices.some(i=>i>=vertices))throw Error('Invalid companion vertex');
  parts.set(name,{indices,vertices});
  offset+=size;
 }
 if(offset!==bytes.length)throw Error('Unexpected companion stream');
 return parts;
}
let requested;
export function loadCompanionDetail(){
 return requested??=fetch('./assets/stream/'+ATELIER.crew+'.task')
  .then(async response=>{
   if(!response.ok)throw Error('Companion stream unavailable');
   return decodeCompanionDetail(new Uint8Array(await response.arrayBuffer()));
  }).catch(()=>null);
}
const variants=new WeakMap();
export function installCompanionDetail(actor,parts){
 const suit=actor.partySuit;
 if(!parts||!suit||suit.medium)return;
 const medium=[];
 for(const part of suit.near){
  const spec=parts.get(part.name),original=part.worn||part.geometry;
  if(!spec||original.attributes.position.count!==spec.vertices)continue;
  let detail=variants.get(original);
  if(!detail){
   detail=new BufferGeometry();
   detail.attributes={...original.attributes};
   detail.morphAttributes=original.morphAttributes;
   detail.morphTargetsRelative=original.morphTargetsRelative;
   detail.setIndex(new Uint16BufferAttribute(spec.indices,1));
   variants.set(original,detail);
   original.addEventListener('dispose',()=>detail.dispose());
  }
  medium.push({part,original,detail});
 }
 suit.medium=medium;
}
export function updatePartySkin(actor,distance,profile,cameraDistance=0){
 const suit=actor.partySuit;if(!suit)return;
 const {low,near}=suit;
 const threshold=profile==='performance'?7:profile==='balanced'?11:profile==='ultra'?24:16;
 // The 5.8 m sail may pass right across the camera while its pilot is
 // outside the clothing detail band. Protect that silhouette separately.
 // Use one reference, never the union of two disjoint proximity bands.
 const wingRange=profile==='performance'?14:profile==='balanced'?17:profile==='ultra'?29:22;
 suit.wingFar=cameraDistance>0?cameraDistance>wingRange*(suit.wingFar?.86:1):undefined;
 const simplify=profile==='performance'&&cameraDistance>(suit.simplified?2.6:3);
 // Request the shared index stream before the first companion enters
 // the near band. Keep the current distant pose until its replacement
 // is ready, rather than showing the full mesh for a single frame.
 if(simplify&&distance<12&&!suit.requested&&!suit.medium&&typeof window!=='undefined'){
  suit.requested=suit.pending=true;
  loadCompanionDetail().then(parts=>{
   if(actor.partySuit!==suit)return;
   suit.pending=false;
   installCompanionDetail(actor,parts);
  });
 }
 const far=distance>(low.visible?threshold*.85:threshold)||
  (simplify&&suit.pending===true&&cameraDistance>5&&!suit.medium);
 if(suit.medium&&simplify!==suit.simplified){
  for(const {part,original,detail} of suit.medium)part.geometry=simplify?detail:original;
  suit.simplified=simplify;
 }
 if(far===low.visible)return;
 for(const part of near)part.visible=!far;
 low.visible=far;
}
