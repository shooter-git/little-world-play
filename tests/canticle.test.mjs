import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import * as T from '../vendor/three.module.min.js';
import {mountCrown,setCrown} from '../src/movement/swift-mount.mjs';
import {displayCrown,layout,bellCentre,prepareCrown,strikeCrown} from '../src/story/chapter-one/tideglass/sounders.mjs';
import {CHALLENGE_SAMPLE} from '../src/story/chapter-two/heights/heights-layout.mjs';
import {observation} from '../src/story/chapter-two/observatory/observatory.mjs';
import {createWorldData} from '../src/world/world-data.mjs';

async function mount(){
 const b=await readFile(new URL('../assets/observatory-v1.task',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
 scene.updateMatrixWorld(true);
 return mountCrown(scene.getObjectByName('observatory-crown'),new T.MeshBasicMaterial());
}
const bounds=obj=>new T.Box3().setFromObject(obj,true);
test('The receiver clears the cabinet and its rear ornament through a full rotation',async()=>{
 const r=await mount();
 r.arm.rotation.z=observation(createWorldData(),'aster',900,'northlight-secret').elevation*Math.PI/180;
 const cabinet=bounds(r.root.getObjectByName('sounder-case'));
 let near=-Infinity;
 for(let i=0;i<1440;i++){
  setCrown(r,{plates:[],angle:i/4,filter:0});
  near=Math.max(near,bounds(r.arm).max.z);
 }
 assert(near<cabinet.min.z&&near<1.026,near+' vs '+cabinet.min.z);
});
test('Bell clears the tabletop, both uprights and the moving key at every strike',async()=>{
 const r=await mount(),plate=bounds(r.keys[2]);
 for(let n=-21;n<=21;n++){
  r.bell.rotation.z=n/100;
  const box=bounds(r.bell);
  assert(box.min.y>1.027&&box.min.z>plate.max.z);
  assert(box.min.x>.604-.182&&box.max.x<.604+.182);
 }
 setCrown(r,{plates:[],angle:0,filter:0});assert.equal(r.bell.rotation.z,0);
 const scale=3.05/(3.05+r.sea.position.z+.009-r.bell.position.z);
 assert(Math.abs(bellCentre[0]-r.bell.position.x*scale)<1e-5);
 assert(Math.abs(bellCentre[1]-(r.sea.position.y-r.bell.position.y+.14)*scale)<1e-5);
 for(const [w,h] of [[320,440],[360,510],[844,210],[1280,720]]){
  const {x,y,r}=layout(w,h);
  assert(x+r*bellCentre[0]+22<=w&&y+r*bellCentre[1]<h);
 }
});
test('A bell gesture commits once. Motion follows the recorded clock, resets on exit and respects reduced motion',()=>{
 const o={plates:['reef','ridge'],filter:1,angle:50},m={},l={goal:50,stage:''},commands=[];
 const act=k=>commands.push(k),cue=()=>{};
 let heard=0;
 const set=t=>prepareCrown(m,o,l,t,()=>({elapsed:()=>heard,stop(){}}));
 const tick=(t,q=false,g=null)=>displayCrown(m,390,560,g,t,q,cue);
 set(0);l.loaded=true;set(10);
 tick(10,false,{k:'bell',sx:60,x:97});assert(m.bellSwing>0);
 tick(11);assert.equal(m.bellSwing,0);
 for(let i=0;i<2;i++)strikeCrown(m,'bell',act,cue,20);
 assert.equal(commands.length,1);
 o.plates.push('response');set(30);
 for(const n of CHALLENGE_SAMPLE){
  heard=n*250+35;set(heard+180);tick(heard+180);
  assert(Math.abs(m.bellSwing)>.17&&Math.abs(m.bellSwing)<=.21);
  tick(heard+180,true);assert.equal(m.bellSwing,0);
 }
 heard=2640;set(2700);tick(2700);assert.equal(m.view,'echo');assert.equal(m.bellSwing,0);
});

test('Streamed and fallback instruments contain the same geometry and pivots',async()=>{
 const {ART_TRANSIT}=await import('../src/rendering/art-transit.mjs');
 const {transposeGLB}=await import('../src/rendering/vertex-transport.mjs');
 const {gunzipSync}=await import('node:zlib');
 const {createHash}=await import('node:crypto');
 const id=ART_TRANSIT['observatory-v1.task'];
 const packed=await readFile(new URL('../assets/stream/'+id+'.task',import.meta.url));
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),id);
 const raw=await readFile(new URL('../assets/observatory-v1.task',import.meta.url));
 assert(raw.equals(Buffer.from(transposeGLB(gunzipSync(packed),true))));
});
