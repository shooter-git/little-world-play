import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {BIOMES,createWorldData,positionAt,offsetNormal} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {shore} from '../src/world/terrain/thrift-stones.mjs';
import {paintCoast} from '../src/world/terrain/thrift.mjs';
import {THRIFT} from '../src/world/terrain/thrift-art.mjs';

test('The two coastal charts share one delayed painting, outside the launch path',()=>{
 const data={};
 for(let i=0;i<2;i++){
  const shader={uniforms:{},fragmentShader:'#include <color_fragment>'};
  paintCoast(shader,data);
  assert.equal(shader.uniforms.coastPaint,data.coastPaint);
  assert.equal(shader.uniforms.coastReady,data.coastReady);
  assert.equal(data.coastReady.value,0);
  for(const [id,name] of [['shell','shellFrame'],['tideglass','headlandFrame']]){
   for(const region of BIOMES){
    const v=new T.Vector3(...region.normal).applyMatrix3(shader.uniforms[name].value);
    if(region.id===id)assert(v.distanceTo(new T.Vector3(0,0,1))<1e-7);
    else assert(v.z<.91);
   }
  }
 }
 const bytes=readFileSync(new URL('../assets/stream/'+THRIFT+'.webp',import.meta.url));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),THRIFT);
 assert(bytes.length<70000);
});

test('Shell hinges, dune tips and stems reach the rendered mesh and retain a common head weight',()=>{
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),cover=createGroundCover(new T.Scene(),createWorldData(),null,ground);
 const at=(id,x,z)=>new T.Vector3(...positionAt(offsetNormal(BIOMES.find(b=>b.id===id).normal,x,z),.88));
 cover.prepare(at('shell',0,0));
 const initial=cover.meshes.get('sand').count;
 cover.plantStrand(shore);
 assert(initial>cover.meshes.get('cockles').count&&cover.meshes.get('cockles').count>0);
 // Loading while standing on the beach must give the same placements
 // as walking onto it after the coastal artwork has already streamed.
 const shells=cover.meshes.get('cockles');
 const arrived=shells.instanceMatrix.array.slice(0,16*shells.count);
 cover.prepare(at('shell',0,0));
 const rebuilt=shells.instanceMatrix.array.subarray(0,16*shells.count);
 let offset=0;
 for(let i=0;i<arrived.length;i++)offset=Math.max(offset,Math.abs(arrived[i]-rebuilt[i]));
 assert.equal(offset,0,'late load moved a shell by '+offset+' m on refresh');
 const count=cover.group.children.length;
 cover.plantStrand(shore);
 assert.equal(cover.group.children.length,count);
 const m=new T.Matrix4(),point=new T.Vector3(),q=new T.Vector3();
 for(const density of [1,.4]){
  cover.setDensity(density);
  for(const [id,x,z] of [['shell',0,0],['shell',32,20],['tideglass',0,0],['tideglass',-29,-40]]){
   cover.prepare(at(id,x,z));
   const plant=id==='tideglass',mesh=cover.meshes.get(plant?'thrift':'cockles');
   assert.equal(cover.meshes.get(plant?'cockles':'thrift').count,0);
   assert.equal(cover.meshes.get('sand').count,0);
   assert(mesh.count>8);
   const g=mesh.geometry,p=g.attributes.position,wind=g.attributes.gust;
   assert.equal(g.index.count,3*(plant?140:144));
   assert(g.attributes.normal.array.every(Number.isFinite));
   if(plant){
    for(const start of [0,35])for(let i=start+6;i<start+35;i++)assert.equal(wind.getX(i),1);
   }else assert(wind.array.every(f=>!f));
   let worst=-Infinity,above=0;
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    let top=-Infinity;
    for(const [a,b] of plant?[[0,9],[35,44]]:[[0,25],[25,94]]){
     let base=Infinity;
     for(let j=a;j<b;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(m);
      const gap=point.length()-ground.radiusAt(q.copy(point).normalize().toArray());
      base=Math.min(base,gap);top=Math.max(top,gap);
     }
     worst=Math.max(base,worst);
    }
    if(top>.009)above++;
   }
   console.log(id,density,x,z,mesh.count,above,worst.toFixed(4));
   assert(worst<0);
   assert(above>mesh.count*.85);
  }
 }
 // Both the near sprigs and their grass anchors stay off the bare rock.
 cover.setDensity(1);
 cover.prepare(at('tideglass',-34,-42));
 for(const key of ['reeds','grass','thrift']){
  const batch=cover.meshes.get(key);
  assert(batch.count>0);
  for(let j=0;j<batch.count;j++){
   batch.getMatrixAt(j,m);
   point.setFromMatrixColumn(m,1).normalize();
   q.setFromMatrixPosition(m).normalize();
   assert(point.dot(q)>.8299,key+' on steep rock');
  }
 }
 cover.prepare(at('sunstone',0,0));
 assert.equal(cover.meshes.get('thrift').count+cover.meshes.get('cockles').count,0);
 assert(cover.meshes.get('sand').count>0);
 assert.equal(ground.stats().misses,0);
});
