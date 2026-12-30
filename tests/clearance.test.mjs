import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDeparture,departureSites,departureAction,departureTick,validDeparture,DEPARTURE_FLAGS} from '../src/story/chapter-three/departure.mjs';
import {createWorldData,offsetNormal,positionAt,tangentBasis,scale} from '../src/world/world-data.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
import {firstReading} from '../src/story/chapter-three/workshop/firstfire.mjs';
import {pilotGuidance} from '../src/flight/flight-dial.mjs';
const world=createWorldData(),yard=departureSites(world)[0],frame=tangentBasis(yard.normal);
const place=(x,z,h=.95)=>positionAt(offsetNormal(yard.normal,x,-z),h);
function trial(){
 const d=newDeparture();
 Object.assign(d.workshop,{formed:true,hoisted:true,rolled:true,jaw:2,bends:[...RIB_PROFILE]});
 d.flags=DEPARTURE_FLAGS.slice(0,DEPARTURE_FLAGS.indexOf('pack-proof'));
 d.observations.drawing=true;d.begun=true;
 const s={world,players:{},observatory:{reported:true},departure:d};
 const start=id=>{
  s.players[id]={id,position:place(0,2),normal:yard.normal,velocity:[0,0,0]};
  const doIt=k=>departureAction(s,id,'departure:'+k);
  for(const k of ['board','view:ready'])assert.ok(doIt(k).ok);
  const cmd=k=>doIt('flight:'+k);
  assert(!cmd('launch').ok);assert.equal(firstReading(d,id).action,'flight:leave-cabin');
  assert(cmd('leave-cabin').ok);
  const tick=(steps,opts={})=>{for(let i=0;i<steps;i++)departureTick(s,s.players[id],{moveX:0,moveY:0,forward:frame.forward,...opts},1/60)};
  return {tick,cmd,f:d.flight.players[id],c:d.crew[id]};
 };
 return {d,start,...start('pilot')};
}
test('Each collar has an independent cycle and survives a save midway',()=>{
 const {d,cmd,tick,f,start}=trial();
 const other=['two','three','four'].map(start);
 assert(cmd('intake').ok);
 tick(144);
 assert.equal(firstReading(d,'pilot').title,'Sealed · 2 of 2');
 assert(validDeparture(JSON.parse(JSON.stringify(d))));
 assert.equal(f.pack,100);
 for(const p of other){p.tick(150);assert(!p.c.sealed);assert.equal(p.f.air,100);}
 assert(cmd('intake').ok);
 assert(!f.records.includes('mantle-cycled'));
 assert(cmd('intake').ok);tick(288);
 assert.equal(firstReading(d,'pilot').title,'Pressure steady · 2/2');
 assert(cmd('intake').ok);
 assert(f.records.includes('mantle-cycled'));
 assert(!cmd('intake').ok);
 assert(validDeparture(d));
});
test('A closed pack cannot thrust and an idle brake cannot qualify',()=>{
 const {tick,f,cmd,c,d}=trial();
 cmd('intake');tick(290);cmd('intake');
 tick(160,{vertical:1,sprint:true});assert.equal(c.packTest,0);assert(!c.packBraked);
 tick(20,{moveY:1});cmd('fold-pack');cmd('jump');tick(12,{vertical:1});
 tick(90);tick(10,{sprint:true});
 assert(!f.records.includes('trailjet-landing'));assert(!d.flags.includes('pack-proof'));
});
test('Clearance requires walking across both edges, in either direction',()=>{
 for(const sign of [1,-1]){
  const {tick,f,cmd,d}=trial();
  f.records.push('mantle-cycled','trailjet-landing');
  f.position=place(4,-6+sign*1.6,7);f.velocity=scale(frame.forward,sign*6);
  tick(24,{moveY:sign});assert(!d.flags.includes('pack-proof'));
  f.position=place(4,-6+sign*1.6);f.velocity=[0,0,0];
  assert(cmd('fold-pack').ok);const taps=d.crew.pilot.tap||0;tick(48,{moveY:sign});
  assert(!d.flags.includes('pack-proof'));
  assert.match(pilotGuidance(d,'pilot',world).maneuver,/fold the jets/);assert.equal(d.crew.pilot.tap,taps+1);
  assert(cmd('fold-pack').ok);tick(14,{moveY:sign});
  assert(!cmd('fold-pack').ok);assert(!d.flags.includes('pack-proof'));
  tick(28,{moveY:sign});assert(d.flags.includes('pack-proof'));
  assert(validDeparture(d));assert(cmd('return-to-berth').ok);assert(cmd('launch').ok);
 }
});
test('The shared clearance leaves a companion free to finish a personal trial',()=>{
 const {d,start}=trial(),other=start('second');
 other.cmd('intake');other.tick(180);d.flags.push('pack-proof');
 other.tick(108);assert(other.cmd('intake').ok);
 assert(other.f.records.includes('mantle-cycled'));
 other.f.position=place(5,2);
 other.tick(25,{moveY:1});
 assert(other.cmd('fold-pack').ok);assert(other.cmd('jump').ok);other.c.assist=true;
 other.tick(17,{vertical:1});other.tick(120);
 assert(other.f.records.includes('trailjet-landing'));
 assert(validDeparture(d));
});
