import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSight,adjust,settle} from '../src/instruments/iris-play.mjs';

function instrument(workIndex,start){
 return makeSight({model:'valve',region:'ember',workIndex},start);
}
test('Gauge deflects past a step, settles and stays independent of refresh rate',()=>{
 const peaks=[];
 for(const hz of [15,30,60,120]){
  const w=instrument(0,0);
  adjust(w,'turn',w.goal);
  let peak=0;
  for(let i=0;i<hz;i++){
   settle(w,1/hz);
   peak=Math.max(peak,w.pressure);
   assert(!w.ready);
  }
  assert(peak>w.goal+.15&&peak<w.goal+.5);
  peaks.push(peak);
  for(let i=0;i<2*hz;i++)settle(w,1/hz);
  assert(w.ready);
  assert.equal(w.pressure,w.goal);
 }
 assert(Math.max(...peaks)-Math.min(...peaks)<.025);
});
test('Crossing a mark in motion cannot lock it or consume a saved detent',()=>{
 for(const i of [0,1,2]){
  const w=instrument(i,0);
  for(let n=0;n<100;n++)settle(w,1/20);
  assert(!w.started&&!w.ready);
  adjust(w,'turn',w.goal);
  for(let n=0;n<7;n++)settle(w,1/20);
  adjust(w,'turn',(w.goal+1)%4);
  for(let n=0;n<90;n++)settle(w,1/20);
  assert(!w.ready&&!w.hold);
  w.help=true;
  for(let n=0;n<120;n++)settle(w,1/20);
  assert(w.ready);
 }
});
