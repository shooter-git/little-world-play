import {dressRig,setRig,sailSwell,createWake,trail} from './sunskate.mjs';
import {sailDeckMotion} from './sail-rider.mjs';
import * as THREE from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.mjs';
import {WORLD_RADIUS,positionAt,tangentBasis,sampleSurface} from './world-data.mjs';
import {WIND_RIBBONS,WIND_LANDING,parkedBoardHeading} from './sailboard.mjs';
const up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),q=new THREE.Quaternion(),m=new THREE.Matrix4();
// Consolidate the Blender kit by material: detailed silhouettes without one draw per scale or plank.
export function installChapterArt(kit,source){source.updateMatrixWorld(true);for(const original of [...source.children]){if(original.name==='foldaway-sailboard'&&original.getObjectByName('sunskate')){
 const board=new THREE.Group();board.name=original.name;
 for(const part of original.children){
  const model=part.clone();
  if(model.name.startsWith('swift-sail')){
   model.name=model.name.endsWith('-far')?'distant-sail':'board-sail';
   if(source.userData.silk)model.material.map=source.userData.silk;
   else model.material.color.set('#3ebcb2');
  }
  model.visible=!['sunskate-far','distant-sail'].includes(model.name);
  model.castShadow=model.receiveShadow=true;
  dressRig(model);board.add(model);
 }
 kit.add(board);continue;
}
if(original.name==='sailboard-stand'&&original.getObjectByName('workbench-board-canvas')){
 // Four Blender pieces already have one surface each. Keep the authored
 // draw ranges for the fin, buckles and winding and share the sail print.
 const stand=original.clone(true);
 for(const part of stand.children){
  part.userData.workbenchBoard=part.name.startsWith('workbench-board-');
  part.castShadow=part.receiveShadow=true;
  if(part.name==='workbench-board-canvas'){
   if(source.userData.silk)part.material.map=source.userData.silk;
   else part.material.color.set('#3ebcb2');
  }
 }
 kit.add(stand);continue;
}
const root=new THREE.Group();root.name=original.name;const parts=new Map(),inverse=original.matrixWorld.clone().invert();original.traverse(o=>{if(!o.isMesh)return;const key=o.name==='board-sail'?'sail':(o.name.startsWith('workbench-board-')?'workbench-board:':'')+o.material.uuid;if(!parts.has(key))parts.set(key,{material:o.material,geometries:[]});parts.get(key).geometries.push(o.geometry.clone().applyMatrix4(m.multiplyMatrices(inverse,o.matrixWorld)));});for(const [key,part]of parts){const geometry=mergeGeometries(part.geometries);part.geometries.forEach(g=>g.dispose());geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,part.material);mesh.name=key==='sail'?'board-sail':original.name+'-'+part.material.name;mesh.userData.workbenchBoard=key.startsWith('workbench-board:');mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}kit.add(root);}}
function align(obj,normal,position,heading){const basis=tangentBasis(normal,heading);m.makeBasis(v.fromArray(basis.right).negate().clone(),new THREE.Vector3().fromArray(normal),new THREE.Vector3().fromArray(basis.forward));obj.quaternion.setFromRotationMatrix(m);obj.position.fromArray(position);}
export function createChapterVisual(scene,kit,world,glow){
 const boardProto=kit.getObjectByName('foldaway-sailboard'),boats=new Map(),ribbons=[];
 const ribbonGeo=new THREE.TorusGeometry(3.8,.055,5,32),ribbonMat=new THREE.MeshBasicMaterial({color:'#eddba7',transparent:true,opacity:.75,depthWrite:false});
 for(const [i,r]of WIND_RIBBONS.entries()){const ring=new THREE.Mesh(ribbonGeo,ribbonMat.clone());ring.position.fromArray(r.position);const next=WIND_RIBBONS[i+1]?.position||positionAt(WIND_LANDING);ring.lookAt(new THREE.Vector3().fromArray(next));scene.add(ring);ribbons.push(ring);}
 const landing=new THREE.Group();align(landing,WIND_LANDING,positionAt(WIND_LANDING,.07));const flowerGeo=new THREE.CircleGeometry(.18,6),flowerMat=new THREE.MeshBasicMaterial({color:'#ffe4a3',side:THREE.DoubleSide});const flowers=new THREE.InstancedMesh(flowerGeo,flowerMat,64);for(let i=0;i<64;i++){const a=i/64*Math.PI*2;const fm=new THREE.Matrix4().makeRotationX(-Math.PI/2);fm.setPosition(Math.sin(a)*10,0,Math.cos(a)*10);flowers.setMatrixAt(i,fm);}landing.add(flowers);scene.add(landing);
 const archData=world.structures.find(s=>s.id==='coastal-stone-arch'),arch=kit.getObjectByName('coastal-stone-arch').clone(true);align(arch,archData.normal,archData.position,archData.forward);scene.add(arch);
 const lighthouse=world.pois.find(p=>p.id==='shell-landmark'),beacon=new THREE.Group();align(beacon,lighthouse.normal,positionAt(lighthouse.normal,kit.getObjectByName('beacon_lens')?.position.y??8.85));const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffe1a0',transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.set(9,9,1);beacon.add(halo);scene.add(beacon);beacon.updateMatrixWorld(true);
 function boat(id){if(boats.has(id))return boats.get(id);const root=new THREE.Group(),model=boardProto.clone(true),wake=createWake();root.add(model,wake);scene.add(root);const b={root,model,wake,track:wake.userData.track,sail:model.getObjectByName('board-sail'),frame:model.getObjectByName('sunskate'),far:model.getObjectByName('sunskate-far'),cloth:model.getObjectByName('distant-sail')};boats.set(id,b);return b;}
 return {arch,update(sim,actors,local,time,mapBlend,reducedMotion,eye=local,day=1){
  for(const [id,p]of Object.entries(sim.players)){
   const actor=actors?.get(id);
   if(actor)actor.sunskate=null;
   const s=p.sail;if(!s?.active&&!s?.parked){const old=boats.get(id);if(old){old.root.visible=false;old.track.count=0;}continue;}const b=boat(id),normal=s.active?p.normal:s.parked,position=normal.map(x=>x*(WORLD_RADIUS-.05+(s.active?s.hop:0)));b.root.visible=mapBlend<.4&&new THREE.Vector3().fromArray(position).distanceTo(local)<100;if(!b.root.visible){b.track.count=0;continue;}align(b.root,normal,position,s.active?p.heading:parkedBoardHeading(s));const rock=sailDeckMotion(s,time,reducedMotion);b.model.rotation.set(rock.pitch,0,rock.roll);if(b.frame){
   const small=b.root.position.distanceToSquared(eye)>(b.far.visible?16*16:20*20);
   setRig(b,small,time,Math.min(1,s.speed/15),reducedMotion);
   b.model.position.y=sailSwell(normal,time);
   if(actor)actor.sunskate=s.active?b.model:null;
  }
   trail(b,s,time,reducedMotion,day);
  }
  function drop(b){scene.remove(b.root);b.wake.geometry.dispose();b.wake.material.dispose();}
  for(const [id,b]of boats)if(!sim.players[id]){drop(b);boats.delete(id);}
  for(let i=0;i<ribbons.length;i++){const ring=ribbons[i];ring.visible=sim.quests.clover===4&&!sim.chapterOne?.landed&&mapBlend<.35&&ring.position.distanceTo(local)<150;ring.material.color.set((sim.chapterOne?.ribbons||0)&(1<<i)?'#8bc9ac':'#eddba7');}
  landing.visible=sim.quests.clover===4&&mapBlend<.35&&landing.position.distanceTo(local)<130;arch.visible=mapBlend<.6&&arch.position.distanceTo(local)<170;beacon.visible=sim.quests.shell>=3&&mapBlend<.4&&beacon.position.distanceTo(local)<220;if(beacon.visible)halo.position.copy(eye).sub(beacon.position).normalize().applyQuaternion(q.copy(beacon.quaternion).invert()).multiplyScalar(1.18);halo.material.opacity=(.26+.64*(1-day))*(reducedMotion?1:.89+Math.sin(time*.8)*.11);
 },dispose(){for(const b of boats.values()){scene.remove(b.root);b.wake.geometry.dispose();b.wake.material.dispose();}boats.clear();}};
}

// Shared quest state also restores the empty workbench when joining a kept world.
// A kit may be reused by a second scene, so the draw range belongs to
// the placed piece. Both views retain the same immutable vertex buffers.
const benchRanges=new WeakSet();
export function updateSailboardWorkbench(model,sim,distance=0){
 const stage=sim.chapterOne?.sailStage||0;
 for(const part of model.children){
  const {workbenchBoard,dry,baseIndex}=part.userData;
  if(!workbenchBoard)continue;
  part.visible=stage<2;
  if(!part.visible||!(dry||baseIndex))continue;
  if(!benchRanges.has(part)){
   const geometry=new THREE.BufferGeometry();
   geometry.setIndex(part.geometry.index);
   for(const [key,attr]of Object.entries(part.geometry.attributes))geometry.setAttribute(key,attr);
   geometry.boundingSphere=part.geometry.boundingSphere;
   part.geometry=geometry;
   benchRanges.add(part);
  }
  const geometry=part.geometry;
  const far=baseIndex&&distance>(geometry.drawRange.count===baseIndex?12:16);
  geometry.setDrawRange(0,dry&&stage===0?dry:far?baseIndex:geometry.index.count);
 }
}
