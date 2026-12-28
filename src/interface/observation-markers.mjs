import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {KINGFISHER,MENISCUS} from '../art/kingfisher-art.mjs';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
export async function loadOptics(loader){
 const [source,glass]=await Promise.all([loadSculpture(loader,KINGFISHER,'kingfisher.task'),
  new THREE.TextureLoader().loadAsync('./assets/stream/'+MENISCUS+'.webp').catch(()=>null)]);
 if(glass){glass.flipY=false;glass.colorSpace=THREE.SRGBColorSpace;source.userData.glass=glass;}
 return source;
}
const pairs=new WeakMap();
export function createObservationPost(kit){
 const source=kit.userData.optics;
 let pair=pairs.get(source);
 if(!pair){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:source.userData.glass||null,roughness:.56,metalness:.08,side:THREE.DoubleSide});
  pair=['','-far'].map(end=>{
   const parts=['cherry-rest','tiller','optic-east','optic-west'].map(name=>source.getObjectByName(name+end).geometry);
   const g=mergeGeometries(parts);
   // The yoke turns on its pin when a visitor steps up to the post.
   // The boot and all glass stay in the same draw. Cache both limits once.
   const p=g.attributes.position,delta=new Float32Array(p.count*3);
   const c=Math.cos(.15),s=Math.sin(.15);
   for(let i=parts[0].attributes.position.count;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    delta[3*i]=x*(c-1)+z*s;
    delta[3*i+2]=z*(c-1)-x*s;
   }
   g.morphAttributes.position=[new THREE.BufferAttribute(delta,3)];
   g.morphTargetsRelative=true;
   g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,mat);
   mesh.name='Kingfisher'+end;mesh.castShadow=mesh.receiveShadow=true;
   return mesh;
  });
  pairs.set(source,pair);
 }
 const root=new THREE.Group();root.name='Wildlife binocular lookout';
 root.add(pair[0].clone(),pair[1].clone());
 root.children[1].visible=false;
 return root;
}
export function updatePost(root,distance){
 const [near,far]=root.children;
 near.visible=distance<(far.visible?12:15);
 far.visible=!near.visible;
}
export function welcomeObserver(root,selected,dt,quiet){
 const near=root.children[0],far=root.children[1],v=near.morphTargetInfluences[0];
 const goal=selected&&!quiet?1:0;
 if(v===goal)return;
 const t=quiet||Math.abs(v-goal)<.001?goal:goal+(v-goal)*Math.exp(-dt*8);
 near.morphTargetInfluences[0]=far.morphTargetInfluences[0]=t;
}
// Select actual moving wildlife, never scenery or the flower formerly used as a marker.
export function observationAnimal(sim,poi,previousId=''){
 if(!poi||poi.kind!=='observation'||poi.waterFeature)return null;
 const candidates=sim.world.animals.filter(a=>a.region===poi.region).map(a=>{const state=sim.wildlife[a.id];return state?{id:a.id,kind:a.kind,position:state.position,distance:Math.hypot(...state.position.map((v,i)=>v-poi.position[i]))}:null;}).filter(a=>a&&a.distance<70).sort((a,b)=>a.distance-b.distance);
 const previous=candidates.find(a=>a.id===previousId);return previous&&previous.distance<=(candidates[0]?.distance??0)+6?previous:candidates[0]??null;
}
export function updateObservationFocus(marker,animal,mapBlend=0){marker.visible=!!animal&&mapBlend<.2;if(!marker.visible)return;const up=new THREE.Vector3().fromArray(animal.position).normalize();marker.position.fromArray(animal.position).addScaledVector(up,animal.kind==='deer'?3.1:animal.kind==='penguin'?2:1.4);}
