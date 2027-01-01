import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {WISP} from '../src/story/chapter-three/flight/wisp-art.mjs';
import {fitJets,fireJets,retireJets} from '../src/story/chapter-three/flight/wisp.mjs';
import {command,newFlightSession,join,step,snapshot,restore,environment,BODIES} from '../src/story/chapter-three/flight/departure-flight.mjs';

for(const b of BODIES)test('Independent brake feedback and cutoff on '+b.name,()=>{
 const session=newFlightSession(),p=join(session,'A'),other=join(session,'B');
 const xyz=h=>[b.centre[0],b.radius+h,0];
 const floor=environment(xyz(2)).floor;
 Object.assign(p,{position:xyz(floor+5),parkedPosition:xyz(floor+2),checkpoint:{world:b.id,position:xyz(floor+2)},world:b.id,mode:'excursion',packFolded:false,qualifiedPack:true,qualifiedAir:true,velocity:[0,-3,0]});
 other.checkpoint=structuredClone(p.checkpoint);other.position=p.parkedPosition.slice();other.world=b.id;
 const saved=snapshot(session);
 assert.equal(restore(saved).players.A.jetBrake,undefined);
 step(session,'A',{brake:true});
 assert.equal(p.jetBrake,true);assert.equal(p.pack,100);assert.equal(p.thrust,0);
 assert.equal(other.jetBrake,undefined);
 assert.equal(restore(snapshot(session)).players.A.jetBrake,true);
 saved.players.A.jetBrake='false';assert.throws(()=>restore(saved));
 step(session,'A',{throttle:.4});
 assert.equal(p.jetBrake,false);assert.equal(p.thrust,.4);
 command(session,'A','fold-pack');
 assert.equal(p.thrust,0);
 step(session,'A',{throttle:1,brake:true});assert.equal(p.jetBrake,false);assert.equal(p.thrust,0);
 command(session,'A','fold-pack');
 p.position=xyz(floor+.95);p.velocity=[0,0,0];step(session,'A',{brake:true});
 assert.equal(p.jetBrake,false);
});

test('Both outlet frames track moving hardware on both levels of detail',async()=>{
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const file=k=>readFile(new URL('../assets/'+k+'.task',import.meta.url));
 const load=async b=>(await loader.parseAsync(Uint8Array.from(b).buffer,'')).scene;
 const raw=await load(await file('wisp')),kit=await load(gunzipSync(await file('stream/'+WISP)));
 for(const [name,limit] of [['fire',850],['vapor',150]]){
  const a=raw.getObjectByName(name).geometry,b=kit.getObjectByName(name).geometry;
  assert(a.index.count<=limit*3);
  assert.equal(b.index.count,a.index.count);
  for(const k of ['position','color'])assert.deepEqual(a.attributes[k].array,b.attributes[k].array);
 }
 const jet=await load(await file('trailjet')),chest=new T.Group();
 jet.scale.setScalar(.72);jet.position.set(.06,.02,-.465);chest.add(jet);
 chest.rotation.y=.64;
 const a={departureWearables:{jet,compact:{visible:false}}},p={thrust:.8,qualifiedPack:true},ep={body:BODIES[0],clearance:3};
 fitJets(a,kit);
 const mesh=a.jetLight,u=mesh.material.uniforms;
 for(let i=0;i<=48;i++){
  const compact=i%2===1;
  jet.visible=!compact;a.departureWearables.compact.visible=compact;
  a.plumes.forEach((socket,j)=>socket.parent.rotation.y=(j?1:-1)*i/48);
  fireJets(a,kit,p,ep,i/48,false,3);
  chest.updateMatrixWorld(true);
  assert(mesh.visible);
  assert.equal(mesh.geometry,kit.getObjectByName(compact?'vapor':'fire').geometry);
  for(const [j,nozzle]of a.plumes.entries()){
   const expected=nozzle.getWorldPosition(new T.Vector3());
   assert(expected.distanceTo(mesh.localToWorld((j?u.rightBell:u.leftBell).value.clone()))<1e-6);
  }
 }
 fireJets(a,kit,p,ep,2,true,3);
 assert.equal(u.clock.value,0);assert.equal(u.still.value,1);
 for(const data of [{...p,packFolded:true},{...p,qualifiedPack:false},{...p,thrust:0}]){
  fireJets(a,kit,data,ep,3,false,5);assert(!mesh.visible);
 }
 let disposed=false;mesh.material.addEventListener('dispose',()=>disposed=true);
 retireJets(a);assert(disposed);assert.equal(mesh.parent,null);
});

test('A dropped effect stream cannot block flight or leave the old bag on the distant suit',()=>{
 const geometry=new T.BufferGeometry().setIndex([0,1,2,3,4,5,6,7,8]);
 const a={partySuit:{bag:[3,3],low:{geometry}},departureWearables:{jet:new T.Group()}};
 fitJets(a,null);
 assert.deepEqual([...geometry.index.array],[0,1,2,6,7,8]);
 fireJets(a,null,{qualifiedPack:true,thrust:1},{},0,false,3);
 retireJets(a);
});
