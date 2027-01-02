import {frameShoal} from '../src/controls/camera-controls.mjs';
import {LEE} from '../src/story/chapter-two/coast/lee-art.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {PELAGIC} from '../src/story/chapter-one/tideglass/pelagic-art.mjs';
import {createLivingScene} from '../src/world/terrain/living-render.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createWorldData,positionAt} from '../src/world/world-data.mjs';
import {makeTerrain} from '../src/rendering/render.mjs';
import {DEEP_REEF} from '../src/world/terrain/living-landscape.mjs';

const packed=gunzipSync(await fs.readFile(new URL('../assets/stream/'+PELAGIC+'.task',import.meta.url)));
async function model(bytes){
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
}
test('Sea life sends finite independent strokes through the live instance buffers',async()=>{
 const world=createWorldData(),terrain=makeTerrain(new T.Texture()),ground=createTerrainContact(terrain.geometry);
 let attempts=0;
 const scene=createLivingScene(new T.Scene(),world,{loadAsync:async()=>{if(++attempts===1)throw Error("test offline");return model(packed)}},ground,new T.Texture(),async()=>{},{loadAsync:async()=>new T.Texture()});
 const p={normal:DEEP_REEF,position:positionAt(DEEP_REEF,4),velocity:[0,0,0],mode:'dive',lanternOn:false};
 const tick=(time,quiet=false)=>scene.update({world,players:{solo:p}},p,time,0,quiet);
 try{
  tick(1);
  for(let i=0;i<400&&scene.stats()[0].loading;i++)await new Promise(r=>setTimeout(r,10));
  assert.equal(scene.schoolStatus(),'failed');
  scene.retrySchool();scene.retrySchool();
  assert.equal(scene.schoolStatus(),'loading');
  for(let i=0;i<400&&scene.stats()[0].loading;i++)await new Promise(r=>setTimeout(r,10));
  assert.equal(attempts,2);
  assert(scene.stats()[0].loaded);
  const schools=scene.review()[0].batches.filter(b=>b.parts[0].beat);
  assert.deepEqual(schools.map(b=>b.key).sort(),['glassfin','jelly','lanternfish','ray']);
  function capture(){
   return schools.map(b=>{
    const part=b.parts[0],count=part.mesh.count;
    assert(count>0);
    const phases=Array.from({length:count},(_,i)=>part.beat.getX(i));
    for(const q of b.parts){
     assert.equal(q.mesh.count,count);
     assert(q.beat.array.subarray(0,4*count).every(Number.isFinite),b.key+' invalid stroke');
     for(let i=0;i<count;i++)assert.equal(q.beat.getX(i),phases[i]);
    }
    assert(new Set(phases).size>1);
    return phases;
   });
  }
  tick(1);const rest=capture();assert.equal(scene.schoolStatus(),'ready');
  tick(1+1/30);const swim=capture();
  swim.forEach((row,j)=>row.forEach((phase,i)=>assert.notEqual(phase,rest[j][i])));
  tick(3,true);assert.deepEqual(capture(),swim);
  tick(3,true);assert.deepEqual(capture(),swim);
  tick(0);assert.deepEqual(capture(),swim);
  tick(500);
  capture().forEach((row,j)=>row.forEach((phase,i)=>{
   const cycle=Math.PI*8,step=(phase-swim[j][i]+cycle)%cycle;
   assert(step>0&&step<3);
  }));
 }finally{scene.dispose();terrain.geometry.dispose();terrain.material.dispose()}
});

test('The school stays beside the diver, with no framing change beyond the shelter',()=>{
 const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1);
 for(const aspect of [.46,1.62]){
  let prev;
  for(let i=80;i>=-30;i--){
   const eye=new T.Vector3(0,.5,-5),target=new T.Vector3(),anchor=new T.Vector3(0,0,i/10);
   const framed=frameShoal(target,eye,up,forward,anchor,new T.Vector3(),aspect,5,.1);
   if(i>=70||i<=-15)assert(!framed);
   if(i===25){
    assert(framed);
    const cam=new T.PerspectiveCamera(55,aspect,.05,150);
    cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
    const diver=new T.Vector3().project(cam),fish=anchor.project(cam);
    assert(Math.abs(fish.x)<.8&&Math.abs(diver.x)<.8);
    assert(Math.abs(fish.x-diver.x)>.17);
   }
   if(prev)assert(eye.distanceTo(prev)<.31,'continuous boom');
   prev=eye;
  }
  for(const [x,y,d,p] of [[3,0,5,.1],[0,3,5,.1],[0,0,16,.1],[0,0,5,.72]]){
   const eye=new T.Vector3(0,.5,-5),target=new T.Vector3();
   assert(!frameShoal(target,eye,up,forward,new T.Vector3(x,y,3),new T.Vector3(),aspect,d,p));
   assert.equal(target.lengthSq(),0);assert.deepEqual(eye.toArray(),[0,.5,-5]);
  }
 }
});

test('Distant coral shelves and moving kelp survive the mesh transport',async()=>{
 const data=gunzipSync(await fs.readFile(new URL('../assets/stream/'+LEE+'.task',import.meta.url)));
 assert(data.length);
 const {scene}=await model(data);
 const reef=scene.getObjectByName('bench');
 assert(reef.geometry.index.count/3<=2600);
 const {color,position}=reef.geometry.attributes;
 for(const side of [-1,1]){
  let shelves=0,blades=0;
  for(let i=0;i<position.count;i++)if(position.getX(i)*side>0){
   const weight=color.getW(i);
   if(weight>.5&&weight<.96)blades++;
   if(weight>.1&&weight<.47)shelves++;
  }
  assert(shelves>=130&&blades>=90,[side,shelves,blades].join(' '));
 }
});
