import {dressRig,setRig,sailSwell,createWake,trail} from './tideglass/sunskate.mjs';
import {sailDeckMotion} from '../../movement/sail-rider.mjs';
import * as THREE from '../../../vendor/three.module.min.js';
import {mergeGeometries} from '../../../vendor/BufferGeometryUtils.mjs';
import {WORLD_RADIUS,positionAt,tangentBasis} from '../../world/world-data.mjs';
import {parkedBoardHeading} from '../../movement/sailboard.mjs';
const v=new THREE.Vector3(),m=new THREE.Matrix4(),point=[];
// Consolidate the Blender kit by material: detailed silhouettes without one draw per scale or plank.
export function installChapterArt(kit,source){source.updateMatrixWorld(true);for(const original of [...source.children]){if(original.name==='foldaway-sailboard'){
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
if(original.name==='sailboard-stand'){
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
const root=new THREE.Group();root.name=original.name;const parts=new Map(),inverse=original.matrixWorld.clone().invert();original.traverse(o=>{if(!o.isMesh)return;const key=o.material;if(!parts.has(key))parts.set(key,[]);parts.get(key).push(o.geometry.clone().applyMatrix4(m.multiplyMatrices(inverse,o.matrixWorld)));});for(const [mat,gs]of parts){const geometry=mergeGeometries(gs);gs.forEach(g=>g.dispose());geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,mat);mesh.name=original.name+'-'+mat.name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}kit.add(root);}}
function align(obj,normal,position,heading){const basis=tangentBasis(normal,heading);m.makeBasis(v.fromArray(basis.right).negate().clone(),new THREE.Vector3().fromArray(normal),new THREE.Vector3().fromArray(basis.forward));obj.quaternion.setFromRotationMatrix(m);obj.position.fromArray(position);}
export function createChapterVisual(scene,kit,world,glow){
 const boardProto=kit.getObjectByName('foldaway-sailboard'),boats=new Map();
 const archData=world.structures.find(s=>s.id==='coastal-stone-arch'),arch=kit.getObjectByName('coastal-stone-arch').clone(true);align(arch,archData.normal,archData.position,archData.forward);scene.add(arch);
 const lighthouse=world.pois.find(p=>p.id==='shell-landmark'),beacon=new THREE.Group();align(beacon,lighthouse.normal,positionAt(lighthouse.normal,kit.getObjectByName('beacon_lens')?.position.y??8.85));const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffe1a0',transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.set(9,9,1);beacon.add(halo);scene.add(beacon);beacon.updateMatrixWorld(true);let glint,closed,wait=0;
 function boat(id){if(boats.has(id))return boats.get(id);const root=new THREE.Group(),model=boardProto.clone(true),wake=createWake();root.add(model,wake);scene.add(root);const b={root,model,wake,track:wake.userData.track,sail:model.getObjectByName('board-sail'),frame:model.getObjectByName('sunskate'),far:model.getObjectByName('sunskate-far'),cloth:model.getObjectByName('distant-sail')};boats.set(id,b);return b;}
 return {arch,beacon,update(sim,actors,local,time,mapBlend,reducedMotion,eye=local,day=1,shown=sim.players,loader,site,buoy,mode){
  for(const id in shown){const p=shown[id];
   const actor=actors?.get(id);
   if(actor)actor.sunskate=null;
   const s=p.sail;if(!s?.active&&!s?.parked){const old=boats.get(id);if(old){old.root.visible=false;old.track.count=0;old.track.air=false;old.track.impact=-1;}continue;}const b=boat(id),normal=s.active?p.normal:s.parked,position=v.fromArray(normal).multiplyScalar(WORLD_RADIUS-.05+(s.active?s.hop:0));b.root.visible=mapBlend<.4&&position.distanceToSquared(local)<1e4;if(!b.root.visible){b.track.count=0;b.track.air=false;b.track.impact=-1;continue;}align(b.root,normal,position.toArray(point),s.active?p.heading:parkedBoardHeading(s));const rock=sailDeckMotion(s,time,reducedMotion);b.model.rotation.set(rock.pitch,0,rock.roll);
   const small=b.root.position.distanceToSquared(eye)>(b.far.visible?16*16:20*20);
   setRig(b,small,time,Math.min(1,s.speed/15),reducedMotion,s.bank);
   b.model.position.y=sailSwell(normal,time);
   if(actor)actor.sunskate=s.active?b.model:null;
   trail(b,s,time,reducedMotion,day);
  }
  function drop(b){scene.remove(b.root);b.wake.geometry.dispose();b.wake.material.dispose();}
  for(const [id,b]of boats)if(!shown[id]){drop(b);boats.delete(id);}
  arch.visible=mapBlend<.6&&arch.position.distanceTo(local)<170;beacon.visible=sim.quests.shell>=3&&mapBlend<.4&&beacon.position.distanceTo(local)<112;if(beacon.visible)halo.position.copy(beacon.worldToLocal(v.copy(eye))).setLength(1.18);halo.material.opacity=(.26+.64*(1-day))*(reducedMotion?1:.89+Math.sin(time*.8)*.11);
  const sea=mode==='swim'||mode==='sail';
  const active=sea&&mapBlend<.1&&sim.quests.shell>=3;
  if(!glint&&loader&&site&&active&&day<.46&&time>=wait&&local.distanceToSquared(beacon.position)<260**2){
   wait=Infinity;
   import('./tideglass/soundings.mjs').then(m=>m.lamplight(loader,scene,site,buoy,glow)).then(g=>{
    if(closed)g.dispose();else glint=g;
   }).catch(()=>wait=time+6);
  }
  glint?.draw(eye,local,time,day,reducedMotion,active);
 },dispose(){closed=true;glint?.dispose();halo.material.dispose();beacon.removeFromParent();for(const b of boats.values()){scene.remove(b.root);b.wake.geometry.dispose();b.wake.material.dispose();}boats.clear();}};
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
