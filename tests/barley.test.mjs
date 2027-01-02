import * as T from '../vendor/three.module.min.js';
import {meadowBeds,meadowContacts} from '../src/story/chapter-one/clover/meadow.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {MEADOW} from '../src/story/chapter-one/clover/meadow-art.mjs';
const load=async name=>readFile(new URL('../assets/'+name,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const raw=await decode(await load('herbarium.task'));
const stream=await load('stream/'+MEADOW.herbs+'.task');
assert.equal(createHash('sha256').update(stream).digest('hex').slice(0,16),MEADOW.herbs);
const kit=await decode(gunzipSync(stream));
function parts(g){
 const groups=Array.from({length:g.attributes.position.count},(_,i)=>new Set([i]));
 const f=g.index.array;
 for(let i=0;i<f.length;i+=3){
  const joint=new Set([...groups[f[i]],...groups[f[i+1]],...groups[f[i+2]]]);
  for(const j of joint)groups[j]=joint;
 }
 return [...new Set(groups)].map(s=>[...s].sort((a,b)=>a-b));
}
function mesh(name,budget){
 const g=kit.getObjectByName(name).geometry,plain=raw.getObjectByName(name).geometry;
 assert(g.index.count<=3*budget);
 assert.deepEqual(g.index.array,plain.index.array);
 for(const k of ['position','color','normal','uv'])assert.deepEqual(g.attributes[k].array,plain.attributes[k].array);
 return g;
}
function corners(g,ids){
 return ids.map(i=>['position','uv','color'].flatMap(k=>{
  const a=g.attributes[k];
  return [...a.array.slice(i*a.itemSize,(i+1)*a.itemSize)];
 }));
}
test('Clover Fields keeps the four painted fans at distance, including their root edges and pigment',()=>{
 assert(stream.length<65536);
 for(const [species,limit,count] of [['pasture',56,8],['grain',104,4]]){
  const near=mesh('rush-'+species,limit),far=mesh('rush-'+species+'-bank',8);
  const fine=parts(near),low=parts(far);
  assert.equal(low.length,4);
  for(const [j,ids] of low.entries()){
   const fan=corners(near,fine[j]);
   assert.equal(fan.length,9);
   for(const corner of corners(far,ids))assert(fan.some(a=>a.every((x,i)=>x===corner[i])));
   const root=fan[1];
   assert(root[1]<-.035&&Math.hypot(root[0],root[2])<.022);
  }
  const blades=fine.filter(face=>face.length===5);
  assert.equal(blades.length,count);
  for(const ids of blades){
   const points=corners(near,ids);
   assert(points.slice(0,2).every(([x,y,z])=>y<-.05&&Math.hypot(x,z)<.06));
   assert(points[4][1]>0&&points[4][1]<points[2][1]);
  }
 }
});

test('Both ears have closed hulls, thick stalks and a shared neck under the painted spike',()=>{
 const grain=mesh('rush-grain',104);
 const groups=parts(grain).slice(4);
 const stalks=groups.filter(g=>g.length===9),ears=groups.filter(g=>g.length===11);
 assert.equal(stalks.length,2);assert.equal(ears.length,2);
 for(const [i,ear] of ears.entries()){
  const neck=corners(grain,stalks[i]),spike=corners(grain,ear);
  assert(neck.slice(0,3).every(([x,y,z])=>y<-.05&&Math.hypot(x,z)<.07));
  // Three corners enclose the stalk from every camera angle.
  for(const offset of [0,3,6]){
   const [a,b,c]=neck.slice(offset,offset+3);
   assert(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>.00052);
  }
  const ring=spike.slice(2,5),end=neck.slice(6);
  const centres=(list,k)=>list.reduce((sum,p)=>sum+p[k],0)/list.length;
  const gap=Math.hypot(...[0,1,2].map(k=>centres(end,k)-centres(ring,k)));
  assert(gap<.012,'exposed neck '+gap);
  assert(spike[0][1]-spike[1][1]>.08);
  const edges=new Map(),f=grain.index.array;
  for(let t=0;t<f.length;t+=3)if(ear.includes(f[t])){
   for(let k=0;k<3;k++){
    const key=[f[t+k],f[t+(k+1)%3]].sort((a,b)=>a-b).join('/');
    edges.set(key,(edges.get(key)||0)+1);
   }
  }
  assert.equal(edges.size,27);
  assert([...edges.values()].every(n=>n===2));
 }
});
test('Distant forms keep the same corners and the extra shoots fold below ground before each switch',()=>{
 const group=new T.Group(),sheet=new T.Texture(),hero=new T.Vector3();
 const beds=meadowBeds(group,{kit,sheet},{...meadowContacts().uniforms,coverHero:{value:hero}},8,sheet);
 for(const type of ['grain','pasture','reeds','dune']){
  const near=group.getObjectByName('Meadow '+type),far=group.getObjectByName('Meadow '+type+'-bank');
  const a=near.geometry.attributes,b=far.geometry.attributes;
  assert.equal(a.bankPosition.count,a.position.count);
  assert.equal(b.bankPosition.count,b.position.count);
  assert(b.bankPosition.array.every(x=>x===0));
  if(type==='reeds'||type==='dune'){
   assert(a.bankPosition.array.every(x=>x===0));
   continue;
  }
  for(let j=0;j<a.bankPosition.count;j++){
   assert.equal(a.bankPosition.getW(j),1);
   const target=new T.Vector3().fromBufferAttribute(a.bankPosition,j);
   if(j>=36){
    assert(target.y<0&&target.x===0&&target.z===0);
   }else if([0,2,6,8].includes(j%9)){
    assert(target.distanceTo(new T.Vector3().fromBufferAttribute(a.position,j))<.0001);
   }
  }
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:''};
  near.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.coverHero.value,hero);
  const row={matrix:new T.Matrix4(),cell:1};
  beds.add(type,row);
  for(const [density,r] of [[.4,10],[.7,15],[1,19]]){
   for(const [d,expected] of [[r+4,0],[r-1,1],[r+2,1],[r+5,0]]){
    hero.set(d,0,0);
    beds.sort(hero,density);
    assert.equal(shader.uniforms.bankStart.value,r-2);
    assert.equal(near.count,expected);
    assert.equal(far.count,1-expected);
   }
  }
  beds.clear();
 }
});
