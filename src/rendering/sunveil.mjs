// Light in suspension. Two small transparent batches, no framebuffer reads.
// The camera can turn freely: both fields repeat in world metres, not screen space.
import {Vector3,BufferGeometry,Float32BufferAttribute,ShaderMaterial,AdditiveBlending,Points,Mesh,DoubleSide} from '../../vendor/three.module.min.js';
import {WORLD_RADIUS} from '../world/world-data.mjs';

const vertex=`
uniform float tide,day,radius,light,calm;
uniform vec3 diver,beam,vertical;
varying vec3 ink;
varying float weight;
#ifdef RAY
attribute vec3 seed;
varying vec2 strip;
#endif
void main(){
#ifdef RAY
 // The lower vertices follow the same refracted direction as the surface.
 vec3 delta=mod(seed-cameraPosition+15.,30.)-15.;
 // Scatter a light patch across the local tangent, even above shallow sand.
 vec3 centre=cameraPosition+delta;
 float salt=fract(seed.z*9.9);
 vec3 side=cross(beam,delta);
 float spread=length(side);
 side/=max(.001,spread);
 float h=radius-length(centre);
 vec3 target=centre+beam*(h/max(.6,dot(vertical,beam)));
 vec3 v=target-beam*(position.y*24.-.48);
 float width=(.6+1.56*salt)*(.62+position.y*1.13);
 v+=side*(position.x*width+.18*sin(tide*.46+seed.y));
 strip=vec2(position.x,position.y);
 float d=length(delta);
 weight=day*(1.-smoothstep(9.,14.9,d))*smoothstep(1.4,3.5,spread);
 weight*=1.-smoothstep(15.,28.,h);
 ink=vec3(.63,.98,.88)*(.59+.35*salt);
#else
 vec3 delta=mod(position-cameraPosition+7.,14.)-7.;
 float salt=fract(position.z*13.);
 vec3 v=cameraPosition+delta+.13*sin(vec3(.45,.27,.4)*tide+position.yzx);
 float d=length(delta),depth=radius-length(v);
 float touch=1.-smoothstep(.42,2.2+light*1.2,length(v-diver));
 float dusk=max(1.-day,smoothstep(8.,31.,depth));
 float wake=touch*dusk;
 float pulse=.72+.28*sin(tide*(.68+salt)+position.x*3.);
 weight=(1.-smoothstep(4.7,6.95,d))*smoothstep(.64,1.46,d)*smoothstep(.1,.64,depth);
 weight*=pulse*(.36+.48*salt+1.3*wake)*calm;
 ink=mix(vec3(1.,.96,.61),vec3(.14,.89,1.),dusk);
 gl_PointSize=clamp((4.+salt*7.+wake*13.)/max(.5,d),1.3,8.);
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`;
const fragment=`
varying float weight;
varying vec3 ink;
#ifdef RAY
varying vec2 strip;
#endif
void main(){
#ifdef RAY
 float edge=1.-abs(strip.x);
 float soft=edge*edge*smoothstep(0.,.075,strip.y)*(1.-smoothstep(.025,1.,strip.y));
 float fleck=.76+.19*sin(strip.x*12.)+.05*sin(strip.x*32.);
 float a=.34*soft*fleck;
#else
 float r=length(gl_PointCoord-.5);
 float a=.65*(1.-smoothstep(.01,.38,r))+.21*(1.-smoothstep(.08,.5,r));
#endif
 gl_FragColor=vec4(ink,min(1.,weight*a));
}`;
export function createVeil(scene){
 const u={tide:0,day:0,light:0,calm:1,radius:WORLD_RADIUS,diver:new Vector3(),vertical:new Vector3(),beam:new Vector3()};
 for(const key in u)u[key]={value:u[key]};
 let rand=1377;
 const random=()=>((rand=Math.imul(rand,1664525)+1013904223>>>0)/4294967296);
 function make(ray,count){
  const geo=new BufferGeometry(),positions=[],seeds=[],indices=[];
  for(let i=0;i<count;i++){
   const x=random()*30,y=random()*30,z=random()*30;
   if(!ray){positions.push(x,y,z);continue}
   for(const a of [-1,1])for(const b of [0,1]){
    positions.push(a,b,0);seeds.push(x,y,z);
   }
   const j=i*4;
   indices.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  if(ray){geo.setIndex(indices);geo.setAttribute('seed',new Float32BufferAttribute(seeds,3))}
  const mat=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:u,
   defines:ray?{RAY:1}:{},transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide});
  mat.forceSinglePass=true;
  const obj=ray?new Mesh(geo,mat):new Points(geo,mat);
  obj.name=ray?'Sun threads':'Sea sparks';
  obj.frustumCulled=false;obj.renderOrder=3;obj.visible=false;scene.add(obj);return obj;
 }
 const sun=make(true,54),stars=make(false,510);
 let next=0,assist=false;
 return {
  update(inside,pos,direction,day,time,reduced,tier,lit){
   if(!inside){stars.visible=sun.visible=false;return}
   if(time>=next){
    next=time+1;
    try{assist=localStorage.getItem('little-world.silt')==='reduced'}catch{}
   }
   const low=tier==='performance',depth=WORLD_RADIUS-pos.length();
   stars.visible=!assist;sun.visible=day>.06&&depth<25;
   stars.geometry.setDrawRange(0,low?240:510);
   sun.geometry.setDrawRange(0,(low?42:54)*6);
   u.calm.value=reduced?.38:1;
   u.day.value=day*(1-Math.min(1,Math.max(0,(depth-14)/11)));
   u.tide.value=reduced?0:time;
   u.diver.value.copy(pos);u.light.value=lit?1:0;
   const normal=u.vertical.value.copy(pos).normalize();
   u.beam.value.copy(direction).projectOnPlane(normal).multiplyScalar(.76).add(normal).normalize();
  },
  dispose(){for(const obj of [sun,stars]){obj.removeFromParent();obj.material.dispose();obj.geometry.dispose()}}
 };
}
