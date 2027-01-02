import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import * as T from '../vendor/three.module.min.js';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {PAVING} from '../src/world/terrain/setts-art.mjs';
import {layPaving} from '../src/world/terrain/setts.mjs';

const bytes=async (key,suffix)=>{
 const data=await readFile(new URL('../assets/stream/'+key+'.'+suffix,import.meta.url));
 assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),key);
 return data;
};
const surface=createTerrainGeometry();surface.computeBoundingSphere();
const ground=createTerrainContact(surface);
const source=gunzipSync(await bytes(PAVING.stone,'task'));
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const {scene}=await loader.parseAsync(Uint8Array.from(source).buffer,'');
const stage=layPaving(scene,new T.Texture(),ground);
const {mesh}=stage;
test('Paving follows the rendered triangle surface, including between joints and on the distant cut',()=>{
 const v=new T.Vector3(),q=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 function height(p){
  v.copy(p).applyMatrix4(mesh.matrix);
  return v.length()-ground.radiusAt(v.normalize().toArray());
 }
 for(const cut of [0,1]){
  const g=scene.getObjectByName(cut?'setts-far':'setts').geometry;
  const {position:p,uv}=g.attributes;
  assert(g.index.count/3<(cut?430:7000));
  let submerged=0,tops=0,low=Infinity,high=-Infinity,vertical=0;
  for(let i=0;i<p.count;i++){
   const y=height(a.fromBufferAttribute(p,i));
   if(y<0){assert(y<-.023&&y>-.029);submerged++;}
   else assert(y<.022);
   assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
  }
  for(let i=0;i<g.index.count;i+=3){
   a.fromBufferAttribute(p,g.index.getX(i));
   b.fromBufferAttribute(p,g.index.getX(i+1));
   c.fromBufferAttribute(p,g.index.getX(i+2));
   const up=T.Triangle.getNormal(a,b,c,q).y;
   if(Math.abs(up)<.001){vertical++;continue}
   assert(up>0,'reversed or folded face '+i/3+' on cut '+cut);
   const h=height(q.copy(a).add(b).add(c).multiplyScalar(1/3));
   low=Math.min(h,low);high=Math.max(h,high);tops++;
  }
  console.log({cut,tops,vertical,submerged,low,high});
  assert(low>.001&&high<=.022);
  if(!cut)assert(submerged>100&&vertical>100);
 }
 assert.equal(ground.stats().misses,0);
});
test('The junction shares one material and its baked surface changes detail without thrashing',async()=>{
 const paint=await bytes(PAVING.glaze,'webp');
 assert.equal(paint.toString('ascii',8,12),'WEBP');
 const eye=mesh.position.clone();
 const update=(z,wet=0)=>stage.update(eye.copy(mesh.position).addScalar(z/Math.sqrt(3)),wet);
 const near=mesh.geometry;
 update(31);assert.equal(mesh.geometry,near);
 update(34);const far=mesh.geometry;assert.notEqual(near,far);
 update(30);assert.equal(mesh.geometry,far);
 update(65);assert(!mesh.visible);
 update(4,1);assert(mesh.visible);assert.equal(mesh.geometry,near);
 assert(mesh.material.roughness<.6);
 update(4);assert(mesh.material.roughness>.9);
 assert.equal(mesh.castShadow,false);assert(mesh.receiveShadow);
 const freed=[];
 for(const obj of [near,far,mesh.material,mesh.material.map])obj.addEventListener('dispose',()=>freed.push(obj));
 stage.dispose();assert.equal(new Set(freed).size,4);
});
