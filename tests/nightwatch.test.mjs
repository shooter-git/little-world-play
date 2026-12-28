import test from 'node:test';
import assert from 'node:assert/strict';
import {CONSTELLATIONS,skyAvailable,traceStar} from '../src/story/chapter-one/astronomy.mjs';
import {centreScope} from '../src/story/chapter-one/scope-controls.mjs';
import {nightLeaf,telescopeMarkup} from '../src/story/secrets-view.mjs';
import {watchState,prepareWatch,watchAction} from '../src/instruments/nightwatch.mjs';
import {sampleSunlight,DAY_SECONDS} from '../src/world/environment.mjs';
import {positionAt} from '../src/world/world-data.mjs';

function expedition(){
 const normal=CONSTELLATIONS[1].centre;
 const times=Array.from({length:DAY_SECONDS},(_,i)=>i);
 const time=times.find(t=>sampleSunlight(t,normal).daylight>.85);
 const night=times.find(t=>sampleSunlight(t,normal).night);
 const solo={id:'solo',normal,position:positionAt(normal,1),camp:normal,grounded:true,scoping:true};
 return {time,night,players:{solo},quests:{sunstone:4},secrets:{traces:{},constellations:[],echoes:[]}};
}
test('The glass and simulation agree on local camp time, including dawn',()=>{
 const s=expedition(),p=s.players.solo;
 const view=centreScope(CONSTELLATIONS[0],p.position);
 assert(!skyAvailable(s,p));
 assert.doesNotMatch(telescopeMarkup(s,p.id,view),/data-star=/);
 p.campSun={owner:p.id,normal:p.normal,offset:(s.night-s.time+DAY_SECONDS)%DAY_SECONDS};
 assert(skyAvailable(s,p));
 assert.match(telescopeMarkup(s,p.id,view),/data-star=/);
 for(const c of CONSTELLATIONS){
  for(const star of c.stars)assert(traceStar(s,p,'sky:'+star.id).ok);
 }
 delete p.campSun;
 assert(!skyAvailable(s,p));
 assert(!traceStar(s,p,'sky:lantern:0').ok);
 assert.deepEqual(s.secrets.constellations,['lantern','wing','gate']);
 assert.doesNotMatch(nightLeaf(s),/data-faint/);
 assert.equal(nightLeaf(s).match(/charcoal-/g).length,3);
 assert.equal(s.secrets.planet,undefined);
});
test('Reacquiring the white crown does not chart a star or erase a trace',()=>{
 const s=expedition(),p=s.players.solo;
 s.time=s.night;
 const watch=watchState(),m={sources:new Map(),stars:[]},calls=[];
 const update=()=>prepareWatch(m,watch,s,p.id,true,1000);
 for(const i of [0,1])assert(traceStar(s,p,'sky:lantern:'+i).ok);
 update();
 assert(m.watch.slip);
 watchAction('lowerGlass',watch,k=>calls.push(k));update();
 assert(m.watch.wide);
 assert(m.watch.groups[0].positions[2]);
 watchAction('raiseGlass',watch,k=>calls.push(k));update();
 assert(!m.watch.slip&&!m.watch.wide);
 assert.deepEqual(calls,['scopeCentre:']);
 assert.equal(s.secrets.traces.solo.step,2);
 assert(traceStar(s,p,'sky:lantern:2').ok);
 assert.equal(s.secrets.traces.solo.step,3);
});
