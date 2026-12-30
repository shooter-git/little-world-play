import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDeparture,departureSites,departureAction,departureTick,validDeparture,DEPARTURE_FLAGS} from '../src/story/chapter-three/departure.mjs';
import {createWorldData,offsetNormal,positionAt} from '../src/world/world-data.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
import {departurePanel} from '../src/story/chapter-three/departure-view.mjs';
import {pilotGuidance} from '../src/flight/flight-dial.mjs';
import {courseStatus,chartMarks} from '../src/story/chapter-three/flight/departure-navigation.mjs';
import {paths,locate} from '../src/instruments/chartbench.mjs';
import {restore} from '../src/story/chapter-three/flight/departure-flight.mjs';
const world=createWorldData(),yard=departureSites(world)[0];
function trial(){
 const d=newDeparture();
 Object.assign(d.workshop,{formed:true,hoisted:true,rolled:true,jaw:2,bends:[...RIB_PROFILE]});
 d.flags=DEPARTURE_FLAGS.slice(0,DEPARTURE_FLAGS.indexOf('course'));
 d.observations.drawing=true;d.begun=true;
 const s={world,players:{},observatory:{reported:true},departure:d};
 for(const k of ['pilot','friend']){
  const normal=offsetNormal(yard.normal,0,2);
  s.players[k]={id:k,normal,position:positionAt(normal,.95),velocity:[0,0,0]};
 }
 const cmd=(k,id='pilot')=>departureAction(s,id,'departure:'+k);
 return {s,d,cmd};
}
function launch(course){
 const {s,d,cmd}=trial();
 for(const k of ['course:'+course,'board','view:ready','flight:launch'])assert(cmd(k).ok,k);
 const f=d.flight.players.pilot;
 const burn=steps=>{
  for(let i=0;i<steps;i++)departureTick(s,s.players.pilot,{moveX:0,moveY:0,forward:f.heading,vertical:1},1/60);
 };
 for(let i=0;i<1000&&f.world!=='space';i++)burn(1);
 assert.equal(f.world,'space');
 return {s,d,cmd,burn,f};
}
test('Marks and dial agree across both approaches and a return to the yard',()=>{
 for(const k of ['direct','outer']){
  assert.equal(locate(paths[k][Math.floor(paths[k].length*.46)],null),k);
  const {d,f}=launch(k),marks=chartMarks();
  assert.deepEqual(courseStatus(f,'aster').destination,k==='outer'?marks.turn:marks.bay);
  assert.deepEqual(courseStatus(f,'little-world').destination,f.homeBerth);
  const near={...f,position:[1310,600,0]};
  assert.deepEqual(courseStatus(near,'aster').destination,marks.bay);
  assert.equal(restore(structuredClone(d.flight)).players.pilot.approach,k);
 }
 assert.equal(locate([210,650],null),'aven');assert.equal(locate([210,650],'outer'),'home');
 assert.equal(locate([25,25],null),null);
});
test('Reserve and heat reflect the marked cooling plan, with unchanged thrust and return burns',()=>{
 const a=launch('outer'),b=launch('direct');
 assert.equal(a.f.reserve,b.f.reserve);assert.equal(a.f.heat,b.f.heat);
 a.burn(100);b.burn(100);
 assert(a.f.heat<b.f.heat);assert(a.f.reserve<b.f.reserve);assert.deepEqual(a.f.position,b.f.position);
 for(const q of [a,b]){
  assert(q.cmd('bearing:little-world').ok);
  q.f.heat=0;q.f.reserve=80;q.burn(50);
 }
 assert.equal(a.f.heat,b.f.heat);assert.equal(a.f.reserve,b.f.reserve);
});
test('Replotting in the yard keeps a pilot’s current destination, bearing and heat profile',()=>{
 const {s,d,f,cmd,burn}=launch('outer');burn(22);
 assert(cmd('course:direct','friend').ok);
 assert.equal(f.approach,'outer');assert.equal(d.course,'direct');
 assert.match(pilotGuidance(d,'pilot',world).title,/Outer/);
 assert.match(departurePanel(s,'friend','journal'),/Direct line/);
 assert(validDeparture(d));assert.equal(d.records.filter(i=>i===5).length,1);
 assert(!cmd('course:invalid','friend').ok);
 assert(!cmd('course:outer').ok);
});
test('Earlier saves have no route before the rehearsal. Unfinished pilots can retry at the yard',()=>{
 const {s,d,cmd}=trial();d.flags.pop();
 assert(!cmd('course:outer').ok);
 assert(!departurePanel(s,'pilot').includes('course:direct'));
 d.flags.push('rehearsal');
 assert(departurePanel(s,'pilot').includes('course:direct'));
 assert(validDeparture(d));
});
