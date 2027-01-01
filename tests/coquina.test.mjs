import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {Vector3,Group,MeshBasicMaterial,Texture} from '../vendor/three.module.min.js';
import {tangentBasis,createWorldData} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
const data=name=>readFileSync(new URL('../assets/'+name,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
import {COQUINA} from '../src/story/chapter-two/coast/coquina-art.mjs';
import {installStations} from '../src/story/chapter-two/coast/coquina.mjs';
import {rig,pose} from '../src/story/chapter-one/tideglass/nacre.mjs';

test('Marine instruments retain the original pivots, signal and range transitions on either asset path',async()=>{
 const packed=data('stream/'+COQUINA+'.task');
 assert.equal(hash(packed),COQUINA);
 const geo=createTerrainGeometry();geo.computeBoundingSphere();
 const ground=createTerrainContact(geo),world=createWorldData();
 const read=async bytes=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
 const coast=await read(data('coast-reef-v1.task'));
 const v=a=>new Vector3(...a),p=new Vector3(),texture=new MeshBasicMaterial();
 for(const bytes of [data('coquina.task'),gunzipSync(packed)]){
  const scene=await read(bytes),stations=new Map();
  for(const id of ['reef-vane-a','reef-vane-b','reef-vane-c','reef-well']){
   const q=world.pois.find(o=>o.id===id),b=tangentBasis(q.normal),root=new Group();
   root.matrix.makeBasis(v(b.right),v(q.normal),v(b.forward).negate()).setPosition(v(q.position));
   root.matrixAutoUpdate=false;root.add(coast.getObjectByName('coast-'+q.model).clone(true));
   stations.set(id,rig(root,id,texture));
  }
  const c={vanes:[1,2,0],bypass:true,baffle:1,response:false};
  const previous=new Map();
  for(const r of stations.values()){
   pose(r,c,null);
   previous.set(r,(r.flow||r.lights).geometry);
  }
  const atlas=new Texture(),kit=installStations(scene,stations,atlas);
  for(const r of stations.values()){
   const find=s=>r.root.getObjectByName('coquina-'+s);
   const near=find(r.well?'cup':'shell'),far=find(r.well?'distant':r.x?'side':'small');
   const body=find(r.well?'well':['arch','garden','ravine'][r.site.charCodeAt(r.site.length-1)-97]);
   const a=body.geometry.attributes.position,contacts=new Set();
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).add(body.position);
    const side=Math.sign(p.x)+','+Math.sign(p.z);
    p.applyMatrix4(r.root.matrix);
    if(p.length()-ground.radiusAt(p.normalize().toArray())<-.03)contacts.add(side);
   }
   assert.equal(contacts.size,4,'buried footings '+r.site+' '+[...contacts]);
   r.instrument.range(3,false);
   pose(r,c,null,-1,-1,0,false);
   assert(near.parent.visible&&!far.visible);
   assert.notEqual((r.lights||r.flow).geometry,previous.get(r));
   if(r.well){
    assert.equal(r.lights.count,4);
    assert(Math.abs(near.position.y-1.08)<.001);
    pose(r,c,{moved:true,k:'record',freeX:.12,freeY:-.22});
    assert(near.position.equals(r.cup.position));
    assert(Math.abs(near.position.x-r.plate.position.x-.12)<.001);
    c.response=true;pose(r,c,null,2,0);
    assert(Math.abs(near.position.y-1.61)<.001);
    assert.equal(r.lights.count,8);
   }else{
    const nozzle=find('spout');
    for(let j=1;j<=30;j++){
     pose(r,c,null,-1,-1,j*32,false);
     assert(near.position.equals(r.rotor.position)&&nozzle.position.equals(r.needle.position));
     assert.equal(nozzle.rotation.z,r.needle.rotation.z);
     assert.equal(near.rotation.z,r.rotor.rotation.z);
     assert(r.flow.visible&&r.flow.count>0&&r.flow.count<=68);
    }
    const phase=r.phase;
    assert(phase>0);
    pose(r,c,null,-1,-1,1100,true);
    assert.equal(r.phase,phase);
    const still=r.flow.instanceMatrix.array.slice();
    pose(r,c,null,-1,-1,2200,true);
    assert.deepEqual(r.flow.instanceMatrix.array,still);
    pose(r,{...c,bypass:false},null);
    assert(!r.flow.visible);
   }
   r.instrument.range(12,false);assert(!far.visible);
   r.instrument.range(20,false);pose(r,c,null);
   assert(far.visible&&!near.parent.visible&&!(r.flow||r.lights).visible);
   r.instrument.range(12,false);assert(far.visible);
   r.instrument.range(20,true);assert(!far.visible);
  }
  kit.dispose();atlas.dispose();
  for(const r of stations.values()){
   assert(!r.instrument);
   assert.equal((r.lights||r.flow).geometry,previous.get(r));
   assert(r.root.getObjectByName(r.well?'coast-well':'coast-vane').visible);
  }
 }
 geo.dispose();texture.dispose();
});
