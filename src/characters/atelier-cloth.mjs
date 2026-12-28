import {ShaderChunk,DataTexture,RedFormat,UnsignedByteType,LinearFilter,LinearMipmapLinearFilter} from '../../vendor/three.module.min.js';
import {ATELIER} from '../rendering/atelier-assets.mjs';

// One unsigned R8 KTX2 level is common to all WebGL2 devices. Generate the
// small mip chain on upload. The project uses .task for binary art transport.
export function unpackPigment(bytes,width=256){
 const size=width*width;
 const v=new DataView(bytes);
 const h=i=>v.getUint32(i,true);
 if(bytes.byteLength<104||h(0)!==0x58544bab||h(4)!==0xbb303220||h(8)!==0x0a1a0a0d||
     h(12)!==9||h(16)!==1||h(20)!==width||h(24)!==width||h(28)||h(32)||h(36)!==1||
     h(40)!==1||h(44)||h(84)||h(88)!==size||h(92)||h(96)!==size||h(100)||
     h(80)<104||h(80)+size>bytes.byteLength)throw Error('Unexpected brush sheet');
 const texture=new DataTexture(new Uint8Array(bytes,h(80),size),width,width,RedFormat,UnsignedByteType);
 texture.name='Wayfinder · wash, felt, twill and leather';
 texture.generateMipmaps=true;texture.minFilter=LinearMipmapLinearFilter;
 texture.magFilter=LinearFilter;texture.needsUpdate=true;
 return texture;
}
export async function loadWardrobe(loader,base){
 const fetchPart=async id=>{
  const r=await fetch(base+'stream/'+id+'.task');
  if(!r.ok)throw Error('Wardrobe stream '+r.status);
  return r;
 };
 const [mesh,texture,{MeshoptDecoder}]=await Promise.all([
  fetchPart(ATELIER.wardrobe),fetchPart(ATELIER.tailor),import('../../vendor/meshopt_decoder.mjs')]);
 await MeshoptDecoder.ready;
 loader.setMeshoptDecoder(MeshoptDecoder);
 const [glb,ktx]=await Promise.all([new Response(mesh.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),texture.arrayBuffer()]);
 const loaded=await loader.parseAsync(glb,base);
 loaded.scene.userData.tailor=unpackPigment(ktx);
 return loaded;
}
// The point source is centimetres from the fingers. Soften peaks on
// the cast only, preserving hue, shadows and the light's reach on terrain.
// Wrap some diffuse light around the hand like a broad frosted lens.
const terms=ShaderChunk.lights_fragment_begin;
const start=terms.indexOf('getPointLightInfo(');
const direct=terms.indexOf('RE_Direct(',start);
const castLight=start<0||direct<0?terms:terms.slice(0,direct)+`
  directLight.color/=1.+.21*max(max(directLight.color.r,directLight.color.g),directLight.color.b);
  reflectedLight.indirectDiffuse+=.035*directLight.color*diffuseColor.rgb;
  `+terms.slice(direct);
export function softenPointLight(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',castLight);
}
export function brush(material,atlas,tile){
 if(!atlas)return material;
 material.map=atlas;
 material.customProgramCacheKey=()=>'wayfinder-'+tile;
 material.onBeforeCompile=shader=>{
  softenPointLight(shader);
  // Use painted vertex colours as albedo. Vary only the value with the wash.
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 brushUv=vMapUv;
    vec2 clothPatch=vec2(${tile%2}.0,${tile>>1}.0);
    ${tile===0?'clothPatch.x=step(.085,diffuseColor.r-2.25*diffuseColor.g);':''}
    ${tile===2?`
    // Distinct brushed gold binding on the second loop of the coat.
    // Both garments share a dye. Use the stitch mark in the blue channel.
    float woven=1.-smoothstep(.016,.04,vColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.56,.14),woven);
    `:''}
    float value=texture2D(map,clothPatch*.5+.011+.478*brushUv).r;
    diffuseColor.rgb*=clamp(1.+(value-.524)*${tile===0?'1.6':'3.2'},.69,1.26);
  `).replace('#include <opaque_fragment>',`
    float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
    outgoingLight+=diffuseColor.rgb*(vec3(.079,.086,.13)+.162*edge*edge);
    #include <opaque_fragment>`);
 };
 return material;
}
