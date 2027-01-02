import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {placements} from '../src/world/terrain/bedrock-data.mjs';
import {bedrock,stoneFloor,rockBlocks} from '../src/world/terrain/bedrock.mjs';
import {createWorldData,scale,add,sub,normalize,tangentBasis,sampleSurface,length,dot} from '../src/world/world-data.mjs';
import {createSimulation,addPlayer,setInput,stepSimulation,applySnapshot,getSnapshot} from '../src/core/simulation.mjs';
import {boardAction} from '../src/movement/sailboard.mjs';
import {COAST} from '../src/world/coast-data.mjs';

const world=createWorldData(),sites=Object.values(placements).flat();
function place(p,n,altitude){
 p.normal=n;p.heading=tangentBasis(n).forward;p.position=scale(n,(R+1)+altitude);
 p.grounded=false;p.mode='jump';p.velocity=[0,0,0];
}
const feet=p=>length(p.position)-(R+1);
function tick(sim,p,input={}){
 assert(setInput(sim,p.id,{moveX:0,moveY:0,forward:p.heading,...input}));
 stepSimulation(sim,1/60,p.id);
}
function relative(m,x,z){return normalize([0,1,2].map(i=>m[12+i]+x*m[i]+z*m[8+i]));}
function stand(key,m){
 return relative(m,key==='rime'?.52:key==='mesa'?-.35:key==='caldera'?-.37:0,key==='rime'?-.046:0);
}
test('Every silhouette supports a landing, standing jump and save across four player slots',()=>{
 assert.equal(sites.length,27);
 for(let i=0;i<sites.length;i+=4){
  const sim=createSimulation(world);
  for(const [j,[name,m]]of sites.slice(i,i+4).entries()){
   const p=addPlayer(sim,'explorer'+j),n=stand(name,m),top=stoneFloor(n);
   assert(top>sampleSurface(n)+2,name+' '+(i+j));
   place(p,n,top+5);
  }
  for(let k=0;k<65;k++)stepSimulation(sim,1/60);
  for(const p of Object.values(sim.players)){
   assert(p.grounded&&p.mode==='walk',i+' '+p.id);
   assert(Math.abs(feet(p)-stoneFloor(p.normal))<.002);
   tick(sim,p,{jump:true});assert(!p.grounded&&p.mode==='jump');
   for(let k=0;k<56;k++)tick(sim,p);
   assert(p.grounded&&Math.abs(feet(p)-stoneFloor(p.normal))<.002);
  }
  const saved=getSnapshot(sim),copy=createSimulation(world);
  assert(applySnapshot(copy,saved));assert.deepEqual(copy.players,saved.players);
 }
});
test('A buried save is lifted vertically while an explorer under the arch stays below',()=>{
 const sim=createSimulation(world),p=addPlayer(sim,'one'),q=addPlayer(sim,'two');
 const n=stand(...placements.sunstone[0]),opening=stand(...placements.shell[0]);
 place(p,n,sampleSurface(n));place(q,opening,-.12);q.mode='swim';
 const saved=getSnapshot(sim),copy=createSimulation(world);
 assert(applySnapshot(copy,saved));assert.deepEqual(copy.players.two,q);
 assert.deepEqual(copy.players.one.normal,n);assert(Math.abs(feet(copy.players.one)-stoneFloor(n))<.001);
 assert.deepEqual(copy.quests,saved.quests);
});
test('Approaching a mesa on foot stops at its wall and reversing frees the explorer',()=>{
 const sim=createSimulation(world),p=addPlayer(sim,'one'),[,m]=placements.sunstone[2];
 const n=relative(m,-.32,-1.5),goal=relative(m,-.32,0);
 place(p,n,sampleSurface(n));p.grounded=true;p.mode='walk';
 for(let k=0;k<260;k++){
  tick(sim,p,{moveY:1,forward:tangentBasis(p.normal,goal).forward});
  assert(!rockBlocks(p.normal,feet(p),1.88,.4));
 }
 const end=p.normal;
 assert(length(sub(n,end))*R>2);
 assert(length(sub(end,goal))*R>2);
 for(let k=0;k<45;k++)tick(sim,p,{moveY:-1,forward:tangentBasis(p.normal,goal).forward});
 assert(length(sub(end,p.normal))*R>2);
});
test('Sail through a chalk span, swim beneath it and stop at the piers',()=>{
 const sim=createSimulation(world),p=addPlayer(sim,'one'),[,m]=placements.shell[0];
 sim.chapterOne.sailStage=2;
 const n=relative(m,-.055,-.65),exit=relative(m,-.055,.65);
 place(p,n,-.12);p.mode='swim';p.heading=tangentBasis(n,exit).forward;
 assert(boardAction(sim,p).ok);
 let min=100;
 for(let k=0;k<290;k++){tick(sim,p,{moveY:1});min=Math.min(min,length(sub(p.normal,exit))*R);if(min<.25)break;}
 assert(min<.25,'distance to exit '+min);
 assert(boardAction(sim,p).ok);
 const mid=relative(m,-.055,0),pier=relative(m,.61,0);place(p,mid,-.12);p.mode='swim';
 for(let k=0;k<180;k++)tick(sim,p,{moveY:1,forward:tangentBasis(p.normal,pier).forward});
 assert.equal(p.mode,'swim');assert(length(sub(p.normal,pier))*R>2);
 assert(!rockBlocks(p.normal,feet(p)));
});
test('Steering the board between the actual channel markers stays clear',()=>{
 const sim=createSimulation(world),p=addPlayer(sim,'one');sim.chapterOne.sailStage=2;
 place(p,COAST.cove,-.12);p.mode='swim';
 assert(boardAction(sim,p).ok);
 for(const goal of [...COAST.markers,COAST.arch]){
  p.heading=tangentBasis(p.normal,goal).forward;
  for(let k=0;k<1500&&length(sub(p.normal,goal))*R>.32;k++)tick(sim,p,{moveY:1});
  assert(length(sub(p.normal,goal))*R<.33,'channel '+length(sub(p.normal,goal))*R);
 }
});
import * as craft from '../src/story/chapter-three/flight/departure-flight.mjs';
import {departureGround} from '../src/story/chapter-three/aster/departure-ground.mjs';
test('A wing can settle on a summit without reversing when the controls stay held',()=>{
 const sim=createSimulation(world);sim.quests.fernwood=1;
 const p=addPlayer(sim,'one'),[,m]=placements.sunstone[0];
 const n=stand(...placements.sunstone[0]),axis=relative(m,.45,0);
 place(p,n,stoneFloor(n)+.49);p.heading=tangentBasis(n,axis).forward;
 p.velocity=add(scale(p.heading,8),scale(n,-4));
 tick(sim,p,{glide:true});assert.equal(p.mode,'glide');
 for(let k=0;k<60&&!p.grounded;k++)tick(sim,p,{glide:true});
 assert(p.grounded&&Math.abs(feet(p)-stoneFloor(p.normal))<.002);
 assert.equal(p.flight.reason,'landed');
 const at=p.position,forward=p.heading;
 for(let k=0;k<40;k++)tick(sim,p,{glide:true,moveY:-1});
 assert(p.grounded&&dot(sub(p.position,at),forward)>0&&length(p.velocity)<.1);
});
test('Wayfarer settles on rock and an old buried berth remains usable',()=>{
 const sim=craft.newFlightSession(),p=craft.join(sim,'one');
 const n=stand(...placements.sunstone[0]),top=stoneFloor(n);
 p.mode='flight';p.position=scale(n,(R+4)+top);p.heading=n;p.velocity=scale(n,-3);
 for(let i=0;i<80;i++)craft.step(sim,p.id);
 assert.equal(p.mode,'landed');assert(Math.abs(craft.environment(p.position).floor-top)<.12);
 assert.deepEqual(craft.restore(sim),sim);
 p.position=scale(n,(R+2)+departureGround('little-world',n));p.checkpoint.position=[...p.position];
 const q=craft.restore(sim).players.one;
 assert(Math.abs(length(q.position)-(R+2)-top)<.001);
 assert.deepEqual(q.position,q.checkpoint.position);
});
