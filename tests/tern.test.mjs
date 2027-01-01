import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {ART_TRANSIT} from '../src/rendering/art-transit.mjs';
import {transposeGLB} from '../src/rendering/vertex-transport.mjs';
import {TERN} from '../src/story/chapter-two/heights/tern-art.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {createHeightsScene} from '../src/story/chapter-two/heights/heights-render.mjs';

const asset=f=>readFile(new URL('../assets/'+f,import.meta.url));
const digest=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
const key='heights-mountain-v1.task';
test('The two markers have seated foundations, an open V and attached silk on both delivery paths',async()=>{
 const paint=await asset('stream/'+TERN+'.webp');
 assert.equal(digest(paint),TERN);assert(paint.length<100000);
 const packed=await asset('stream/'+ART_TRANSIT[key]+'.task');
 assert.equal(digest(packed),ART_TRANSIT[key]);
 const unpacked=Buffer.from(transposeGLB(gunzipSync(packed),true)),raw=await asset(key);
 assert(raw.equals(unpacked));
 const world=createWorldData(),terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),start=world.pois.find(q=>q.id==='ridge-survey');
 for(const bytes of [raw,unpacked]){
  const scene=new T.Scene(),loader={loadAsync:async()=>new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')};
  const layer=createHeightsScene(scene,world,loader,new T.Texture());
  const step=quiet=>layer.update({heights:{}},start,3,0,quiet,!layer.stats().loaded);
  step(false);
  for(let i=0;i<200&&!layer.stats().loaded;i++)await new Promise(r=>setTimeout(r,5));
  assert(layer.stats().loaded,layer.stats().error);step(false);scene.updateMatrixWorld(true);
  const mark=k=>layer.group.getObjectByName(k);
  const fork=mark('heights-beacon-heights-stone'),crest=mark('ridge-crest'),seal=mark('coast-mark');
  assert.equal(fork.material,crest.material);assert.equal(fork.material,seal.material);
  const v=new T.Vector3();
  for(const obj of [fork,crest]){
   const pos=obj.geometry.attributes.position;
   let lowest=Infinity,points=0,exposed=0;
   for(let i=0;i<pos.count;i++)lowest=Math.min(pos.getY(i),lowest);
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    if(v.y>lowest+.001&&v.y<.26)continue;
    const bottom=v.y<lowest+.001;
    v.applyMatrix4(obj.matrixWorld);
    const radius=v.length(),lift=radius-ground.radiusAt(v.normalize().toArray());
    if(bottom){
     assert(lift<-.04,obj.name+' daylight at '+i+' by '+lift);
     points++;
    }else if(lift>.15)exposed++;
   }
   assert(points>=9&&exposed>45);
  }
  function hits(o,x,y){
   const origin=new T.Vector3(x,y,2).applyMatrix4(o.matrixWorld);
   return new T.Raycaster(origin,new T.Vector3(0,0,-1).transformDirection(o.matrixWorld)).intersectObject(o,false);
  }
  assert.equal(hits(fork,0,2.11).length,0);
  for(const sign of [-1,1])assert(hits(fork,sign*.66,2.59).length);
  assert(hits(crest,0,2.13).length&&hits(seal,0,0).length);
  const {position,uv}=fork.geometry.attributes;
  const ties=[0,0];
  for(let i=0;i<position.count;i++){
   if(uv.getX(i)<.334||uv.getX(i)>.666||Math.abs(uv.getY(i)-.509)>.0001)continue;
   v.fromBufferAttribute(position,i);
   assert(Math.abs(v.x)<1.56&&Math.hypot(v.y-2.693,v.z)<.039);
   ties[Number(v.x>0)]++;
  }
  assert.deepEqual(ties,[5,5]);
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  fork.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.pennant.value,3);step(true);assert.equal(shader.uniforms.pennant.value,0);
  let disposed=0;fork.material.addEventListener('dispose',()=>disposed++);
  layer.dispose();assert.equal(disposed,1);
 }
 assert.equal(ground.stats().misses,0);terrain.dispose();
});
