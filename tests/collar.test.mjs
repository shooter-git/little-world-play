import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {COLLAR} from '../src/story/chapter-two/heights/collar-art.mjs';
import {loadEyepiece} from '../src/story/chapter-two/heights/collar.mjs';
import {newHeights,heightsHint,validHeights,surveyBearings,heightsAction} from '../src/story/chapter-two/heights/heights.mjs';
import {heightsPanel} from '../src/story/chapter-two/heights/heights-view.mjs';
import {backpackContents} from '../src/backpack/backpack.mjs';
import {createSimulation,addPlayer} from '../src/core/simulation.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {pinTurn,pinRadius,sightCamera,prepareSight,terrace} from '../src/story/chapter-two/heights/swallow.mjs';
const world=createWorldData(),spot=world.pois.find(v=>v.id==='ridge-survey'),aim=surveyBearings(world);
function setup(){
 const s=createSimulation(world);addPlayer(s,'p');addPlayer(s,'q');
 s.coastal.reported=true;
 Object.assign(s.heights,{jun:true,screen:true,lock:true,balance:1,housing:2});
 const act=(key,at=spot)=>heightsAction(s,{position:at.position},at,key);
 const count=id=>backpackContents(s,id).tools.filter(t=>t.id==='survey-sight'&&t.owned).length;
 return {s,h:s.heights,act,count};
}
test('The sight is earned once by the expedition, with both bearings in either order',()=>{
 for(const a of ['ridge','notch']){
  const b=a==='ridge'?'notch':'ridge';
  const {s,h,act,count}=setup();
  assert(act('sight').ok);
  assert(!act('detach').ok);
  assert(act(a+'='+aim[a]).ok);assert(!act('detach').ok);
  assert.equal(count('p'),0);
  assert(act(b+'='+aim[b]).ok);
  assert.equal(count('q'),0);assert(h.bearing);assert(validHeights(h,s));
  assert.match(heightsPanel(s,spot.id),/ridge-survey:detach/);
  assert.equal(heightsHint(s)[2],spot.id);
  const rook=world.pois.find(q=>q.id==='ember-npc');
  assert(!act('',rook).ok);assert(!h.rook);
  assert(!heightsAction(s,{position:rook.position},spot,'detach').ok);
  assert(!act('balance=0').ok);
  assert.equal(act('detach').cue,'bayonet');
  assert.equal(heightsHint(s)[2],'ember-npc');
  assert(!act('detach').changed);assert.equal(count('p'),1);assert.equal(count('q'),1);
  assert.equal(s.secrets.echoes.filter(x=>x==='clover').length,1);
  assert.doesNotMatch(heightsPanel(s,spot.id),/ridge-survey:detach|survey-lens/);
  assert(act('',rook).ok);assert(validHeights(h,s));
  assert(!validHeights({...h,detached:false},s));
 }
});
test('Prior expeditions keep credited tools and unearned saves enter the new sequence',()=>{
 for(const owned of [true,false]){
  const {s,h,act,count}=setup();
  h.version=1;delete h.detached;h.sight=owned;
  assert(validHeights(h,s));assert.equal(count('q'),Number(owned));
  assert(act('sight').ok);assert.equal(count('p'),Number(owned));
  assert(act('ridge='+aim.ridge).ok);assert(act('notch='+aim.notch).ok);
  assert.equal(count('q'),Number(owned));assert(validHeights(h,s));
  if(owned)assert(!act('detach').changed);
  else assert.equal(h.version,2);
  assert.equal(act('detach').ok,true);assert.equal(count('q'),1);
 }
 const s=setup().s,h=newHeights();
 assert(!validHeights({...h,detached:true},s));
 assert(!validHeights({...h,version:1},s));
 assert(!validHeights({...h,detached:1},s));
});
test('Physical pin, arc, touch and view stay aligned across aspect ratios',()=>{
 for(const [w,h] of [[390,844],[320,568],[844,390],[1280,788]]){
  const box={left:w*.05,top:h*.15,width:w*.9,height:h*.65},W=box.width,H=box.height;
  const r=pinRadius(W,H),x=W/2,y=H/2;
  const m={},rig=terrace(world,{reference:'notch',angle:aim.notch});
  prepareSight(m,{sight:true,screen:true,bearing:true,detached:false},rig);
  const cam=sightCamera(new T.PerspectiveCamera(),{position:[0,0,0]},new T.Vector3(0,1,0),null,new T.Vector3(0,0,1),new T.Vector3(),m,box,w,h);
  cam.updateMatrixWorld(true);
  const mark=new T.Vector3(.189,1.8,.267).project(cam);
  assert(Math.abs((mark.x+1)*w/2-box.left-x-r)<.1);
  assert(Math.abs((1-mark.y)*h/2-box.top-y)<.1);
  const g={sx:x+r,sy:y};
  assert.equal(pinTurn(g,{x,y:y+r},W,H),0);assert.equal(pinTurn(g,{x,y:y-r},W,H),1);
  assert.equal(pinTurn(g,{x,y},W,H),0);assert.equal(pinTurn(g,{x,y:y-r},W,H),0);
 }
});
test('Meshopt and fallback have independent parts, detail switching and straight release',async()=>{
 const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
 const packed=await bytes('stream/'+COLLAR+'.task');
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),COLLAR);
 assert(packed.length<50000);
 for(const data of [gunzipSync(packed),await bytes('collar.task')]){
  const raw=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(data).buffer,'');
  let n=0;
  raw.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>n++));
  const kit=await loadEyepiece({loadAsync:async()=>raw},async()=>{});
  const [cup,ring,head]=kit.root.children;
  const h={version:2,sight:true,bearing:true,detached:false};
  const update=(ms,f=0,quiet=false,d=3)=>kit.update(h,{collarTurn:f},quiet,d*d,ms);
  const tris=()=>kit.root.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
  const near=tris();update(0,0,false,18);assert(tris()<near*.4);update(100,.5);
  assert.equal(tris(),near);assert.equal(ring.rotation.z,Math.PI/4);
  update(120,1);h.detached=true;update(140);
  assert.equal(ring.rotation.z,Math.PI/2);
  update(620);assert(head.visible&&head.position.z>.06);assert(head.position.equals(ring.position));
  assert.equal(cup.position.length(),0);
  update(1400);assert(!head.visible&&!ring.visible&&cup.visible);
  h.detached=false;update(1450);h.detached=true;update(1460,0,true);
  assert(!head.visible);kit.dispose();assert.equal(n,6);
 }
});
