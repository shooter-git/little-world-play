import * as T from '../../../../vendor/three.module.min.js';

// U marks masonry (.9825), live coral (.984), rock (.988) or blades (>.9905).
// V varies the stone cut or blade phase. The tools keep their original UVs.
export function weathered(atlas,time){
 const metal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveIntensity:.19});
 if(atlas)metal.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:atlas};
  shader.uniforms.surge=time;
  shader.vertexShader='uniform float surge; varying vec4 bank;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    bank=vec4(position,uv.x);
    if(uv.x>.98175 && uv.x<.9905){
     bank.xy+=vec2(2.5,-3.1)*uv.y;
    }else if(uv.x>.9905){
     float freeTip=(uv.x-.991)*123.;
     float phase=uv.y*23.+position.y*4.;
     transformed.x+=.105*freeTip*(sin(surge+phase)-sin(phase));
     transformed.z+=.046*freeTip*(cos(surge+phase)-cos(phase));
    }`);
  shader.fragmentShader='uniform sampler2D grain; varying vec4 bank;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(bank.w>.98175 && bank.w<.9905){
     vec2 p=bank.xy+bank.z*vec2(.49,-.83);
     p+=.069*sin(p.yx*3.3+bank.z);
     vec2 uvRock=.013+.474*abs(fract(p*.239+vec2(.21,.43))*2.-1.);
     bool arch=bank.w<.98325;
     bool living=!arch && bank.w<.986;
     vec2 tile=arch?vec2(.5,0.):living?vec2(.5,.5):vec2(0.,.5);
     vec3 pigment=texture2D(grain,tile+uvRock).rgb;
     diffuseColor.rgb=mix(diffuseColor.rgb,pigment*(.32+1.52*diffuseColor.g),living?.64:.44);
    }
   `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 return metal;
}
