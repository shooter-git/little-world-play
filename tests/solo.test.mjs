import test from 'node:test';
import assert from 'node:assert/strict';
import {createSolo,stepSolo} from '../src/core/solo.mjs';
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

test('Solo plays each delayed response once, including a repeat after taking a sheet',()=>{
 const sim=createSimulation(createWorldData(20260909)),heard=[];
 const sound={cue:id=>heard.push(id)};
 const game=createSolo(()=>sim,'Juniper',r=>{assert.ok(r.ok,r.message);if(r.cue)sound.cue(r.cue)});
 sim.coastal.reported=true;
 Object.assign(sim.heights,{jun:true,rook:true,bypass:true,tension:1,phase:1});
 const site=sim.world.pois.find(p=>p.id==='mountain-response');
 function use(command){
  Object.assign(sim.players.solo,{normal:site.normal,position:site.position.slice(),heading:tangentBasis(site.normal).forward});
  game.action('interact',site.id+':'+command);
 }
 for(const pattern of ['a','b','b']){
  heard.length=0;
  use(pattern==='a'?'baseline':'change');
  for(let i=0;i<11;i++)stepSolo(sim,.25,sound);
  assert.deepEqual(heard,['mountain-send-'+pattern]);
  for(let i=0;i<8;i++)stepSolo(sim,.25,sound);
  assert.deepEqual(heard,['mountain-send-'+pattern,'mountain-reply-'+pattern]);
  if(!sim.heights.challenge)use(pattern==='a'?'tear-first':'tear-second');
 }
});
