import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorldData,BIOMES,PASSES,WORLD_RADIUS as R,scale,length,sub,tangentBasis,sampleSurface} from '../src/world/world-data.mjs';
import {sites} from '../src/core/aven-legacy-sites.mjs';
import {currentSurvey} from '../src/core/aven-migration.mjs';
import {createSimulation,getSnapshot,applySnapshot} from '../src/core/simulation.mjs';
import {sampleUpdraft} from '../src/world/air-currents.mjs';
import {scatterHabitat} from '../src/world/aven-habitat.mjs';
import {join,newFlightSession,restore,environment} from '../src/story/chapter-three/flight/departure-flight.mjs';
const world=createWorldData();
test('Every old quest still has a destination and a local save lands at that destination',()=>{
 assert.equal(sites.length,129);
 assert.deepEqual(world.pois.map(p=>p.id).sort(),sites.map(([id])=>id).sort());
 for(const [key,normal] of sites){
  const old={players:{hero:{normal,position:scale(normal,248),heading:tangentBasis(normal).forward,grounded:true}}};
  const migrated=currentSurvey(old,world),p=migrated.players.hero;
  assert(length(sub(p.normal,world.pois.find(p=>p.id===key).normal))*R<.02,key);
  assert(Math.abs(length(p.position)-R-sampleSurface(p.normal)-1)<.001);
  assert.equal(currentSurvey(migrated,world),migrated);
  assert.equal(old.avenRadius,undefined);
 }
});
test('Pilot berths move with Aven and Aster stays in place',()=>{
 const flight=newFlightSession();
 const home=join(flight,'home'),away=join(flight,'away');
 home.checkpoint.position=home.position=home.homeBerth=[0,243,0];
 away.world=away.checkpoint.world='aster';
 const q=[1600,142,0],floor=environment(q).floor;
 away.position=away.checkpoint.position=[1600,142+floor,0];
 const result=currentSurvey({players:{},departure:{flight}},world);
 const next=restore(result.departure.flight);
 assert.equal(environment(next.players.home.position).clearance,2);
 assert.deepEqual(next.players.home.homeBerth,next.players.home.position);
 assert.deepEqual(next.players.away.position,away.position);
});
test('Seven natural passes are usable in the dark and leave the settlements alone',()=>{
 assert.equal(new Set(PASSES.winds.map(q=>q.name)).size,7);
 for(const zone of PASSES.winds){
  for(const t of [0,180,360,540])assert(sampleUpdraft(zone.normal,50,t).lift>4);
  assert(BIOMES.every(b=>length(sub(b.normal,zone.normal))*R>zone.radius-.1));
 }
 const a=createWorldData(),b=createWorldData();scatterHabitat(a);scatterHabitat(b);
 assert(a.scenery.length>500);assert.deepEqual(a.scenery,b.scenery);
});
test('Unrecognized radii and invalid legacy positions cannot overwrite a session',()=>{
 const sim=createSimulation(world),s=getSnapshot(sim);
 assert(!applySnapshot(sim,{...s,avenRadius:421}));
 assert(!applySnapshot(sim,{...s,avenRadius:undefined,players:{p:{normal:[0,0,0],position:[0,0,0]}}}));
 assert.deepEqual(getSnapshot(sim),s);
});

test('The transfer dial routes around Aven without moving a hidden berth',async()=>{
 const {courseStatus}=await import('../src/story/chapter-three/flight/departure-navigation.mjs');
 const p={position:[R+300,0,0],velocity:[0,0,0],homeBerth:[-R-4,0,0]};
 const nav=courseStatus(p,'little-world');
 assert(nav.skirt);
 assert.deepEqual(nav.destination,p.homeBerth);
 assert(Math.abs(length(nav.direction)-1)<1e-6);
 assert(nav.direction[0]>=0);
 const direct=courseStatus({...p,position:[-R-300,0,0]},'little-world');
 assert(!direct.skirt);
 assert.equal(direct.direction[0],1);
});
