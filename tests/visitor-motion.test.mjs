import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Group,Texture,TextureLoader,Vector3,PerspectiveCamera,DoubleSide,Raycaster} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {kit} from './atelier-kit.mjs';
import {animateGuide,updateGuideDetail} from '../src/characters/actor-art.mjs';
import {createVisits} from '../src/story/window-flight.mjs';
import {MOTH,PANES} from '../src/art/window-art.mjs';
const get=k=>readFile(new URL('../assets/'+k,import.meta.url));
const raw=await get('window.task');
const decode=async bytes=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
test('Aven moth • both mesh paths, mirrored paint and lazy load budget',async()=>{
 const wire=await get('stream/'+MOTH+'.task'),ink=await get('stream/'+PANES+'.webp');
 assert(wire.length+ink.length<70000);
 for(const [key,b] of [[MOTH,wire],[PANES,ink]])assert.equal(createHash('sha256').update(b).digest('hex').slice(0,16),key);
 const a=await decode(raw),b=await decode(gunzipSync(wire));
 for(const m of a.children){
  const twin=b.getObjectByName(m.name);
  assert.deepEqual(twin.userData,m.userData);
  for(const [name,attr] of Object.entries(m.geometry.attributes))assert.deepEqual(attr.array,twin.geometry.attributes[name].array);
  assert.deepEqual(m.geometry.index.array,twin.geometry.index.array);
 }
 const wing=a.getObjectByName('window-wing'),uv=wing.geometry.attributes.uv;
 assert(wing.userData.regions.hind>0);
 for(let i=0;i<uv.count;i++){
  assert(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1);
 }
});
const ids=['fernwood','clover','sunstone','shell','tideglass','ember','northlight'];
async function review(t,id,quiet){
 const root=kit.getObjectByName('npc-'+id).clone(true),scene=new Group(),v=new Vector3(0,1,2);
 const loader={loadAsync:async()=>({scene:await decode(raw)})};
 const w={id:id+'-npc',keeper:true,mode:'watch',time:7,clock:0,beat:-1,shift:.18};
 const eye=new PerspectiveCamera(55,390/844,.15,10000);
 const visits=createVisits([{obj:root,poi:{kind:'npc',id:w.id,region:id}}],scene,loader,new Texture());
 function frame(dt){
  w.time+=dt;w.clock+=dt;
  animateGuide(root,w.time,v,dt,quiet,true);
  visits.update(w,eye,quiet,w.time);
  scene.updateMatrixWorld(true);
 }
 frame(0);await w.loaded;assert(w.ready);
 const g=root.userData.guideRig,elbow=g['elbow-R'],hand=elbow.children.find(c=>c.isMesh);
 const bug=scene.getObjectByName('window-body'),left=bug.parent.children[1],right=bug.parent.children[2];
 assert.equal(left.geometry,right.geometry);
 assert.equal(left.scale.x,-1);
 // Replay a lingering twist from an exchange with a prop.
 elbow.rotation.y=.64;
 const original=hand.material.side;hand.material.side=DoubleSide;
 try{
  for(let j=0;j<45;j++)frame(1/30);
  assert(Math.abs(elbow.rotation.y)<1e-6);
  // Check the lowest part of each pad at the bend and at the tip.
  // A centre ray alone can miss a buried tip on the thumb side.
  function contact(){
   let count=0;
   for(const [tag,i] of Object.entries(bug.userData.regions)){
    if(!tag.startsWith('toe'))continue;
    const foot=new Vector3();
    for(let k=12;k<16;k++)foot.add(bug.getVertexPosition(i+k,new Vector3()).multiplyScalar(.25));
    foot.applyMatrix4(bug.matrixWorld);
    const down=new Vector3(0,-1,0).transformDirection(bug.matrixWorld);
    const ray=new Raycaster(foot.addScaledVector(down,-.01),down,0,.02);
    const hit=ray.intersectObject(hand,false)[0];
    assert(hit&&Math.abs(hit.distance-.01)<.002,tag+' height '+hit?.distance);
    for(const ring of [12,16]){
     let min=Infinity;
     for(let v=i+ring;v<i+ring+4;v++){
      const pt=bug.getVertexPosition(v,new Vector3()).applyMatrix4(bug.matrixWorld);
      ray.ray.origin.copy(pt).addScaledVector(down,-.01);
      const h=ray.intersectObject(hand,false)[0];
      assert(h,tag+' misses hand at '+v);
      min=Math.min(min,h.distance-.01);
     }
     assert(Math.abs(min)<.00025,[tag,'pad',ring,'clearance',min].join(' '));
    }
    count++;
   }
   assert.equal(count,6);
  }
  contact();
  const feel=bug.morphTargetInfluences[2];
  w.beat=0;frame(1/30);contact();
  const shine=left.material.color.r;
  w.beat=-1;frame(1/30);contact();
  assert(shine>left.material.color.r*1.5);
  assert.equal(feel===bug.morphTargetInfluences[2],quiet);
  const perch=bug.parent.position.clone(),wing=right.rotation.z,view=eye.position.clone();
  w.mode='answer';frame(.01);w.mode='watch';w.repeat=true;w.clock=0;frame(.01);
  assert(eye.position.distanceTo(view)<.0001);
  assert(bug.parent.position.distanceTo(perch)<.0001);
  contact();
  w.mode='visit';w.clock=0;frame(0);
  assert(bug.parent.position.distanceTo(perch)<.0001,'hand must stay up through the first takeoff frame');
  assert.equal(bug.morphTargetInfluences[0],0);
  contact();
  let tucked=0;
  for(let i=0;i<60;i++){
   frame(1/30);
   const fold=bug.morphTargetInfluences[0];
   assert(fold>=tucked&&fold<=1);
   tucked=fold;
   if(quiet)assert.equal(right.rotation.z,wing);
   if(i>30&&!quiet){
    const head=g.head.getWorldPosition(new Vector3()).project(eye);
    const body=bug.getWorldPosition(new Vector3()).project(eye);
    assert(body.x>head.x+.3&&body.x<1,id+' hover '+body.x);
   }
  }
  assert.equal(tucked,quiet?0:1);
  if(!quiet){
   for(const [width,height] of [[320,568],[390,844],[844,390],[820,1080],[1280,784],[2100,900]]){
    eye.aspect=width/height;eye.updateProjectionMatrix();
    w.side=width>=980||height<=540;w.shift=height<700?.27:.18;
    w.repeat=false;
    for(const mode of ['watch','visit']){
     w.mode=mode;w.clock=0;
     for(let i=0;i<50;i++){
      frame(1/30);
      if(mode==='watch'&&i<17)continue;
      for(const o of [left,right]){
       for(let k=0;k<o.geometry.attributes.position.count;k++){
        const pt=o.getVertexPosition(k,new Vector3()).applyMatrix4(o.matrixWorld).project(eye);
        assert(pt.z>-1&&pt.z<1&&pt.x>-.99&&pt.x<(w.side?.04:.99)&&pt.y>-.8&&pt.y<.93,
         [id,width,mode,i,pt.x,pt.y,pt.z].join(' '));
       }
      }
     }
    }
   }
  }
  visits.update(null,eye,quiet);assert(!bug.parent.visible);
 }finally{visits.dispose();hand.material.side=original}
}
for(const id of ids)test(id+' • six feet on the palm, replay and departure',async t=>{
 t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
 for(const quiet of [false,true])await review(t,id,quiet);
});

