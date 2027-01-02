import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {BELLOWS} from '../src/story/chapter-three/workshop/bellows-art.mjs';
import {benchState,mountPump,setBench,pumpAction,pumpPull,pumpView,paintPump,samePumpControl} from '../src/story/chapter-three/workshop/bellows.mjs';
import {newDeparture,validDeparture,departureTick,departureAction} from '../src/story/chapter-three/departure.mjs';
import {departurePanel} from '../src/story/chapter-three/departure-view.mjs';
import {createWorldData,positionAt,offsetNormal} from '../src/world/world-data.mjs';
import {departureSites} from '../src/story/chapter-three/departure.mjs';
import {RIB_PROFILE} from '../src/story/chapter-three/workshop/departure-workshop.mjs';
const world=createWorldData();
function fixture(){
 const departure=newDeparture(),normal=offsetNormal(departureSites(world)[0].normal,0,2.5);
 const p={id:'review',position:positionAt(normal,1),normal,velocity:[0,0,0]};
 Object.assign(departure.workshop,{formed:true,hoisted:true,rolled:true,jaw:2,bends:[...RIB_PROFILE]});
 departure.flags.push('yard','frame');departure.observations.drawing=true;departure.begun=true;
 const s={world,players:{review:p},observatory:{reported:true},departure};
 departureAction(s,'review','departure:stop');
 return s;
}
const bytes=name=>readFile(new URL('../assets/'+name,import.meta.url));
const load=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const parse=async b=>(await load.parseAsync(Uint8Array.from(b).buffer,'')).scene;
const bench=(d,mode,running=false)=>{
 const m={mode,running};benchState(m,d,running?undefined:"review");return m;
};
function setup(){
 const s=fixture();
 const d=s.departure;
 d.flags.push('ground-fire','hop','condenser');
 const tick=n=>{for(let i=0;i<n;i++)departureTick(s,s.players.review,{moveX:0,moveY:0},1/60)};
 const act=k=>assert(departureAction(s,'review','departure:'+k).ok,k);
 return {s,d,tick,act};
}
test('The 3D pump has one editable counterpart per part and lands on the worktop',async()=>{
 const data=await bytes('stream/'+BELLOWS+'.task');
 assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),BELLOWS);
 const root=await parse(gunzipSync(data)),raw=await parse(await bytes('bellows.task'));
 let tris=0;
 for(const part of raw.children){
  const g=part.geometry,h=root.getObjectByName(part.name).geometry;
  for(const k of ['position','color','normal','uv'])assert.deepEqual(h.attributes[k].array,g.attributes[k].array);
  assert.deepEqual(h.index.array,g.index.array);tris+=g.index.count/3;
 }
 assert.equal(tris,6256);mountPump(root);
 const {d,act}=setup();
 setBench(root,d,true);
 const r=root.bellows;assert(!r.inlet.visible);
 const box=new T.Box3().setFromObject(root.getObjectByName('brasswork'));
 assert(Math.abs(box.min.y+2.039-1.07)<.002);
 assert(box.max.y+2.039<3.19);
 assert.equal(r.fan.position.y,-.625);
 act('fit-cooler');setBench(root,d,true);
 assert(r.inlet.visible);assert.equal(r.fan.position.y,0);
 // Stand-in for loaded paints. Exercise the live camera with a translated and
 // rotated station, including short landscape layouts with an offset viewport.
 r.skin='cell';root.position.set(27,9,-50);root.rotation.set(.8,.35,.73);
 const lens=new T.PerspectiveCamera();
 for(const [W,H,left,top,width,height] of [[320,668,12,110,296,471],[844,390,12,10,516,356],[1280,800,12,136,1256,598]]){
  const state=bench(d,'cool');
  pumpView(root,lens,state,null,{width,height,left,top},W,H,1);
  lens.updateMatrixWorld();
  const p=r.fan.getWorldPosition(new T.Vector3()).project(lens);
  assert(Math.abs((1+p.x)*W/2-left-width/2)<.01);
  assert(Math.abs((1-p.y)*H/2-top-height/2)<.01);
  const gesture={k:'inlet',sx:10,sy:10,x:10,y:height/2,moved:true};
  pumpPull(gesture,state,width,height);assert.equal(gesture.fraction,1);
  pumpView(root,lens,state,gesture,{width,height,left,top},W,H,2);
  assert(r.inlet.rotation.z<0);assert.equal(d.bench.intake,0);
 }
 const state=bench(d,'cool');state.pump.found=true;
 const area={width:366,height:550,left:12,top:100};
 const view=t=>pumpView(root,lens,state,null,area,390,844,t);
 pumpView(root,lens,state,{k:'wrench',fraction:1},area,390,844,890);
 assert.equal(r.turn,1);assert(r.tool.visible);
 view(0);view(1000);state.pump.joined=true;view(1060);
 assert(r.tool.visible&&r.tool.rotation.z<0&&r.tool.rotation.z>-Math.PI/2);
 for(let i=1;i<=8;i++)view(1060+i*55);
 assert.equal(r.tool.rotation.z,-Math.PI/2);assert(!r.tool.visible);
 state.pump.joined=false;view(0);assert.equal(r.turn,0);
 setBench(root,d,false);assert.equal(root.children.filter(o=>o.visible).length,3);
});
test('Cooling and reserve use real sustained host proofs, preserve settings and can be paused',()=>{
 const {act,d,tick}=setup();
 const use=k=>{
  const mode=d.flags.includes('air-bench')?'air':d.flags.includes('cooler')?'cool':'socket';
  act(pumpAction(bench(d,mode,d.crew.review.working===mode),k));
 };
 use('fit-cooler');use('turbine');
 tick(400);assert(d.machine.temperature>30);assert(!d.flags.includes('air-bench'));
 use('inlet');use('outlet');tick(300);assert.equal(d.machine.proof,0);
 assert.equal(bench(d,'cool').pump.fault,'bypass');
 assert(!d.observations.seep);assert(d.machine.coolant<.2);
 use('bypass');tick(120);assert.equal(d.observations.seep,true);
 assert(d.machine.coolant>.3&&d.machine.coolant<.5);
 assert.equal(d.machine.pressure,0);
 use('wrench');tick(10);assert.equal(d.crew.review.working,null);assert.equal(d.machine.coolant,0);
 const restored=JSON.parse(JSON.stringify(d));
 assert.equal(bench(restored,'cool').pump.fault,null);
 use('turbine');tick(900);assert(d.flags.includes('air-bench'));
 assert.equal(d.bench.return,3);use('turbine');tick(360);assert(!d.machine.pressure);
 use('yoke');tick(480);assert(d.machine.pressure>.85);assert(!d.flags.includes('air-proof'));
 use('inlet');tick(120);assert(!d.flags.includes('air-proof'));
 use('inlet');tick(5);assert.equal(d.machine.proof,0);
 use('inlet');tick(200);assert(d.flags.includes('air-proof'));
});
test('Direction, threshold, manual settings, tap alternatives and assist use the same commands',()=>{
 const {d,act}=setup();
 const swipe=(m,k,x,y)=>{
  const g={k,sx:0,sy:0,x,y,moved:true};pumpPull(g,m,366,552);return pumpAction(m,k,g);
 };
 const start=bench(d,'socket');
 assert.equal(swipe(start,'fit-cooler',0,120),undefined);
 assert.equal(swipe(start,'fit-cooler',0,-11),undefined);
 act(swipe(start,'fit-cooler',0,-106));
 const cool=bench(d,'cool');
 assert.equal(swipe(cool,'inlet',0,-75),undefined);
 assert.equal(swipe(cool,'inlet',0,73),pumpAction(cool,'inlet'));
 assert.equal(swipe(cool,'yoke',91,0),undefined);
 assert.equal(swipe(cool,'bypass',55,0),'set:bypass=1');
 assert.equal(swipe(cool,'bypass',-55,0),undefined);
 assert.equal(pumpAction(cool,'wrench'),undefined);
 d.observations.seep=true;
 const repair=bench(d,'cool');
 assert(samePumpControl(cool,repair,'bypass'));
 assert(!samePumpControl(cool,repair,'wrench'));
 assert(!samePumpControl(cool,bench(d,'air'),'inlet'));
 assert(!samePumpControl(cool,bench(d,'cool',true),'turbine'));
 assert.equal(swipe(repair,'wrench',92,0),undefined);
 assert.equal(swipe(repair,'wrench',-17,0),undefined);
 assert.equal(swipe(repair,'wrench',-85,0),'set:seal=2');
 d.bench.bypass=1;
 assert(!samePumpControl(repair,bench(d,'cool'),'bypass'));
 assert(samePumpControl(repair,bench(d,'cool'),'outlet'));
 assert.equal(pumpAction(cool,'pan'),undefined);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){
  Object.assign(d.bench,{seal:i,return:j,intake:k,intakeClosed:k});
  const a=bench(d,'air',true),c=bench(d,'cool',true);
  assert.equal(!a.pump.fault,i>=3&&j>=2&&k>=3);
  assert.equal(!c.pump.fault,i>=2&&j>=3&&k>=2);
 }
});

