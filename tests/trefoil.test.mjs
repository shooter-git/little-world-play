import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {LEA} from '../src/story/chapter-one/clover/trefoil-art.mjs';
import {paintClover} from '../src/story/chapter-one/clover/lea.mjs';
import {meadowContacts} from '../src/story/chapter-one/clover/meadow.mjs';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {createWorldData,BIOMES,positionAt,offsetNormal} from '../src/world/world-data.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const packed=await bytes('stream/'+LEA.flower+'.task');
const kit=await decode(gunzipSync(packed));
test('Near and bank crowns share the same footprint and bloom height across transport',async()=>{
 const raw=await decode(await bytes('trefoil.task'));
 const colour=await bytes('stream/'+LEA.paint+'.webp');
 for(const [b,id] of [[packed,LEA.flower],[colour,LEA.paint]])assert.equal(createHash('sha256').update(b).digest('hex').slice(0,16),id);
 assert(packed.length+colour.length<125000);
 assert.equal(colour.toString('ascii',8,12),'WEBP');
 const roots=[];
 for(const name of ['trefoil','trefoil-bank']){
  const mesh=kit.getObjectByName(name).geometry,g=raw.getObjectByName(name).geometry;
  assert.deepEqual(mesh.index.array,g.index.array);
  for(const k of ['position','normal','uv','color'])assert.deepEqual(mesh.attributes[k].array,g.attributes[k].array);
  assert(mesh.index.count/3<=(name==='trefoil'?500:68));
  const p=g.attributes.position,uv=g.attributes.uv;
  let crown=0;
  for(let i=0;i<p.count;i++){
   assert(uv.getY(i)>.5&&uv.getY(i)<1&&uv.getX(i)>0&&uv.getX(i)<1);
   if(uv.getX(i)>.5)crown=Math.max(crown,p.getY(i));
   if(p.getY(i)<0)assert(Math.hypot(p.getX(i),p.getZ(i))<.035);
  }
  assert(crown>.47&&crown<.53);
  roots.push(Array.from(p.array.slice(0,9)));
 }
 assert.deepEqual(roots[0],roots[1]);
});
test('Region streaming retains the path, footprint, light state and boot contacts',async()=>{
 const geo=createTerrainGeometry();geo.computeBoundingSphere();
 const world=createWorldData(),ground=createTerrainContact(geo);
 const clock=meadowContacts(),scene=new T.Scene(),sheet=new T.Texture();
 const cover=createGroundCover(scene,world,new T.Texture(),ground,null,{kit:await decode(await bytes('herbarium.task')),sheet:new T.Texture()},clock,true);
 const at=new T.Vector3(...positionAt(BIOMES[1].normal,1));
 cover.prepare(at);
 const base=cover.stats();
 cover.plantClover({kit,sheet});
 const near=scene.getObjectByName('Meadow trefoil'),far=scene.getObjectByName('Meadow trefoil-bank');
 const mat=new T.Matrix4(),root=new T.Vector3();
 const roots=mesh=>{
  const list=new Set();
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,mat);root.setFromMatrixPosition(mat);
   const gap=ground.radiusAt(root.clone().normalize().toArray())-root.length();
   assert(gap>0&&gap<.08);
   list.add(root.toArray().join('/'));
  }
  return list;
 };
 assert(near.count&&far.count);
 assert.equal(cover.stats().drawCalls-base.drawCalls,2);
 assert.equal(near.material.map,sheet);
 const shader={...T.ShaderLib.standard,uniforms:{}};
 near.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.coverFeet,clock.uniforms.coverFeet);
 assert.equal(shader.uniforms.brushPaws,clock.uniforms.brushPaws);
 assert.match(shader.vertexShader,/nearestBoot/);
 for(const density of [.4,.7,1]){
  cover.setDensity(density);
  for(const x of [0,11,-22,40]){
   const n=offsetNormal(BIOMES[1].normal,x,6);
   cover.prepare(new T.Vector3(...positionAt(n,1)));
   const anchors=new Set(['pasture','pasture-bank','grain','grain-bank'].flatMap(k=>[...roots(scene.getObjectByName('Meadow '+k))]));
   const plants=new Set([...roots(near),...roots(far)]);
   assert.equal(plants.size,near.count+far.count);
   for(const origin of plants)assert(anchors.has(origin),'Found an off-grid root');
   const budget=near.count*near.geometry.index.count/3+far.count*far.geometry.index.count/3;
   assert(budget<(density===.4?15000:70000),budget);
  }
 }
 assert(near.count);
 near.getMatrixAt(0,mat);const pad=new T.Vector3().setFromMatrixPosition(mat);
 cover.setPads([pad]);
 assert(!roots(near).has(pad.toArray().join('/')));
 cover.prepare(new T.Vector3(...positionAt(BIOMES[0].normal,1)));
 assert.equal(near.count+far.count,0);
});
test('Terrain shader keeps a shared streamed sheet through recompilation',()=>{
 const data={};
 for(let i=0;i<2;i++){
  const shader={uniforms:{},fragmentShader:'#include <color_fragment>'};
  paintClover(shader,data);
  assert.equal(shader.uniforms.leaFade.value,i);
  assert.equal(shader.uniforms.leaSheet,data.mead);
  data.pastureFade.value=1;
 }
});