import {createWorldData,tangentBasis} from '../src/world/world-data.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import * as T from '../vendor/three.module.min.js';
const world=createWorldData();
test('Both outsoles meet the local rendered terrain at all seven guide anchors',()=>{
 const geo=createTerrainGeometry();
 geo.computeBoundingSphere();
 const contact=createTerrainContact(geo),v=new T.Vector3(),normal=new T.Vector3();
 const guides=world.pois.filter(o=>o.kind==='npc');
 assert.equal(guides.length,7);
 let count=0,lo=Infinity,hi=-Infinity;
 for(const guide of guides){
  const up=new T.Vector3(...guide.normal);
  const front=new T.Vector3(...tangentBasis(guide.normal).forward);
  const a=kit.getObjectByName('npc-'+guide.region).clone(true);
  a.matrixAutoUpdate=false;
  a.matrix.makeBasis(up.clone().cross(front),up,front).setPosition(new T.Vector3(...guide.position));
  for(const distant of [true,false]){
   updateGuideDetail(a,distant?19:4);
   const model=a.getObjectByName(distant?'lookout':'keeper-pivot');
   const sole=distant?model:a.getObjectByName('costume-'+guide.region);
   const p=sole.geometry.attributes.position;
   assert(model.visible&&sole.visible);
   for(let i=0;i<24;i++){
    model.rotation.y=i*Math.PI/12;
    a.updateMatrixWorld(true);
    const feet=new Set();
    for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j);
     if(v.y>0)continue;
     feet.add(Math.sign(v.x));
     v.applyMatrix4(sole.matrixWorld);
     const depth=contact.radiusAt(normal.copy(v).normalize().toArray())-v.length();
     assert(depth>=0&&depth<.02,[guide.region,distant,i,depth].join(' '));
     lo=Math.min(lo,depth);hi=Math.max(hi,depth);count++;
    }
    assert.equal(feet.size,2);
   }
  }
 }
 assert.equal(contact.stats().misses,0);
 console.log('Sole contacts',count,lo,hi);
 geo.dispose();
});
