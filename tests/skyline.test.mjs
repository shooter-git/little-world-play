import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {makeTerrain,createScatter} from '../src/rendering/render.mjs';
import {createHorizons,finishes} from '../src/world/terrain/horizons.mjs';
import {installNaturalArt} from '../src/art/natural-art.mjs';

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

test('Every skyline footing remains seated through the distance transition',async()=>{
 const world=createWorldData(),scene=new T.Scene(),ground=createTerrainContact(makeTerrain(new T.Texture()).geometry);
 const base=await read('world-kit');
 installNaturalArt(base,await read('natural-kit'),new T.Texture(),new T.Texture());
 createScatter(scene,base,world,ground);
 const h=createHorizons(scene,ground,world,finishes(await read('horizons')),new T.Texture(),new T.Texture());
 const hash=createHash('sha256'),m=new T.Matrix4(),v=new T.Vector3(),up=new T.Vector3();
 let total=0;
 for(const z of h.zones.filter(z=>z.vista)){
  assert.equal(z.meshes.length,1);
  const bank=z.meshes[0],p=bank.geometry.attributes.position;
  hash.update(bank.instanceMatrix.array);hash.update(bank.instanceColor.array);
  for(let i=0;i<bank.count;i++){
   total++;
   bank.getMatrixAt(i,m);
   // Sample the same local scaling and burial as the shared skyline shader.
   for(let step=0;step<=50;step++){
    const weight=step/50,width=.13+.87*weight,buried=.135*(1-weight);
    let feet=0;
    for(let j=0;j<p.count;j++)if(p.getY(j)<-.1){
     feet++;
     v.set(width*p.getX(j),p.getY(j)*weight-buried,width*p.getZ(j)).applyMatrix4(m);
     const elevation=v.length()-ground.radiusAt(up.copy(v).normalize().toArray());
     assert(elevation<-.025,z.root.name+' '+i+' footing '+j+' at '+weight);
    }
    assert(feet>0);
   }
  }
  const snapshot=()=>Array.from({length:bank.visible?bank.count:0},(_,i)=>{
   const matrix=new T.Matrix4(),tint=new T.Color();
   bank.getMatrixAt(i,matrix);bank.getColorAt(i,tint);
   return [matrix,tint.toArray()];
  });
  const original=snapshot();
  const tag=([mat,tint])=>mat.toArray().concat(tint).join(',');
  for(const viewer of [z.anchor,new T.Vector3(0,0,0),...original.map(([mat])=>new T.Vector3().setFromMatrixPosition(mat)),z.anchor]){
   const expected=original.filter(([mat])=>{
    const center=new T.Vector3().setFromMatrixPosition(mat),delta=viewer.clone().sub(center);
    const cutoff=7+.98*new T.Vector3().setFromMatrixColumn(mat,0).length();
    return delta.length()<=126&&delta.cross(center.normalize()).length()>cutoff;
   });
   z.selectVista(viewer);
   assert.deepEqual(snapshot().map(tag),expected.map(tag));
   const version=bank.instanceMatrix.version;
   z.selectVista(viewer);
   assert.equal(bank.instanceMatrix.version,version);
  }
  assert.equal(bank.count,original.length);
 }
 assert.equal(total,27);
 assert.equal(ground.stats().misses,0);
 assert.equal(hash.digest('hex'),'c9ca435cf18d901805e6ad1f2297116f5dc39e18cde46b75fa9c16675172e41b');
});

