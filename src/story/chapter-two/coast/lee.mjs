import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {LEE} from './lee-art.mjs';

export async function shelter(loader,frame,ground){
 return mountShelter(await loadSculpture(loader,LEE,'lee.task'),frame,ground);
}

export function mountShelter(root,frame,ground){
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
 sculpt.customProgramCacheKey=()=>'sunlace';
 sculpt.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{tide:clock,day:light,diver:observer});
  s.vertexShader='varying vec3 reef; varying vec3 centerLine; uniform vec3 diver;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   reef=position;
   centerLine=(viewMatrix*vec4(diver,1.)).xyz;`);
  s.fragmentShader='varying vec3 reef; varying vec3 centerLine; uniform float tide,day;\n'+s.fragmentShader.replace('#include <map_fragment>',`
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
   outgoingLight=outgoingLight*.36+diffuseColor.rgb*(vec3(.04,.09,.13)+day*(vec3(.28,.33,.34)+vec3(.38,.28,.18)*rim+net*vec3(.55,.64,.5)));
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
  root.removeFromParent();sculpt.dispose();sand?.material.dispose();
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
    float sun=1.-smoothstep(.0,.29,abs(crest.x+.72*crest.y));
    float shade=(1.-smoothstep(.35,1.85,abs(abs(bed.x)-3.)))*(1.-smoothstep(3.8,6.,abs(bed.z)));
    float fade=(1.-smoothstep(4.3,7.6,length(bed.xz)))*day;
    gl_FragColor=vec4(mix(vec3(1.,.96,.62),vec3(.016,.12,.13),shade),fade*max(.36*sun,.54*shade));
    #include <colorspace_fragment>
   }`
 });
 material.forceSinglePass=true;
 return new T.Mesh(geometry,material);
}