test('Cooling opens the coastal flight before the optional early reserve test',()=>{
 const {d,act,tick}=setup();
 for(const k of ['fit-cooler','set:intake=2','set:return=3','set:bypass=1','work:cool'])act(k);
 tick(125);act('set:seal=2');act('work:cool');
 tick(900);assert(d.flags.includes('air-bench'));assert(!d.flags.includes('air-proof'));
 const m={mode:'air',sources:new Map([['board',true],['recall',true]])};
 benchState(m,d,'review');assert.deepEqual(m.actions,['board','recall']);assert.match(m.hint,/coast/);
 act('board');assert(d.crew.review.active);assert.equal(d.flight.players.review.qualifiedAir,false);
 const after=(...flags)=>benchState(m,{...d,flags:[...d.flags,...flags]},'review');
 after('coast');assert.match(m.hint,/high test station/);
 after('coast','guidance','pack-rig');assert.match(m.hint,/Fly the ridge/);
 after('coast','guidance','pack-rig','ridge');assert.deepEqual(m.actions,[]);
});

test('The coast record distinguishes an open question from a proven reserve',()=>{
 const {s,d}=setup();
 d.flags.push('cooler','air-bench','coast');d.records.push(2);
 const log=()=>departurePanel(s,'review','journal');
 assert.match(log(),/If I shut the outside line/);assert.doesNotMatch(log(),/We can carry our own air/);
 d.flags.push('air-proof');
 assert.match(log(),/We can carry our own air/);assert.doesNotMatch(log(),/If I shut the outside line/);
});

