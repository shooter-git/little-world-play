import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {Vector3,Group,MeshBasicMaterial} from '../vendor/three.module.min.js';
import {tangentBasis,createWorldData} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
const data=name=>readFileSync(new URL('../assets/'+name,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
import {BROOK} from '../src/story/chapter-two/coast/brook-art.mjs';
import {mountBrook} from '../src/story/chapter-two/coast/brook.mjs';
import {rig,pose} from '../src/story/chapter-one/tideglass/nacre.mjs';

test('Reef fittings seat in the bed, clear the hoist and follow the live current on either asset path',async()=>{
 const packed=data('stream/'+BROOK+'.task');
 assert.equal(hash(packed),BROOK);
 const geo=createTerrainGeometry();geo.computeBoundingSphere();
 const ground=createTerrainContact(geo),world=createWorldData();
 const read=async bytes=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
 const coast=await read(data('coast-reef-v1.task'));
 const v=a=>new Vector3(...a),p=new Vector3(),texture=new MeshBasicMaterial();
 for(const bytes of [data('brook.task'),gunzipSync(packed)]){
  const scene=await read(bytes),stations=new Map();
  for(const id of ['reef-bypass','reef-baffle','reef-vane-b']){
   const q=world.pois.find(o=>o.id===id),b=tangentBasis(q.normal),root=new Group();
   root.matrix.makeBasis(v(b.right),v(q.normal),v(b.forward).negate()).setPosition(v(q.position));
   root.matrixAutoUpdate=false;root.add(coast.getObjectByName('coast-'+q.model).clone(true));
   stations.set(id,rig(root,id,texture));
  }
  const kit=mountBrook(scene,stations);
  const c={vanes:[0,1,0],bypass:false,baffle:0};
  for(const r of stations.values()){
   const silk=r.root.getObjectByName('Nori’s current ribbon');
   const pos=new Vector3().setFromMatrixPosition(r.root.matrix);
   const right=new Vector3().setFromMatrixColumn(r.root.matrix,0);
   const direction=()=>v(kit.bearing(pos,c)).dot(right);
   r.current.range(1,true,true);pose(r,c,null,0,0,200,true);
   assert.equal(silk.visible,!!r.gate);
   if(r.gate){
    assert(direction()<-.8);
    const ledge=r.root.getObjectByName(r.bypass?'brook-lip':'brook-sill');
    const a=ledge.geometry.attributes.position,corners=new Set();
    for(let i=0;i<a.count;i++){
     p.fromBufferAttribute(a,i).add(ledge.position);
     assert(p.y<=.451||Math.hypot(p.x-1.014,p.z-.15)>=.207,'counterweight path');
     if(p.y>-.38)continue;
     const side=Math.sign(p.x)+','+Math.sign(p.z);
     p.applyMatrix4(r.root.matrix);
     const gap=p.length()-ground.radiusAt(p.normalize().toArray());
     assert(gap<-.01,'unseated '+r.site+' '+gap);corners.add(side);
    }
    assert(corners.size>=4,'footing coverage '+r.site+' '+[...corners]);
    const center=()=>{silk.geometry.computeBoundingBox();return silk.geometry.boundingBox.getCenter(p).x};
    const closed=center();
    for(let j=0;j<=50;j++){
     pose(r,c,{f:j/50},0,0,240+j*33,false);
     assert(Math.abs(r.weight.position.y+r.slide.position.y-2*r.plate.position.y)<1e-5);
     assert(Math.abs(r.weight.position.y+r.line.scale.y-r.plate.position.y-.932)<1e-5);
    }
    assert(center()>closed+.28);
    if(r.bypass)c.bypass=true;else c.baffle=1;assert(direction()>.35);
    if(r.bypass)c.bypass=false;else c.baffle=0;
   }else{
    assert.equal(kit.bearing(pos,c),null);c.bypass=true;assert(direction()<-.8);
   }
   pose(r,c,null,0,0,1000,true);assert(silk.visible);
   const points=silk.geometry.attributes.position.array.slice();
   assert(points.every(Number.isFinite));pose(r,c,null,0,0,2400,true);
   assert.deepEqual(silk.geometry.attributes.position.array,points);
   r.current.range(1,true,false);pose(r,c,null,0,0,2400,true);assert(!silk.visible);
   r.current.range(19,false,true);pose(r,c,null,0,0,2400,true);assert(!silk.parent.visible);
   if(r.gate)assert(!r.weight.getObjectByName('brook-brass').visible);
  }
  assert.equal(kit.bearing(new Vector3(),c),null);
  kit.dispose();
  for(const r of stations.values()){
   assert(!r.current);assert(!r.root.getObjectByName('Nori’s current ribbon'));
   if(r.gate)assert(r.root.getObjectByName(r.bypass?'coast-bypass-coast-stone':'baffle-base').visible);
  }
 }
 geo.dispose();texture.dispose();
});
