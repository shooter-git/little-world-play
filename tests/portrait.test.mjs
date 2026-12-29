import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {ATELIER} from '../src/rendering/atelier-assets.mjs';
import {TRAILWING} from '../src/art/trailwing-art.mjs';
import {Group,Texture,Vector3} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';

async function load(name,stream=false){
 const data=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 const bytes=stream?gunzipSync(data):data;
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 return (await loader.parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
}

async function cast(stream){
 const kit=new Group();
 installActorArt(kit,await load(stream?'stream/'+TRAILWING['actor-kit']:'actor-kit',stream),new Texture());
 dressCast(kit,await load(stream?'stream/'+ATELIER.wardrobe:'expedition',stream));
 kit.updateMatrixWorld(true);
 return kit;
}

test('Fallback and streamed characters share poses, boot contacts and animation geometry',async()=>{
 const nodes=kit=>{
  const list=[];
  kit.traverse(o=>list.push(o));
  return list;
 };
 const a=nodes(await cast(false)),b=nodes(await cast(true));
 assert.equal(a.length,b.length);
 const head=a.find(o=>o.name==='face-explorer');
 assert(head.geometry.index.count/3<=15500);
 for(const side of ['L','R']){
  const ankle=a.find(o=>o.name==='explorer-ankle-'+side);
  assert(ankle.userData.contactHull.length>2);
 }
 for(const [i,x] of a.entries()){
  const y=b[i];
  assert.equal(x.name,y.name);
  assert(x.matrixWorld.equals(y.matrixWorld),x.name);
  assert.equal(x.visible,y.visible);
  assert.deepEqual(x.userData.contactHull,y.userData.contactHull);
  if(!x.isMesh)continue;
  assert.equal(x.material.name,y.material.name);
  assert.deepEqual(x.geometry.index?.array,y.geometry.index?.array);
  assert.deepEqual(x.morphTargetDictionary,y.morphTargetDictionary);
  for(const [key,attr] of Object.entries(x.geometry.attributes))
   assert.deepEqual(attr.array,y.geometry.attributes[key].array,x.name+' '+key);
  for(const [key,attrs] of Object.entries(x.geometry.morphAttributes))
   for(const [j,attr] of attrs.entries())
    assert.deepEqual(attr.array,y.geometry.morphAttributes[key][j].array,x.name+' '+attr.name);
 }
});

test('Each portrait closes both eyelids on the authored arc',async()=>{
 const kit=await cast(false);
 const guides=kit.children.filter(o=>o.name.startsWith('npc-')&&o.getObjectByName('keeper-pivot'));
 assert.equal(guides.length,7);
 const v=new Vector3();
 for(const model of guides){
  const eyes=model.getObjectByName('blink').clone(),r=eyes.userData.regions;
  const p=eyes.geometry.attributes.position;
  // The sculpt fixes the rim width independently of the blink animation.
  const width=({'npc-fernwood':.035,'npc-clover':.029,'npc-ember':.027})[model.name]??.034;
  for(const side of [-1,1]){
   const sill=r['sill'+side];
   const span=Math.abs(p.getX(sill+16)-p.getX(sill));
   assert(Math.abs(span-2*width)<1e-6,model.name+' rim '+side);
   const mid=r['lash'+side]+17;
   for(let j=0;j<17;j++){
    const k=mid+j,u=(Math.abs(p.getX(k))-.055)/width;
    const y=-.003-.0035*Math.max(0,1-u*u)+.001*u;
    for(const t of [0,.25,.5,.75,1]){
     eyes.morphTargetInfluences[1]=t;
     eyes.getVertexPosition(k,v);
     assert(Math.abs(v.y-((1-t)*p.getY(k)+t*y))<1e-6);
    }
   }
  }
 }
});
