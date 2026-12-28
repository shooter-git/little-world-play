import * as T from '../../../vendor/three.module.min.js';
import {FAIRWEEK} from './fairweek-art.mjs';

// No extra point lights or transparent passes. The UV charts identify the
// hanging linen, turned oak, bronze and lantern glass in a single draw.
export async function loadLoom(){
 try{
  const sheet=await new T.TextureLoader().loadAsync('./assets/stream/'+FAIRWEEK.cloth+'.webp');
  sheet.flipY=false;sheet.colorSpace=T.SRGBColorSpace;sheet.name='The Four Seasons · embroidery';
  return sheet;
 }catch{return null;}
}
export function gateMaterial(sheet,clock,light,hero){
 const m=new T.MeshStandardMaterial({name:'Fairweek · oak and bright linen',vertexColors:true,side:T.DoubleSide,map:sheet,roughness:.73});
 m.customProgramCacheKey=()=>'fairweek-v2';
 m.onBeforeCompile=s=>{
  s.uniforms.fairHero=hero;s.uniforms.fairTime=clock;s.uniforms.fairLight=light;
  s.vertexShader='uniform vec3 fairHero;varying vec3 fairLook;uniform float fairTime;varying vec2 fairChart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   fairChart=uv;
   fairLook=(viewMatrix*vec4(fairHero+normalize(fairHero)*.875,1.)).xyz;
   if(uv.y<.51){
    float fall=clamp((uv.y-.012)/.477,0.,1.);
    float shake=sin(2.5*fairTime-position.x*3.8+uv.y*4.1);
    float puff=.48+.34*sin(fairTime*1.38-position.x*1.1)+.18*shake;
    float rise=fall*fall*puff;
    transformed.z+=.216*rise;
    transformed.x+=rise*.039;
    transformed.y+=.087*rise*puff;
   }
  `);
  s.fragmentShader='varying vec3 fairLook;uniform float fairLight;varying vec2 fairChart;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   // Cut a soft window only where the post is between eye and walker.
   // Fragments outside the sightline keep their original depth and colour.
   vec3 viewPoint=-vViewPosition;
   float progress=dot(viewPoint,fairLook)/max(.001,dot(fairLook,fairLook));
   if(progress>0. && progress<1.08){
    vec3 ray=viewPoint-progress*fairLook;
    float radius=length(ray*vec3(1.,.53,1.))/max(progress,.35);
    float keep=max(smoothstep(.64,.79,radius),smoothstep(.995,1.065,progress));
    if(keep<1. && keep<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
   }
   #ifdef USE_MAP
    vec3 cloth=texture2D(map,fairChart*vec2(1.,2.)).rgb;
    if(fairChart.y<.51){
     float t=clamp((fairChart.y-.011)/.478,0.,1.);
     float u=abs(fract(fairChart.x*4.)-.5);
     float seam=.476*(1.-.98*pow(t,2.55))-u;
     float edge=1.-smoothstep(.017,.033,seam);
     float stitch=smoothstep(.035,.04,seam)*(1.-smoothstep(.051,.057,seam))*step(.32,fract(t*22.));
     diffuseColor.rgb*=mix(cloth,vec3(1.,.62,.19),max(.64*edge,stitch));
    }
    else diffuseColor.rgb*=.89+.26*cloth.r;
   #else
    if(fairChart.y<.51)diffuseColor.rgb*=mix(vec3(.04,.35,.36),vec3(.93,.33,.095),step(.5,fract(fairChart.x*2.)));
   #endif
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float glass=step(.942,fairChart.y);
   totalEmissiveRadiance+=diffuseColor.rgb*mix(.055+.12*fairLight,.86+1.12*(1.-fairLight),glass);
  `);
 };
 return m;
}
export function selectGate(mesh,viewer,tier){
 const {gate}=mesh.userData;
 const range=tier==='performance'?18:tier==='balanced'?24:32;
 mesh.geometry=viewer.distanceToSquared(gate.at)>(range+(mesh.geometry===gate.near?3:0))**2?gate.far:gate.near;
}
