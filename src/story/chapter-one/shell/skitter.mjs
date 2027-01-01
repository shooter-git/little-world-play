// Shell Cove. Small shore colonies in the tangent frame of Nori's boardwalk.
// Ambient reactions use visible party feet. They never write expedition state.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SKITTER} from './skitter-art.mjs';
import {bend} from './pier-layout.mjs';
import {brushContact} from '../clover/meadow.mjs';

const colonies=[
 // Board station, signed offset, size, turn away from the deck normal.
 [7.35,-3.3,.96,.14],[10.7,3.49,.96,-.24],[16.5,-3.28,1.08,-.14],
 [20.2,4.17,1.04,.27],[24.4,3.01,.78,-.17],[29.4,-3.81,.8,-.2],
 [38.7,3.46,1.01,.41],[42.2,-3.45,1.04,-.27],[48.2,3.76,1.09,-.07]
];
const ease=T.MathUtils.smoothstep;
export function refuge(worldFrame,ground,z,offset,size,yaw){
 const up=new T.Vector3(0,1,0),m=worldFrame.clone();
 m.multiply(new T.Matrix4().makeTranslation(bend(z)+offset,0,z));
 m.multiply(new T.Matrix4().makeRotationY(yaw-Math.sign(offset)*Math.PI/2));
 const base=new T.Vector3().setFromMatrixPosition(m).normalize();
 const hit=ground.sample(base.toArray());
 up.fromArray(hit.normal);
 const dir=new T.Vector3(0,0,1).transformDirection(m).projectOnPlane(up).normalize();
 m.makeBasis(new T.Vector3().crossVectors(up,dir),up,dir);
 return m.setPosition(...hit.position).scale(new T.Vector3().setScalar(size));
}
function pigment(plant,contacts,clock,light){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.72});
 mat.customProgramCacheKey=()=>plant?'sea-oats':'hermit';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,contacts.uniforms,{tideClock:clock,shoreDay:light});
  s.fragmentShader='uniform float shoreDay; varying vec3 wash;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float brush=sin(dot(wash,vec3(139.,77.,31.))+1.6*sin(wash.z*113.));
   float fleck=sin(wash.x*219.+wash.z*145.)*sin(wash.y*174.+wash.z*191.);
   diffuseColor.rgb*=.99+.046*brush+.105*fleck;
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=mix(.008,.14,shoreDay)*vColor.rgb;
   #include <opaque_fragment>
  `);
  s.vertexShader=(plant?brushContact:'attribute vec4 posture;\n')+'uniform float tideClock; varying vec3 wash;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   wash=position;
   float id=floor(16.*uv.x+.5);
   ${plant?`
   if(id>.5){
    vec3 delta=nearestBoot((instanceMatrix*vec4(position,1.)).xyz);
    float push=1.-smoothstep(.0,1.15,length(delta));
    float h=max(0.,position.y);
    transformed.xz+=h*(push*(delta*mat3(instanceMatrix)).xz+.102*h*vec2(sin(tideClock*1.83+instanceMatrix[3].y+position.x),.16));
    transformed.y-=h*push*.48;
   }`:`
   float hide=posture.x,stepPhase=posture.y,pace=posture.z,idle=posture.w;
   float bob=.006*pace*abs(sin(stepPhase))+.002*sin(2.*idle);
   float plant=step(.5,id)*step(id,9.5)*step(3.5,id);
   transformed.y+=bob*(1.-plant)*(1.-hide);
   if(id<.5){
    transformed.y-=.031*hide;
    transformed.z+=.018*hide;
    transformed.x+=.008*pace*sin(stepPhase);
   }else{
    transformed.z-=hide*(id<1.5?.019:id<3.5?.012:id<9.5?.024:.068);
    transformed.y-=hide*(id<3.5?.061:id<9.5?.035:.018);
    if(id>1.5&&id<3.5){
     float k=smoothstep(.16,.25,position.y);
     transformed.x+=k*(1.-hide)*.013*sin(idle+id);
     transformed.y+=k*.01*sin(idle*.86)-k*.013*hide;
    }else if(id>3.5&&id<9.5){
     float swing=stepPhase+mod(id,2.)*3.141593;
     transformed.z-=.044*uv.y*pace*cos(swing);
     transformed.x+=.033*uv.y*pace*sin(idle*.58)*cos(swing);
     transformed.y+=.044*uv.y*pace*max(0.,sin(swing))+bob*(1.-uv.y)*(1.-hide);
     transformed.x*=1.-.45*hide*uv.y;
     transformed.y=max(transformed.y,.001);
    }else if(id>9.5){
     transformed.x*=1.-.28*hide;
     transformed.y+=smoothstep(.13,.22,position.z)*(1.-hide)*(.017*sin(idle+id*2.)+.012*pace*sin(stepPhase+id));
    }
   }`}
  `);
 };
 return mat;
}
export async function loadShore(loader,jetty,scene,ground,contacts,closed){
 const art=await loadSculpture(loader,SKITTER,'skitter.task');
 if(closed()){
  for(const m of art.children){m.geometry.dispose();m.material.dispose();}
  return;
 }
 return mountShore(art,jetty.out.matrix,scene,ground,contacts);
}
export function mountShore(art,frame,scene,ground,contacts){
 const group=new T.Group(),clock={value:0},light={value:1},grass=pigment(true,contacts,clock,light),shell=pigment(false,contacts,clock,light);
 group.name='Tide runners';
 const beds=colonies.map(([z,x,size,turn],i)=>{
  const m=refuge(frame,ground,z,x,size,turn);
  return {frame:m,center:new T.Vector3().setFromMatrixPosition(m),d2:Infinity,index:i,tint:new T.Color([0xffeeda,0xebf4ff,0xffdfa9,0xffcccc][i%4]),rest:0,hide:0,last:Infinity,step:.6*i,travel:0,near:false,close:false};
 });
 const sets=[];
 for(const item of art.children){
  const plant=item.name.startsWith('haven');
  item.material.dispose();
  const mesh=new T.InstancedMesh(item.geometry,plant?grass:shell,beds.length);
  mesh.name=item.name;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(!plant)mesh.geometry.setAttribute('posture',new T.InstancedBufferAttribute(new Float32Array(4*beds.length),4).setUsage(T.DynamicDrawUsage));
  group.add(mesh);sets.push(mesh);
 }
 const [crabs,flowers,small,dunes]=sets;
 for(const runner of [crabs,small]){
  runner.setColorAt(0,new T.Color());
  runner.instanceColor.setUsage(T.DynamicDrawUsage);
 }
 const shade=new T.MeshBasicMaterial({color:0x4f2736,transparent:true,opacity:.74,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 shade.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 shadowDisc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshadowDisc=position.xy;');
  s.fragmentShader='varying vec2 shadowDisc;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.18,1.,dot(shadowDisc,shadowDisc));\n#include <opaque_fragment>');
 };
 const drops=new T.InstancedMesh(new T.CircleGeometry(1,12),shade,2*beds.length);
 drops.frustumCulled=false;drops.count=0;drops.name='Shade beneath the wrack';
 group.add(drops);scene.add(group);
 const moveUp=new T.Matrix4(),matrix=new T.Matrix4(),turn=new T.Matrix4(),flat=new T.Matrix4().makeRotationX(-Math.PI/2);
 const size=new T.Vector3(),at=new T.Vector3();
 function shadow(m,w,h,opacityLift){
  turn.copy(m).multiply(moveUp.makeTranslation(0,opacityLift,0)).multiply(flat).scale(size.set(w,h,1));
  drops.setMatrixAt(drops.count++,turn);
 }
 function update(viewer,delta,time,hidden,quiet,phone,day=1){
  group.visible=!hidden&&viewer.distanceToSquared(beds[4].center)<75*75;
  if(!group.visible)return;
  clock.value=quiet?0:time;light.value=day;shade.opacity=.74*day;shade.visible=day>.025;
  drops.count=0;
  for(const mesh of sets)mesh.count=0;
  const {coverFeet,coverCount}=contacts.uniforms;
  // The nearest colony gets the full rig on phones. Keep a small
  // overlap in distance so adjacent refuges don't flicker as we pass.
  let closest=null,best=Infinity;
  for(const bed of beds){
   bed.d2=viewer.distanceToSquared(bed.center);
   const weight=bed.d2*(bed.close?.81:1);
   if(weight<best){best=weight;closest=bed;}
  }
  for(const bed of beds){
   const d=bed.d2;
   if(d>(phone?29:52)**2){bed.last=Infinity;continue;}
   bed.near=d<((phone?4.15:8)+(bed.near?.75:0))**2&&(!phone||closest===bed);
   const bush=bed.near?flowers:dunes;
   bush.setMatrixAt(bush.count++,bed.frame);
   shadow(bed.frame,1.21,.65,.009);
   if(d>(phone?10.8:21)**2){bed.last=Infinity;continue;}
   bed.close=d<((phone?4.1:7)+(bed.close?.75:0))**2&&(!phone||closest===bed);
   const crab=bed.close?crabs:small;
   const phase=1.7*bed.index;
   at.set(.0,.0,.65).applyMatrix4(bed.frame);
   let distance=Infinity;
   if(!quiet)for(let j=0;j<coverCount.value;j++)distance=Math.min(distance,coverFeet.value[j].distanceTo(at));
   const rushing=Number.isFinite(bed.last)&&distance<2.55&&bed.last-distance>.47*delta;
   if(rushing)bed.rest=1.6+.55*Math.sin(phase);
   bed.rest=quiet?0:Math.max(0,bed.rest-delta);
   bed.last=distance;
   const fear=bed.rest>0?1:1-ease(distance,.58,1.26);
   const target=quiet?0:fear;
   const before=bed.travel;
   bed.travel=quiet?0:T.MathUtils.damp(before,target,target>before?6:1.7,delta);
   bed.hide=ease(bed.travel,.57,.94);
   const idle=clock.value*(1.4+.17*Math.cos(phase))+phase;
   // A short dash, pause to feed, then turn to the next patch of wet sand.
   const sweep=Math.sin(idle*.58),reach=Math.tanh(2.1*sweep);
   const move=quiet?0:Math.min(1,Math.abs(bed.travel-before)/Math.max(.001,delta)
    +.91*(1-reach*reach)*(1-bed.travel));
   bed.step+=delta*move*18;
   const x=(1-bed.travel)*(.391*reach+.024*Math.cos(idle));
   const z=.31+(1-bed.travel)*(.63+.12*Math.sin(idle*.85));
   matrix.makeTranslation(x,0,z).multiply(turn.makeRotationY(.58*Math.cos(idle*.58)*(1-bed.travel)));
   matrix.premultiply(bed.frame);
   const i=crab.count++;
   crab.setMatrixAt(i,matrix);crab.setColorAt(i,bed.tint);
   crab.geometry.attributes.posture.setXYZW(i,bed.hide,bed.step,move,idle);
   shadow(matrix,.216,.22,.007);
  }
  drops.instanceMatrix.needsUpdate=true;
  for(const mesh of sets)if(mesh.count){
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor){mesh.instanceColor.needsUpdate=true;mesh.geometry.attributes.posture.needsUpdate=true;}
  }
 }
 return {group,beds,update,dispose(){
  group.removeFromParent();
  for(const mesh of group.children){mesh.geometry.dispose();mesh.dispose();}
  shade.dispose();grass.dispose();shell.dispose();
 }};
}
