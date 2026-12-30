import {Group,Vector3,Matrix4,MeshStandardMaterial,InstancedMesh,DynamicDrawUsage} from '../../../../vendor/three.module.min.js';
import {tangentBasis} from '../../../world/world-data.mjs';
import {LIMPET} from './limpet-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {natureUniforms} from '../../../art/natural-art.mjs';
import {heave} from './limpet-pose.mjs';
const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
export async function loadSpring(loader,site,kit){
 return mountSpring(await loadSculpture(loader,LIMPET,'limpet.task'),site,kit);
}
// Share the four-quadrant Hearth atlas. Local coordinates follow the timber
// through release. A single lookup per fragment leaves the water untouched.
function finishWell(base,atlas,wood){
 const mat=base.clone();
 mat.customProgramCacheKey=()=>!atlas?'shore-plain':wood?'shore-cedar':'shore-shell';
 mat.onBeforeCompile=s=>{
  s.uniforms.natureDay=natureUniforms.natureDay;
  s.fragmentShader='uniform float natureDay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.12,.18,.29)*(1.-natureDay);
   #include <opaque_fragment>`);
  if(!atlas)return;
  s.uniforms.shoreWash={value:atlas};
  const uv=wood?'vec2(position.x*.48,position.z*1.62+position.y*1.39)':
   'vec2(position.x*.68+position.z*.31+position.y*.24,position.z*.69-position.y*.64)';
  s.vertexShader='varying vec2 vShore;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vShore=${uv};`);
  // Mirror each tile and inset edges to avoid pulling in the neighbouring material.
  s.fragmentShader='uniform sampler2D shoreWash; varying vec2 vShore;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 page=abs(fract(vShore)*2.-1.);
   float pigment=texture2D(shoreWash,vec2(${wood?'0.026':'0.526'})+page*.448).r;
   float brush=clamp((pigment-.56)*${wood?'1.48':'1.66'},-.55,.55);
   diffuseColor.rgb*=1.+brush*vec3(.82,1.,1.17);`);
 };
 return mat;
}
export function mountSpring(source,site,kit){
 const root=new Group(),side=tangentBasis(site.normal);
 root.name='Cove spring';
 const X=new Vector3(...side.right),up=new Vector3(...site.normal),Z=new Vector3(...side.forward).negate();
 root.matrixAutoUpdate=false;
 root.matrix.makeBasis(X,up,Z).setPosition(...site.position);
 root.matrixWorldNeedsUpdate=true;
 const paint=new MeshStandardMaterial({vertexColors:true,roughness:.81,side:2});
 const copper=paint.clone();copper.roughness=.49;copper.metalness=.16;
 const wash=kit?.userData?.hearth;
 const masonry=finishWell(paint,wash,false),cedar=finishWell(paint,wash,true);
 // Keep foam, inlays and the raised copper readable in moonlight.
 paint.onBeforeCompile=copper.onBeforeCompile=s=>{
  s.uniforms.natureDay=natureUniforms.natureDay;
  s.fragmentShader='uniform float natureDay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*.24*(1.-natureDay);
   #include <opaque_fragment>`);
 };
 const meshes=new Set(),old=new Set();
 source.traverse(o=>{if(o.isMesh){old.add(o.material);meshes.add(o.geometry)}});
 for(const a of old)a.dispose();
 function take(id,finish=paint){
  const o=source.getObjectByName(id);o.material=finish;o.receiveShadow=true;root.add(o);return o;
 }
 const stone=take('cistern',masonry),far=take('tideline',masonry),orb=take('orb',copper),low=take('buoy-far',copper);
 const snag=take('snag',cedar),stick=take('stick-far',cedar),flow=take('throat'),wake=take('wake');
 const spray=new InstancedMesh(source.getObjectByName('bead').geometry,paint,36);
 spray.instanceMatrix.setUsage(DynamicDrawUsage);spray.frustumCulled=false;spray.name='well-spray';
 root.add(spray);
 const m=new Matrix4(),point=new Vector3(),target={};
 let age=0,draw=0,time=0,crew,active=false,seen=false;
 function update(distance2,clear,dt,reduced,map,pull){
  const operating=pull!=null;
  const near=distance2<((stone.visible?25:21)**2)||operating;
  root.visible=(distance2<46**2||operating)&&map<.3;
  if(!root.visible){seen=false;return}
  if(!seen||reduced)age=clear?2:0;
  else age=clear?Math.min(2,age+dt):0;
  if(!clear)draw=operating?pull:Math.max(0,draw-4*dt);
  else draw=Math.max(draw,ease(age/.27));
  seen=true;
  if(!reduced&&near)time+=dt;
  const toss=ease((age-.26)/.68),rise=ease((age-.49)/.31);
  const angle=.141*draw*(1-toss);
  // Lever about the trapped end, then pitch forward onto the catch shelf.
  snag.rotation.z=angle;
  snag.position.set(-1.17+1.17*Math.cos(angle)+1.16*Math.sin(angle)+.112*draw,
    1.16+1.17*Math.sin(angle)-1.16*Math.cos(angle)+.362*Math.sin(toss*Math.PI)-.377*toss,1.94*toss);
  stick.position.copy(snag.position);stick.quaternion.copy(snag.quaternion);
  const bob=!reduced&&near?.023*Math.sin(time*3.21):0;
  flow.position.y=.492+.385*rise+bob*.42;
  wake.position.y=flow.position.y+.017;
  wake.rotation.y-=reduced?0:dt*(.041+rise*1.72);
  orb.position.y=.544+.463*rise+rise*bob+.216*Math.sin(Math.PI*ease((age-.59)/.43));
  orb.rotation.y=.36*rise+bob*rise*2;
  low.position.copy(orb.position);low.quaternion.copy(orb.quaternion);
  far.visible=low.visible=stick.visible=!near;
  orb.visible=stone.visible=snag.visible=wake.visible=near;
  stone.castShadow=near;
  if(operating&&!crew&&kit)crew=heave(kit,root);
  if(crew){
   crew.root.visible=operating;
   if(operating)crew.pose(snag,draw,age,time,reduced);
  }
  active=operating;
  spray.visible=!reduced&&age>.548&&age<1.56&&near;
  if(spray.visible){
   let count=0;
   for(let i=0;i<36;i++){
    const t=age-.56-(i%5)*.047;
    const dy=t*(2.05+1.41*Math.sin(i*31)-4.91*t);
    if(t<0||dy<0)continue;
    const r=.34+t*(.44+.74*Math.abs(Math.sin(i*17)));
    m.makeScale(.73,1+.49*Math.cos(t*7),.73).setPosition(r*Math.sin(i*2.4),.844+dy,r*Math.cos(i*2.4));
    spray.setMatrixAt(count++,m);
   }
   spray.count=count;spray.instanceMatrix.needsUpdate=true;
  }
 }
 function frame(lens,rect,w,h){
  if(!active)return;
  const size=Math.min(rect.width/5.23,rect.height/4.93,222),range=6.48;
  point.set(.46,.871,.15).applyMatrix4(root.matrix);
  lens.position.copy(point).addScaledVector(Z,4.96).addScaledVector(up,4.16).addScaledVector(X,-.32);
  lens.up.copy(up);lens.lookAt(point);
  lens.fov=360/Math.PI*Math.atan(h/(2*range*size));
  lens.setViewOffset(w,h,w/2-rect.left-rect.width/2,h/2-rect.top-rect.height/2,w,h);
  lens.updateMatrixWorld();snag.updateWorldMatrix(true,false);
  point.set(1.211,1.236,.18).applyMatrix4(snag.matrixWorld).project(lens);
  target.x=(1+point.x)*w/2-rect.left;target.y=(1-point.y)*h/2-rect.top;
  target.r=Math.max(35,size*.38);
  return target;
 }
 return {root,update,frame,dispose(){
  crew?.dispose();root.removeFromParent();spray.dispose();
  for(const g of meshes)g.dispose();
  masonry.dispose();cedar.dispose();
  paint.dispose();copper.dispose();
 }};
}
