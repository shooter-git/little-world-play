import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {newHeights,heightsTick,heightsAction} from '../src/story/chapter-two/heights/heights.mjs';
import {frameRig} from '../src/story/chapter-one/tideglass/nacre.mjs';
import {mountChime,prepareChime,paintChime,setChime,moveChime,testFork,forkKnock,ratchetSound,winchAt} from '../src/story/chapter-two/heights/chime.mjs';

const b=await readFile(new URL('../assets/heights-mountain-v1.task',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
function hardware(name){
 const root=scene.getObjectByName('heights-'+name).clone(true);
 root.rotation.set(1.23,-.47,.22);root.position.set(42,13,-120);root.updateMatrixWorld(true);
 return mountChime(root,'mountain-'+name,new T.MeshStandardMaterial(),new T.MeshStandardMaterial());
}
const settings=()=>({...newHeights(),bypass:true,tension:1,phase:1});
function model(name,h,local={peg:0},t=1000,simTime=0){
 const m={site:'mountain-'+name,dials:[{items:['isolate','restore'],names:['right','left']}],mount:{x:175,y:250,ppm:140}};
 prepareChime(m,h,local,t,simTime);return m;
}
function draw(m,t){
 const hits={},flares=[];
 const noop=()=>{};
 paintChime({},m,t,null,{hit:(k,x,y,w,h)=>{hits[k]={x,y,w,h}},fade:noop,line:noop,sparkle:(x,y,r,c)=>flares.push([x,y,c])});
 return {hits,flares};
}
test('holding and moving previews all four mechanisms without writing shared data',()=>{
 const h=settings(),before=structuredClone(h);
 for(const [name,k,dx,dy] of [['bypass','dial/0',-180,0],['phase','comb',-50,0],['tension','weight',0,58],['response','peg',-48,0]]){
  const g={origin:1,k,sx:140,sy:200};
  const r=hardware(name),m=model(name,h);
  moveChime(g,{x:g.sx+dx,y:g.sy+dy},m);assert(g.f<.1,name);
  setChime(r,h,g,m,400,false);
  setChime(r,h,null,m,401,false);
  assert.deepEqual(h,before);
 }
 const m=model('tension',h),p=m.mount.ppm,cx=175-.318*p,cy=250-.078*p;
 const g={origin:0,k:'dial/0',sx:cx-60,sy:cy};
 moveChime(g,{x:cx,y:cy-60},m);assert.equal(Math.round(g.f),1);
});
test('projected handles meet a finger on phone, landscape and desktop with a rotated world',()=>{
 try{
  for(const [width,height,w,h] of [[320,660,296,445],[390,844,366,650],[844,390,517,357],[1366,768,1342,540]]){
   globalThis.innerWidth=width;globalThis.innerHeight=height;
   for(const [name,key,part,point] of [
    ['bypass','step/0/1','link',[0,.904,.12]],['tension','weight','weight',[0,0,.15]],
    ['phase','comb','pipes',[0,-.38,.218]],['response','strike','gong',[0,.255,.12]],['response','peg','pin',[0,0,.09]]]){
    const s={...settings(),baseline:true},m=model(name,s),r=hardware(name),lens=new T.PerspectiveCamera();
    const box={left:12,top:height<500?12:122};
    m.mount=frameRig(r,lens,box,w,h);
    setChime(r,s,null,m,1000,false);lens.updateMatrixWorld(true);
    const v=r[part].localToWorld(new T.Vector3(...point)).project(lens);
    const hit=draw(m,1000).hits[key];assert(hit,key);
    assert(Math.abs((1+v.x)*width/2-box.left-hit.x)<hit.w/2,key);
    assert(Math.abs((1-v.y)*height/2-box.top-hit.y)<hit.h/2,key);
    assert(hit.w>=44&&hit.h>=44);
   }
  }
 }finally{delete globalThis.innerWidth;delete globalThis.innerHeight}
});
test('an unseated instrument allows a test strike and an in-flight call cannot fire. A late answer remains visible when muted or still',()=>{
 const h=settings(),local={peg:0},r=hardware('response');
 for(const patch of [{bypass:false},{phase:2},{tension:0}])assert.deepEqual(Object.keys(draw(model('response',{...h,...patch}),0).hits),['strike','mallet']);
 assert.deepEqual(Object.keys(draw(model('response',h),0).hits),['strike','mallet']);
 Object.assign(h,{jun:true,rook:true});
 const sim={time:20,heights:h,secrets:{echoes:[]},observed:[],coastal:{reported:true}};
 for(const changed of [0,1]){
  h.sent=changed;h.due=sim.time+3;h.reply=-1;
  const m=model('response',h,local,1000,sim.time);
  assert.equal(m.peg,changed);assert.deepEqual(draw(m,1200).hits,{});
  setChime(r,h,null,m,1000,false);assert(r.hammer.rotation.z>.9);
  setChime(r,h,null,m,1000,true);assert.equal(r.gong.rotation.x,0);
  sim.time=h.due;heightsTick(sim);
  const reply=model('response',h,local,4000,sim.time);
  assert(reply.busy);assert.deepEqual(draw(reply,4100).hits,{});
  const final=model('response',h,local,7200,sim.time);
  const quiet=draw(final,0);
  const key=changed?'tear-second':'tear-first',at={position:[1,0,0],id:'mountain-response',region:'ember'};
  assert.deepEqual(Object.keys(quiet.hits),[key]);
  assert(!heightsAction(sim,at,at,'change').ok);
  assert(heightsAction(sim,at,at,key).ok);
  assert(!heightsAction(sim,at,at,key).ok);
  const free=draw(model('response',h,local,7300),0);
  assert(free.hits.peg&&free.hits.strike);
  const answer=quiet.flares.filter(f=>f[2]==='#72ffe6');
  assert.equal(answer.length,4);
  assert.equal(answer[3][0]>280,!!changed);
 }
 assert(h.challenge);assert.deepEqual(sim.secrets.echoes,['ember']);
});

test('Test strikes sound different without sending a call or earning a strip',()=>{
 const l={peg:0},h={...settings(),bypass:false,tension:0},heard=[];
 const cue=(name,generate)=>heard.push([name,generate(44100)]);
 for(const [t,live] of [[300,false],[900,true]]){
  h.bypass=live;
  const before=structuredClone(h);
  testFork(l,h,t,cue);testFork(l,h,t+55,cue);
  assert.deepEqual(h,before);
  const m=model('response',h,l,t+33),r=hardware('response');
  assert.equal(m.live,live);assert(m.block&&!m.busy);
  setChime(r,h,null,m,t+33,false);
  assert(r.hammer.rotation.z>.62&&r.gong.rotation.x>0);
  setChime(r,h,null,m,t+33,true);
  assert.equal(r.gong.rotation.x,0);
  assert(draw(m,0).flares.length>0);
 }
 h.tension=1;testFork(l,h,1800,cue);
 h.reply=0;h.bypass=false;testFork(l,h,2600,cue);
 assert.deepEqual(heard.map(q=>q[0]),['fork-dry','fork-ring']);
 assert(heard[1][1].length>4*heard[0][1].length);
 for(const rate of [22050,44100,48000]){
  for(const data of [forkKnock(rate),forkKnock(rate,true),ratchetSound(rate)]){
   const peak=data.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
   assert(peak>.17&&peak<.98);
  }
 }
});
test('Weight slips into the jaws in one action. No animation timer can overwrite a later move',()=>{
 const h={...settings(),jun:true,rook:true,tension:0},site={id:'mountain-tension',region:'ember',position:[1,0,0]};
 const s={heights:h,coastal:{reported:true},time:99,observed:[]};
 const act=k=>heightsAction(s,site,site,k);
 assert(act('2').ok);assert.equal(h.tension,1);
 const m={slip:1000,start:0};
 assert.equal(winchAt(m,1000,false),0);
 assert.equal(winchAt(m,1120,false),2);
 assert.equal(winchAt(m,1410,false),1);
 assert.equal(winchAt(m,1620,false),undefined);
 assert.equal(winchAt(m,1200,true),undefined);
 assert(act('0').ok);s.time+=5;heightsTick(s);assert.equal(h.tension,0);
 h.tension=2;heightsTick(s);assert.equal(h.tension,1);
 assert(!act('3').ok);
});
