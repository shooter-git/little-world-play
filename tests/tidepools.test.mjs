import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {Vector3,Box3,Triangle,Ray} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {ATELIER} from '../src/rendering/atelier-assets.mjs';

const load=async name=>readFile(new URL('../assets/'+name,import.meta.url));
const unpack=async bytes=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
const ray=new Ray(),delta=new Vector3(),point=new Vector3();
function cross(f,a,b){
 const length=delta.subVectors(b,a).length();
 if(length<1e-8)return false;
 ray.set(a,delta.normalize());
 return ray.intersectTriangle(f.a,f.b,f.c,false,point)&&point.distanceTo(a)<=length;
}
function edge(t,f){return cross(f,t.a,t.b)||cross(f,t.b,t.c)||cross(f,t.c,t.a)}
function attached(a,b){
 if(!a.box.intersectsBox(b.box))return false;
 return a.faces.some(t=>t.box.intersectsBox(b.box)&&b.faces.some(f=>t.box.intersectsBox(f.box)&&(edge(t,f)||edge(f,t))));
}
function pieces(g){
 const p=g.attributes.position,idx=g.index.array;
 const groups=Array.from({length:p.count},(_,i)=>i);
 function find(i){while(groups[i]!==i)i=groups[i];return i}
 for(let i=0;i<idx.length;i+=3){
  for(let j=i+1;j<i+3;j++){
   const a=find(idx[i]),b=find(idx[j]);groups[Math.max(a,b)]=Math.min(a,b);
  }
 }
 const out=new Map(),at=k=>new Vector3().fromBufferAttribute(p,k);
 for(let i=0;i<idx.length;i+=3){
  const k=find(idx[i]);
  if(!out.has(k))out.set(k,{k,faces:[],box:new Box3()});
  const t=new Triangle(at(idx[i]),at(idx[i+1]),at(idx[i+2]));
  t.box=new Box3().setFromPoints([t.a,t.b,t.c]);
  const part=out.get(k);part.box.union(t.box);part.faces.push(t);
 }
 return out;
}
test('Every stem, shelf, pearl and polyp meets its support at both reef distances',async()=>{
 const [raw,packed]=await Promise.all([load('expedition.task').then(unpack),load('stream/'+ATELIER.wardrobe+'.task').then(gunzipSync).then(unpack)]);
 for(const [name,max] of [['shelf-grass',800],['shelf-grass-shoalview',150],['shelf-coral',2800],['shelf-coral-shoalview',685]]){
  const g=packed.getObjectByName(name).geometry,h=raw.getObjectByName(name).geometry;
  assert(g.index.count/3<=max);
  for(const key of ['position','normal','color'])assert.deepEqual(g.attributes[key].array,h.attributes[key].array);
  const parts=pieces(g),root=parts.get(0);
  assert(root.box.min.y<-.15&&root.box.max.y>.03);
  const seen=new Set([root]);
  for(const origin of seen)for(const part of parts.values()){
   if(!seen.has(part)&&attached(origin,part))seen.add(part);
  }
  const loose=[...parts.values()].filter(p=>!seen.has(p));
  console.log(name,parts.size,'components',loose.map(o=>o.k));
  assert.equal(seen.size,parts.size,name);
 }
});
import {createWorldData,WORLD_RADIUS} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {settle} from '../src/wildlife/cockle.mjs';
import {STRAND} from '../src/wildlife/cockle-art.mjs';
import {createShallowWake} from '../src/story/chapter-one/tideglass/lagoon.mjs';
import {Matrix4,MeshStandardMaterial} from '../vendor/three.module.min.js';
test('Every shell seat crosses its rendered triangle at both coasts',async()=>{
 const scene=await unpack(gunzipSync(await load('stream/'+STRAND+'.task')));
 const mesh=scene.children[0],geo=mesh.geometry;
 assert(geo.index.count/3<=480);
 const surface=createTerrainGeometry();surface.computeBoundingSphere();
 const ground=createTerrainContact(surface),world=createWorldData();
 const frame=new Matrix4(),v=new Vector3(),up=new Vector3(),paint=new MeshStandardMaterial();
 let total=0;
 assert.equal(world.marine.length,8);
 for(const site of world.marine){
  const bed=settle(geo,paint,site,ground);
  assert(bed.count>0&&bed.count<=23);
  total+=bed.count;
  for(let i=0;i<bed.count;i++){
   bed.getMatrixAt(i,frame);
   const axis=up.setFromMatrixColumn(frame,1).normalize();
   const origin=new Vector3().setFromMatrixPosition(frame);
   const probe=origin.clone().addScaledVector(axis,.012*new Vector3().setFromMatrixColumn(frame,1).length()).normalize();
   const face=ground.sample(probe.toArray());
   assert(axis.dot(new Vector3(...face.normal))>.9999);
   let lo=Infinity,hi=-Infinity;
   for(let j=0;j<geo.attributes.position.count;j++){
    v.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(frame);
    const r=v.length();
    assert(r<WORLD_RADIUS-.35);
    const y=r-ground.radiusAt(v.normalize().toArray());
    lo=Math.min(lo,y);hi=Math.max(hi,y);
   }
   assert(lo<-.03&&hi>.046,site.id+' '+i+' '+lo+' '+hi);
  }
  bed.dispose();
 }
 console.log('Grounded shell patches',total);
 paint.dispose();surface.dispose();geo.dispose();
});
test('Swimmer slots remain bounded and clear on departure or reduced motion',()=>{
 const {uniforms,update}=createShallowWake();
 const party=Array.from({length:5},(_,i)=>({position:[i,2,3],mode:'dive'}));
 const before=JSON.stringify(party);
 update(party,false);
 assert.equal(uniforms.swimmerCount.value,4);
 const first=uniforms.swimmers.value[0];
 assert.deepEqual(first.toArray(),[0,2,3]);
 update(party,true);
 assert.equal(uniforms.swimmerCount.value,0);
 update([{mode:'walk',position:[0,0,0]},party[2]],false);
 assert.equal(uniforms.swimmerCount.value,1);
 assert.equal(first,uniforms.swimmers.value[0]);
 assert.deepEqual(first.toArray(),[2,2,3]);
 update([],false);
 assert.equal(uniforms.swimmerCount.value,0);
 assert.equal(JSON.stringify(party),before);
});
