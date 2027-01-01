import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
const read=k=>readFileSync(new URL('../assets/'+k,import.meta.url));
const parse=b=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(b).buffer,'');
const v=a=>new T.Vector3(...a);
async function geometryOnly(bytes){const jl=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+jl)),binary=bytes.subarray(20+jl+8);for(const m of g.materials||[])delete m.pbrMetallicRoughness?.baseColorTexture;delete g.images;delete g.textures;let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const h=Buffer.alloc(20);h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+binary.length,8);h.writeUInt32LE(json.length,12);h.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);const b=Buffer.concat([h,json,bh,binary]);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
import {STARLING} from '../src/story/chapter-three/flight/starling-art.mjs';
import {makeStake,updateStake,retireStake,finishStakes} from '../src/story/chapter-three/flight/starling.mjs';
import {BODIES,environment} from '../src/story/chapter-three/flight/departure-flight.mjs';
import {excursionGround} from '../src/world/terrain/terrain-contact.mjs';
const terrain=(await geometryOnly(read('aster-terrain.task'))).scene;
terrain.updateMatrixWorld(true);
let mesh;terrain.traverse(o=>{if(o.isMesh)mesh=o;});
const ground=excursionGround(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),BODIES.find(b=>b.id==='aster'));
const point=(x,z)=>{
 const e=environment([1600+x,140,z]);
 return e.up.map((u,i)=>e.body.centre[i]+u*(e.body.radius+e.floor));
};
const zip=read('stream/'+STARLING+'.task');
assert.equal(createHash('sha256').update(zip).digest('hex').slice(0,16),STARLING);
assert.ok(zip.length<10240);
for(const [label,bytes]of [['original',read('route-marker.task')],['stream',gunzipSync(zip)]]){
 const model=finishStakes((await parse(bytes)).scene);
 test(label+' marker • seated feet on the rendered terrain and radial mast',()=>{
  const m=makeStake(model),eye=new T.Vector3(),avatars=new Map();
  let triangles=0;
  model.traverse(o=>{if(o.isMesh)triangles+=o.geometry.index.count/3});
  assert.ok(triangles<=897);
  let worst=-Infinity,samples=0;
  for(let x=-20;x<=20;x+=4)for(let z=0;z<=36;z+=4){
   const p=Object.freeze(point(x,z));
   updateStake(m,p,ground,eye.fromArray(p),1,true,avatars);
   const up=v(p).sub(ground.centre).normalize();
   assert.ok(new T.Vector3(0,1,0).applyQuaternion(m.quaternion).dot(up)>.99999);
   const {source,deformed}=m.stake;
   const tips=new Set();
   for(let i=0;i<source.count;i++){
    if(source.getY(i)>-.005||Math.hypot(source.getX(i),source.getZ(i))<.17)continue;
    const t=new T.Vector3().fromBufferAttribute(deformed.attributes.position,i);
    tips.add(Math.round(Math.atan2(t.x,t.z)*3/(2*Math.PI)));
    t.applyQuaternion(m.quaternion).add(m.position);
    const dir=t.clone().sub(ground.centre).normalize();
    const floor=v(ground.sample(dir.toArray()).position);
    worst=Math.max(worst,t.sub(floor).dot(up));samples++;
   }
   assert.equal(tips.size,3);
  }
  console.log(label,samples,'shoe samples, maximum clearance in mm',worst*1000);
  assert.ok(worst<.001);
 });
 test(label+' marker • occupancy, travel, LOD, party isolation, quiet deployment and retirement',()=>{
  const m=makeStake(model),r=makeStake(model),p=point(0,9),q=point(-10,13),eye=v(p);
  const root=new T.Group();root.position.fromArray(p);
  const avatars=new Map([['another',{root}]]);
  const frame=(dt,quiet=false)=>updateStake(m,p,ground,eye,dt,quiet,avatars);
  const s=m.stake;
  frame(1);assert.equal(s.t,0);assert.ok(!s.pole.visible&&!s.hinge.visible&&!s.hill.visible);
  root.position.fromArray(q);frame(.12);assert.ok(s.pole.visible&&!s.hinge.visible&&s.pole.scale.y<1);
  frame(.18);assert.ok(s.hinge.visible&&s.hinge.rotation.y>0);
  frame(.3);assert.equal(s.hinge.rotation.y,0);
  root.position.fromArray(p);frame(.02);assert.equal(s.t,1);assert.ok(!s.pole.visible);
  root.visible=false;frame(.02);assert.equal(s.t,1);assert.ok(s.pole.visible);
  for(const [d,far]of [[17,true],[14,true],[12,false],[15,false]]){
   eye.copy(m.position);eye.x+=d;frame(.03);
   assert.equal(s.hill.visible,far);assert.equal(s.pole.visible,!far);
  }
  updateStake(r,q,ground,v(q),0,true,avatars);
  assert.equal(r.stake.t,1);assert.notEqual(s.deformed,r.stake.deformed);
  assert.equal(s.source,r.stake.source);
  assert.equal(s.pole.material,r.stake.pole.material);
  updateStake(m,q,ground,v(q),0,false,avatars);assert.equal(s.t,0);
  let done=0;s.deformed.addEventListener('dispose',()=>done++);
  root.add(m);retireStake(m);assert.equal(done,1);assert.equal(m.parent,null);
 });
}
