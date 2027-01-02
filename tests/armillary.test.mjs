import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {RELIEF} from '../src/art/relief-art.mjs';
import {layoutPins,sightline,surfaceRadius} from '../src/interface/armillary.mjs';
import {BIOMES,sampleSurface,WORLD_RADIUS} from '../src/world/world-data.mjs';
import {stoneFloor} from '../src/world/terrain/bedrock.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {Vector3} from '../vendor/three.module.min.js';

test('Each region uses the top of the terrain, rock or water and hides far-side pins',()=>{
 for(const {normal:n} of BIOMES){
  const axis=new Vector3(...n);
  assert.equal(surfaceRadius(n),WORLD_RADIUS+Math.max(0,sampleSurface(n),stoneFloor(n)));
  for(const d of [WORLD_RADIUS+102,780,3000]){
   const eye={position:axis.clone().multiplyScalar(d)};
   assert(sightline(axis,eye));
   assert(!sightline(axis.clone().negate(),eye));
  }
 }
});
test('Four nearby explorers keep distinct touch targets, including on a narrow display',()=>{
 for(const [w,h]of [[320,568],[390,844],[844,390],[960,600]]){
  const pins=[1,1,1,3,4,4,4,5].map(rank=>({rank,x:w/2,y:h/2,w:rank===1?134:44,h:44}));
  const rows=layoutPins(pins,w,h,68,h-116).filter(p=>p.visible);
  assert.equal(rows.filter(p=>p.rank>=4).length,4);
  for(const [i,p] of rows.entries()){
   assert(p.left>=0&&p.top>=68&&p.left+p.w<=w&&p.top+p.h<=h-116);
   for(const q of rows.slice(0,i))assert(p.left+p.w<q.left||p.top+p.h<q.top||q.left+q.w<p.left||q.top+q.h<p.top);
  }
 }
});
test('The packed relief and fallback keep matching terrain and wrapped UVs',async()=>{
 const read=path=>readFile(new URL('../assets/'+path,import.meta.url));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 async function decode(data){
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  return scene.getObjectByName('aven-relief').geometry;
 }
 const stream=async name=>{
  const b=await read('stream/'+name);
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0,16),name.slice(0,16));return b;
 };
 const raw=await decode(await read('aven-relief.task'));
 const packed=await decode(gunzipSync(await stream(RELIEF.body+'.task')));
 assert.equal(packed.index.count,65024*3);
 assert.deepEqual(packed.index.array,raw.index.array);
 for(const k of ['position','normal','uv'])assert.deepEqual(packed.attributes[k].array,raw.attributes[k].array);
 const v=new Vector3();let high=0;
 for(let i=0;i<packed.attributes.position.count;i++){
  const r=v.fromBufferAttribute(packed.attributes.position,i).length();
  assert(r>=WORLD_RADIUS-.01&&r<=WORLD_RADIUS+75.01);high=Math.max(high,r);
 }
 assert(high>WORLD_RADIUS+50);
 assert.equal((await stream(RELIEF.wash+'.webp')).toString('ascii',8,12),'WEBP');
});