test('A pinhole must appear under load, an open bypass sheds pressure, and the proof cannot carry across shutdown',()=>{
 const {s,d,act,tick}=setup();
 const reject=k=>assert.equal(departureAction(s,'review','departure:'+k).ok,false,k);
 reject('set:bypass=1');act('fit-cooler');
 reject('set:bypass=2');reject('work:air');reject('set:seal=2');
 act('set:intake=2');act('set:return=3');act('set:bypass=1');
 act('work:cool');tick(55);
 assert.equal(bench(d,'cool',true).pump.leaking,true);
 assert.equal(bench(d,'cool',true).pump.found,false);
 reject('set:seal=2');tick(65);assert(validDeparture(d));
 assert.equal(bench(d,'cool',true).pump.found,true);
 act('set:seal=2');assert.equal(d.machine.coolant,0);assert.equal(d.crew.review.working,null);
 tick(500);assert(!d.flags.includes('air-bench'));act('work:cool');
 const initial=d.machine.temperature;
 tick(45);assert(d.machine.temperature>initial);
 tick(180);assert(d.machine.coolant>.9&&d.machine.temperature<30&&d.machine.proof>0);
 const pressure=d.machine.coolant,elapsed=d.machine.proof;
 s.players.visitor={...s.players.review,id:'visitor'};
 for(const action of ['work:pack','work:unknown','work:cool']){
  assert.equal(departureAction(s,'visitor','departure:'+action).ok,false);
  assert.equal(d.machine.coolant,pressure);assert.equal(d.machine.proof,elapsed);
  assert.equal(d.crew.review.working,'cool');
 }
 act('set:bypass=0');tick(140);assert(d.machine.coolant<.2);assert.equal(d.machine.proof,0);
 act('set:bypass=1');tick(215);assert(d.machine.proof>0);
 act('stop');assert.equal(d.machine.proof,0);assert.equal(d.machine.coolant,0);
 act('work:cool');tick(150);assert(!d.flags.includes('air-bench'));
 tick(240);assert(d.flags.includes('air-bench'));assert.equal(d.machine.pressure,0);
 assert(d.machine.temperature>23&&d.machine.temperature<26);assert(validDeparture(d));
});

