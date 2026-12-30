import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldData,BIOMES,WORK_RECIPES,positionAt,tangentBasis} from '../src/world/world-data.mjs';
import {createSimulation,addPlayer,applySnapshot,getSnapshot,questInfo,interact} from '../src/core/simulation.mjs';
import {backpackMarkup,backpackStateKey} from '../src/backpack/backpack-view.mjs';
import {createDiscoveryTracker} from '../src/interface/discovery-notices.mjs';
import {SUPPLIES} from '../src/backpack/backpack.mjs';

const world=createWorldData();
function expedition(){
 const sim=createSimulation(world);
 for(const id of ['home','guest'])addPlayer(sim,id);
 return sim;
}
let serial=0;
function act(s,id,site,adjust=false){
 const normal=world.pois.find(x=>x.id===site).normal;
 Object.assign(s.players[id],{normal,position:positionAt(normal,1),heading:tangentBasis(normal).forward,velocity:[0,0,0],grounded:true});
 return interact(s,id,site+(adjust?':adjust':''),'supply-'+(++serial));
}
test('The pack follows out-of-order shared work, reload and spending across seven regions',()=>{
 for(const {id,resource,landmark} of BIOMES){
  const s=expedition(),tracker=createDiscoveryTracker();
  act(s,'home','fernwood-npc');
  if(id!=='fernwood')act(s,'home',id+'-npc');
  const sites=world.resources.filter(x=>x.region===id),recipe=WORK_RECIPES[id],item='supply-'+id;
  const detail=sim=>backpackMarkup(sim,'guest',false,item);
  assert.ok(!detail(s).includes('data-track'));
  tracker.observe(s,'guest');
  for(const [i,site] of [sites[1],sites[0],sites[2]].entries()){
   const player=i===1?'guest':'home',key=backpackStateKey(s,'guest');
   if(recipe.target){
    for(let j=0;j<4&&s.workProgress[site.id].setting!==recipe.target[site.workIndex];j++)act(s,player,site.id,true);
    act(s,player,site.id);
   }else for(const phase of recipe.phases)act(s,player,site.id);
   assert.equal(s.inventory[resource],i+1,site.id);
   const change=tracker.observe(s,'guest').notices.find(n=>n.itemId===item);
   assert.equal(change.quantity,1);
   assert.equal(change.detail,'For '+landmark);
   assert.deepEqual(tracker.observe(s,'guest').notices,[]);
   assert.notEqual(key,backpackStateKey(s,'guest'));
   const loaded=expedition();
   applySnapshot(loaded,getSnapshot(s));
   const html=detail(loaded),q=questInfo(loaded,id);
   assert.equal(html,detail(s));
   assert.ok(html.includes((i+1)+' of 3 gathered'));
   assert.ok(html.includes('data-track="'+id+'"'));
   const next=i===0?sites[0]:sites[2];
   assert.equal(q.targetId,i===2?id+'-landmark':next.id);
   assert.ok(html.includes(i===2?'Ready for · '+landmark:'Next stop · '+next.name));
   if(id==='shell'){
    assert.equal(change.title,'Lens and oil');
    assert.doesNotMatch(html,/Pearl shells/);
    assert.equal(loaded.inventory['Pearl shells'],i+1);
   }
  }
  act(s,'guest',id+'-landmark');
  assert.equal(s.inventory[resource],0);
  assert.ok(!detail(s).includes('data-track'));
  assert.ok(!detail(s).includes('data-pack-item="'+item+'"'));
 }
});
test('Provisions are a shared lure without a restoration count, waypoint or use prompt',()=>{
 const s=expedition();
 act(s,'home','fernwood-npc');
 act(s,'home','fernwood-cache');
 const html=backpackMarkup(s,'guest',false,'trail-provisions');
 assert.match(html,/apple rings/);
 assert.doesNotMatch(html,/data-track|data-tool|automatically|of 3/);
 assert.equal(SUPPLIES.length,8);
});
