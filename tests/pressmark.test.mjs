import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {Vector3,Matrix4} from '../vendor/three.module.min.js';
import {tangentBasis,createWorldData} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {traceLine} from '../src/story/chapter-two/coast/visitor-book.mjs';
import {PRESSMARK,TIDELOG} from '../src/story/chapter-two/coast/pressmark-art.mjs';
const data=name=>readFileSync(new URL('../assets/'+name,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
test('Stationary traces cannot fill the page and coverage is independent of direction',()=>{
 const cells=new Uint8Array(32),a={x:627,y:184},b={x:1072,y:184};
 for(let i=0;i<100;i++)traceLine(cells,a,a);
 assert(cells.filter(Boolean).length<=3);
 assert.deepEqual(traceLine(cells,a,b),traceLine(new Uint8Array(32),b,a));
 assert(cells.includes(0));
 for(let y=110;y<750;y+=105)traceLine(cells,{x:642,y},{x:1072,y});
 assert(!cells.includes(0));
});
test('Landing streams, sheet UVs and all eight supports match both render paths',async()=>{
 const packed=data('stream/'+PRESSMARK+'.task'),plate=data('stream/'+TIDELOG+'.webp');
 assert.equal(hash(packed),PRESSMARK);assert.equal(hash(plate),TIDELOG);
 assert(packed.length+plate.length<120000);
 const site=createWorldData(20260909).pois.find(p=>p.id==='salt-ledger');
 const basis=tangentBasis(site.normal),v=a=>new Vector3(...a);
 const frame=new Matrix4().makeBasis(v(basis.right),v(site.normal),v(basis.forward).negate()).setPosition(v(site.position));
 const surface=createTerrainGeometry();surface.computeBoundingSphere();
 const ground=createTerrainContact(surface);
 for(const bytes of [data('pressmark.task'),gunzipSync(packed),data('coast-reef-v1.task')]){
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'');
  const leaves=scene.getObjectByName('landing-leaves'),near=!!leaves;
  if(near){
   const {uv,position}=leaves.geometry.attributes;
   assert.equal(uv.count,297);
   for(let i=0;i<uv.count;i++){
    assert(Math.abs(position.getX(i)-(uv.getX(i)-.5)*.862)<.0001);
    assert(Math.abs(position.getZ(i)-(uv.getY(i)-.5)*.568)<.0001);
   }
   assert.equal(scene.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0),6360);
  }
  for(const [name,x,z] of [[near?'landing-arcade':'pressmark-arcade',1.98,1.53],[near?'landing-desk':'pressmark-counter',.935,.34]]){
   const points=scene.getObjectByName(name).geometry.attributes.position;
   for(const a of [-1,1])for(const b of [-1,1]){
    let n=0;
    for(let i=0;i<points.count;i++){
     const p=new Vector3().fromBufferAttribute(points,i);
     if(p.y>-.25||Math.abs(p.x-a*x)>.25||Math.abs(p.z-b*z)>.25)continue;
     p.applyMatrix4(frame);
     const gap=p.length()-ground.radiusAt(p.normalize().toArray());
     assert(gap<-.01,name+' bottom over terrain '+gap);n++;
    }
    assert(n>=4,name+' footing');
   }
  }
 }
 surface.dispose();
});
