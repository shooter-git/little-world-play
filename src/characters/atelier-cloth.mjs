import {TextureLoader,SRGBColorSpace,ShaderChunk,DataTexture,RedFormat,UnsignedByteType,LinearFilter,LinearMipmapLinearFilter} from '../../vendor/three.module.min.js';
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
 const art=Promise.all([ATELIER.glaze,ATELIER.sienna,ATELIER.guild,ATELIER.palm].map(id=>
  new TextureLoader().loadAsync(base+'stream/'+id+'.webp').catch(()=>null)));
 let loaded;
 try{
  const inflate=r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [glb,ktx]=await Promise.all([inflate(mesh),inflate(texture)]);
  loaded=await loader.parseAsync(glb,base);
  loaded.scene.userData.tailor=unpackPigment(ktx);
 }catch(e){for(const map of await art)map?.dispose();throw e}
 const [glaze,sienna,guild,palm]=await art;
 if(palm){
  // Linear dye multipliers, in glTF orientation.
  palm.flipY=false;
  loaded.scene.userData.palm=palm;
 }
 for(const [key,map] of Object.entries({glaze,sienna,guild}))if(map){
  map.colorSpace=SRGBColorSpace;
  loaded.scene.userData[key]=map;
 }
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
export function brush(material,atlas,tile,guide=false){
 if(!atlas)return material;
 material.map=atlas;
 material.customProgramCacheKey=()=>'wayfinder-'+tile+(guide?'-portrait':'');
 material.onBeforeCompile=shader=>{
  softenPointLight(shader);
  if(tile===4||tile===5){
   shader.vertexShader='varying float paintedSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    paintedSkin=smoothstep(.02,.087,position.z);
    #include <begin_vertex>`);
   shader.fragmentShader='varying float paintedSkin;\n'+shader.fragmentShader;
  }
  // Three normally multiplies vertex dye after sampling the map. The
  // guild bake already includes that dye, so mix it after vertex colour.
  if(tile===4||tile===5||tile===6||tile===2&&!guide){
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','');
  }
  // The portrait uses a dedicated bake in linear light. Its UV weight
  // falls to zero at the jaw and hairline. Other tiles carry a tonal wash.
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    ${tile===6?`
    #include <color_fragment>
    vec3 needle=texture2D(map,vMapUv).rgb;
    diffuseColor.rgb*=needle*1.90;
    // Gold thread keeps its warm hue where it crosses indigo dye.
    float glove=max(step(.63,vMapUv.y),step(.32,vMapUv.x)*step(vMapUv.x,.625)*step(vMapUv.y,.24));
    float gilt=glove*smoothstep(.16,.37,needle.r-needle.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.369,.076),gilt*.82);
    `:tile===5?`
    #include <color_fragment>
    float strand=step(960./1088.,vMapUv.x);
    vec2 tileEdge=abs(fract(vMapUv*vec2(1088./320.,2.))-.5);
    float fade=paintedSkin*(1.-smoothstep(.34,.425,max(tileEdge.x,tileEdge.y)));
    vec3 glaze=texture2D(map,vMapUv).rgb;
    vec3 locks=diffuseColor.rgb*clamp(glaze*3.48-.36,.36,2.52);
    locks+=vec3(.065,.042,.027)*smoothstep(.46,.86,glaze.r);
    diffuseColor.rgb=mix(mix(diffuseColor.rgb,glaze,.81*fade),locks,strand);
    `:tile===4?`
    #include <color_fragment>
    // Felt reuses the hair strokes at lower contrast. Unwrap the extra
    // repeat before sampling to keep the same clamped, mipmapped atlas.
    float felt=step(1.,vMapUv.x);
    vec3 glaze=texture2D(map,vec2(vMapUv.x-felt,vMapUv.y)).rgb;
    float fade=paintedSkin*(1.-smoothstep(.35,.445,abs(vMapUv.x*1.5-.5)));
    // The skin panel includes the artist's base pigment. Only the
    // hair panel contains a multiplier, with its grain along each curl.
    vec3 chestnut=diffuseColor.rgb*mix(clamp(glaze*2.45,.31,2.38),vec3(1.),.81*felt);
    // A temporary surface mark can reveal the local dye beneath the bake.
    #ifdef USE_COLOR_ALPHA
     fade*=vColor.a;
     diffuseColor.a=opacity;
    #endif
    vec3 cheek=mix(diffuseColor.rgb,glaze*vec3(.96,.83,.75),.77*fade);
    diffuseColor.rgb=mix(cheek,chestnut,step(.66667,vMapUv.x));
    `:`
    vec2 brushUv=vMapUv;
    vec2 clothPatch=vec2(${tile%2}.0,${tile>>1}.0);
    ${tile===0?'clothPatch.x=step(.085,diffuseColor.r-2.25*diffuseColor.g);':''}
    ${tile===2&&!guide?`
    // Read the cloth dye first. Multiplying the coloured binding by
    // the blue stitch mask afterwards would erase its cool highlights.
    #include <color_fragment>
    // Both garments share a dye. Use the stitch mark in the blue channel.
    float woven=1.-smoothstep(.016,.04,vColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.54,.225)*(.49+.52*vColor.r),woven);
    `:''}
    ${tile===3&&guide?`
    // Follow the local cloth grain of the keeper's green pleats and
    // saffron folds. Use the herringbone tile on the shared brush atlas.
    float green=step(diffuseColor.r*1.19,diffuseColor.g);
    float silk=step(.52,diffuseColor.r)*step(.23,diffuseColor.g)*(1.-step(.18,diffuseColor.b));
    clothPatch.x=1.-max(green,silk);
    `:''}
    float value=texture2D(map,clothPatch*.5+.011+.478*brushUv).r;
    diffuseColor.rgb*=clamp(1.+(value-.524)*${tile===0?'1.6':'3.2'},.69,1.26);`}
  `).replace('#include <opaque_fragment>',`
    float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
    outgoingLight+=diffuseColor.rgb*(vec3(.079,.086,.13)+.162*edge*edge);
    ${guide?`
    // A warm key softly wraps the cheeks on the shadow side. The
    // material follows the scene illumination, including dusk and caves.
    float veil=clamp(dot(normal,vec3(-.48,.56,.665))*.5+.5,0.,1.);
    vec3 pigment=diffuseColor.rgb;
    float skylight=clamp(dot(irradiance,vec3(.11,.19,.07)),.0,1.);
    float contour=smoothstep(.35,.96,edge);
    outgoingLight+=skylight*(pigment*vec3(.43,.264,.115)*veil*veil+
      (pigment*.42+vec3(.154,.081,.032))*contour);
    `:''}
    ${tile===6?`
    // Keep texture on the sunlit fingers, preserving dark leather and
    // allowing a little more headroom on the warm rim of the hand.
    vec3 excess=max(outgoingLight-.61,vec3(0.));
    outgoingLight+=excess/(1.+2.18*excess)-excess;
    `:''}
    #include <opaque_fragment>`);
 };
 return material;
}