test('Previously fitted hardware and completed expeditions survive the pressure gauge upgrade',()=>{
 const {d,act,tick}=setup();act('fit-cooler');
 delete d.bench.bypass;delete d.machine.coolant;
 d.bench.seal=2;assert(validDeparture(d));
 act('set:bypass=1');act('set:intake=2');act('set:return=3');act('work:cool');
 tick(480);assert(d.flags.includes('air-bench'));assert(validDeparture(d));
 const old=JSON.parse(JSON.stringify(d));delete old.bench.bypass;delete old.machine.coolant;
 assert(validDeparture(old));assert.equal(bench(old,'air').mode,'air');
 for(const v of [-.01,1.1,NaN,null])assert(!validDeparture({...old,machine:{...old.machine,coolant:v}}));
 for(const v of [-1,2,1.1,null])assert(!validDeparture({...old,bench:{...old.bench,bypass:v}}));
 assert(!validDeparture({...newDeparture(),observations:{seep:true}}));
});

test('Moving tools, air handles and the impeller have separate reachable touch targets',()=>{
 const {d,act}=setup();act('fit-cooler');d.observations.seep=true;
 const noop=()=>{},c={beginPath:noop,arc:noop,stroke:noop};
 for(const mode of ['cool','air'])for(const amount of [0,3]){
  Object.assign(d.bench,{return:amount,intake:amount,intakeClosed:amount,seal:mode==='air'?amount:0,bypass:1});
  for(const [w,h]of [[296,296],[296,471],[518,328],[600,240],[1158,512]]){
   const m=bench(d,mode,true);m.hardware=true;
   const hits=[];
   paintPump(c,m,w,h,4,null,{hit:(k,x,y,w,h)=>hits.push({k,x,y,w,h}),circ:noop,type:noop,line:noop,fade:noop});
   assert.equal(hits.length,mode==='air'?4:5);
   for(const a of hits){
    assert(a.w>=44&&a.h>=44&&a.x>=a.w/2&&a.y>=a.h/2&&a.x+a.w/2<=w&&a.y+a.h/2<=h,JSON.stringify(a));
    for(const b of hits)if(a!==b)assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.y-b.y)>=(a.h+b.h)/2,JSON.stringify({w,h,a,b}));
   }
  }
 }
});

test('Fitting alone grants no thermal advantage. The proved drive reaches an equilibrium and sheds heat coasting',async()=>{
 const {s,act}=setup();act('fit-cooler');act('board');
 assert.equal(s.departure.flight.players.review.coolingReady,false);
 const {join,newFlightSession,command,step}=await import('../src/story/chapter-three/flight/departure-flight.mjs');
 for(const ready of [false,true]){
  const session=newFlightSession(),f=join(session,'test');f.coolingReady=ready;f.position=[0,R+15,0];
  command(session,'test','launch');
  for(let i=0;i<1160;i++)step(session,'test',{throttle:1},1/60);
  if(ready)assert(f.heat>20&&f.heat<25,String(f.heat));else assert(f.heat>50,String(f.heat));
  const hot=f.heat;for(let i=0;i<48;i++)step(session,'test',{throttle:0},1/60);
  assert(f.heat<hot);
 }
});
