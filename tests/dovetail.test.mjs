import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {COLLAR} from '../src/story/chapter-two/heights/collar-art.mjs';
import {DOVETAIL} from '../src/story/chapter-two/observatory/dovetail-art.mjs';
import {loadDovetail} from '../src/story/chapter-two/observatory/dovetail.mjs';
import {glassState,fitStep,fittingMotion,fittingScale,travel} from '../src/story/chapter-one/starglass.mjs';

test('The slide tracks the thumb through perspective and rejects off-axis grabs and shortcuts through the spindle',()=>{
 for(const [w,h] of [[280,303],[360,559],[622,233],[1238,526]]){
  const ppm=fittingScale(w,h),x=w/2,y=h/2-.105*ppm,r=.189*ppm;
  const seat={sx:x+11,sy:y+travel(ppm,0)+4,k:'seat'};
  for(let j=0;j<=10;j++){
   const f=j/10;
   const t=fittingMotion(seat,{x:x+11,y:y+travel(ppm,f)+4},{x,y,ppm});
   assert(Math.abs(t-f)<1e-6);
  }
  assert.equal(fittingMotion(seat,{x:w,y},{x,y,ppm}),0);
  const twist={sx:x,sy:y-r,k:'mount'};
  const roll=(a,b)=>fittingMotion(twist,{x:x+a,y:y+b},{x,y,ppm});
  assert.equal(roll(-r,0),0);
  assert(Math.abs(roll(r,-r)-.5)<1e-6);
  assert.equal(roll(r,0),1);
  assert.equal(roll(0,0),0);
  assert.equal(roll(r,0),0);
 }
});
test('An assisted turn commits once after the slide and reduced motion skips both transitions',()=>{
 for(const quiet of [true,false]){
  const f=glassState().fitting;
  f.motion={key:'seat',from:.45,start:500};
  if(!quiet){assert.equal(fitStep(f,640,false),undefined);assert(Math.abs(f.seat-.725)<1e-8)}
  assert.equal(fitStep(f,quiet?500:780,quiet),'seat');
  assert(f.seated&&!f.pending);
  f.motion={key:'turn',from:.6,start:1000};
  if(!quiet){assert.equal(fitStep(f,1160,false),undefined);assert.equal(f.turn,.8)}
  assert.equal(fitStep(f,quiet?1000:1320,quiet),'mount');
  assert.equal(fitStep(f,1450,false),undefined);
  assert.equal(f.turn,1);assert(f.pending);
 }
});
test('The hinge stays fixed, the head clears the plate and only the local user sees the portable glass',async()=>{
 const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
 for(const packed of [false,true]){
  let releases=0;
  const loader={async loadAsync(path){
   const file=path.split('/').at(-1),id=file==='collar.task'?COLLAR:DOVETAIL;
   const source=await bytes('stream/'+id+'.task');
   assert.equal(createHash('sha256').update(source).digest('hex').slice(0,16),id);
   if(id===DOVETAIL)assert(source.length<26000);
   const raw=packed?gunzipSync(source):await bytes(file);
   const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(raw).buffer,'');
   model.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>releases++));
   return model;
  }};
  const kit=await loadDovetail(loader,async()=>{});
  const piece=k=>kit.root.getObjectByName(k),pivot=piece('dovetail-axle'),arm=piece('dovetail-arm');
  const socket=piece('pinion-socket'),ring=piece('pinion-ring'),head=piece('pinion-head');
  const pos=o=>o.getWorldPosition(new T.Vector3()),fixed=pos(pivot);
  const near=arm.geometry;
  kit.update({},4,false,null,0);assert(!head.visible);
  assert.equal(pos(socket).x,0);
  kit.update({},4,false,{seat:0,turn:0},20);
  assert.equal(ring.rotation.z,Math.PI/2);assert(head.visible&&ring.visible);
  assert.equal(head.position.y,-.451);
  kit.update({},4,false,{seat:1,turn:.5},30);
  assert.equal(head.rotation.z,0);assert.equal(ring.rotation.z,Math.PI/4);
  assert.equal(pos(head).distanceTo(pos(socket)),0);
  const state={mount:true,compared:[]};
  const f={seat:1,turn:1};
  kit.update(state,4,false,f,50);
  assert.equal(arm.rotation.z,0);
  kit.update(state,4,false,f,255);
  assert(arm.rotation.z>.5&&arm.rotation.z<1.5);
  kit.update(state,4,false,f,520);
  assert(pos(pivot).equals(fixed));
  assert(pos(head).x< -1.1);assert.equal(arm.rotation.z,1.97);
  kit.update(state,230,false,null,560);
  assert(!head.visible&&!ring.visible);assert(arm.geometry.index.count<near.index.count);
  kit.update({},4,true,f,600);
  assert.equal(arm.geometry,near);
  kit.update(state,4,true,f,620);
  assert.equal(arm.rotation.z,1.97);
  kit.dispose();assert.equal(releases,10);
 }
});
test('The deck meets all four feet and the chart desk supports both books, the tube and the optical frame',async()=>{
 const data=await readFile(new URL('../assets/observatory-v1.task',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'');
 scene.updateMatrixWorld(true);
 const table=scene.getObjectByName('observatory-table');
 const part=k=>table.getObjectByName('observatory-table-observatory-'+k);
 const desk=part('wood'),plate=table.getObjectByName('grounded-foundation');
 const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),down=up.clone().negate();
 function contact(o,x,y,z,dir){
  ray.set(new T.Vector3(x,y,z),dir);
  const hit=ray.intersectObject(o,false)[0];
  assert(hit,o.name+' has no contact at '+[x,y,z]);
  return hit.point.y;
 }
 for(const x of [-1.3,1.3])for(const z of [-.6,.6]){
  assert(contact(desk,x,-.35,z,up)<contact(plate,x,1,z,down));
 }
 for(const [x,z,o] of [[-1.2,.09,part('paper')],[1.218,-.26,part('brass')],[1.218,.24,part('brass')],[.81,.16,table.getObjectByName('swift-housing')]]){
  const top=contact(desk,x,1.3,z,down),base=contact(o,x,1.14,z,up);
  assert(Math.abs(top-base)<.006,o.name+' '+top+' vs '+base);
 }
 const unique=new Set();
 scene.traverse(o=>{if(o.isMesh)unique.add(o.geometry)});
 assert([...unique].reduce((n,g)=>n+g.index.count/3,0)<15000);
});
