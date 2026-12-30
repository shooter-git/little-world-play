import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldData} from '../src/world/world-data.mjs';
import {createSimulation,addPlayer} from '../src/core/simulation.mjs';
import {backpackMarkup,backpackStateKey,inventoryItems} from '../src/backpack/backpack-view.mjs';
import {createDiscoveryTracker} from '../src/interface/discovery-notices.mjs';
import {strikeCrown,prepareCrown,crownPick} from '../src/story/chapter-one/tideglass/sounders.mjs';

test('Handed equipment only appears while carried, including on late join',()=>{
 const s=createSimulation(createWorldData());
 const keys=()=>inventoryItems(s,'host').filter(i=>i.category==='key').map(i=>i.id);
 addPlayer(s,'host');
 const tracker=createDiscoveryTracker();
 assert.deepEqual(keys(),[]);
 assert(!backpackMarkup(s,'host',false,'keepsake-shell').includes('pack-memory'));
 s.quests.fernwood=1;
 const before=backpackStateKey(s,'host');
 tracker.observe(s,'host');
 s.observatory.eira=true;
 assert.notEqual(before,backpackStateKey(s,'host'));
 assert.deepEqual(keys(),['wave-key','mountain-key']);
 assert.deepEqual(tracker.observe(s,'host').notices.filter(n=>n.kind==='item').map(n=>n.itemId).sort(),keys().sort());
 assert.equal(tracker.observe(s,'host').notices.length,0);
 const handed=backpackStateKey(s,'host');
 s.observatory.plates.push('ridge');
 addPlayer(s,'guest');
 assert.notEqual(handed,backpackStateKey(s,'host'));
 assert.deepEqual(keys(),['wave-key']);
 assert.match(backpackMarkup(s,'guest',false,'wave-key'),/data-secret="northlight-secret"/);
 s.observatory.plates.push('reef');
 assert.deepEqual(keys(),[]);
 assert(!backpackMarkup(s,'guest',false,'wave-key').includes('data-secret="northlight-secret"'));
 s.secrets.echoes.push('shell');
 assert.match(backpackMarkup(s,'guest',false,'keepsake-shell'),/pack-memory/);
});

test('No single tap or stale hand can fit a key',()=>{
 const m={receiver:{},o:{plates:[]},stage:'wave',dial:{r:100}},changes=[];
 const tryKey=(k,g)=>strikeCrown(m,k,c=>changes.push(c),()=>{},1,g);
 tryKey('plate=reef');tryKey('carry/1');tryKey('plate=ridge');
 assert.match(m.receiver.reason,/cold/);
 tryKey('carry/0',{stage:'wave',moved:true,u:1,v:1});
 assert.match(m.receiver.reason,/slipped/);
 tryKey('carry/0',{stage:'ridge'});
 tryKey('carry/0');
 assert.deepEqual(changes,[]);
 tryKey('plate=reef');
 m.o.plates.push('reef');
 tryKey('carry/0');tryKey('plate=reef');
 assert.deepEqual(changes,['plate=reef']);
});

test('Each pearl has its own current. A wrong thread and a bare tap cannot solve the pool',()=>{
 const m={stage:'quiet',receiver:{seated:0},dial:{r:100}},out=[];
 const tap=(k,g)=>strikeCrown(m,k,v=>out.push(v),()=>{},10,g);
 tap('slide');tap('ring/0');tap('pearl/2');tap('ring/3');
 assert.equal(m.receiver.seated,0);
 tap('ring/2');
 assert.equal(m.receiver.seated,4);
 tap('pearl/0',{stage:'wave',moved:true,u:-.6,v:0});
 tap('pearl/3',{stage:'quiet',moved:true,u:.6,v:-.36});
 assert.equal(m.receiver.seated,4);
 tap('pearl/3',{stage:'quiet',moved:true,u:.6,v:.08});
 tap('pearl/1');tap('ring/1');
 assert.deepEqual(out,[]);
 tap('pearl/0');tap('ring/0');
 assert.deepEqual(out,['filter=1']);
});
test('An empty roller, an unaltered trace, and a stale gesture do not advance the reader',()=>{
 const m={stage:'strike',receiver:{}},out=[];
 const tap=(k,g)=>strikeCrown(m,k,v=>out.push(v),()=>{},10,g);
 tap('plate=response');tap('roller');
 tap('paper/1');tap('roller');
 assert.match(m.receiver.reason,/Four knocks/);
 tap('paper/0',{stage:'quiet',moved:true,u:0,v:-.56});
 assert.deepEqual(out,[]);
 tap('paper/0');tap('roller');tap('roller');
 assert.deepEqual(out,[]);tap('bell');tap('bell');
 assert.deepEqual(out,['plate=response']);
});

test('A lost acknowledgement allows a retry without duplicating a completed fit',()=>{
 const m={stage:'quiet',dial:{r:100},receiver:{stage:'quiet',seated:14,goal:50}};
 const o={plates:['reef'],filter:0,angle:0},changes=[];
 let now=30;
 const press=k=>strikeCrown(m,k,cmd=>changes.push(cmd),()=>{},now);
 const fit=()=>{press('pearl/0');press('ring/0')};
 fit();fit();
 assert.deepEqual(changes,['filter=1']);
 prepareCrown(m,o,m.receiver,now+=2600);
 assert.equal(m.receiver.seated,14);
 fit();
 assert.deepEqual(changes,['filter=1','filter=1']);
 o.filter=1;o.plates.push('ridge');o.angle=50;
 prepareCrown(m,o,m.receiver,++now);
 const feed=()=>{press('paper/0');press('roller');press('bell')};
 feed();feed();
 assert.equal(changes.length,3);
 prepareCrown(m,o,m.receiver,now+=2600);
 assert.match(m.status,/Strike it again/);
 feed();
 assert.deepEqual(changes.slice(2),['plate=response','plate=response']);
});

test('Overlapping short-screen controls pick the nearest part of the reader',()=>{
 const m={stage:'strike',dial:{x:132,y:130,r:72}};
 for(const [y,wanted] of [[90,'roller'],[120,'paper/0'],[155,'paper/1'],[22,'pan']])
  assert.equal(crownPick(m,{x:132,y},'paper/1'),wanted);
});

test('Earned papers survive restore, and each handoff announces its own item once',()=>{
 const s=createSimulation(createWorldData());
 addPlayer(s,'host');
 s.quests.fernwood=1;
 s.observatory.eira=true;
 s.observatory.plates=['reef','ridge'];
 const tracker=createDiscoveryTracker(), earned=[];
 tracker.observe(s,'host');
 for(const [part,flag,id] of [['heights','baseline','trace-original'],['heights','challenge','trace-altered'],['observatory','confirmed','crown-recording'],['observatory','reported','parallax-chart']]){
  const before=backpackStateKey(s,'host');
  assert(!inventoryItems(s,'host').some(i=>i.id===id));
  s[part][flag]=true;
  earned.push(id);
  assert.notEqual(before,backpackStateKey(s,'host'));
  const changed=tracker.observe(s,'host').notices.filter(n=>n.kind==='item').map(n=>n.itemId);
  assert.deepEqual(changed,[id]);
  assert.equal(tracker.observe(s,'host').notices.length,0);
  const carried=inventoryItems(structuredClone(s),'host').map(i=>i.id);
  for(const name of earned)assert(carried.includes(name));
  for(const key of ['wave-key','mountain-key'])assert.equal(carried.includes(key),s.observatory.confirmed);
 }
});
