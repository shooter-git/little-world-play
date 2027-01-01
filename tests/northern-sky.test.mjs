import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {BOREAL} from '../src/world/boreal-art.mjs';
import {winterLight,makeCurtains} from '../src/world/boreal.mjs';

async function read(stream){
 const path=stream?'stream/'+BOREAL:'boreal';
 const data=await readFile(new URL('../assets/'+path+'.task',import.meta.url));
 if(stream){
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),BOREAL);
  assert.ok(data.length<48000);
 }
 const bytes=Uint8Array.from(stream?gunzipSync(data):data);
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer,'');
}
for(const stream of [false,true])test('Three open folds on each winter sky model · '+(stream?'stream':'local'),async()=>{
 const {scene}=await read(stream);
 for(const [name,n,rows] of [['frost',1488,4],['winter',4340,6]]){
  const g=scene.getObjectByName(name).geometry;
  assert.equal(g.index.count,n*3);
  const {position:p,color:c,uv}=g.attributes;
  assert.equal(c.itemSize,4);
  let ends=0,lit=0;
  const point=new T.Vector3();
  for(let i=0;i<p.count;i++){
   const radius=point.fromBufferAttribute(p,i).length();
   assert.ok(radius>288&&radius<380);
   const u=uv.getX(i),v=uv.getY(i);
   if(u===0||u===1)ends++;
   if(u===0||u===1||v===0||v===1)assert.equal(c.getW(i),0);
   if(c.getW(i)>.5)lit++;
  }
  assert.equal(ends,6*rows);
  assert.ok(lit>100);
 }
});

test('Northern twilight follows the existing clock and cloud cover',()=>{
 assert.equal(winterLight(1,1,0),0);
 assert.equal(winterLight(.75,0,0),0);
 assert.equal(winterLight(.95,0,0),1);
 assert.ok(winterLight(.95,0,1)<1);
 let last=1;
 for(let i=1;i<=500;i++){
  const next=winterLight(.95,i/500,0);
  assert.ok(next<=last&&last-next<.006);
  last=next;
 }
});
test('One sky sheet switches detail, rests, hides and releases both models',async()=>{
 const art=await read(true),basis=new T.Matrix4().makeRotationX(.7);
 const kit=await makeCurtains({loadAsync:async()=>art},basis,s=>assert.ok(s.matrix.equals(basis)));
 const {sheet}=kit;
 const {uniforms}=sheet.material;
 assert.ok(!sheet.visible&&sheet.material.forceSinglePass&&!sheet.material.depthWrite);
 kit.update(1,0,0,7,.1,false,false,false);
 assert.ok(sheet.visible&&uniforms.strength.value<.15);
 assert.equal(uniforms.phase.value,7);
 assert.equal(sheet.geometry,art.scene.getObjectByName('winter').geometry);
 kit.update(1,0,0,8,1,true,true,false);
 assert.equal(sheet.geometry,art.scene.getObjectByName('frost').geometry);
 assert.equal(uniforms.phase.value,0);
 assert.equal(uniforms.strength.value,1);
 kit.update(1,0,0,9,.1,false,true,true);
 assert.equal(sheet.visible,false);
 let releases=0;
 for(const asset of [sheet.material,...art.scene.children.map(m=>m.geometry)])asset.addEventListener('dispose',()=>releases++);
 new T.Scene().add(sheet);
 kit.dispose();
 assert.equal(sheet.parent,null);
 assert.equal(releases,3);
});
test('Failed warmup releases the optional sky',async()=>{
 const art=await read(false);
 let released=0;
 for(const m of art.scene.children)m.geometry.addEventListener('dispose',()=>released++);
 await assert.rejects(makeCurtains({loadAsync:async()=>art},new T.Matrix4(),()=>{throw Error('warmup')}),/warmup/);
 assert.equal(released,2);
});
