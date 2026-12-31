import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MEADOW} from '../src/story/chapter-one/clover/meadow-art.mjs';

test('The near and distant trees have matching roots and survive the compressed delivery path',async()=>{
 const load=key=>readFile(new URL('../assets/'+key,import.meta.url));
 const decode=async data=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene;
 const kit=await decode(gunzipSync(await load('stream/'+MEADOW.herbs+'.task')));
 const fallback=await decode(await load('herbarium.task'));
 for(const plant of ['maple','spruce'])for(const suffix of ['','-bank']){
  const name='sapling-'+plant+suffix;
  const mesh=kit.getObjectByName(name).geometry;
  const raw=fallback.getObjectByName(name).geometry;
  for(const attr of ['position','normal','color','uv'])assert.deepEqual(mesh.attributes[attr].array,raw.attributes[attr].array);
  assert.deepEqual(mesh.index.array,raw.index.array);
  mesh.computeBoundingBox();
  assert(mesh.boundingBox.min.y<-.15&&mesh.boundingBox.max.y>.94);
  assert(mesh.index.count/3<=(suffix?64:490));
 }
 const sheet=await load('canopy.webp');
 assert(sheet.length<195000&&sheet[20]&16);
});
