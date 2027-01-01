import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {CARILLON} from '../src/story/chapter-two/heights/carillon-art.mjs';
import {setChime} from '../src/story/chapter-two/heights/chime.mjs';
import {feelBrass} from '../src/story/chapter-two/heights/resonate.mjs';
import {createWorldData,tangentBasis} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {kit} from './atelier-kit.mjs';

test('Workshop performance • contact, release, packed normals, support and interruption',async()=>{
 const geo=createTerrainGeometry();geo.computeBoundingSphere();
 const ground=createTerrainContact(geo),stand=new T.Group(),v=new T.Vector3();
 const poi=createWorldData().pois.find(p=>p.id==='mountain-response');
 const basis=tangentBasis(poi.normal),vec=a=>new T.Vector3(...a);
 stand.matrix.makeBasis(vec(basis.right),vec(poi.normal),vec(basis.forward).negate()).setPosition(vec(poi.position));
 stand.matrixAutoUpdate=false;stand.updateMatrixWorld(true);
 const sample=kit.getObjectByName('glove-L'),original=sample.geometry.attributes.position.array.slice();
 for(const raw of [true,false]){
  const bytes=raw?readFileSync(new URL('../assets/carillon.task',import.meta.url)):gunzipSync(readFileSync(new URL('../assets/stream/'+CARILLON+'.task',import.meta.url)));
  const hall=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'');
  const gong=hall.scene.getObjectByName('carillon-gong');
  gong.material.side=T.DoubleSide;
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1));
  gong.updateMatrixWorld(true);
  const surface=(x,y)=>{
   ray.ray.origin.set(x,y,.5);
   return ray.intersectObject(gong)[0]?.point.z??-Infinity;
  };
  // Test both directions. The high points of the relief sit between
  // vertices of the mallet head, so one direction alone misses clipping.
  const hammer=hall.scene.getObjectByName('carillon-mallet');
  hammer.material.side=T.DoubleSide;
  for(const ms of [0,4,12,25,75,121,157,231]){
   setChime({hammer,gong,pin:new T.Group()},{sent:0},null,{busy:true,waiting:true,outAt:0,peg:0},ms,false);
   gong.position.y=1.43;gong.updateMatrixWorld(true);hammer.updateMatrixWorld(true);
   let clearance=Infinity;
   for(const [a,b,dir] of [[hammer,gong,-1],[gong,hammer,1]]){
    const p=a.geometry.attributes.position;
    ray.ray.direction.z=dir;
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i);
     if(dir===1?v.x<-.13:v.y<.53)continue;
     v.applyMatrix4(a.matrix);
     ray.ray.origin.copy(v);ray.ray.origin.z=-dir;
     const point=ray.intersectObject(b)[0]?.point;
     if(point)clearance=Math.min(clearance,dir*(point.z-v.z));
    }
   }
   assert(ms?clearance>.002:Math.abs(clearance)<.001,'striker '+ms+' '+clearance);
  }
  ray.ray.direction.z=-1;gong.position.set(0,0,0);gong.rotation.set(0,0,0);gong.updateMatrixWorld(true);
  const player=feelBrass(kit,stand,ground,new T.Texture());
  const mesh=player.root.getObjectByName('Sundial boots, cuffs and satchel');
  const bones=mesh.skeleton.bones.map(o=>o.name);
  const groups=['explorer-hand-L','glove-L-thumb','glove-L-index','glove-L-tips','glove-L-ring','glove-L-little'];
  const {skinIndex:b,skinWeight:w,normal}=mesh.geometry.attributes;
  const fingers=[],soles=[];
  for(let i=0;i<b.count;i++){
   let k=4*i;
   for(let j=1;j<4;j++)if(w.array[4*i+j]>w.array[k])k=4*i+j;
   const bone=bones[b.array[k]],group=groups.indexOf(bone);
   if(bone.startsWith('explorer-ankle'))soles.push([i,+bone.endsWith('R')]);
   if(group>=0||['glove-L-knuckles','explorer-elbow-L'].includes(bone)){
    assert(v.fromBufferAttribute(normal,i).length()>.96,'unlit '+bone+' '+i);
    fingers.push([i,group]);
   }
  }
  const rig={gong:new T.Group(),pin:new T.Group(),hammer:new T.Group()};
  rig.gong.position.y=1.43;
  for(const peg of [0,1])for(let ms=0;ms<=2900;ms+=25){
   setChime(rig,{sent:peg},null,{busy:true,waiting:true,peg,outAt:0},ms,false);
   player.pose(rig.gong,ms*.001,false);
   stand.updateMatrixWorld(true);mesh.skeleton.update();
   const local=stand.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
   const metal=new T.Matrix4();
   rig.gong.updateMatrix();metal.copy(rig.gong.matrix).invert().multiply(local);
   const gap=groups.map(()=>Infinity);
   for(const [i,j]of fingers){
    mesh.getVertexPosition(i,v).applyMatrix4(metal);
    if(j>=0)gap[j]=Math.min(gap[j],v.z-.074);
    if(peg===0&&ms===1125){
     const d=v.z-surface(v.x,v.y);
     assert(d>-.00015,'relief clearance '+d+' at '+[v.x,v.y]);
    }
   }
   for(const [i,n] of gap.entries()){
    assert(n>-.0002,'penetration '+groups[i]+' '+ms+' '+n);
    if(ms>=425&&ms<=2275)assert(n<.00025,'lost contact '+groups[i]+' '+ms+' '+n);
    if(ms<=180||ms>=2525)assert(n>.085,'release '+groups[i]+' '+ms+' '+n);
   }
   const support=[Infinity,Infinity];
   for(const [i,side] of soles){
    mesh.getVertexPosition(i,v).applyMatrix4(local);
    assert(v.z>.65,'boot inside cabinet');
    v.applyMatrix4(stand.matrixWorld);
    support[side]=Math.min(support[side],v.length()-ground.radiusAt(v.normalize().toArray()));
   }
   for(const d of support)assert(Math.abs(d)<.001,'boot gap '+d);
  }
  player.show(false);assert(!stand.children.some(o=>o.visible));
  player.show(true);player.dispose();assert.equal(stand.children.length,0);
  assert.deepEqual(sample.geometry.attributes.position.array,original);
 }
});
