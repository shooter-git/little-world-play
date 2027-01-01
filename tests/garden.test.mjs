import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {gardenFrame,watercourse,plantGarden} from '../src/story/chapter-one/sunstone/wadi.mjs';
import {WADI} from '../src/story/chapter-one/sunstone/wadi-art.mjs';
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const world=createWorldData(),geo=createTerrainGeometry();
geo.computeBoundingSphere();
const ground=createTerrainContact(geo),frame=gardenFrame(world,ground);
const point=(x,t)=>new T.Vector3(x,0,-t).applyMatrix4(frame);
const packed=await bytes('stream/'+WADI+'.task'),root=await decode(gunzipSync(packed));
test('Water garden models agree in both encodings and fit the per-site budget',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),WADI);
 assert(packed.length+(await bytes('wadi.webp')).length<390000);
 const fallback=await decode(await bytes('wadi.task'));
 assert.deepEqual(root.children.map(m=>m.name),['rill','verge','rill-far','verge-far']);
 for(const mesh of root.children){
  const a=mesh.geometry,b=fallback.getObjectByName(mesh.name).geometry;
  assert.deepEqual(a.index.array,b.index.array);
  for(const k of ['position','normal','color','uv'])assert.deepEqual(a.attributes[k].array,b.attributes[k].array);
 }
 for(const far of [false,true]){
  const tris=root.children.filter(m=>m.name.endsWith('-far')===far).reduce((n,m)=>n+m.geometry.index.count/3,0);
  assert(tris<(far?3100:25000));
 }
});
test('Both canals meet the curved surface. The main route and interaction points remain open',()=>{
 const course=watercourse(frame);
 for(const point of world.pois.filter(p=>p.region==='sunstone'))assert(!course.occupied(ground.sample(point.normal).position));
 for(const m of root.children.filter(m=>m.name.startsWith('rill'))){
  const {position,uv}=m.geometry.attributes;
  let foot=0,water=0;
  for(let i=0;i<position.count;i++){
   const p=new T.Vector3().fromBufferAttribute(position,i);
   assert(Math.abs(p.x)>1.28);
   const y=p.y+248.89-Math.sqrt(248.887**2-p.x*p.x-p.z*p.z);
   p.applyMatrix4(frame);
   const h=p.length()-Math.hypot(...ground.sample(p.normalize().toArray()).position);
   assert(Math.abs(h-y)<.02);
   if(y<-.1){assert(h<-.08);foot++;}
   if(uv.getY(i)>.5&&Math.abs(y-.065)<.001){assert(h>.04);water++;}
  }
  assert(foot>100&&water>90);
 }
 for(let t=6;t<=25;t+=.05){
  for(let x=-1;x<=1;x+=.25)assert.equal(course.lift(point(x,t).toArray()),0);
  if(t<8||t>=24.5)continue;
  for(const side of [-1,1]){
   const x=2.26+.17*Math.sin((t-8)*.73);
   const bed=course.lift(point(x*side,t).toArray());
   assert(bed>=0&&bed<.014,'The boot sole must sit below the water');
   assert(course.lift(point((x+.4)*side,t).toArray())>.2);
   assert(course.lift(point((x-.4)*side,t).toArray())>.14);
  }
 }
});
test('Garden switches detail, pauses motion and restores the growing area on removal',()=>{
 const scene=new T.Scene(),map=new T.Texture(),state=new Map();
 const sink=k=>fn=>state.set(k,fn);
 const zone={root:{name:'sunstone banks'}};
 for(const key of ['aloe','poppy','flowers'])zone[key]={reserve:sink(key)};
 let freed=0;
 for(const o of [map,...root.children.map(m=>m.geometry)])o.addEventListener('dispose',()=>freed++);
 const garden=plantGarden({ground,scene,world,horizons:{zones:[zone]},groundCover:{setCanal:sink('ground')},contacts:{uniforms:{}}},root,map);
 assert.equal(state.size,4);
 for(const test of state.values())assert(test([0,0,...point(2.26,8).toArray()],2));
 for(const [x,want] of [[0,false],[31,false],[33,true],[28,true],[25,false]]){
  garden.update(point(x,15),20,0,false,false,'performance');
  assert.deepEqual(root.children.map(o=>o.visible),[!want,!want,want,want]);
 }
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};
 root.children[0].material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.gardenTime.value,20);
 garden.update(point(0,15),99,0,false,true,'performance');
 assert.equal(shader.uniforms.gardenTime.value,0);
 for(const [x,blend,dive] of [[110,0,false],[1,1,false],[0,0,true]]){
  garden.update(point(x,15),20,blend,dive,true,'performance');assert(!root.visible);
 }
 garden.dispose();assert.equal(scene.children.length,0);assert.equal(freed,5);
 for(const test of state.values())assert.equal(test,null);
});
