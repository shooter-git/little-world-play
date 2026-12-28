import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {LEE} from './lee-art.mjs';

import {unpackPigment} from '../../../characters/atelier-cloth.mjs';
import {HONED} from '../../../world/terrain/causeway-art.mjs';

// Reuse the hand-painted mineral wash from the causeway. A soft fallback
// still shows the original sculpt and pigment if the brush sheet is absent.
async function pigment(){
 const r=await fetch('./assets/stream/'+HONED+'.task');
 if(!r.ok)throw Error('Missing pigment');
 const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const map=unpackPigment(bytes);
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
 return map;
}

export async function shelter(loader,frame,ground){
 const [root,brush]=await Promise.all([loadSculpture(loader,LEE,'lee.task'),pigment().catch(()=>null)]);
 return mountShelter(root,frame,ground,brush);
}

export function mountShelter(root,frame,ground,brush=null){
 root.name='Sunlace';
 root.matrixAutoUpdate=false;
 root.matrix.copy(frame);
 root.matrixWorldNeedsUpdate=true;
 const detail=root.getObjectByName('atoll'),bench=root.getObjectByName('bench');
 const sculpt=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
 const center=new T.Vector3().setFromMatrixPosition(frame),observer={value:new T.Vector3()},clock={value:0},light={value:0};
 const old=new Set();
 root.traverse(o=>{if(o.isMesh){old.add(o.material);o.material=sculpt;}});
 for(const m of old)m.dispose();
 sculpt.customProgramCacheKey=()=>'sunlace-'+!!brush;
 if(brush)sculpt.defines={...sculpt.defines,HONED:1};
 sculpt.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wash:{value:brush},tide:clock,day:light,diver:observer});
  s.vertexShader='varying vec3 reef; varying vec3 centerLine; uniform vec3 diver; uniform float tide;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   // Blade tips trail in the current. Roots and limestone are fixed.
   float tip=color.a<.96 ? max(0.,color.a-.505) : 0.;
   transformed.xz+=tip*vec2(.28,.14)*sin(position.y*2.45+tide*.74+position.z*2.);
   reef=position;
   centerLine=(viewMatrix*vec4(diver,1.)).xyz;`);
  s.fragmentShader='varying vec3 reef; varying vec3 centerLine; uniform float tide,day; uniform sampler2D wash;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float depth=dot(-vViewPosition,centerLine)/max(.01,dot(centerLine,centerLine));
   if(depth>0. && depth<1.){
    float r=length((vViewPosition+depth*centerLine)*vec3(.86,.72,1.))/max(.53,depth);
    float opacity=smoothstep(.8,1.31,r)*smoothstep(1.2,2.18,length(vViewPosition));
    if(opacity<.001||opacity<fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
   }
   #include <map_fragment>`).replace('#include <opaque_fragment>',`
   vec2 p=vec2(reef.x+.31*reef.y,reef.z-.48*reef.y);
   vec2 crest=sin(5.*p+1.34*sin(p.yx*3.+.76*tide)+tide*vec2(.34,-.41));
   float net=1.-smoothstep(.0,.34,abs(crest.x+.72*crest.y));
   float rim=smoothstep(-3.,2.8,reef.y);
   vec3 paint=diffuseColor.rgb;
   float rock=1.-step(.1,vColor.a);
   float scallop=step(.1,vColor.a)*(1.-step(.47,vColor.a));
   float rays=sin(vColor.a*890.+.56*sin(reef.y*36.));
   paint*=1.+scallop*(.36*rays+.18*rays*rays);
   float lee=1.-.26*rock*(1.-smoothstep(-.7,.49,reef.y));
   paint*=lee;
   #ifdef HONED
    // Two overlapping, offset directions hide the stroke repeats across
    // horizontal faces and undercuts. Warm lichen catches the strongest ridges.
    vec2 q=vec2(reef.x-.42*reef.y,reef.z+.68*reef.y);
    float grain=texture2D(wash,q*.85).r-.69;
    float veil=texture2D(wash,vec2(reef.x+reef.y*.54,reef.z-reef.y*.48)*.66).r-.69;
    float stain=.61*grain+.82*veil;
    float edge=smoothstep(.037,.118,stain);
    paint*=clamp(1.+stain*mix(2.75,5.4,rock),.46,1.65);
    paint+=rock*(edge*vec3(.11,.101,.019)+vec3(.011,.046,.048)*smoothstep(.01,.09,-stain));
   #endif
   float scatter=(1.-abs(dot(normal,normalize(vViewPosition))));
   float glint=scatter*scatter*scatter;
   vec3 base=outgoingLight*.24+paint*(vec3(.041,.078,.114)+day*(vec3(.31,.30,.33)+vec3(.48,.30,.19)*rim+net*vec3(.71,.61,.29)));
   outgoingLight=base+glint*day*(vec3(.13,.094,.053)*rock+.32*paint);
   #include <opaque_fragment>`);
 };
 const sand=ground?.visitFace&&sandLight(frame,ground,clock,light);
 if(sand)root.add(sand);
 return {root,update(pos,time,reduced,day){
  const d2=center.distanceToSquared(pos);
  root.visible=d2<46*46;
  detail.visible=d2<(detail.visible?22*22:19*19);bench.visible=!detail.visible;
  if(sand)sand.visible=d2<23*23&&day>.035;
  observer.value.copy(pos);clock.value=reduced?0:time;light.value=day;
 },dispose(){
  root.removeFromParent();sculpt.dispose();brush?.dispose();sand?.material.dispose();
  root.traverse(o=>o.geometry?.dispose());
 }};
}

// Replay just the underlying triangles so that the moving light stays on
// the seabed, including where it drops steeply away from the shelter.
function sandLight(frame,ground,clock,light){
 const inverse=frame.clone().invert(),seen=new Set(),vertices=[];
 const v=new T.Vector3(),dir=[];
 function capture(a,b,c,indices){
  const key=indices.join(',');
  if(seen.has(key))return;
  seen.add(key);
  for(const point of [a,b,c]){
   v.copy(point).applyMatrix4(inverse);vertices.push(v.x,v.y,v.z);
  }
 }
 for(let z=-9;z<=9;z++)for(let x=-9;x<=9;x++){
  v.set(x,0,z).applyMatrix4(frame).normalize().toArray(dir);
  ground.visitFace(dir,capture);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 const material=new T.ShaderMaterial({
  uniforms:{day:light,tide:clock},transparent:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec3 bed;
   void main(){bed=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 bed;uniform float day,tide;
   void main(){
    vec2 p=bed.xz+bed.y*vec2(.31,-.48);
    vec2 crest=sin(5.*p+1.34*sin(p.yx*3.+.76*tide)+tide*vec2(.34,-.41));
    float gap=abs(crest.x+.72*crest.y);
    float sun=(1.-smoothstep(.0,.18,gap))+.38*(1.-smoothstep(.0,.48,gap));
    float shade=(1.-smoothstep(.35,1.85,abs(abs(bed.x)-3.)))*(1.-smoothstep(3.8,6.,abs(bed.z)));
    float fade=(1.-smoothstep(4.3,7.6,length(bed.xz)))*day;
    vec3 gold=mix(vec3(.19,.31,.42),vec3(1.,.79,.34),smoothstep(.03,.43,sun));
    gl_FragColor=vec4(mix(gold,vec3(.011,.085,.143),shade),fade*max(.22+.46*sun,.62*shade));
    #include <colorspace_fragment>
   }`
 });
 material.forceSinglePass=true;
 return new T.Mesh(geometry,material);
}
