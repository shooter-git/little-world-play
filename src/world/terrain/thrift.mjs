import * as T from '../../../vendor/three.module.min.js';
import {BIOMES,tangentBasis} from '../world-data.mjs';

function tangentChart(id){
 const n=BIOMES.find(b=>b.id===id).normal;
 const {right,forward}=tangentBasis(n);
 return new T.Matrix3().set(...right,...forward,...n);
}

// One coastal atlas. In both regions retain the original intertidal band,
// contact shadows, route widths and the grass growing through the paving.
export function paintCoast(shader,data){
 shader.uniforms.shellFrame={value:tangentChart('shell')};
 shader.uniforms.headlandFrame={value:tangentChart('tideglass')};
 shader.uniforms.coastPaint=data.coastPaint??={value:null};
 shader.uniforms.coastReady=data.coastReady??={value:0};
 shader.fragmentShader='uniform mat3 shellFrame,headlandFrame;uniform sampler2D coastPaint;uniform float coastReady;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(coastReady>0. && altitude>.62){
   float shell=(shellFrame*radial).z;
   float headland=(headlandFrame*radial).z;
   float amount=coastReady*smoothstep(.912,.964,max(shell,headland))*smoothstep(.62,1.48,altitude);
   amount*=1.-smoothstep(45.,116.,length(vViewPosition));
   if(amount>.001){
    bool island=headland>shell;
    mat3 basis=island?headlandFrame:shellFrame;
    vec2 q=(basis*vGroundPosition).xy;
    vec2 ddx=(basis*dx).xy/.05025,ddy=(basis*dy).xy/.05025;
    vec2 wind=mat2(.127,.086,-.086,.127)*q+.032*vec2(mottling,broken)+.053*sin(q.yx*.64);
    vec2 brush=(1.-abs(fract(wind)*2.-1.))*.47+.015;
    if(island)brush.x+=.5;
    vec3 top=textureGrad(coastPaint,brush,ddx*.175,ddy*.175).rgb;
    float light=.5+.5*sin(.21*q.x+.345*q.y+2.7*broken+mottling);
    if(island){
     top*=mix(vec3(.57,1.08,1.36),vec3(1.1,1.36,.91),light);
     top+=vec3(.012,.045,.031);
    }else{
     top*=mix(vec3(.81,.88,.98),vec3(1.06,1.04,.96),light);
    }
    float rock=smoothstep(.028,.218,slope);
    if(rock>.001){
     // Use elevation on the cliff so quartz veins wrap around the face.
     vec2 ledge=vec2(.085*q.x-.046*q.y,.111*altitude+.046*broad+.012*broken);
     vec2 seams=(1.-abs(fract(ledge)*2.-1.))*.466+vec2(.517);
     vec3 slate=textureGrad(coastPaint,seams,vec2(length(dx)*2.6,0.),vec2(0.,length(dy)*2.6)).rgb;
     top=mix(top,slate*vec3(.93,1.13,1.11)+vec3(.021,.036,.052),rock);
    }
    float tread=smoothstep(.023,.73,route.r+.046*(light-.5));
    if(tread>.001){
     vec2 worn=mat2(.152,.081,-.081,.152)*q+.051*vec2(broad,mottling);
     vec2 stones=(1.-abs(fract(worn)*2.-1.))*.462+vec2(.019,.519);
     vec3 track=textureGrad(coastPaint,stones,ddx*.19,ddy*.19).rgb;
     top=mix(top,track*(island?vec3(.79,.98,1.1):vec3(1.05,1.12,1.28)),tread);
    }
    top*=mix(vec3(.59,.73,.83),vec3(1.15,1.14,1.04),.64*dapple+.36*patches);
    top*=1.-.55*contact-.39*bed-.15*verge;
    diffuseColor.rgb=mix(diffuseColor.rgb,top,amount*mix(island?.76:.81,.96,rock));
   }
  }
 `);
}
