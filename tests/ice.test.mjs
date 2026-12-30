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

test('Drift ice retains two solid silhouettes with no collapsed facets',async()=>{
 const kit=finishes(await read('horizons'));
 for(const name of ['ice','iceSoft']){
  const g=kit.getObjectByName(name).geometry;
  const p=g.attributes.position;
  for(const a of [p,g.attributes.normal,g.attributes.color]){
   assert.equal(a.count,p.count);
   assert(a.array.every(Number.isFinite));
  }
  g.computeBoundingBox();
  assert(g.boundingBox.min.y<-.24&&g.boundingBox.max.y>.88&&g.boundingBox.max.y<1.01);
  assert(g.index.count/3<=(name==='ice'?2200:360));
  for(let i=0;i<g.index.count;i+=3){
   const tri=new T.Triangle(...[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+j))));
   assert(tri.getArea()>1e-8);
  }
 }
});

test('Ice stays rooted through every tier and on both sides of the detail change',async()=>{
 const world=createWorldData(),scene=new T.Scene(),ground=createTerrainContact(makeTerrain(new T.Texture()).geometry);
 const base=await read('world-kit');
 installNaturalArt(base,await read('natural-kit'),new T.Texture(),new T.Texture());
 createScatter(scene,base,world,ground);
 const h=createHorizons(scene,ground,world,finishes(await read('horizons')),new T.Texture(),new T.Texture());
 const z=h.zones.find(z=>z.ice);
 const bank=z.meshes.find(m=>m.userData.form==='ice'),near=z.ice.near;
 const poses=bank.instanceMatrix.array.slice(),tints=bank.instanceColor.array.slice();
 assert.equal(bank.count,109);
 assert.equal(createHash('sha256').update(poses).update(tints).digest('hex'),'5a5b6aaa58c7674a97f80a12463675ea53ef671c4497a4e72688c0e45e77bfe5');
 const matrices=Array.from({length:bank.count},(_,i)=>new T.Matrix4().fromArray(poses,16*i));
 const roots=matrices.map(m=>new T.Vector3().setFromMatrixPosition(m));
 for(const mesh of [near,bank]){
  const g=mesh.geometry,p=g.attributes.position;
  const corners=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)<0)corners.push(new T.Vector3().fromBufferAttribute(p,i));
  assert(corners.length>=40);
  for(const m of matrices){
   const center=g.boundingSphere.center.clone().applyMatrix4(m);
   assert(mesh.boundingSphere.containsPoint(center));
   for(const heel of corners){
    const q=heel.clone().applyMatrix4(m);
    assert(q.length()<ground.radiusAt(q.normalize().toArray())-.03);
   }
  }
 }
 const pose=new T.Matrix4(),color=new T.Color();
 for(const [tier,count,cap,range] of [['performance',54,4,10],['balanced',92,9,15],['high',109,16,19],['ultra',109,16,19]]){
  for(let i=0;i<count;i++){
   z.ice.select(roots[i],tier,4);
   assert(near.visible&&near.count<=cap);
   const seen=new Set();
   for(const mesh of [near,bank])if(mesh.visible)for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,pose);mesh.getColorAt(j,color);
    const k=matrices.findIndex(m=>m.equals(pose));
    assert(k>=0&&k<count&&!seen.has(k));
    assert(color.equals(new T.Color().fromArray(tints,k*3)));
    if(k===i)assert(mesh===near);
    if(mesh===near)assert(roots[k].distanceTo(roots[i])<=range+1.8);
    seen.add(k);
   }
   assert.equal(seen.size,count);
  }
  const normal=roots[0].clone().normalize();
  const active=d=>{
   z.ice.select(roots[0].clone().addScaledVector(normal,d),tier);
   if(near.visible)for(let i=0;i<near.count;i++){near.getMatrixAt(i,pose);if(matrices[0].equals(pose))return true;}
   return false;
  };
  assert(active(0)&&active(range+.8)&&!active(range+2.1)&&!active(range+.8)&&active(range-.2));
 }
 assert.equal(ground.stats().misses,0);
});
