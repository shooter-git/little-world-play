import test from 'node:test';
import assert from 'node:assert/strict';
import {motorState,validFlight,newFlight,endFlight} from '../src/flight/flight.mjs';
import {createFlightMotion,updateFlightMotion} from '../src/flight/flight-motion.mjs';

test('Power settings remain local to one pilot and reset on landing',()=>{
 const flight={...newFlight(),gear:2,elapsed:4,phase:'glide'};
 const other=structuredClone(flight);
 assert(validFlight(flight));
 flight.cut=true;
 assert.equal(motorState(flight),'off');
 assert.equal(motorState(other),'on');
 assert(!validFlight({...flight,cut:1}));
 assert(!validFlight({...flight,gear:1}));
 endFlight({flight},'landed');
 assert(validFlight(flight));
 assert.equal(flight.cut,undefined);
});
test('Reduced motion takes effect on the next frame at every refresh rate',()=>{
 for(const hz of [24,30,60,120]){
  const state=createFlightMotion(),input={mode:'glide',gear:2,speed:22,energy:.9};
  for(let n=0;n<hz*2;n++)updateFlightMotion(state,input,1/hz);
  assert(state.propSpeed>80);
  const fast=state.propSpeed;
  updateFlightMotion(state,{...input,drive:false},1/hz);
  assert(state.propSpeed<fast&&state.propSpeed>60);
  updateFlightMotion(state,{...input,reducedMotion:true},1/hz);
  assert(state.propSpeed<=2);
  assert.equal(input.energy,.9);
 }
});
