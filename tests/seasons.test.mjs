import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {createWeather} from '../src/world/squall.mjs';
import {BIOMES,positionAt,offsetNormal,normalize,WORLD_RADIUS} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {CLIMATES,sampleEnvironment} from '../src/world/environment.mjs';
import {lightingFor} from '../src/world/sky.mjs';

test('Footings meet all seven rendered surfaces and stay fixed while running and turning',()=>{
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),scene=new T.Scene(),front=createWeather(scene,ground);
 const {mesh}=front,geo=mesh.geometry,home=geo.attributes.home;
 assert.equal(scene.children.length,1);assert(mesh.material.forceSinglePass);
 const shapes=new Set();
 for(const b of BIOMES){
  const env={...CLIMATES[b.id],intensity:1,wind:1,daylight:1};
  shapes.add(env.particle);
  const pos=new T.Vector3(...positionAt(b.normal,1));
  front.update(pos,env,4,1,false,false);
  const prev=home.array.slice(),version=home.version,queries=ground.stats().queries;
  assert(mesh.visible);assert(geo.drawRange.count/3*geo.instanceCount<=16000);assert.equal(mesh.material.uniforms.kind.value,shapes.size-1);
  for(let j=0;j<20;j++)front.update(pos,env,j*.1,1,false,false);
  assert.equal(ground.stats().queries,queries);assert.equal(home.version,version);
  for(let i=0;i<geo.instanceCount;i++){
   const q=new T.Vector3().fromBufferAttribute(home,i);
   const expected=Math.max(WORLD_RADIUS,ground.radiusAt(normalize(q.toArray())));
   assert(Math.abs(q.length()-expected)<.00025,b.id);
  }
  pos.fromArray(positionAt(offsetNormal(b.normal,.61,.21),1));
  front.update(pos,env,7,1,false,false);
  let changed=0;
  for(let i=0;i<geo.instanceCount;i++)if(home.getX(i)!==prev[i*3]){
   changed++;
   assert(new T.Vector3().fromArray(prev,i*3).distanceTo(pos)>8.7);
  }
  assert(changed<geo.instanceCount*.15);
  front.update(pos,env,9,.4,true,false);
  assert(mesh.material.uniforms.clock.value<3);
  front.update(pos,env,10,1,false,true);assert(!mesh.visible);
  front.update(pos,{...env,intensity:0},11,1,false,false);assert(!mesh.visible);
  front.update(pos.setLength(WORLD_RADIUS+99),env,12,1,false,false);assert(!mesh.visible);
 }
 assert.equal(ground.stats().misses,0);assert.equal(shapes.size,7);
});
test('A shower preserves the day clock and map brightness',()=>{
 const front=sampleEnvironment('fernwood',39,BIOMES[0].normal);
 const dry={...front,intensity:0};
 assert(lightingFor(front).sun<lightingFor(dry).sun*.5);
 assert.equal(lightingFor(dry).shower,0);
 assert.deepEqual(lightingFor(front,1),lightingFor(dry,1));
 for(const {id} of BIOMES.slice(1))assert.equal(lightingFor(sampleEnvironment(id,39)).shower,0);
});
