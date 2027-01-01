import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {advice,adjust,settle,tryPin} from '../src/instruments/iris-play.mjs';
import {springPin,cutChannel} from '../src/story/chapter-one/sunstone/sunrun.mjs';

test('An early lever press recoils once without losing aim, progress or control',()=>{
 for(const hz of [20,30,60,120]){
  const w={kind:'mirror',value:0,goal:1,aim:1,time:0,beam:0,hold:0,step:0,route:[1]};
  assert(tryPin(w));assert(!tryPin(w));assert.match(advice(w),/halo/);
  for(let i=0;i<hz/2;i++)settle(w,1/hz);
  assert.equal(w.recoil,0);assert.equal(w.step,0);
  adjust(w,'turn',1);
  while(!w.aligned&&w.time<2)settle(w,1/hz);
  const held=w.hold;
  assert(held>0&&tryPin(w));assert.match(advice(w),/settle/);
  assert.equal(w.hold,held);assert(!w.sent);
  for(let i=0;i<hz;i++)settle(w,1/hz);
  assert(w.ready&&!w.recoil&&!w.sent&&!w.done);
  assert.match(advice(w),/steady/);
  assert(!tryPin(w));assert.equal(w.step,1);
 }
 for(const extra of [{kind:'valve'},{kind:'lens'},{done:true},{sent:true}]){
  assert(!tryPin({kind:'mirror',...extra}));
 }
});
test('Mechanical feedback is bounded and decays at device sample rates',()=>{
 for(const rate of [22050,44100,48000]){
  const samples=springPin(rate);
  assert.equal(samples.length,Math.ceil(.168*rate));
  assert(samples.some(a=>a>.1)&&samples.every(a=>Math.abs(a)<.8));
  assert(samples.slice(-32).every(a=>Math.abs(a)<.042));
 }
});
test('Working mount, teaching prop, reduced motion and reloaded expeditions',async()=>{
 const bytes=await readFile(new URL('../assets/sunrun.task',import.meta.url));
 const loader={loadAsync:()=>new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')};
 const resources=new Set();
 const make=await cutChannel(loader,x=>{resources.add(x);return x},()=>false,null);
 try{
  const colors=new Set();
  for(const index of [0,1,2]){
   const obj=new Group(),pose=make({obj,index,goal:index,lesson:false});
   const gem=obj.getObjectByName('prism-shard'),mount=obj.getObjectByName('prism-catch');
   const show=(complete,d=2)=>pose(null,{complete,setting:0},null,d,1,1,0,false,false);
   show(false);assert(gem.visible&&mount.visible);
   colors.add(gem.material.color.getHex());
   show(false,1000);assert(!mount.visible&&!gem.visible);
   show(true);assert(mount.visible&&!gem.visible);
   show(false);assert(gem.visible);
   pose(null,{complete:true},null,1,0,1,0,false,false);
   assert(!gem.visible);
  }
  assert.equal(colors.size,3);
  const obj=new Group(),teach=make({obj,index:0,goal:0,lesson:true});
  teach(null,{setting:0,angle:0},null,1,1,1,0,false,false);
  for(const n of ['prism-catch','prism-shard'])assert(!obj.getObjectByName(n).visible);
 }finally{for(const x of resources)x.dispose()}
});
