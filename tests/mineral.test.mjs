import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {finishes,crystalCoast} from '../src/world/terrain/horizons.mjs';
import {FAIRWEEK} from '../src/world/settlements/fairweek-art.mjs';
const read=file=>readFile(new URL('../assets/'+file+'.task',import.meta.url));
const parse=async b=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(b).buffer,'')).scene;
const kit=finishes(await parse(await read('horizons')));
const minerals=finishes(await parse(await read('geode')));
const viewer=()=>({value:new T.Vector3(),walking:{value:1}});
const digest=m=>createHash('sha256').update(m.instanceMatrix.array).update(m.instanceColor.array).digest('hex');

test('Planet-only artwork stays out of the starting scene, with independent raw and streamed copies',async()=>{
 const bytes=await read('stream/'+FAIRWEEK.geode);
 assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),FAIRWEEK.geode);
 const stream=await parse(gunzipSync(bytes));
 for(const [name,budget] of [['quartz',2200],['quartzSoft',250],['glint',2100]]){
  assert(!kit.getObjectByName(name));
  const g=minerals.getObjectByName(name).geometry,compressed=stream.getObjectByName(name).geometry;
  for(const key of ['position','color','normal'])assert.deepEqual(g.attributes[key].array,compressed.attributes[key].array);
  assert.deepEqual(g.index.array,compressed.index.array);
  assert(g.index.count/3<=budget);
  for(let i=0;i<g.index.count;i+=3){
   const triangle=new T.Triangle(...[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i+j))));
   assert(triangle.getArea()>1e-9);
  }
 }
 const fallback=crystalCoast(new T.Group(),kit,viewer());
 assert.equal(fallback.length,1);
 assert.equal(digest(fallback[0]),'291ca74d97a003b985c1699a085e44e5fe63f2731e646527ee02d107c6b629f4');
});

test('Both crystal levels stay anchored, including all 51 sampled phases of distant retreat',async()=>{
 const b=await read('aster-terrain');
 // Read just the actual, transformed terrain triangles, without browser textures.
 const end=20+b.readUInt32LE(12),json=JSON.parse(b.subarray(20,end));
 for(const mesh of json.meshes)for(const p of mesh.primitives)delete p.material;
 b.fill(32,20,end);b.write(JSON.stringify(json),20);
 const world=await parse(b);world.updateMatrixWorld(true);
 let terrain;
 world.traverse(o=>{if(o.isMesh)terrain=o.geometry.clone().applyMatrix4(o.matrixWorld)});
 terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain,{authored:true,widthSegments:256,heightSegments:128,baseRadius:140});
 const v=viewer(),group=new T.Group();
 const banks=crystalCoast(group,kit,v,null,minerals);
 const find=name=>banks.find(m=>m.name==='Horizon '+name);
 const crystal=find('quartz'),far=find('glint');
 assert.equal(crystal.count,82);assert.equal(far.count,12);
 assert.equal(digest(crystal),'c10f94fc2c232b2bd1d474c44df01c7bed1be04680f55c0ce4926ba02445e2d7');
 assert.equal(digest(far),'09ec4c767cc42a9e55c9f7e17c6ebe28f5b7c3218ba22c61b71f0c5b4beb02cb');
 const pose=new T.Matrix4(),pt=new T.Vector3();
 for(const [bank,mesh] of [[crystal,crystal],[crystal,v.crystals.near],[far,far]]){
  const p=mesh.geometry.attributes.position;
  const roots=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)roots.push(i);
  assert(roots.length>=24);
  for(let i=0;i<bank.count;i++){
   bank.getMatrixAt(i,pose);
   for(const j of roots)for(let k=0;k<=50;k+=bank===far?1:51){
    const w=bank===far?k/50:1;
    pt.fromBufferAttribute(p,j);
    pt.x*=.13+.87*w;pt.z*=.13+.87*w;pt.y=pt.y*w-(1-w)*.135;
    pt.applyMatrix4(pose);
    assert(pt.length()<ground.radiusAt(pt.normalize().toArray())-.05);
   }
  }
 }
 assert.equal(ground.stats().misses,0);
 const matrices=Array.from({length:crystal.count},(_,i)=>new T.Matrix4().fromArray(crystal.instanceMatrix.array,16*i));
 const near=v.crystals.near;
 for(const [tier,cap]of [['performance',4],['balanced',9],['high',16],['ultra',16]]){
  for(const seat of matrices){
   const seen=new Set(),eye=pt.setFromMatrixPosition(seat);
   v.crystals.select(eye,tier);
   assert(near.visible&&near.count<=cap);
   for(const m of [near,crystal])if(m.visible)for(let j=0;j<m.count;j++){
    m.getMatrixAt(j,pose);
    const id=matrices.findIndex(x=>x.equals(pose));
    assert(id>=0&&!seen.has(id));
    if(seat===matrices[id])assert.equal(m,near);
    seen.add(id);
   }
   assert.equal(seen.size,82);
  }
 }
});
