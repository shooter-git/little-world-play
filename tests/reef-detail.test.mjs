import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {PELAGIC} from '../src/story/chapter-one/tideglass/pelagic-art.mjs';
import {ART_TRANSIT} from '../src/rendering/art-transit.mjs';
import {transposeGLB} from '../src/rendering/vertex-transport.mjs';
import {glimpseRest} from '../src/controls/camera-controls.mjs';
import {gardenPart} from '../src/story/chapter-one/tideglass/reef-garden.mjs';

const raw='living-deep-reef-v4.task';
const bytes=name=>readFile(new URL('../assets/'+name,import.meta.url));
const stream=async id=>gunzipSync(await bytes('stream/'+id+'.task'));
const decode=b=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(b).buffer,'');
test('The shore-facing sculpture has the same placement and brush weights on all delivery paths',async()=>{
 const fallback=await bytes(raw);
 assert.deepEqual(Buffer.from(transposeGLB(await stream(ART_TRANSIT[raw]),true)),fallback);
 const original=(await decode(fallback)).scene;
 const art=(await decode(await stream(PELAGIC))).scene;
 for(const suffix of ['','-outer']){
  const name='bed-lamp-rest'+suffix;
  const g=art.getObjectByName(name).geometry,other=original.getObjectByName(name).geometry;
  assert.deepEqual(g.index.array,other.index.array);
  for(const attr of ['position','normal','color'])assert.deepEqual(g.attributes[attr].array,other.attributes[attr].array);
  assert.ok(g.index.count/3<=(suffix?1034:3418));
  const {color,position:p}=g.attributes;
  assert.equal(color.itemSize,4);
  let moving=0;
  for(let i=0;i<p.count;i++)if(color.getW(i)<1){
   moving++;
   assert.ok(p.getZ(i)<-.6&&p.getY(i)<.555&&p.getX(i)>0,'only the loose woven end moves');
  }
  assert.ok(moving>=20);
  // Each crease has an upper and lower point on the negative Z face.
  for(const x of [.144,.302,.46]){
   for(const t of [0,1]){
    let hits=0;
    for(let i=0;i<p.count;i++)if(Math.abs(-p.getX(i)-x-.131*t)<.014&&Math.abs(p.getY(i)-.516-.417*t)<.083&&p.getZ(i)<-.28)hits++;
    assert.ok(hits>=5);
   }
  }
 }
 const tide={value:new T.Vector2()},zone={tide,asset:art,surfaces:{textures:new Map()},group:new T.Group(),materials:new Set()};
 const part=gardenPart(zone,'lamp-rest',1);
 assert.equal(part.mesh.material,part.bank.material);
 const shader={...T.ShaderLib.standard,uniforms:{}};
 part.mesh.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.slingTide,tide);
 assert.match(shader.vertexShader,/float warp=1\.-color.a/);
 assert.notEqual(part.mesh.material.customProgramCacheKey(),gardenPart(zone,'rock',1).mesh.material.customProgramCacheKey());
});
test('Shoulder framing eases out on passing and never rotates the steering basis',()=>{
 const v=(...xyz)=>new T.Vector3(...xyz);
 const up=v(0,1,0),forward=v(0,0,-1);
 for(const aspect of [.45,1.55,2.1]){
  let last=v(0,1,5);
  for(let i=1000;i>=-100;i--){
   const target=v(),eye=v(0,1,5),anchor=v(.04,0,-i/100);
   const active=glimpseRest(target,eye,up,forward,anchor,v(),aspect);
   assert.ok(last.distanceTo(eye)<.046);
   if(i<=0||i>=900)assert.ok(!active&&eye.equals(v(0,1,5))&&target.equals(v()));
   if(i===310)assert.ok(active&&eye.x<-2&&target.x<-.6);
   last=eye;
  }
  const eye=v(0,1,5);
  assert.equal(glimpseRest(v(),eye,up,forward,v(2,0,-3),v(),aspect),false);
  assert.ok(eye.equals(v(0,1,5)));
 }
 assert.ok(up.equals(v(0,1,0))&&forward.equals(v(0,0,-1)));
});
