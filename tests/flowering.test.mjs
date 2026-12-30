import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {makeTerrain,createScatter} from '../src/rendering/render.mjs';
import {createHorizons,finishes} from '../src/world/terrain/horizons.mjs';
import {installNaturalArt} from '../src/art/natural-art.mjs';

async function read(name){
 const raw=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')).scene;
}

test('Flowering rosettes keep their paint, scale and grounded pivots across detail levels',async()=>{
 const kit=finishes(await read('horizons'));
 for(const key of ['agave','agaveSoft']){
  const g=kit.getObjectByName(key).geometry;
  const {position,color,normal,uv}=g.attributes;
  for(const a of [position,color,normal,uv]){
   assert.equal(a.count,position.count);
   assert(a.array.every(Number.isFinite));
  }
  g.computeBoundingBox();
  assert(g.boundingBox.min.y<=.001&&g.boundingBox.max.y>1.1);
  assert(g.index.count/3<=(key==='agave'?2800:430));
 }
});

test('Near flowers follow the viewer on every tier without moving the original 756 roots',async()=>{
 const world=createWorldData(),scene=new T.Scene(),ground=createTerrainContact(makeTerrain(new T.Texture()).geometry);
 const base=await read('world-kit');
 installNaturalArt(base,await read('natural-kit'),new T.Texture(),new T.Texture());
 createScatter(scene,base,world,ground);
 const h=createHorizons(scene,ground,world,finishes(await read('horizons')),new T.Texture(),new T.Texture());
 const samples=[];
 for(const z of h.zones.filter(z=>z.aloe)){
  const bank=z.meshes.find(m=>m.userData.form==='agave'),near=z.aloe.near;
  const poses=Array.from(bank.instanceMatrix.array),tints=Array.from(bank.instanceColor.array);
  samples.push({key:z.root.name,poses,tints});
  const roots=Array.from({length:bank.count},(_,i)=>poses.slice(i*16,i*16+16));
  const keys=roots.map(p=>p.join(','));
  const point=p=>new T.Vector3().fromArray(p,12);
  for(const [tier,density,cap,reach] of [['performance',.199,4,28],['balanced',.58,9,44],['high',1,16,59],['ultra',1,16,59]]){
   const count=Math.ceil(roots.length*density);
   for(const i of [0,count-1,Math.floor(count/2),0]){
    const here=point(roots[i]),seen=new Set();
    z.aloe.select(here,tier);
    assert(near.visible&&near.count<=cap);
    for(const mesh of [near,bank])if(mesh.visible)for(let j=0;j<mesh.count;j++){
     const pose=new T.Matrix4();
     mesh.getMatrixAt(j,pose);
     const k=keys.indexOf(pose.toArray().join(','));
     assert(k>=0&&k<count&&!seen.has(k));
     assert(point(roots[k]).distanceTo(here)<=reach+1.6);
     if(k===i)assert(mesh===near);
     seen.add(k);
    }
    for(let j=0;j<count;j++)if(point(roots[j]).distanceTo(here)<reach)assert(seen.has(j));
   }
  }
 }
 assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),'33136744b433907624dc4473e84ff4a9318cbea20afa7f32aebe96f91df27e12');
});
