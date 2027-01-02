import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createWorldData,positionAt,BIOMES,offsetNormal} from '../src/world/world-data.mjs';
import * as T from '../vendor/three.module.min.js';

test('the meadow follows sustained low flight, turns and map travel',()=>{
 const world=createWorldData(),geometry=createTerrainGeometry();
 geometry.computeBoundingSphere();
 const ground=createTerrainContact(geometry),eye=new T.Vector3(),base=new T.Vector3();
 const fly=(x,altitude=3)=>eye.fromArray(positionAt(offsetNormal(BIOMES[1].normal,x,24),altitude));
 for(const [speed,hz,turn] of [[22,30,false],[18,30,false],[22,60,false],[32,30,true]]){
  const cover=createGroundCover(new T.Scene(),world,null,ground);
  cover.prepare(fly(-75));
  function closest(){
   let best=Infinity;
   for(const mesh of cover.meshes.values())for(let i=0;i<mesh.count;i++){
    base.fromArray(mesh.instanceMatrix.array,16*i+12);
    best=Math.min(best,eye.distanceToSquared(base));
   }
   return Math.sqrt(best);
  }
  for(let j=0;j<210;j++){
   fly(-75+speed*(turn?Math.min(j,210-j):j)/hz);
   cover.update(eye,0,.28,0);
   const d=closest();
   assert.ok(d<7,`nearest cover ${d} m on tick ${j} at ${speed} m/s, ${hz} Hz`);
  }
  cover.update(fly(55),0,0,1);
  assert.equal(cover.group.visible,false);
  cover.update(fly(55,65),0,0,0);
  assert.equal(cover.group.visible,false);
  for(let j=0;j<80;j++)cover.update(fly(55),0,0,0);
  assert.equal(cover.group.visible,true);
  assert.ok(closest()<7);
  const version=cover.meshes.get('grass').instanceMatrix.version;
  for(let j=0;j<48;j++)cover.update(eye,0,0,0);
  assert.equal(cover.meshes.get('grass').instanceMatrix.version,version);
 }
});
