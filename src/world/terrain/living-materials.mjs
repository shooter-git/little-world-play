import * as T from '../../../vendor/three.module.min.js';
export const LIVING_MATERIAL_TILES=Object.freeze({basalt:'slate',ledge:'lichen',sand:'sand',wood:'wood',kelp:'kelp',frond:'kelp',coral:'coral',fan:'coral',fish:'scales',feather:'feathers'});
// Region-owned maps: no global preload, no permanent cache, one map per material family.
export async function loadLivingMaterials(root,loader=new T.TextureLoader()){
 const names=new Set();root.traverse(o=>{if(o.isMesh){const name=LIVING_MATERIAL_TILES[o.material.name.replace('living-','')];if(name)names.add(name);}});
 if(root.getObjectByName('fell-shelter'))names.add('schist');
 const textures=new Map(),failures=[];
 await Promise.all([...names].map(async name=>{try{const t=await loader.loadAsync('./assets/living-materials/'+name+'-v1.webp');t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;textures.set(name,t);}catch{failures.push(name);}}));
 const seen=new Set();root.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(seen.has(m))return;seen.add(m);const map=textures.get(LIVING_MATERIAL_TILES[m.name.replace('living-','')]);if(map){m.map=map;const tint=m.color.clone();m.color.setRGB(1,1,1);if(m.name==='living-fish'){m.onBeforeCompile=shader=>{shader.uniforms.livingFishTint={value:tint};shader.fragmentShader='uniform vec3 livingFishTint;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(livingFishTint,diffuseColor.rgb,.28);');};m.customProgramCacheKey=()=> 'living-fish-grain-v1';}m.needsUpdate=true;}});
 // The bird's beak shares the old timber colour, not the timber surface.
 root.getObjectByName('living-petrel')?.traverse(o=>{if(o.isMesh&&o.material.name==='living-wood'){o.material=o.material.clone();o.material.map=null;o.material.color.setRGB(.30,.19,.10);}});
 let disposed=false;return {textures,failures,dispose(){if(disposed)return;disposed=true;for(const t of textures.values()){t.dispose();t.source.data?.close?.();}textures.clear();}};
}
