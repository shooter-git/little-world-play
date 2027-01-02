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
function mesh(name,budget){
 const g=kit.getObjectByName(name).geometry,plain=raw.getObjectByName(name).geometry;
 assert(g.index.count<=3*budget);
 assert.deepEqual(g.index.array,plain.index.array);
 for(const k of ['position','color','normal','uv'])assert.deepEqual(g.attributes[k].array,plain.attributes[k].array);
 return g;
}
test('Three closed seeds join two buried stems with the painted seam on opaque honey pixels',()=>{
 const g=mesh('meadow-grass',80);
 assert(stream.length<65536);
 assert.equal(g.attributes.position.count,98);
 assert.equal(mesh('meadow-grass-bank',8).index.count,24);
 const pos=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,i);
 for(const [root,neck,ends] of [[36,39,[44,48]],[49,52,[57]]]){
  const anchor=neck+1;
  assert(pos(neck).distanceTo(pos(anchor))<.0001,'Detached seed cluster');
  for(let j=root;j<neck;j++)assert(pos(j).y<-.05&&pos(j).length()<.13);
  for(const tip of ends){
   const members=[anchor,tip-3,tip-2,tip-1,tip];
   const uv=g.attributes.uv;
   for(const i of members){
    const x=uv.getX(i)*768,y=uv.getY(i)*768;
    assert(x>509&&x<519&&y>492&&y<504,'Seed outside the painted hull');
   }
   const edges=new Map(),indices=g.index.array;
   let faces=0,volume=0;
   for(let j=0;j<indices.length;j+=3){
    const tri=Array.from(indices.slice(j,j+3));
    if(!tri.every(k=>members.includes(k)))continue;
    const [a,b,c]=tri.map(pos);
    faces++;
    volume+=a.dot(b.cross(c))/6;
    for(let k=0;k<3;k++){
     const key=[tri[k],tri[(k+1)%3]].sort((a,b)=>a-b).join('/');
     edges.set(key,1+(edges.get(key)||0));
    }
   }
   assert.equal(faces,6);
   assert.equal(edges.size,9);
   assert([...edges.values()].every(n=>n===2));
   assert(Math.abs(volume)>.00001);
  }
 }
});

test('Distant forms keep the same corners and the extra shoots fold below ground before each switch',()=>{
 const group=new T.Group(),sheet=new T.Texture(),hero=new T.Vector3();
 const beds=meadowBeds(group,{kit,sheet},{...meadowContacts().uniforms,coverHero:{value:hero}},8,sheet);
 for(const type of ['grass','fern','daisy']){
  const near=group.getObjectByName('Meadow '+type),far=group.getObjectByName('Meadow '+type+'-bank');
  const a=near.geometry.attributes,b=far.geometry.attributes;
  assert.equal(a.bankPosition.count,a.position.count);
  assert.equal(b.bankPosition.count,b.position.count);
  assert(b.bankPosition.array.every(x=>x===0));
  if(type!=='grass'){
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
  assert.match(shader.vertexShader,/transformed=mix\(transformed,bankPosition.xyz,fieldBlend\)/);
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
