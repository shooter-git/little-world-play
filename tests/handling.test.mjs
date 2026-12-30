import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Texture,Vector3} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {animateGuide,installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';
import * as T from '../vendor/three.module.min.js';
import {plateShell} from '../src/story/chapter-three/workshop/shipwright.mjs';
import {mountPoints} from '../src/story/chapter-three/flight/departure-fleet.mjs';
import {compose} from '../src/story/chapter-three/workshop/cradle.mjs';

 const load=async name=>{
  const bytes=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
  return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
 };
 const kit=new Group(),view=new Vector3(0,1,3);
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,await load('expedition'));

 const parts=await Promise.all(Object.keys(mountPoints).map(async name=>plateShell(await load(name),name)));
 const offer=await load('offer'),glove=offer.getObjectByName('receiving-glove');
 const stage=compose({kit,parts,sky:new Texture(),art:await load('cradle'),offer});
function frame(i,t,w=390,h=844,reduced=false){
 let n=0,tris=0;
 stage.draw({domElement:{clientHeight:h},render(scene,cam){
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o=>{if(o.isMesh){n++;tris+=o.geometry.index.count/3}});
 }},w/h,t,i,reduced,false);
 return {n,tris};
}
const point=(x,y,z)=>new T.Vector3(x,y,z);
function distanceToProp(actor,side){
 const mesh=actor.userData.guideRig['elbow-'+side].children.find(o=>o.name.endsWith('elbow-'+side));
 const r=mesh.userData.regions,inv=actor.gift.matrixWorld.clone().invert();
 const a=actor.gift.geometry,tri=new T.Triangle(),out=point();
 const verts=[];
 for(let j=r.wrist;j<mesh.userData.splitStart;j++)verts.push(mesh.getVertexPosition(j,point()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv));
 let best=Infinity;
 for(let j=0;j<a.index.count;j+=3){
  tri.setFromAttributeAndIndices(a.attributes.position,...a.index.array.subarray(j,j+3));
  for(const v of verts)best=Math.min(best,tri.closestPointToPoint(v,out).distanceToSquared(v));
 }
 return Math.sqrt(best);
}
test('The painted card travels through an open seam and the glove holds both faces',()=>{
 const sleeve=stage.scene.getObjectByName('chart-sleeve');
 const nori=stage.people[4],card=nori.gift;
 const mesh=nori.userData.guideRig['elbow-R'].children.find(o=>o.name.endsWith('elbow-R'));
 const v=point(),ref=point(),local=new T.Matrix4(),slot=new T.Matrix4();
 const r=glove.userData.regions,ends=[r.finger0,r.finger1,r.finger2,r.finger3,r.thumb,r.gauntlet];
 const tri=new T.Triangle(),mouth=sleeve.geometry;
 function contact(){
  const distances=[];
  for(let i=0;i<5;i++){
   let d=Infinity;
   for(let j=ends[i];j<ends[i+1];j++){
    glove.getVertexPosition(j,v).applyMatrix4(local);
    for(let k=0;k<mouth.index.count;k+=3){
     tri.setFromAttributeAndIndices(mouth.attributes.position,...mouth.index.array.subarray(k,k+3));
     d=Math.min(d,tri.closestPointToPoint(v,ref).distanceTo(v));
    }
    if(v.x>-.294&&v.x<-.15){
     if(i<4)assert(v.z<=-.0279,'back of sleeve '+v.z);
     else assert(v.z>=.027,'front of sleeve '+v.z);
    }
   }
   distances.push(d);
  }
  assert(distances.every(v=>v<.0032),JSON.stringify(distances));
 }
 frame(3,0);
 let last=Infinity,held;
 for(let k=0;k<=470;k++){
  const t=1+k/100;
  const {n,tris}=frame(4,k?.01:1);
  assert(n<=80&&tris<=200000);
  if(t<1.15||t>4.98){
   assert(!sleeve.visible&&!glove.visible);
   assert.equal(card.visible,t<1.15);
  }
  if(!sleeve.visible)continue;
  const inv=sleeve.matrixWorld.clone().invert();
  local.multiplyMatrices(inv,glove.matrixWorld);
  held??=local.clone();
  assert(local.elements.every((v,j)=>Math.abs(v-held.elements[j])<1e-6));
  if(k===140)contact();
  slot.multiplyMatrices(inv,card.matrixWorld);
  const x=slot.elements[12];
  assert(x<=last+1e-6);last=x;
  // The mouth opens on the right. Test every corner and paper fold.
  for(let j=0;j<card.geometry.attributes.position.count;j++){
   v.fromBufferAttribute(card.geometry.attributes.position,j).applyMatrix4(slot);
   if(v.x>.012)continue;
   assert(v.y>-.066&&v.y<.175&&v.z>-.018&&v.z<.018&&v.x>-.294,[t,...v].join(' '));
  }
  local.multiplyMatrices(inv,mesh.matrixWorld);
  for(let j=mesh.userData.regions.wrist;j<mesh.userData.splitStart;j++){
   mesh.getVertexPosition(j,v).applyMatrix4(local);
   assert(v.x>.012||v.z<-.029||v.z>.035||v.y<-.077||v.y>.188,'hand clipped the lip');
  }
  if(k===145||k===210){
   const gap=distanceToProp(nori,'R');
   assert(k===145?gap<.005:gap>.1,[k,gap]);
  }
 }
 assert(last<-.09);
 frame(3,0);frame(4,2.1);frame(0,3.3);
 assert(!sleeve.visible&&glove.visible&&glove.morphTargetInfluences[1]===0);
 frame(4,4,320,568,true);
 assert(!sleeve.visible&&!glove.visible&&card.visible);
 frame(3,0);frame(4,.1);
 assert(!sleeve.visible&&!glove.visible&&card.visible);
});
