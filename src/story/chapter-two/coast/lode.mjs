import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {LODE} from './lode-art.mjs';
import {coastPoint} from '../../../world/coast-data.mjs';

// The route follows the submerged current. Geographical north is across the road.
export async function gallery(loader,site,ground){
 return mountGallery(await loadSculpture(loader,LODE,'lode.task'),site,ground);
}
export function mountGallery(root,site,ground){
 root.name='Undertide';
 const up=new T.Vector3(...site.normal),forward=new T.Vector3(...coastPoint(.65,10)).projectOnPlane(up).normalize();
 const center=new T.Vector3(...site.position),side=forward.clone().cross(up);
 root.matrixAutoUpdate=false;
 root.matrix.makeBasis(side,up,forward.negate()).setPosition(center);
 const inv=root.matrix.clone().invert(),m=new T.Matrix4(),direction=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3();
 const silk=root.getObjectByName('silk'),near=root.getObjectByName('arcade'),far=root.getObjectByName('arcade-low');
 const player={value:new T.Vector3()},time={value:0},sun={value:1},read={value:0};
 const wall=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
 const satin=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const originals=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  originals.add(o.material);o.material=o===silk?satin:wall;
 });
 for(const old of originals)old.dispose();
 wall.customProgramCacheKey=()=>'current-gallery';
 wall.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{diver:player,drift:time,day: sun,traced:read});
  sh.vertexShader='varying vec3 stone; varying vec3 sight; uniform vec3 diver;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   stone=position; sight=(viewMatrix*vec4(diver,1.)).xyz;`);
  sh.fragmentShader='varying vec3 stone; varying vec3 sight; uniform float day,drift,traced;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   float d=dot(-vViewPosition,sight)/max(.01,dot(sight,sight));
   if(d>0. && d<.99) {
    vec3 offset=-vViewPosition-d*sight;
    float gap=length(offset*vec3(.86,.62,1.))/max(.45,d);
    float edge=smoothstep(2.1,2.85,length(vViewPosition));
    if(edge<.001||gap<1.24)discard;
    if(edge*smoothstep(1.24,1.74,gap)<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
   }
   #include <map_fragment>`).replace('#include <opaque_fragment>',`
   vec2 p=vec2(stone.x+.42*stone.y,stone.z-.67*stone.y);
   vec2 w=sin(p*4.+1.7*sin(p.yx*2.6+drift*.48)+drift*vec2(.21,-.64));
   float pool=smoothstep(.67,1.,1.-abs(.55*w.x+.52*w.y));
   float rim=smoothstep(-.4,4.6,stone.y);
   float under=smoothstep(.0,.24,stone.y-stone.z*.06);
   float mottling=1.+.067*sin(25.*p.x+sin(p.y*38.))*sin(p.y*30.)+.09*w.y;
   vec3 honey=diffuseColor.rgb*mottling;
   outgoingLight=(.55+.45*under)*(outgoingLight*.24+honey*(vec3(.013,.058,.089)+day*(vec3(.16,.24,.27)+vec3(.25,.19,.1)*rim+pool*vec3(.48,.56,.36))));
   if(abs(stone.x)<.74&&stone.y<.38&&vColor.g>.67)outgoingLight+=vec3(.34,.86,.63)*(.32+traced);
   #include <opaque_fragment>`);
 };
 silk.name='Oiled silk';
 silk.frustumCulled=false;
 const bend={value:1};
 satin.customProgramCacheKey=()=>'oiled-silk';
 satin.onBeforeCompile=sh=>{
  sh.uniforms.drift=time;sh.uniforms.bend=bend;
  sh.vertexShader='uniform float drift,bend;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float u=position.x;
   float a=10.*u-3.6*drift;
   transformed.z+=u*(.106*sin(a)+position.y*sin(a*1.3));
   transformed.y+=u*(.122*sin(a+.6)+.087*sin(u*5.-drift));
   transformed.x*=2.04;
   transformed.z+=bend*(.86*sin(u*3.13)+.22*u);`);
 };
 // A thin projected patch follows the rendered triangles, including the cross slope.
 const sand=ground&&makeSand(root,inv,ground,time,sun);
 // Rest the front edge on the lamp collar and let the ribbon turn into the flow.
 const here=new T.Vector3();
 return {root,update(p,clock,reduced,flow,light,day,passage){
  here.fromArray(p.position);
  const distance=here.distanceTo(center);
  root.visible=distance<46;
  if(!root.visible)return;
  near.visible=distance<(near.visible?25:21);far.visible=!near.visible;
  if(sand)sand.visible=near.visible;
  player.value.copy(here).addScaledVector(up,-.27);
  time.value=reduced?0:clock;sun.value=day;read.value=passage?1:0;
  silk.visible=!!light?.visible&&!!flow;
  if(!silk.visible)return;
  silk.position.set(0,.22,0).applyMatrix4(light.matrixWorld).applyMatrix4(inv);
  direction.fromArray(flow).transformDirection(inv);
  across.set(0,1,0).cross(direction).normalize().negate();
  const lateral=normal.copy(silk.position).sub(here.copy(player.value).applyMatrix4(inv)).dot(across);
  if(reduced)bend.value=lateral<0?-1:1;
  else bend.value=T.MathUtils.clamp(lateral*4,-1,1);
  normal.crossVectors(across,direction);
  silk.quaternion.setFromRotationMatrix(m.makeBasis(direction,normal,across));
 },dispose(){
  root.removeFromParent();sand?.material.dispose();wall.dispose();satin.dispose();
  root.traverse(o=>o.geometry?.dispose());
 }};
}

function makeSand(root,inv,ground,time,sun){
 const geom=new T.PlaneGeometry(11,16,22,32).rotateX(-Math.PI/2),pos=geom.attributes.position;
 const v=new T.Vector3(),n=[];
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).applyMatrix4(root.matrix).normalize().toArray(n);
  v.multiplyScalar(ground.radiusAt(n)+.018).applyMatrix4(inv);
  pos.setXYZ(i,v.x,v.y,v.z);
 }
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 mat.customProgramCacheKey=()=>'channel-bed';
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{day:sun,drift:time});
  sh.vertexShader='varying vec2 patchPos;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   patchPos=position.xz;`);
  sh.fragmentShader='varying vec2 patchPos; uniform float day,drift;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=patchPos;
   vec2 w=sin(p*4.+1.7*sin(p.yx*2.6+drift*.48)+drift*vec2(.21,-.64));
   float web=(1.-smoothstep(.0,.24,abs(w.x+.67*w.y)))*day*(.64+.28*w.y);
   float shade=1.-smoothstep(.35,1.73,length(vec2(abs(p.x)-2.54,p.y-clamp(floor(p.y/3.8+.5),-1.,1.)*3.8)));
   float edge=1.-smoothstep(.69,1.,max(abs(p.x)/5.5,abs(p.y)/8.));
   float seal=1.-smoothstep(.62,1.06,length(vec2(p.x,p.y-clamp(floor(p.y/1.63+.5),-1.,1.)*1.63)));
   shade=max(shade,seal);
   float wet=.35+.24*sin(1.73*p.y+.38*w.x);
   outgoingLight=mix(vec3(.028,.13,.12),vec3(1.,.89,.52),wet*day)+web*vec3(.94,1.,.66);
   outgoingLight*=1.-shade*.96;
   diffuseColor.a=edge*(.24+.47*shade+.22*web);
   #include <opaque_fragment>`);
 };
 const patch=new T.Mesh(geom,mat);patch.name='Rippling sand';root.add(patch);
 return patch;
}
