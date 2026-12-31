import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {expressions} from '../src/characters/atelier-motion.mjs';

const bytes=await readFile(new URL('../assets/expedition.task',import.meta.url));
const wardrobe=(await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
const face=wardrobe.getObjectByName('face-explorer');
expressions(face,wardrobe.getObjectByName('gaze-explorer'));
const {regions:r}=face.userData;
const p=face.geometry.attributes.position;
const [wind,,,cross,lift]=face.geometry.morphAttributes.position;
const at=(buffer,i)=>new Vector3().fromBufferAttribute(buffer,i);

test('Each vane starts inside the fixed brass boss and bends on its own course',()=>{
 assert(r.felt<r.hatBand&&r.hatBand<r.hatButton&&r.hatButton<r.plume);
 assert.equal(r.plume,r.shortVane);
 const boss=new Vector3();
 for(let i=r.felt;i<r.plume;i++){
  for(const delta of [wind,cross,lift])assert.equal(at(delta,i).length(),0);
  if(i>=r.hatButton&&i<r.inlay)boss.add(at(p,i));
 }
 boss.divideScalar(r.inlay-r.hatButton);
 const tips=[];
 for(const start of [r.shortVane,r.tallVane]){
  const root=start+2,tip=root+23*5;
  assert(at(p,root).distanceTo(boss)<.018);
  for(const delta of [wind,cross,lift])assert(at(delta,root).length()<.0001);
  assert(at(wind,tip).z<-.017);
  // The two faces of the vane must never separate or flutter independently.
  for(let i=start;i<start+120;i++)
   for(const attr of [p,wind,cross,lift])assert(at(attr,i).distanceTo(at(attr,i+120))<.0001);
  tips.push(at(p,tip));
 }
 assert(tips[1].y-tips[0].y>.045);
 assert(tips[1].x-tips[0].x>.065);
});

test('The band wraps the crown and keeps two rows of stitching clear of the brim',()=>{
 const n=26;
 for(let i=0;i<n;i++){
  const bottom=at(p,r.hatBand+3*n+i),top=at(p,r.hatBand+4*n+i);
  assert(top.y-bottom.y>.041);
  assert(Math.hypot(top.x,top.z)>.163);
 }
 assert(face.geometry.index.count/3<=15500);
});


test('Feather cuts preserve the visible side of each barb',()=>{
 const {regions:r}=face.userData;
 const p=face.geometry.attributes.position;
 const point=i=>new Vector3().fromBufferAttribute(p,i);
 assert.ok(r.hatButton<r.inlay&&r.inlay<r.turnover&&r.turnover<r.plume);
 for(const start of [r.shortVane,r.tallVane]){
  // Check both possible diagonals. A twisted quad can hide a missing
  // barb at rest and show a dark triangle as soon as the camera turns.
  for(let j=0;j<23;j++)for(let x=0;x<4;x++)for(const rev of [0,1]){
   const i=start+5*j+x,h=i+5*rev,k=i+rev;
   const a=point(h+1).sub(point(h)),b=point(k+5).sub(point(k));
   assert.ok(a.cross(b).z>0,'inverted fan at '+i);
  }
 }
});
