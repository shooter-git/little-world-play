import {loadGyre} from './gyre.mjs';
import * as T from '../../vendor/three.module.min.js';
import {BODY_BY_ID,celestialPosition} from './celestial-model.mjs';
import {ORBITS} from './firmament-art.mjs';

export async function loadFirmament(loader){
 const base='./assets/';
 async function models(){
  try{
   const [response,{MeshoptDecoder}]=await Promise.all([fetch(base+'stream/'+ORBITS+'.task'),import('../../vendor/meshopt_decoder.mjs')]);
   if(!response.ok||!response.body)throw Error('Missing orbit stream');
   await MeshoptDecoder.ready;
   const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   return loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(raw,base);
  }catch{return loader.loadAsync(base+'firmament.task')}
 }
 const paint=new T.TextureLoader();
 const [kit,gyre,ochre,flare]=await Promise.all([models(),loadGyre(loader),paint.loadAsync(base+'ochre.webp'),paint.loadAsync(base+'flare.webp')]);
 return {kit:kit.scene,ochre,flare,gyre};
}
// Distant silhouettes use the same pivots, axial tilt and paint as the scope.
// Lens and sky share the finish. The world owns and retires both geometries.
export function celestialArt({kit,ochre,flare,gyre},chalk){
 const close=new Map();
 if(gyre)close.set(gyre.globe.geometry,gyre.detail);
 for(const t of [ochre,flare,chalk]){
  t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=T.RepeatWrapping;
 }
 const turn=new T.Euler(BODY_BY_ID['ringed-world'].rings.tiltX,BODY_BY_ID['ringed-world'].rings.tiltY,0);
 function body(name,radius,material){
  const mesh=new T.Mesh(kit.getObjectByName(name+'-sky').geometry,material);
  mesh.name=name;
  mesh.scale.setScalar(radius);
  close.set(mesh.geometry,kit.getObjectByName(name).geometry);
  return mesh;
 }
 function daylight(map,edge,fill){
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,fog:false,emissiveMap:map,emissive:0xffffff,emissiveIntensity:fill});
  mat.onBeforeCompile=s=>{
   s.uniforms.silverEdge={value:new T.Color(edge)};
   s.fragmentShader='uniform vec3 silverEdge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=silverEdge*rim*rim*rim;
    #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'firmament-limb-1';
  return mat;
 }
 const moon=body('chalk',BODY_BY_ID['pale-moon'].radius,daylight(chalk,0x938ad7,.33));
 const sunCore=body('flare',BODY_BY_ID['home-sun'].radius,new T.MeshBasicMaterial({map:flare,fog:false,toneMapped:false}));
 const farPlanet=new T.Group(),gas=body('ochre',BODY_BY_ID['ringed-world'].radius,daylight(ochre,0xffb17d,.085));
 // The model's equator is in XZ. The original annulus lies in XY.
 gas.rotation.copy(turn);gas.rotateX(Math.PI/2);
 const rings=body('rings',BODY_BY_ID['ringed-world'].rings.outer,new T.MeshBasicMaterial({
  vertexColors:true,opacity:.84,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide
 }));
 rings.material.forceSinglePass=true;
 rings.rotation.copy(turn);
 farPlanet.add(gas,rings);farPlanet.position.fromArray(celestialPosition('ringed-world',0));
 return {sunCore,moon,farPlanet,aster:gyre?.globe,close,dispose(){for(const geometry of close.values())geometry.dispose();close.clear()}};
}
