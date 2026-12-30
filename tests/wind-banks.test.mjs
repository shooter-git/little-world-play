import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {BIOMES,createWorldData,positionAt} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';

test('Wind banks and sparse accents stay low on the displayed surface at both densities',()=>{
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),cover=createGroundCover(new T.Scene(),createWorldData(),null,ground);
 const matrix=new T.Matrix4(),point=new T.Vector3(),direction=new T.Vector3();
 const shapes={snow:72,sand:80,scallop:290,sedge:220,oats:136};
 for(const [id,type,extra] of [['northlight','snow','sedge'],['shell','sand','scallop'],['sunstone','sand','oats']]){
  const anchor=new T.Vector3(...positionAt(BIOMES.find(b=>b.id===id).normal,1));
  cover.prepare(anchor);
  for(const density of [1,.4]){
   cover.setDensity(density);
   const main=cover.meshes.get(type),detail=cover.meshes.get(extra);
   assert(main.count>100&&detail.count>2&&detail.count<main.count*.15);
   if(type==='sand')assert.equal(cover.meshes.get(id==='shell'?'oats':'scallop').count,0);
   const sites=new Set();
   let worst=-Infinity,raised=0;
   for(const group of [main,detail]){
    const kind=group.name.slice('Ground '.length),g=group.geometry,p=g.attributes.position;
    assert.equal(g.index.count,shapes[kind]*3);
    assert(!group.material.transparent&&group.material.depthWrite);
    assert.equal(g.attributes.gust.array.some(x=>x>0),kind==='sedge'||kind==='oats');
    assert(g.attributes.normal.array.every(Number.isFinite));
    for(let i=0;i<group.count;i++){
     group.getMatrixAt(i,matrix);
     const key=matrix.elements.join(',');
     if(group===main)sites.add(key);else assert(sites.has(key));
     let low=Infinity,high=-Infinity;
     for(let j=0;j<p.count;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(matrix);
      const gap=point.length()-ground.radiusAt(direction.copy(point).normalize().toArray());
      low=Math.min(low,gap);high=Math.max(high,gap);
     }
     worst=Math.max(low,worst);
     if(group===main&&high>.025)raised++;
    }
   }
   console.log({id,density,worst,raised,count:main.count,accent:detail.count,triangles:cover.stats().triangles});
   assert(worst<0&&raised>main.count*.9);
   assert(cover.stats().triangles<(density===1?90000:42000));
  }
 }
 assert.equal(ground.stats().misses,0);
});
