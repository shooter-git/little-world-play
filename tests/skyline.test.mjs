import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {avenRanges,finishes} from '../src/world/terrain/horizons.mjs';

async function read(name){
 const raw=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer,'')).scene;
}

test('Skyline rock profiles replace the old caps and leave a real opening in the chalk',async()=>{
 const kit=finishes(await read('horizons'));
 for(const old of ['palmFronds','palmSoft','heartwood','sandspire','sandspireSoft','outfitter','driveTrim','fairing']){
  assert.equal(kit.getObjectByName(old),undefined,old);
 }
 for(const name of ['mesa','chalk','caldera','rime']){
  const part=kit.getObjectByName(name),g=part.geometry;
  assert(g.index.count/3<=3300);
  const {position,color,normal}=g.attributes;
  for(const attr of [position,color,normal]){
   assert.equal(attr.count,position.count);
   assert(attr.array.every(Number.isFinite));
  }
  g.computeBoundingBox();
  const b=g.boundingBox;
  assert(b.min.y<-.4&&b.max.y>.95&&b.max.y<1.13,name);
  if(name==='chalk'){
   const cast=(x,y)=>new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1)).intersectObject(part).length;
   assert.equal(cast(-.048,.45),0);
   assert(cast(-.048,.86)>0&&cast(-.68,.45)>0&&cast(.51,.45)>0);
  }
 }
});

import {placements} from '../src/world/terrain/bedrock-data.mjs';
import {stoneFloor} from '../src/world/terrain/bedrock.mjs';
test('Fixed skyline matches the walkable triangles from offshore to directly overhead',async()=>{
 const scene=new T.Scene(),kit=finishes(await read('horizons'));
 const zones=avenRanges(scene,kit,new T.Vector3(),null);
 const banks=zones.map(z=>z.meshes[0]);
 scene.updateMatrixWorld(true);
 const ray=new T.Raycaster(),m=new T.Matrix4(),n=new T.Vector3();
 let total=0,contacts=0;
 for(const mesh of banks)mesh.material.side=T.DoubleSide;
 for(const z of zones){
  const bank=z.meshes[0],poses=placements[z.root.name.split(' ')[0]];
  const positions=bank.geometry.attributes.position;
  assert.equal(bank.count,poses.length);
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  bank.material.onBeforeCompile(shader);
  assert.doesNotMatch(shader.vertexShader,/nearFactor|transformed\.[xyz]+\s*\*=/);
  for(let i=0;i<poses.length;i++){
   total++;
   bank.getMatrixAt(i,m);assert.deepEqual(m.toArray(),poses[i][1]);
   for(let j=0;j<positions.count;j+=17){
    n.fromBufferAttribute(positions,j).applyMatrix4(m).normalize();
    assert(Number.isFinite(n.x));
   }
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    n.set(a*.28+.012,0,b*.192-.014).applyMatrix4(m).normalize();
    ray.set(n.clone().multiplyScalar(R+110),n.clone().negate());
    const hit=ray.intersectObjects(banks,false)[0],floor=stoneFloor(n.toArray());
    if(!hit){assert.equal(floor,-Infinity);continue;}
    contacts++;
    assert(Math.abs(hit.point.length()-R-floor)<.01,z.root.name+' '+i+' '+(hit.point.length()-R)+' vs '+floor);
   }
  }
 }
 for(const z of zones){
  const bank=z.meshes[0];
  for(const [,matrix] of placements[z.root.name.split(' ')[0]]){
   n.setFromMatrixPosition(m.fromArray(matrix));
   for(const submerged of [true,false]){
    z.selectVista(n,submerged);assert(bank.visible);
    assert(Array.from({length:bank.count},(_,i)=>{bank.getMatrixAt(i,m);return m.elements.every((x,j)=>x===matrix[j]);}).some(Boolean));
    const version=bank.instanceMatrix.version;z.selectVista(n,submerged);
    assert.equal(bank.instanceMatrix.version,version);
   }
   z.selectVista(n.clone().negate());assert(!bank.visible);
  }
 }
 assert.equal(total,27);assert(contacts>500);
});
