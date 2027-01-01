import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {BIOMES,createWorldData,positionAt,offsetNormal} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {fragments} from '../src/world/terrain/yardang-stones.mjs';
import {sunstonePaint} from '../src/world/terrain/yardang.mjs';
import {YARDANG} from '../src/world/terrain/yardang-art.mjs';

test('Sunstone paint survives shader changes with a guarded regional fade',()=>{
 const data={};
 const code={uniforms:{},fragmentShader:'#include <color_fragment>'};
 sunstonePaint(code,data);
 assert.equal(data.siroccoFade.value,0);
 const n=new T.Vector3(...BIOMES[2].normal).applyMatrix3(code.uniforms.siroccoFrame.value);
 assert(n.distanceTo(new T.Vector3(0,0,1))<1e-7);
 for(const b of BIOMES.filter(b=>b.id!=='sunstone'))
  assert(new T.Vector3(...b.normal).applyMatrix3(code.uniforms.siroccoFrame.value).z<.805);
 const other={uniforms:{},fragmentShader:'#include <color_fragment>'};
 sunstonePaint(other,data);
 assert.equal(other.uniforms.siroccoSheet,code.uniforms.siroccoSheet);
 const file=readFileSync(new URL('../assets/stream/'+YARDANG+'.webp',import.meta.url));
 assert.equal(file.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha256').update(file).digest('hex').slice(0,16),YARDANG);
 assert(file.length<58000);
});

test('Sunstone shards and crests meet the rendered terrain at each density and leave the beach unchanged',()=>{
 const geometry=createTerrainGeometry();geometry.computeBoundingSphere();
 const ground=createTerrainContact(geometry),cover=createGroundCover(new T.Scene(),createWorldData(),null,ground);
 const at=(id,x,z)=>new T.Vector3(...positionAt(offsetNormal(BIOMES.find(b=>b.id===id).normal,x,z),1));
 const beach=()=>[...cover.meshes.get('sand').instanceMatrix.array.slice(0,cover.meshes.get('sand').count*16)];
 cover.prepare(at('shell',0,0));const old=beach();assert(old.length>1000);
 cover.placeShale(fragments);
 const count=cover.group.children.length;
 cover.placeShale(fragments);
 assert.equal(cover.group.children.length,count);
 assert.deepEqual(beach(),old);
 const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Vector3();
 for(const density of [1,.4]){
  cover.setDensity(density);
  for(const [x,z] of [[0,0],[68,-48],[-40,18]]){
   cover.prepare(at('sunstone',x,z));
   assert.equal(cover.meshes.get('sand').count,0);
   for(const [type,n,part] of [['shale',84,18],['ripple',80,30]]){
    const mesh=cover.meshes.get(type),g=mesh.geometry;
    assert.equal(g.index.count,3*n);
    assert(mesh.count>30);
    assert(g.attributes.normal.array.every(Number.isFinite));
    const pos=g.attributes.position;
    let highestBase=-Infinity,exposed=0;
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,m);
     let top=-Infinity;
     for(let k=0;k<pos.count;k+=part){
      let low=Infinity;
      for(let j=k;j<k+part;j++){
       p.fromBufferAttribute(pos,j).applyMatrix4(m);
       const gap=p.length()-ground.radiusAt(q.copy(p).normalize().toArray());
       low=Math.min(low,gap);top=Math.max(top,gap);
      }
      highestBase=Math.max(highestBase,low);
     }
     if(top>.008)exposed++;
    }
    console.log(type,density,x,z,mesh.count,exposed,highestBase.toFixed(4));
    assert(highestBase<0);
    assert(exposed>.9*mesh.count);
   }
  }
 }
 assert.equal(ground.stats().misses,0);
});
