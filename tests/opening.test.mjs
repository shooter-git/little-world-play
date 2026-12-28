import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,addPlayer,applySnapshot,getSnapshot,equipTransport,stepSimulation,setInput} from '../src/core/simulation.mjs';
import {createWorldData,tangentBasis,positionAt} from '../src/world/world-data.mjs';
import {inventoryItems} from '../src/backpack/backpack-view.mjs';
import {interactOnce} from '../src/instruments/reef-command.mjs';
import {activityControls} from '../src/controls/desktop-controls.mjs';
import {hasPack,loadoutPreference} from '../src/backpack/backpack.mjs';
import {campMenuMarkup} from '../src/backpack/camp-menu.mjs';

const world=createWorldData(20260909);
const guide=world.pois.find(q=>q.id==='fernwood-npc');
function approach(p){
 const normal=guide.normal;
 Object.assign(p,{normal,position:positionAt(normal,1),heading:tangentBasis(normal).forward});
}

test('An unopened expedition keeps flight, shortcuts, gear and stored preferences unavailable',()=>{
 const s=createSimulation(world),p=addPlayer(s,'solo');
 const stored={getItem:()=>JSON.stringify({epoch:s.epoch,transport:'trailwing'})};
 assert.equal(hasPack(s),false);
 assert.equal(loadoutPreference(stored,'loadout',s),null);
 assert.equal(p.equippedTransport,'none');
 assert.deepEqual(inventoryItems(s,p.id),[]);
 assert.doesNotMatch(campMenuMarkup({packed:false}),/data-do="(journal|backpack)"/);
 assert(!activityControls(p,{hasWing:false}).some(([key])=>key==='G'));
 assert(!equipTransport(s,p.id,'trailwing','equip').ok);
 p.grounded=false;p.mode='jump';p.position=positionAt(p.normal,24);
 assert(!interactOnce(s,p.id,'fernwood-npc:pack','far').ok);
 for(let i=0;i<12;i++){
  assert(setInput(s,p.id,{moveX:0,moveY:1,glide:true,forward:p.heading}));
  stepSimulation(s,1/60);
  assert.equal(p.flight.phase,'idle');
 }
 const old=getSnapshot(s);
 old.players.solo.equippedTransport='trailwing';
 assert(applySnapshot(s,old));
 assert.equal(s.players.solo.equippedTransport,'none');
 assert.equal(s.epoch,old.epoch);
 assert.deepEqual(s.players.solo.position,old.players.solo.position);
});

test('One lift grants the shared kit. Late confirmations cannot change a choice or the next story stage',()=>{
 const s=createSimulation(world);
 for(const id of ['a','b','c'])approach(addPlayer(s,id));
 assert(interactOnce(s,'a','fernwood-npc:pack','lift').changed);
 addPlayer(s,'d');
 for(const p of Object.values(s.players)){
  assert.deepEqual(inventoryItems(s,p.id).map(i=>i.id).sort(),['journal','pinecone','trailwing']);
  assert.equal(p.equippedTransport,'trailwing');
 }
 assert(equipTransport(s,'b','none','put-away').ok);
 assert.equal(interactOnce(s,'b','fernwood-npc:pack','also').changed,false);
 const copy=createSimulation(world);
 assert(applySnapshot(copy,getSnapshot(s)));
 assert.equal(copy.players.b.equippedTransport,'none');
 assert.equal(copy.players.a.equippedTransport,'trailwing');
 assert(hasPack(copy));
 copy.quests.fernwood=3;
 assert.equal(interactOnce(copy,'c','fernwood-npc:pack','late').changed,false);
 assert.equal(copy.quests.fernwood,3);
});
