import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {LUFF} from '../src/story/chapter-two/heights/luff-art.mjs';
import {loadRigging} from '../src/story/chapter-two/heights/luff.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createWorldData,tangentBasis,normalize,add,scale,dot,sub} from '../src/world/world-data.mjs';
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));

test('Both kits retain the hinge line, catch travel, viewing angles and distance switch',async()=>{
 const packed=await bytes('stream/'+LUFF+'.task');
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),LUFF);
 assert(packed.length<95000);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 for(const stream of [true,false]){
  const data=stream?gunzipSync(packed):await bytes('luff.task');
  const src=await loader.parseAsync(new Uint8Array(data).buffer,'');
  const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  const events=[];
  src.scene.traverse(o=>o.geometry?.addEventListener('dispose',()=>events.push(o.name)));
  const rig=await loadRigging({loadAsync:async()=>src},paint,async()=>{});
  const group=new T.Group(),lens=new T.PerspectiveCamera();
  for(const name of ['screen','bridge']){
   const r=rig.sets[name],screen=name==='screen';
   assert.equal(r.nodes.length,3);group.add(r.root);
   const frame=(d,applied=false,pull=0)=>rig.update(name,d*d,2,true,applied,{releaseSite:'ridge-'+name,releasePull:pull});
   for(const item of r.nodes){
    assert(item.near.index.count>item.far.index.count);
    for(const geometry of [item.near,item.far]){
     assert(geometry.getAttribute('uv')&&geometry.getAttribute('color'));
     assert(Array.from(geometry.getAttribute('position').array).every(Number.isFinite));
    }
   }
   frame(7);
   for(const [W,H] of [[320,568],[390,844],[844,390],[1366,768]]){
    const box={width:W*.83,height:H*.53,left:.07*W,top:.21*H};
    const project=()=>rig.frame(name,lens,box,W,H);
    frame(7);
    const first=project();frame(7,false,.8);const last=project();
    for(const {x,y} of [first,last])assert(x>29&&y>29&&x<box.width-29&&y<box.height-29);
    assert((first.y-last.y)*(screen?1:-1)>20);
    assert.equal(r.phase,0);
    frame(7);assert.equal(project().y,first.y);
   }
   frame(24);assert.equal(r.piece.geometry,r.nodes[1].near);
   frame(27);assert.equal(r.piece.geometry,r.nodes[1].far);
   for(const d of [30,5]){
    frame(d,true);assert.equal(r.phase,1);
    if(!screen){
     const bounds=new T.Box3().setFromObject(r.piece);
     assert(Math.abs(bounds.min.z-2.016)<.002&&Math.abs(bounds.max.z-5.984)<.002);
     assert(bounds.max.y>=.119&&bounds.max.y<.15);
     frame(d,false);r.piece.updateMatrixWorld();
     assert(Math.abs(r.piece.localToWorld(new T.Vector3()).z-2)<1e-6);
    }
   }
   frame(85,false);frame(6,true);assert.equal(r.phase,1);
  }
  rig.dispose();assert.equal(group.children.length,0);assert.equal(events.length,12);paint.dispose();
 }
});

test('Deck carries both boots and shadows in either direction while the ground underneath stays separate',()=>{
 const geo=createTerrainGeometry();geo.computeBoundingSphere();
 const ground=createTerrainContact(geo),site=createWorldData().pois.find(q=>q.id==='ridge-bridge');
 const {right,forward}=tangentBasis(site.normal);
 const height=v=>dot(sub(v,site.position),site.normal);
 const at=(x,z)=>normalize(add(site.position,add(scale(right,x),scale(forward,-z))));
 const middle=at(0,4),radius=Math.hypot(...site.position)+.12;
 const ravine=ground.footing(middle,radius);
 assert(height(ravine.position)<-1);
 ground.setCrossing(site);
 for(const x of [-1.15,0,1.15])for(let j=-27;j<=67;j++){
  const n=at(x,j/10),sample=ground.footing(n,radius);
  assert(Math.abs(height(sample.position)-.12)<1e-6);
  assert(Math.abs(height(scale(n,ground.characterRadius(n,n,radius+1)-1))-.12)<1e-6);
 }
 assert.deepEqual(ground.footing(middle,radius-2),ravine);
 ground.setCrossing(null);
 assert.deepEqual(ground.footing(middle,radius),ravine);
 geo.dispose();
});
