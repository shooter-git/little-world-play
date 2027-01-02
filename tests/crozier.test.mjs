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
test('The fern keeps the root, shoulders, tip and paint of all six leaves',()=>{
 const near=mesh('meadow-fern',84),far=mesh('meadow-fern-bank',14);
 const detailed=parts(near),bank=parts(far);
 assert.equal(bank.length,6);assert.equal(detailed.length,8);
 for(const [n,indices] of detailed.entries()){
  const points=corners(near,indices),roots=points.filter(p=>p[1]<0);
  assert(roots.length>=1&&roots.every(([x,y,z])=>y<-.06&&Math.hypot(x,z)<.13));
  if(n>=6){
   assert(Math.max(...points.map(p=>p[1]))>.76);
   continue;
  }
  const low=corners(far,bank[n]);
  for(const p of low)assert(points.some(q=>q.every((v,k)=>v===p[k])));
  assert(low.at(-1)[1]>.16);
  assert(low.slice(-3,-1).every(p=>p[1]>.18));
  // Two raised ridges meet the fine leaf tip. Bank leaves carry the outer frame.
  assert(points.length===low.length+4);
 }
});
test('The four painted fans match their banks and the eight loose blades reach a point',()=>{
 const near=mesh('meadow-grass',80),far=mesh('meadow-grass-bank',8);
 const blades=parts(near),fans=parts(far);
 assert.equal(fans.length,4);
 for(const [i,indices] of fans.entries()){
  const points=corners(near,blades[i]);
  assert.equal(points.length,9);
  for(const p of corners(far,indices))assert(points.some(q=>q.every((v,k)=>v===p[k])));
 }
 // The smaller seed also has five vertices. A blade starts below ground.
 const tips=blades.filter(b=>b.length===5&&corners(near,b)[0][1]<0);
 assert.equal(tips.length,8);
 for(const b of tips){
  const points=corners(near,b);
  assert(points[0][1]<0&&points[1][1]<0);
  assert(points[4][1]>.1&&points[4][1]<points[2][1]);
 }
});
