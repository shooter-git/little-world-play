import {MeshStandardMaterial,DoubleSide} from '../../../../vendor/three.module.min.js';
import {MILL,PAINT} from './cuprum-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {unpackPigment} from '../../../characters/atelier-cloth.mjs';

async function wash(){
 const res=await fetch('./assets/stream/'+PAINT+'.task');
 if(!res.ok)throw Error('Mill pigment unavailable');
 const stream=res.body.pipeThrough(new DecompressionStream('gzip'));
 const map=unpackPigment(await new Response(stream).arrayBuffer(),384);
 map.name='Copperwind · canvas, oak, copper and glass';
 return map;
}
export async function loadMill(loader){
 const art=await loadSculpture(loader,MILL,'cuprum.task');
 const map=await wash().catch(()=>null);
 const finish=new MeshStandardMaterial({map,vertexColors:true,side:DoubleSide,roughness:.68,metalness:.072});
 finish.customProgramCacheKey=()=>'copperwind-'+!!map;
 finish.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    diffuseColor.rgb*=.62+.78*texture2D(map,vMapUv).r;
   #endif
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.133,.102,.092);
   #ifdef USE_MAP
    if(vMapUv.x>.5 && vMapUv.y>.5)outgoingLight+=vec3(1.1,.46,.074);
   #endif
   #include <opaque_fragment>
  `);
 };
 const near=art.children.slice();
 for(const mesh of near){
  mesh.material.dispose();mesh.material=finish;
  mesh.castShadow=true;mesh.receiveShadow=true;
 }
 return {art,install(root){
  const rotor=root.getObjectByName('windmill-rotor');
  const far=['mill-base','mill-blades','crown-clover'].map(k=>root.getObjectByName(k));
  const gear=rotor.millGear=art.getObjectByName('cuprum-gear');
  gear.position.set(0,2.438,-1.406);
  rotor.add(art.getObjectByName('cuprum-sails'));
  root.add(art.getObjectByName('cuprum-tower'),gear);
  for(const mesh of near)mesh.visible=false;
  return (distance,tier,map)=>{
   const low=map>.3||distance>(tier==='performance'?28:38)*(far[0].visible?.87:1);
   if(low===far[0].visible)return;
   for(const o of near)o.visible=!low;
   for(const o of far)o.visible=low;
  };
 },dispose(){
  for(const mesh of near)mesh.geometry.dispose();
  finish.dispose();map?.dispose();
 }};
}
