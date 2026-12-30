import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDeparture,departureSites,departureAction,departureTick,validDeparture,DEPARTURE_FLAGS} from '../src/story/chapter-three/departure.mjs';
import {createWorldData,offsetNormal,positionAt,tangentBasis,scale} from '../src/world/world-data.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
import {reading,printTape} from '../src/flight/sounder.mjs';
import {CALL_OUT,CALL_IN,HELLO,CALL_END,highPulses} from '../src/story/chapter-three/departure.mjs';
import {departurePanel} from '../src/story/chapter-three/departure-view.mjs';
import {pilotGuidance} from '../src/flight/flight-dial.mjs';
const world=createWorldData(),yard=departureSites(world)[0],frame=tangentBasis(yard.normal);
const place=(x,z,h=.95)=>positionAt(offsetNormal(yard.normal,x,-z),h);
function trial(){
 const d=newDeparture();
 Object.assign(d.workshop,{formed:true,hoisted:true,rolled:true,jaw:2,bends:[...RIB_PROFILE]});
 d.flags=DEPARTURE_FLAGS.slice(0,DEPARTURE_FLAGS.indexOf('upper'));
 d.observations.drawing=true;d.begun=true;
 const s={world,players:{},observatory:{reported:true},departure:d};
 const start=id=>{
  s.players[id]={id,position:place(0,2),normal:yard.normal,velocity:[0,0,0]};
  const doIt=k=>departureAction(s,id,'departure:'+k);
  for(const k of ['board','view:ready'])assert.ok(doIt(k).ok);
  const cmd=k=>doIt('flight:'+k);
  assert(cmd('launch').ok);
  const f=d.flight.players[id],c=d.crew[id];
  const tick=(steps,opts={})=>{for(let i=0;i<steps;i++)departureTick(s,s.players[id],{moveX:0,moveY:0,forward:f.heading,...opts},1/60)};
  return {tick,cmd,f,c,send:()=>doIt('listen:reference')};
 };
 return {s,d,start,...start('pilot')};
}
test('The key works after coasting, once per flight. Keep the proof on landing',()=>{
 const {s,d,tick,cmd,c,f,send}=trial(),meter=()=>reading(d,'pilot');
 assert.equal(meter(),null);
 for(let i=0;i<600&&c.peak<125;i++)tick(1,{vertical:1});
 assert.equal(f.mode,'flight');
 assert(!meter().ready);assert(!send().ok);
 tick(65);assert(meter().ready);
 const before=departurePanel(s,'pilot');
 assert(!before.includes('listen:reference'));assert(!/Five beats|two short|receiver-copy/i.test(before));
 assert.match(pilotGuidance(d,'pilot',world).maneuver,/star/i);
 assert(send().ok);assert(meter().transmit);assert(!meter().ready);
 tick(135);assert(!send().ok);assert(!meter().transmit);
 assert(validDeparture(JSON.parse(JSON.stringify(d))));
 tick(20);assert(meter().receive);
 tick(298);
 assert(!meter().receive);assert(!c.changed);assert(!meter().hint.includes('Short'));
 tick(60);
 assert.equal(c.callSeconds,CALL_END);
 assert(c.changed);assert(!d.flags.includes('upper'));
 assert(!departurePanel(s,'pilot','journal').includes('receiver-copy'));
 assert(cmd('abort').ok);assert.equal(meter(),null);
 assert(cmd('return-to-berth').ok);
 assert(d.flags.includes('upper'));
 assert.match(departurePanel(s,'pilot','journal'),/receiver-copy/);
 assert(cmd('launch').ok);assert.equal(meter(),null);
 assert.match(departurePanel(s,'pilot','journal'),/receiver-copy/);
});
test('Late snapshots print elapsed ink only, and darkness separates both receivers',()=>{
 const marks=[],paper={fillRect(...args){marks.push(args)},clearRect(){marks.length=0}};
 printTape(paper,-1);assert.equal(marks.length,0);
 for(const [i,t]of highPulses.entries()){
  printTape(paper,t-.001);assert.equal(marks.length,i);
  printTape(paper,t);assert.equal(marks.length,i+1);
 }
 assert.equal(HELLO[0]-CALL_IN.at(-1),3);
 printTape(paper,CALL_END);
 assert.equal(marks.length,CALL_OUT.length+CALL_IN.length+HELLO.length);
 assert(marks.every(([x,y,w,h],i)=>x>=122&&x+w<=240&&y>=30&&y+h<=70&&(!i||marks[i-1][0]+marks[i-1][2]<x)));
});
