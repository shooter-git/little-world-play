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
test('Both boots keep the laces through the eyes and all fittings connected to the last',async()=>{
 const [raw,packed]=await Promise.all([load('expedition.task').then(unpack),load('stream/'+ATELIER.wardrobe+'.task').then(gunzipSync).then(unpack)]);
 for(const side of ['L','R']){
  const name='boot-'+side,m=packed.getObjectByName(name),g=m.geometry,h=raw.getObjectByName(name).geometry;
  assert(g.index.count/3<=3436);
  for(const field of ['position','normal','color'])assert.deepEqual(g.attributes[field].array,h.attributes[field].array);
  assert.deepEqual(g.index.array,h.index.array);
  const r=m.userData.regions,parts=pieces(g),linked=new Set([parts.get(0)]);
  assert.equal(parts.size,90);
  for(const a of linked)for(const b of parts.values())if(!linked.has(b)&&attached(a,b))linked.add(b);
  assert.deepEqual([...parts.values()].filter(p=>!linked.has(p)).map(p=>p.k),[],name);
  const range=(lo,hi)=>[...parts.values()].filter(p=>p.k>=lo&&p.k<hi);
  for(const sign of [-1,1]){
   const strip=parts.get(r['facing'+sign]),eyes=range(r['eye'+sign],r['cord'+sign]);
   assert.equal(eyes.length,5);
   for(const e of eyes){
    assert(attached(strip,e),'seating '+e.k);
    const cords=[...range(r['cord-1'],r.facing1),...range(r.cord1,r.bow),...range(r.bow,Infinity)];
    assert(cords.some(c=>attached(c,e)),'thread '+e.k);
   }
  }
  const enameled=parts.get(r.button);
  assert(side==='L'?enameled.box.max.x<-.08:enameled.box.min.x>.08);
  assert(Math.abs(g.boundingBox.min.y+.13)<1e-6);
 }
});
