// Copperwind · the bank below the two telltales. Geometry and exact footings
// stream together only on approach. No sampling or CPU wind in the frame loop.
import * as T from '../../../../vendor/three.module.min.js';
import {FESCUE,BOTANY} from './fescue-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

function* planting(scene,sheet){
 const root=new T.Group(),wind={value:0},gust={value:0};
 root.name='Copperwind meadow';
 const pigment=new T.MeshLambertMaterial({map:sheet,alphaTest:.34,side:T.DoubleSide,vertexColors:true});
 pigment.customProgramCacheKey=()=> 'fescue-3';
 pigment.onBeforeCompile=sh=>{
  sh.uniforms.windPhase=wind;sh.uniforms.gust=gust;
  // Thin leaves catch light on both sides. Restore the interpolated up vector.
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;');
  sh.vertexShader='uniform float windPhase, gust;\n'+sh.vertexShader
  .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.84));')
  .replace('#include <project_vertex>',`
   vec3 p=instanceMatrix[3].xyz;
   float phase=windPhase+p.z*1.4+p.x*.31;
   float h=max(0.,position.y);
   float sway=gust*h*h*(.16*sin(phase)+.043*cos(phase*2.34));
   // The displacement lives in the local horizontal plane. Apply before
   // projection, with all roots below ground fixed in both axes.
   float rake=clamp(2.*h,0.,1.);
   vec2 leeward=normalize(vec2(instanceMatrix[0].x,instanceMatrix[2].x));
   vec2 forward=vec2(-leeward.y,leeward.x);
   transformed.xz+=forward*sway-leeward*(.186*h+.026*rake);
   #include <project_vertex>`);
 };
 const beds=scene.userData.beds;
 const meshes=[];
 for(const [name,points] of Object.entries(beds)){
  const model=scene.getObjectByName(name);
  const mesh=new T.InstancedMesh(model.geometry,pigment,points.length);
  mesh.name=name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  const m=mesh.instanceMatrix.array;
  const tint=new Float32Array(points.length*3);
  for(let i=0;i<points.length;i++){
   const [x,y,z,size,yaw,tone]=points[i],s=size*.01,j=i*16;
   const angle=yaw*(Math.PI*2/256),a=s*Math.cos(angle),b=s*Math.sin(angle);
   // Matrix4 initialises these transforms as identity. Replace just the
   // two yaw columns, upright scale and measured translation, once.
   const post=Math.hypot(Math.abs(x/128)-3,z/128);
   const flower=name==='poppy'||name==='yarrow';
   const fan=flower?1:name==='sorrel'?1.09:1.32;
   const spread=Math.min(fan,(post-.155)/(.98*s));
   m[j]=a*spread;m[j+2]=-b*spread;m[j+5]=s*(1.38-tone*.0036)*(flower?1.14:1);m[j+8]=b*spread;m[j+10]=a*spread;
   m[j+12]=x/128;m[j+13]=y/128;m[j+14]=z/128;
   const v=tone*.01;tint[i*3]=v;tint[i*3+1]=v*.8+.18;tint[i*3+2]=1.08-.2*v;
  }
  mesh.instanceColor=new T.InstancedBufferAttribute(tint,3);
  // The surveyed envelope includes .65 m for the maximum wind displacement.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-2,0),22);
  root.add(mesh);meshes.push(mesh);
  yield;
 }
 const materials=new Set(scene.children.map(m=>m.material));
 for(const m of materials)m.dispose();
 // A 9 cm grid bakes the soft light falloff below each shoot. Its XZ
 // plane is the landing frame, so every stamp follows the actual hillside.
 const side=256,mask=new Uint8Array(side*side);
 function stamp(x,z,r){
  const u=side*(.5+x/24)-.5,v=side*(.5+z/24)-.5,radius=r*side/24;
  for(let y=Math.ceil(v-radius);y<=v+radius;y++){
   for(let j=Math.ceil(u-radius);j<=u+radius;j++){
    const k=y*side+j;
    const w=Math.max(0,1-((j-u)**2+(y-v)**2)/(radius*radius));
    mask[k]+=Math.round((255-mask[k])*.80*w*w);
   }
  }
 }
 for(const [kind,points] of Object.entries(beds)){
  const radius=(kind==='poppy'||kind==='yarrow') ? .26 : .45;
  for(const [x,,z,size] of points)stamp(x/128,z/128,radius*size*.01);
  yield;
 }
 for(const x of [-3,3])stamp(x,0,.56);
 const imprint=new T.DataTexture(mask,side,side,T.RedFormat);
 imprint.minFilter=T.LinearMipmapLinearFilter;imprint.magFilter=T.LinearFilter;
 imprint.generateMipmaps=true;imprint.needsUpdate=true;
 return {root,imprint,update(range,time,reduced){
  root.visible=range<46*46;
  if(!root.visible)return;
  wind.value=time*2;gust.value=reduced?0:1;
  // The survey places the ten original seed heads first. Retain only
  // those at the switch, instead of dropping 375 plants in one frame.
  const portion=(1-.74*T.MathUtils.smoothstep(range,13*13,39*39))*
   (1-T.MathUtils.smoothstep(range,36*36,46*46));
  for(let i=0;i<meshes.length;i++){
   const m=meshes[i],seeds=m.name==='yarrow'?6:m.name==='poppy'?4:0;
   m.count=seeds+Math.round((m.instanceMatrix.count-seeds)*portion);
  }
 },dispose(){
  root.removeFromParent();
  for(const mesh of meshes){mesh.dispose();mesh.geometry.dispose()}
  imprint.dispose();pigment.dispose();sheet?.dispose();
 }};
}
// Make each species a separate task on approach, before the near display.
export async function plantBank(scene,sheet=null){
 const queue=planting(scene,sheet);
 for(;;){
  const {value,done}=queue.next();
  if(done)return value;
  await new Promise(res=>setTimeout(res,0));
 }
}
export async function loadBank(loader,prepare){
 const [kit,paint]=await Promise.allSettled([
  loadSculpture(loader,FESCUE,'fescue.task'),
  new T.TextureLoader().loadAsync('./assets/stream/'+BOTANY+'.webp')
 ]);
 const scene=kit.value,sheet=paint.value;
 let bank;
 try{
  if(!scene||!sheet)throw kit.reason||paint.reason;
  sheet.colorSpace=T.SRGBColorSpace;sheet.flipY=false;
  bank=await plantBank(scene,sheet);
  await prepare(bank.root);
  return bank;
 }catch(e){
  if(bank)bank.dispose();
  else{
   sheet?.dispose();
   const materials=new Set();
   scene?.traverse(m=>{if(m.isMesh){m.geometry.dispose();materials.add(m.material)}});
   for(const material of materials)material.dispose();
  }
  throw e;
 }
}
