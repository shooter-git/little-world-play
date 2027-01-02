import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDeparture,departureSites,departureAction,departureTick,validDeparture,DEPARTURE_FLAGS} from '../src/story/chapter-three/departure.mjs';
import {createWorldData,offsetNormal,positionAt,tangentBasis,scale} from '../src/world/world-data.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
import {departurePanel} from '../src/story/chapter-three/departure-view.mjs';
import {pilotGuidance} from '../src/flight/flight-dial.mjs';
const world=createWorldData(),yard=departureSites(world)[0],frame=tangentBasis(yard.normal);
const place=(x,z,h=.95)=>positionAt(offsetNormal(yard.normal,x,-z),h);
function trial(){
 const d=newDeparture();
 Object.assign(d.workshop,{formed:true,hoisted:true,rolled:true,jaw:2,bends:[...RIB_PROFILE]});
 d.flags=DEPARTURE_FLAGS.slice(0,DEPARTURE_FLAGS.indexOf('rehearsal'));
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
  return {tick,cmd,f,c};
 };
 return {s,d,start,...start('pilot')};
}
function climb(pilot){
 const {tick,cmd,c}=pilot;
 assert.equal(c.flightTest,6);
 assert(!cmd('separate').ok);
 for(let i=0;i<550&&c.peak<200;i++)tick(1,{vertical:1});
 assert(c.peak>=200);
 tick(128);assert(!cmd('separate').ok);
 tick(5,{vertical:1});assert(c.restart);
}
test('A deliberate release sheds one independent stage. Steering disturbs the reading',()=>{
 const pilot=trial(),{s,d,c,f,tick,cmd}=pilot;
 climb(pilot);
 assert(!departurePanel(s,'pilot').includes('flight:separate'));
 assert.match(pilotGuidance(d,'pilot',world).maneuver,/handle/);
 assert(cmd('separate').ok);assert(!cmd('separate').ok);
 assert.equal(f.parts.length,1);
 tick(48);assert(c.bearingTime>.7);
 assert(Math.hypot(...f.position.map((x,i)=>x-f.parts[0].position[i]))>4);
 tick(90,{moveX:1});assert.equal(c.bearingTime,0);
 tick(99);assert.equal(c.bearingTime,1.6);
 assert(!d.flags.includes('rehearsal'));
 assert(validDeparture(d));
 assert(cmd('abort').ok);assert(cmd('return-to-berth').ok);
 assert(d.flags.includes('rehearsal'));
 assert(cmd('launch').ok);assert.equal(c.bearingTime,undefined);
});
test('The paired bells descend, inflate in air and settle without a second pilot',()=>{
 const pilot=trial(),{f,tick,cmd}=pilot;
 climb(pilot);assert(cmd('separate').ok);
 let inflated=false;
 const unit=f.parts[0];
 for(let i=0;i<6000&&!unit.rested;i++){
  tick(1);const h=Math.hypot(...unit.position)-R;
  if(unit.fill>0)assert(h<180);
  if(unit.fill===1)inflated=true;
 }
 assert(inflated);assert(unit.rested);assert.equal(unit.fill,0);
 assert.deepEqual(unit.velocity,[0,0,0]);
});
test('An older early restart can be retried. A previous flight cannot supply a reading',()=>{
 const pilot=trial(),{c,cmd,tick,f,d}=pilot;
 climb(pilot);
 c.coastTime=1.1;c.restart=true;
 tick(5);assert(!c.restart);assert(!cmd('separate').ok);
 tick(62);tick(5,{vertical:1});assert(cmd('separate').ok);
 tick(6);assert(cmd('return-to-berth').ok);
 assert(!d.flags.includes('rehearsal'));assert(f.records.includes('stage-separated'));
 assert(cmd('launch').ok);climb(pilot);tick(125);assert(!c.bearingTime);
 assert(cmd('return-to-berth').ok);assert(!d.flags.includes('rehearsal'));
});
