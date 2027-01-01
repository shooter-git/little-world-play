import * as T from '../../../../vendor/three.module.min.js';

// The last 1% of U carries blade flexibility, V the local phase. All
// non-foliage vertices use the original inset UV islands below .981.
export function weathered(atlas,time){
 const metal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveIntensity:.19});
 if(atlas)metal.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:atlas};
  shader.uniforms.surge=time;
  shader.vertexShader='uniform float surge; varying vec3 bank;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    bank=position;
    if(uv.x>.9905){
     float freeTip=(uv.x-.991)*123.;
     float phase=uv.y*23.+position.y*4.;
     transformed.x+=.105*freeTip*(sin(surge+phase)-sin(phase));
     transformed.z+=.046*freeTip*(cos(surge+phase)-cos(phase));
    }`);
  shader.fragmentShader='uniform sampler2D grain; varying vec3 bank;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 grainUV=bank.xy+bank.z*vec2(.57,-.84);
    vec3 rock=texture2D(grain,vec2(.51,.01)+.48*abs(fract(grainUV*.67)*2.-1.)).rgb;
    float mottling=dot(rock,vec3(.35,.48,.17));
    diffuseColor.rgb*=clamp(.49+1.32*mottling,.52,1.57);
   `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 return metal;
}
