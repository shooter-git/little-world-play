import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Group,Texture} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
async function load(name){
 const b=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'')).scene;
}
import {createLivingScene} from '../src/world/terrain/living-render.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {LANDSCAPE_SITES,MOUNTAIN_TRAIL} from '../src/world/terrain/living-landscape.mjs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {unpackPigment} from '../src/characters/atelier-cloth.mjs';
import {GLEN} from '../src/world/terrain/glen-art.mjs';

test('The worn path follows the bends and includes grounded shadows',async()=>{
 const data=await readFile(new URL('../assets/stream/'+GLEN+'.task',import.meta.url));
 assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),GLEN);
 const sheet=unpackPigment(Uint8Array.from(gunzipSync(data)).buffer,1024);
 const bytes=sheet.image.data;
 assert.equal(bytes[0],128);
 assert.ok(bytes.filter(x=>x<110).length>8000);
 const samples=MOUNTAIN_TRAIL.map(([x,z])=>bytes[(z+96)*8192+(x+64)*8]);
 assert.ok(samples.filter(x=>x>190).length>=6);
 sheet.dispose();
});
test('Late or missing shading never blocks a visit or leaks onto a later one',async t=>{
 const data=await readFile(new URL('../assets/stream/'+GLEN+'.task',import.meta.url));
 const requests=[];
 t.mock.method(globalThis,'fetch',url=>new Promise(resolve=>{
  assert.ok(url.endsWith(GLEN+'.task'));
  requests.push(resolve);
 }));
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),bed={};
 const scene=createLivingScene(new Group(),createWorldData(),{loadAsync:async()=>({scene:await load('living-high-mountain-v3')})},ground,new Texture(),async()=>{},{loadAsync:async()=>new Texture()},null,bed);
 t.after(()=>{scene.dispose();terrain.dispose()});
 const zone=scene.review()[1],n=LANDSCAPE_SITES.find(p=>p.model==='echo').normal;
 function visit(time,away=false){
  const normal=away?n.map(x=>-x):n,p={velocity:[0,0,0],normal,position:normal.map(x=>x*ground.radiusAt(normal))};
  scene.update({players:{p}},p,time,0,false,true,'performance');
 }
 async function wait(condition){
  for(let i=0;i<300&&!condition();i++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.ok(condition(),zone.error||'stream did not settle');
 }
 for(let i=0;i<2;i++){
  visit(40*i);await wait(()=>!zone.loading&&requests.length===i+1);visit(40*i+1);
  assert.ok(zone.group.visible);
  assert.equal(bed.fellWeight.value,-1);
  if(!i)visit(25,true);
 }
 requests[1](new Response(null,{status:503}));
 requests[0](new Response(data));
 await new Promise(resolve=>setTimeout(resolve,60));
 assert.equal(bed.glen.value,null);
 visit(65,true);
 visit(80);await wait(()=>!zone.loading&&requests.length===3);
 requests[2](new Response(data));await wait(()=>!!bed.glen.value);
 visit(81);assert.equal(bed.fellWeight.value,1);
 let released=0;bed.glen.value.addEventListener('dispose',()=>released++);
 visit(104,true);assert.equal(released,1);
 assert.equal(bed.fellWeight.value,0);
 assert.equal(bed.glen.value,null);assert.equal(bed.schist.value,null);
});
