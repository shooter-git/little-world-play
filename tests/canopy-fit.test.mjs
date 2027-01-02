import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {SUNLEAF} from '../src/art/sunleaf-art.mjs';

test('The far oak keeps the eleven branch pads, their painted corners and the bend of each fork',async()=>{
 const bytes=await readFile(new URL('../assets/stream/'+SUNLEAF.kit+'.task',import.meta.url));
 await MeshoptDecoder.ready;
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(gunzipSync(bytes)).buffer,'');
 const geometry=key=>scene.getObjectByName(key).geometry;
 const near=geometry('tree-leaf-sprays'),far=geometry('tree-lod-leaf-sprays');
 assert.equal(near.index.count/3,396);
 assert.equal(far.index.count/3,78);
 const key=(g,i)=>['position','normal','color','uv','_growth'].flatMap(name=>{
  const a=g.attributes[name];
  return Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k));
 }).join('/');
 const corners=new Set(Array.from(near.index.array,i=>key(near,i)));
 const pads=new Set();
 for(const i of new Set(far.index.array)){
  const a=far.attributes;
  assert(corners.has(key(far,i)),'A distant spray lost its anchor or its paint at '+i);
  pads.add(Math.round(a._growth.getW(i)*255));
  assert(a.uv.getX(i)>.5&&a.uv.getY(i)>.5);
 }
 assert.equal(pads.size,11);
});
