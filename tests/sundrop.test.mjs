import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
import {TALUS} from '../src/story/chapter-one/clover/sundrop-art.mjs';
import {fitEscarpment} from '../src/story/chapter-one/clover/sundrop.mjs';
import {FLIGHT_CLIFF,WORLD_RADIUS,offsetNormal} from '../src/world/world-data.mjs';
const packed=await bytes('stream/'+TALUS.rock+'.task');
const kit=await decode(gunzipSync(packed));
const fine=kit.getObjectByName('sundrop').geometry,far=kit.getObjectByName('sundrop-bank').geometry;
test('The two cliff models share the same live and cached mesh data',async()=>{
 const paint=await bytes('stream/'+TALUS.paint+'.webp');
 for(const [file,id] of [[packed,TALUS.rock],[paint,TALUS.paint]])assert.equal(createHash('sha256').update(file).digest('hex').slice(0,16),id);
 assert(packed.length+paint.length<320000);
 const cold=await decode(await bytes('sundrop.task'));
 for(const mesh of kit.children){
  const a=mesh.geometry,b=cold.getObjectByName(mesh.name).geometry;
  assert.deepEqual(a.index.array,b.index.array);
  for(const name of ['position','normal','uv','color'])assert.deepEqual(a.attributes[name].array,b.attributes[name].array);
 }
 assert(fine.index.count/3<14000&&far.index.count/3<3500);
});
test('Both models meet the steep face without new geometry over the runway or a floating plant',()=>{
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain);
 const {mesh}=fitEscarpment(kit,new T.Texture());
 const point=new T.Vector3(),axis=new T.Vector3(),direction=new T.Vector3(...FLIGHT_CLIFF);
 for(const geometry of [fine,far]){
  const pos=geometry.getAttribute('position'),dist=[],groups=Array.from({length:pos.count},(_,i)=>i);
  function root(i){while(i!==groups[i]){groups[i]=groups[groups[i]];i=groups[i]}return i}
  const ids=geometry.index.array;
  for(let j=0;j<ids.length;j+=3){
   for(const i of [1,2])groups[root(ids[j+i])]=root(ids[j]);
  }
  const minimum=new Map();
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i);assert(point.x>4.9&&point.x<17);
   point.applyMatrix4(mesh.matrix);axis.copy(point).normalize();
   assert(axis.dot(direction)>.992);
   const gap=point.length()-ground.radiusAt(axis.toArray());
   dist.push(gap);
   const group=root(i);
   minimum.set(group,Math.min(gap,minimum.get(group)??Infinity));
  }
  const worst=Math.max(...minimum.values());
  console.log('Rock and plant groups',minimum.size,'maximum root clearance',worst,'radial offsets',Math.min(...dist),Math.max(...dist));
  assert.equal(ground.stats().misses,0);
  assert(worst<.008);
  assert(Math.max(...dist)<.30);
  assert(Math.abs(ground.radiusAt(offsetNormal(FLIGHT_CLIFF,-10,0))-WORLD_RADIUS-19)<2);
 }
 terrain.dispose();
});
test('Stable crossover, no moving origin, both levels and texture released',async()=>{
 const fresh=await decode(gunzipSync(packed)),paint=new T.Texture();
 const objects=[...fresh.children.map(m=>m.geometry),paint];
 const wall=fitEscarpment(fresh,paint),m=wall.mesh;
 const centre=new T.Vector3(10,12,0).applyMatrix4(m.matrix);
 const matrix=m.matrix.clone(),eye=d=>centre.clone().addScalar(d/Math.sqrt(3));
 const initial=m.geometry;
 for(const [d,near] of [[45,true],[67,true],[73,false],[65,false],[61,true],[138,false]]){
  wall.update(eye(d),0);assert.equal(initial===m.geometry,near);assert(m.matrix.equals(matrix)&&m.visible);
 }
 wall.update(centre,1);assert(!m.visible);
 let count=0;for(const obj of [...objects,m.material])obj.addEventListener('dispose',()=>count++);
 const scene=new T.Scene();scene.add(m);wall.dispose();assert(!m.parent);assert.equal(count,4);
});
