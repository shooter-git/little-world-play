import * as T from '../../../../vendor/three.module.min.js';
import {BIOMES} from '../../../world/world-data.mjs';
// A tangent projection centred on the mill keeps the paths continuous
// across triangle and texture seams. Only the meadow gets this wash.
export function paintClover(shader,data){
 const [x,,z]=BIOMES.find(b=>b.id==='clover').normal;
 shader.uniforms.leaAxis={value:new T.Vector2(x,z)};
 shader.uniforms.leaSheet=data.mead??={value:null};
 shader.uniforms.leaFade=data.pastureFade??={value:0};
 shader.fragmentShader='uniform vec2 leaAxis;uniform sampler2D leaSheet;uniform float leaFade;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  if(leaFade>0.){
   float fieldMask=smoothstep(.902,.956,dot(radial.xz,leaAxis))*smoothstep(.7,2.,altitude);
   fieldMask*=1.-smoothstep(.085,.32,slope);
   vec2 ds=vec2(dot(dx.xz,vec2(leaAxis.y,-leaAxis.x)),dx.y)/.05025;
   vec2 dt=vec2(dot(dy.xz,vec2(leaAxis.y,-leaAxis.x)),dy.y)/.05025;
   if(fieldMask>.001){
    vec2 p=vec2(dot(vGroundPosition.xz,vec2(leaAxis.y,-leaAxis.x)),vGroundPosition.y);
    vec2 seed=mat2(.26,-.17,.17,.26)*p+.045*sin(p.yx*2.24+terrainTex.g)+.16*vec2(broad,broken);
    vec2 rut=mat2(.139,.19,-.19,.139)*p+.061*sin(p*1.7+terrainTex.r);
    vec2 sod=(1.-abs(2.*fract(seed)-1.))*.472+.014;
    vec2 laneUv=(1.-abs(2.*fract(rut)-1.))*.472+vec2(.514,.014);
    vec3 leaf=textureGrad(leaSheet,sod,ds*.36,dt*.36).rgb;
    vec3 loam=textureGrad(leaSheet,laneUv,ds*.235,dt*.235).rgb;
    float edge=smoothstep(.245,.728,route.r+.38*(loam.r-.43)-.54*(leaf.g-.31)+.07*wear);
    vec3 hay=leaf*vec3(.91,1.07,.73)+vec3(.028,.037,.017);
    vec3 turfColour=mix(hay,vec3(.48,.44,.097),.145+.31*dapple);
    vec3 track=loam*vec3(1.,1.47,1.84)+vec3(.024,.024,.025);
    vec3 ink=mix(turfColour,track,edge);
    ink*=mix(vec3(.48,.68,.79),vec3(1.27,1.15,.99),.56*dapple+.44*patches);
    ink*=1.-.45*contact-.36*bed-.24*verge;
    diffuseColor.rgb=mix(diffuseColor.rgb,ink,fieldMask*.92*leaFade);
   }
  }
 `);
}
