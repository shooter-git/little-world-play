import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDeparture,departureSites,departureAction,validDeparture,cabinItems,DEPARTURE_FLAGS} from '../src/story/chapter-three/departure.mjs';
import {createWorldData,offsetNormal,positionAt} from '../src/world/world-data.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
import {departurePanel} from '../src/story/chapter-three/departure-view.mjs';
import {departurePanelKey} from '../src/story/chapter-three/departure-panel-updates.mjs';
const world=createWorldData(),yard=departureSites(world)[0];
function setup(){
 const d=newDeparture(),s={world,departure:d,observatory:{reported:true},players:{}};
 Object.assign(d.workshop,{formed:true,jaw:2,bends:[...RIB_PROFILE]});
 d.flags=['yard'];d.begun=d.observations.drawing=true;
 for(const id of ['pilot','helper']){
  const normal=offsetNormal(yard.normal,0,2);
  s.players[id]={id,normal,position:positionAt(normal,.95),velocity:[0,0,0]};
 }
 function roll(){
  Object.assign(d.workshop,{hoisted:true,rolled:true});
  d.flags=DEPARTURE_FLAGS.slice(0,DEPARTURE_FLAGS.indexOf('course'));
 }
 return {s,d,roll,cmd:(what,id='pilot')=>departureAction(s,id,'departure:'+what).ok};
}
test('The framed cabin accepts one of each fitting, and can resume after a partial installation',()=>{
 const {s,d,cmd}=setup();
 assert(validDeparture(d));
 d.workshop.formed=false;
 assert(!cmd('seat:cell'));
 d.workshop.formed=true;
 assert(!cmd('seat:cedar'));assert(!cmd('seat:other'));
 for(const [i,key] of ['cup','chart','atlas','cell','cone'].entries()){
  const before=departurePanelKey(s,'pilot');
  assert.match(departurePanel(s,'pilot'),new RegExp('seat:'+key));
  assert(cmd('seat:'+key,i%2?'helper':'pilot'));
  assert.notEqual(departurePanelKey(s,'pilot'),before);
  assert(!cmd('seat:'+key));
  assert.doesNotMatch(departurePanel(s,'pilot'),new RegExp('seat:'+key));
  assert(validDeparture(structuredClone(d)));
 }
 assert.equal(cabinItems(d,'helper').fitted,31);
 assert(cmd('work:load'));assert(!cmd('seat:cup','helper'));
 for(const rack of [0,32,-1,1.1,null,'2']){
  d.observations.rack=rack;assert(!validDeparture(d));
 }
});
test('An earlier expedition sees its fitted frame and keeps personal effects on reboarding',()=>{
 const {d,s,cmd,roll}=setup();roll();
 assert(validDeparture(d));
 assert.deepEqual(cabinItems(d,'pilot'),{fitted:31,kept:0});
 assert(!cmd('seat:note'));assert(cmd('course:outer'));assert(!cmd('seat:cedar'));
 assert(cmd('board'));assert(!cmd('seat:cell'));
 assert(cmd('seat:note'));assert(!cmd('seat:note'));
 assert.equal(cabinItems(d,'helper').kept,0);
 assert.equal(cabinItems(structuredClone(d),'pilot').kept,2);
 assert(cmd('leave'));assert(!cmd('seat:cedar'));assert(cmd('board'));
 assert(cmd('seat:cedar'));assert.equal(cabinItems(d,'pilot').kept,3);
 assert.doesNotMatch(departurePanel(s,'pilot'),/seat:/);
 assert(validDeparture(d));
 for(const status of [-1,0,4,1.5,'3',null]){
  d.crew.pilot.keepsakes=status;assert(!validDeparture(d));
 }
});
test('No one can fit items remotely, interrupt the lift or reach outside an active flight',()=>{
 const {d,s,cmd,roll}=setup();
 s.players.helper.position=[0,0,0];
 assert(!cmd('seat:cup','helper'));
 assert(cmd('work:load'));assert(!cmd('seat:atlas'));
 assert(cmd('stop'));roll();assert(cmd('course:direct'));
 assert(cmd('board'));assert(cmd('view:ready'));assert(cmd('flight:launch'));
 assert(!cmd('seat:note'));assert(!cmd('seat:cone'));
 assert(validDeparture(d));
});
