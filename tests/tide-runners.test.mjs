import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createWorldData,tangentBasis} from '../src/world/world-data.mjs';
import {bend,width,pierYaw} from '../src/story/chapter-one/shell/pier-layout.mjs';
import {meadowContacts} from '../src/story/chapter-one/clover/meadow.mjs';
import {mountShore} from '../src/story/chapter-one/shell/skitter.mjs';
import {SKITTER} from '../src/story/chapter-one/shell/skitter-art.mjs';
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const world=createWorldData(),geo=createTerrainGeometry();
geo.computeBoundingSphere();
const ground=createTerrainContact(geo),site=world.pois.find(p=>p.id==='shell-npc');
const y=new T.Vector3(...site.normal),z=new T.Vector3(...tangentBasis(site.normal).forward);
const frame=new T.Matrix4().makeBasis(y.clone().cross(z),y,z).setPosition(...site.position).multiply(new T.Matrix4().makeRotationY(pierYaw));
const packed=await bytes('stream/'+SKITTER+'.task'),raw=gunzipSync(packed);
test('Shore models preserve every movement tag through compression',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),SKITTER);
 assert(packed.length<105000);
 const art=await decode(raw),fallback=await decode(await bytes('skitter.task'));
 assert.deepEqual(art.children.map(m=>m.name),['runner','haven','runner-far','haven-far']);
 for(const mesh of art.children){
  const a=mesh.geometry,b=fallback.getObjectByName(mesh.name).geometry;
  assert.deepEqual(a.index.array,b.index.array);
  for(const k of ['position','normal','color','uv'])assert.deepEqual(a.attributes[k].array,b.attributes[k].array);
  const parts=new Set(),{uv}=a.attributes;
  for(let i=0;i<uv.count;i++)parts.add(Math.round(16*uv.getX(i)));
  assert.equal(parts.size,mesh.name.startsWith('runner')?12:2);
  assert(a.index.count/3<(mesh.name.endsWith('-far')?1400:7500));
 }
});
async function setup(){
 const scene=new T.Scene(),contacts=meadowContacts(),art=await decode(raw);
 const garden=mountShore(art,frame,scene,ground,contacts);
 return {...garden,scene,...contacts.uniforms};
}
test('Sand roots follow the real planet and the deck stays clear',async()=>{
 const {beds,group,dispose}=await setup();
 const point=new T.Vector3(),back=frame.clone().invert();
 for(const bed of beds){
  for(const key of ['haven','haven-far']){
   const {position}=group.getObjectByName(key).geometry.attributes;
   let bottom=1;
   for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).applyMatrix4(bed.frame);
    bottom=Math.min(bottom,point.length()-ground.radiusAt(point.clone().normalize().toArray()));
    point.applyMatrix4(back);
    assert(Math.abs(point.x-bend(point.z))>width(point.z)+.09,'Keep the planks clear');
   }
   assert(bottom<-.012&&bottom>-.29);
  }
  for(const p of world.pois.filter(p=>p.region==='shell'))assert(bed.center.distanceTo(point.fromArray(p.position))>3.1,p.id);
 }
 assert.equal(beds.length,9);dispose();
});
test('A fourth approaching player startles just the nearest animal, then it peeks out again',async()=>{
 const {update,group,beds,coverFeet,coverCount,scene,dispose}=await setup();
 let t=0;
 const here=beds[0],foot=coverFeet.value[3],away=beds[6],viewer=here.center.clone();
 coverCount.value=4;
 const step=(n,quiet=false)=>{for(let i=0;i<n;i++)update(viewer,1/60,t+=1/60,false,quiet,true);};
 foot.set(0,0,5).applyMatrix4(here.frame);step(10);
 assert.equal(here.hide,0);
 foot.set(0,0,2.25).applyMatrix4(here.frame);step(30);
 assert.equal(here.hide,1);assert(beds.slice(1).every(b=>!b.hide));
 const near=group.getObjectByName('runner');
 assert.equal(near.geometry.attributes.posture.getX(0),1);
 step(160);assert.equal(here.hide,0);
 foot.set(0,0,.66).applyMatrix4(here.frame);step(180);assert.equal(here.hide,1);
 step(1,true);
 const before=near.instanceMatrix.array.slice(),pose=near.geometry.attributes.posture.array.slice();
 step(35,true);
 assert.deepEqual(near.instanceMatrix.array,before);assert.deepEqual(near.geometry.attributes.posture.array,pose);
 assert.equal(here.hide,0);
 const shade=group.getObjectByName('Shade beneath the wrack').material;
 update(viewer,.016,t,false,true,true,0);assert(!shade.visible);
 update(viewer,.016,t,false,true,true,.5);assert(shade.visible);assert.equal(shade.opacity,.37);
 viewer.copy(away.center);step(5);assert(away.close);
 update(viewer,.016,t,true,false,false);assert(!group.visible);
 viewer.negate();step(1);assert(!group.visible);
 let cleared=0;
 for(const o of group.children)for(const x of [o,o.geometry])x.addEventListener('dispose',()=>cleared++);
 dispose();assert.equal(cleared,10);assert.equal(scene.children.length,0);
});
