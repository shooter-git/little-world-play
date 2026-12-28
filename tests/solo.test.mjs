import test from 'node:test';
import assert from 'node:assert/strict';
import {createSolo} from '../src/core/solo.mjs';
import {createWorldData,WORK_RECIPES,positionAt,tangentBasis} from '../src/world/world-data.mjs';
import {createSimulation,getSnapshot,applySnapshot} from '../src/core/simulation.mjs';

test('Solo controls restore all seven landmarks across save and resume',()=>{
 const world=createWorldData(20260909);
 let sim=createSimulation(world),receipt;
 const connect=()=>createSolo(()=>sim,'Juniper',result=>{receipt=result});
 let game=connect();
 function use(site,suffix=''){
  const {normal}=world.pois.find(p=>p.id===site);
  Object.assign(sim.players.solo,{normal,position:positionAt(normal,1),heading:tangentBasis(normal).forward,velocity:[0,0,0],grounded:true});
  receipt=null;
  game.action('interact',site+suffix);
  assert.ok(receipt?.ok,site+suffix+' '+receipt?.message);
  return receipt;
 }
 for(const [region,recipe] of Object.entries(WORK_RECIPES)){
  use(region+'-npc');
  for(const {id,workIndex} of world.resources.filter(p=>p.region===region)){
   if(recipe.target)use(id,':align:'+recipe.target[workIndex]);
   else{
    const phases={shell:[':unlatch',':recover'],clover:[':sow',':water',':reap'],tideglass:[':release',':wind']}[region]||recipe.phases.map(()=>'');
    for(const phase of phases){
     assert.ok(use(id,phase).changed,id+phase);
     if(phase)assert.equal(use(id,phase).changed,false);
    }
   }
   assert.ok(sim.workProgress[id].complete,id);
  }
  assert.ok(use(region+'-landmark').changed);
  use(region+'-npc');
  const saved=JSON.parse(JSON.stringify(getSnapshot(sim)));
  sim=createSimulation(world);
  assert.ok(applySnapshot(sim,saved),region);
  game=connect();
 }
 assert.ok(sim.completed);
});
