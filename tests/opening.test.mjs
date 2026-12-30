import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,addPlayer,applySnapshot,getSnapshot,equipTransport,stepSimulation,setInput} from '../src/core/simulation.mjs';
import {createWorldData,tangentBasis,positionAt} from '../src/world/world-data.mjs';
import {inventoryItems,backpackMarkup} from '../src/backpack/backpack-view.mjs';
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

import {createInput} from '../src/controls/input.mjs';
test('Hidden flight input cannot carry over to a new control',t=>{
 const target=new EventTarget(),glideButton=Object.assign(new EventTarget(),{hidden:true,setAttribute(){}});
 const old=globalThis.document;
 globalThis.document=new EventTarget();
 t.after(()=>{globalThis.document=old;});
 const control=createInput({target,canvas:new EventTarget(),joystick:Object.assign(new EventTarget(),{style:{setProperty(){}}}),glideButton});
 t.after(()=>control.dispose());
 const press=(type,repeat=false)=>target.dispatchEvent(Object.assign(new Event(type),{code:'KeyG',repeat}));
 const sample=()=>control.sample([0,1,0],[0,0,1]);
 control.setBlocked(false);
 press('keydown');
 glideButton.dispatchEvent(new Event('click'));
 glideButton.hidden=false;
 press('keydown',true);
 assert.equal(sample().glide,false);
 assert.equal(sample().vertical,0);
 press('keyup');press('keydown');
 assert.equal(sample().glide,true);
});

test('Flight illustrations follow ownership and the currently equipped design',()=>{
 const s=createSimulation(world),p=addPlayer(s,'solo');
 const inspect=id=>backpackMarkup(s,'solo',true,id);
 assert.doesNotMatch(inspect('trailwing'),/flight-study/);
 s.quests.fernwood=1;
 for(const [tier,id] of ['trailwing','canopywing','sunspindle'].entries()){
  if(tier)assert.doesNotMatch(inspect(id),/flight-study/);
  s.wingTier=tier;
  p.equippedTransport=id;
  const html=inspect(id);
  assert(html.includes(id+'-folded.webp')&&html.includes(id+'.png'));
  assert.match(html,/On your pack/);
  assert.match(html,/In flight/);
  assert.match(html,/camp blanket/);
  p.equippedTransport='none';
  assert.match(inspect(id),/Folded/);
  assert.doesNotMatch(inspect(id),/On your pack|camp blanket/);
 }
});

test('Only the equipped first wing shows a second view of the pack',()=>{
 const s=createSimulation(world);addPlayer(s,'solo');
 const open=()=>backpackMarkup(s,'solo');
 assert.doesNotMatch(open(),/wing-pair|trailwing|journal.png|pinecone.png/);
 s.quests.fernwood=1;s.players.solo.equippedTransport='trailwing';
 const equipped=open();
 assert.match(equipped,/trailwing-folded.webp[^]*trailwing.png/);
 assert.match(equipped,/Folded on both sides/);
 assert.match(equipped,/aria-label="Read Living field journal"/);
 assert.match(equipped,/data-quick-item="trailwing" aria-pressed="true"/);
 assert.equal((equipped.match(/data-pack-item=/g)||[]).length,3);
 s.players.solo.equippedTransport='none';
 assert.doesNotMatch(open(),/trailwing-folded.webp|Folded on both sides/);
 assert.match(open(),/Packed away/);
 assert.match(open(),/data-quick-item="trailwing" aria-pressed="false"/);
 assert.match(open(),/data-quick-item="journal"/);
 s.quests.fernwood=4;
 s.quests.clover=4;
 s.wingTier=2;
 assert.match(open(),/pack-index/);
 assert.doesNotMatch(open(),/wing-pair|first-wing/);
});
