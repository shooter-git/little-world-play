// Aster's painted currents. Positive Y points towards the arrival shelf.
// Surface, optics and spaceflight use the same unrotated geographic frame.
import * as T from '../../vendor/three.module.min.js';
import {GYRE} from './gyre-art.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';

export async function loadGyre(loader,flight=false){
 const id=flight?GYRE.FLIGHT:GYRE.SKY,paint=flight?GYRE.SWELL:GYRE.OCEAN;
 const bitmap=new T.TextureLoader();
 const [forms,map]=await Promise.all([
  loadSculpture(loader,id,flight?'gyre-flight.task':'gyre-sky.task'),
  bitmap.loadAsync('./assets/stream/'+paint+'.webp').catch(()=>flight?
   bitmap.loadAsync('./assets/stream/'+GYRE.OCEAN+'.webp').catch(()=>null):null)
 ]);
 if(map){map.flipY=false;map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace}
 return gyre(forms,map,flight);
}

export function gyre(forms,map,flight){
 const source=forms.getObjectByName(flight?'gyre-flight':'gyre-sky');
 const detail=forms.getObjectByName('gyre-lens')?.geometry;
 for(const part of forms.children)part.material.dispose();
 const mat=new T.MeshStandardMaterial({map,color:map?0xffffff:0x217b92,
  emissiveMap:map,emissive:map?0xffffff:0x1a5974,emissiveIntensity:flight ? .23 : .40,
  roughness:.76,fog:false});
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float limb=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
   float air=limb*limb;
   outgoingLight+=vec3(.035,.31,.48)*air*limb+vec3(.27,.61,.55)*air*air*air;
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>'aster-gyre-1';
 const globe=new T.Mesh(source.geometry,mat);
 globe.name='Aster';
 return {globe,detail};
}

// Keep the same meridians and ocean datum on both sides of the atmosphere.
// The curved seafloor and the entire playable shore remain separate.
export function coastWater(globe,radius){
 const g=globe.geometry.clone(),p=g.attributes.position,v=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).setLength(radius-.2);
  p.setXYZ(i,v.x,v.y,v.z);
  v.normalize();
  g.attributes.normal.setXYZ(i,v.x,v.y,v.z);
 }
 g.computeBoundingSphere();
 const mat=globe.material.clone();
 mat.onBeforeCompile=globe.material.onBeforeCompile;
 mat.customProgramCacheKey=globe.material.customProgramCacheKey;
 return new T.Mesh(g,mat);
}
