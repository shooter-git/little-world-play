import * as T from '../../../vendor/three.module.min.js';
import {BIOMES,tangentBasis,WORLD_RADIUS} from '../world-data.mjs';

// Keep the direction of the wind consistent across the planetary UV seams.
export function sunstonePaint(shader,data){
 const normal=BIOMES.find(b=>b.id==='sunstone').normal;
 const {right,forward}=tangentBasis(normal);
 shader.uniforms.siroccoFrame={value:new T.Matrix3().set(...right,...forward,...normal)};
 shader.uniforms.siroccoSheet=data.siroccoSheet??={value:null};
 shader.uniforms.siroccoFade=data.siroccoFade??={value:0};
 shader.fragmentShader='uniform mat3 siroccoFrame;uniform sampler2D siroccoSheet;uniform float siroccoFade;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(siroccoFade>0.){
   vec3 localSand=siroccoFrame*vGroundPosition;
   float desert=smoothstep(.90,.957,localSand.z/(${WORLD_RADIUS}.+altitude))*smoothstep(.85,2.25,altitude);
   desert*=1.-smoothstep(42.,116.,length(vViewPosition));
   if(desert>.001){
    vec2 px=(siroccoFrame*dx).xy/.05025,py=(siroccoFrame*dy).xy/.05025;
    vec2 field=localSand.xy;
    float drift=.5+.5*sin(.43*field.y+.29*field.x+2.*broken+1.2*mottling);
    vec2 sweep=mat2(.082,.051,-.051,.082)*field+vec2(.14*broken,.043*broad+.012*sin(field.y*1.8));
    vec2 plate=mat2(-.069,.131,.131,.069)*field+.022*vec2(broad,mottling);
    // Mirrored swatches have guard bands. Explicit gradients prevent flicker
    // at the turning points and across the branch on the slope.
    vec2 dunes=(1.-abs(fract(sweep)*2.-1.))*.468+.016;
    vec2 flats=(1.-abs(fract(plate)*2.-1.))*.468+vec2(.016,.516);
    vec3 silk=textureGrad(siroccoSheet,dunes,px*.112,py*.112).rgb;
    vec3 chips=textureGrad(siroccoSheet,flats,px*.154,py*.154).rgb;
    vec3 sandInk=mix(silk,chips,smoothstep(.16,.83,.76*drift+.24*patches));
    sandInk*=vec3(1.01,1.11,1.18);
    float rock=smoothstep(.008,.042,slope);
    if(rock>.001){
     vec2 ledge=vec2(.078*field.x+.052*field.y,altitude*.31+.027*mottling);
     vec2 lines=(1.-abs(fract(ledge)*2.-1.))*.468+vec2(.516,.016);
     vec3 bedrock=textureGrad(siroccoSheet,flats+vec2(.5,0.),px*.154,py*.154).rgb;
     vec3 layers=textureGrad(siroccoSheet,lines,px*.12,py*.12).rgb;
     sandInk=mix(sandInk,mix(bedrock,layers,smoothstep(.019,.06,slope)),rock);
    }
    float keep=(1.-smoothstep(.01,.77,route.r))*(1.-.84*contact)*(1.-.83*bed);
    sandInk*=.81+.19*dapple+.09*patches;
    diffuseColor.rgb=mix(diffuseColor.rgb,sandInk,.79*desert*keep*siroccoFade);
   }
  }
 `);
}