test('Desert outcrops keep their collider and meet the terrain at both detail levels',async()=>{
 const world=createWorldData(),scene=new T.Scene(),ground=createTerrainContact(makeTerrain(new T.Texture()).geometry);
 const base=await read('world-kit'),kit=await read('natural-kit');
 kit.userData.slate=new T.Texture();
 installNaturalArt(base,kit,new T.Texture(),new T.Texture());
 const groups=createScatter(scene,base,world,ground).chunks.filter(c=>c.kind==='rock');
 const sand=groups.find(c=>c.region==='sunstone');
 assert.equal(sand.matrices.length,126);
 assert.equal(groups.reduce((n,g)=>n+g.matrices.length,0),242);
 const p=new T.Vector3(),axis=new T.Vector3(),f=new T.Vector3(.331,.217,.719);
 for(const [k,batch] of [sand.objects,sand.lowObjects].entries()){
  assert.equal(batch.length,1);
  const [piece]=batch;
  assert.equal(piece.geometry,base.getObjectByName(k?'sandstone-lod':'sandstone').geometry);
  assert.equal(piece.material.map,kit.userData.slate);
  assert.equal(piece.geometry.index.count/3,k?200:432);
  const {position,_spur,_saddle}=piece.geometry.attributes;
  const floor=new T.Box3().setFromObject(base.getObjectByName('rock'),true).min.y;
  const basePoints=Array.from({length:position.count},(_,i)=>i).filter(i=>position.getY(i)===floor);
  assert(basePoints.length>=12);
  for(const m of sand.matrices){
   const t=T.MathUtils.euclideanModulo(axis.setFromMatrixPosition(m).dot(f),1);
   const c=T.MathUtils.smoothstep(t,.52,.76),b=T.MathUtils.smoothstep(t,.18,.42)*(1-c);
   for(const i of basePoints){
    p.fromBufferAttribute(position,i);
    for(const [a,w] of [[_spur,b],[_saddle,c]]){
     axis.fromBufferAttribute(a,i).multiplyScalar(255).subScalar(128);
     p.addScaledVector(axis,.0075*w);
    }
    p.applyMatrix4(m);
    assert(p.length()<ground.radiusAt(axis.copy(p).normalize().toArray()));
   }
  }
 }
});

test('Coastal and winter foliage keep their painted stalks, shadow masks and planting depth',async()=>{
 const world=createWorldData(),ground=createTerrainContact(makeTerrain(new T.Texture()).geometry);
 const kit=await read('world-kit'),nature=await read('natural-kit'),atlas=new T.Texture();
 installNaturalArt(kit,nature,atlas,new T.Texture());
 const groups=createScatter(new T.Scene(),kit,world,ground).chunks;
 assert.equal(atlas.flipY,true);
 const counts={palm:0,pine:0};
 for(const g of groups.filter(c=>Object.hasOwn(counts,c.kind))){
  counts[g.kind]+=g.matrices.length;
  if(g.kind==='palm')assert(g.cost<=1032&&g.lowCost<=300);
  for(const parts of [g.objects,g.lowObjects]){
   const leaves=parts.find(part=>part.material.map===atlas);
   const shader={...T.ShaderLib.standard,uniforms:{}};
   leaves.material.onBeforeCompile(shader);
   assert(shader.vertexShader.includes('vMapUv.y=floor(uv.y*2.)+.5-uv.y;'));
   if(parts===g.objects){
    const depth={...T.ShaderLib.depth,uniforms:{}};
    leaves.customDepthMaterial.onBeforeCompile(depth);
    const flex=s=>s.vertexShader.split('vec3 base=instanceMatrix')[1].split('#ifdef USE_COLOR')[0];
    assert.equal(flex(shader),flex(depth));
   }
   const {uv}=leaves.geometry.attributes;
   const mapY=i=>Math.floor(uv.getY(i)*2)+.5-uv.getY(i);
   assert(mapY(uv.count-1)-mapY(0)>.46);
   const p=parts.find(o=>o!==leaves).geometry.attributes.position;
   for(const m of g.matrices)for(let i=0;i<p.count;i++)if(p.getY(i)<-1){
    const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m);
    assert(q.length()<ground.radiusAt(q.normalize().toArray())-.02);
   }
  }
 }
 assert.deepEqual(counts,{palm:94,pine:160});
});
