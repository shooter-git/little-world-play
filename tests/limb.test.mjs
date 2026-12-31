import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,addPlayer} from '../src/core/simulation.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {departureTick,departureAction} from '../src/story/chapter-three/departure.mjs';
import {join} from '../src/story/chapter-three/flight/departure-flight.mjs';
import {flightStations,flightStationPosition} from '../src/story/chapter-three/departure-missions.mjs';
function flight(second=false){
 const s=createSimulation(createWorldData()),p=addPlayer(s,'pilot'),d=s.departure;
 s.observatory.reported=true;d.flags=['guidance','pack-rig','air-bench'];d.begun=true;
 const c=d.crew.pilot={active:true,viewReady:true,quiet:.7,peak:90,coastDistance:0,flightTest:4,stationRecords:second?['lee-view']:[]};
 const f=join(d.flight,'pilot'),q=flightStations(4)[+second];
 Object.assign(f,{trip:2,mode:'flight',position:flightStationPosition(q),heading:q.normal});
 return {f,c,tick:(input={},predict=false)=>departureTick(s,p,{moveX:0,moveY:0,...input},1/60,predict),
  use:arg=>departureAction(s,'pilot','departure:'+arg).ok};
}
test('A pass waits for authority and a quiet vehicle. Leaving does not trap the pilot.',()=>{
 const {c,f,tick,use}=flight();
 tick({},true);assert(!c.windowStep);tick({vertical:1});assert(!c.windowStep);
 c.quiet=.7;tick();assert.equal(c.windowStep,'mount');
 const pose=[...f.position];tick({vertical:1});assert.deepEqual(f.position,pose);
 for(const arg of ['1,mount,100','2,turn,90','2,mount,101','2,mount,100,0'])assert(!use('optics:'+arg));
 assert(use('optics:2,mount,back'));assert(!c.windowStep);assert.equal(c.stationRecords.length,0);
 c.quiet=.72;tick();assert(!c.windowStep);tick({sprint:true});c.quiet=.72;tick();assert.equal(c.windowStep,'mount');
 assert(use('flight:abort'));assert(!c.windowStep);
});
test('An earlier single pass resumes on the other side and still needs a safe landing',()=>{
 const {c,tick,use}=flight(true);tick();
 for(const [k,bad,good]of [['shade','30','100'],['shore','66,30','31,54'],['scale','64','100'],['read','0','1']]){
  assert.equal(c.windowStep,k);assert.equal(c.stationRecords.length,1);
  assert(!use('optics:2,'+k+','+bad));assert(use('optics:2,'+k+','+good));assert(!use('optics:2,'+k+','+good));
 }
 assert.deepEqual(c.stationRecords,['lee-view','windward-view']);assert(!c.windowStep);
});
