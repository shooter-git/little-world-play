// Sunstone. A canal bed on the site's tangent plane, with four inlaid
// receivers. Keep it low enough to walk across without a collision wall.
import * as T from '../../../../vendor/three.module.min.js';
import {SUNRUN} from './sunrun-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

const axis=new T.Vector3(0,1,0),point=new T.Vector3(),tip=new T.Vector3();
function onStone(v,p){
 return p.set((v-1.5)*1.22,.208,-4.78);
}
// A tooth shudders against the unseated lock. The effects bus caches
// this short mechanical buzz at the device sample rate.
export function springPin(rate){
 const sound=new Float32Array(Math.ceil(.168*rate));
 for(let i=0;i<sound.length;i++){
  const t=i/rate;
  const tooth=Math.max(0,Math.sin(t*181+.74));
  sound[i]=(.27*Math.sin(1197*t)+.19*Math.sin(5630*t)*tooth+.28*Math.sin(13987*t)*tooth**4)*Math.exp(-19*t);
 }
 return sound;
}
export async function cutChannel(loader,keep,dead,glow){
 const kit=await loadSculpture(loader,SUNRUN,'sunrun.task');
 for(const part of kit.children){
  part.material.dispose();
  if(dead())part.geometry.dispose();else keep(part.geometry);
 }
 if(dead())return;
 const stone=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.81}));
 const brass=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.23}));
 const silver=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 silver.customProgramCacheKey=()=> 'sunstone-glass';
 silver.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 silverUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   silverUV=position.xy;`);
  s.fragmentShader='varying vec2 silverUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float light=silverUV.x-.55*silverUV.y;
   float glint=smoothstep(.0,.018,light+.22)*(1.-smoothstep(-.135,-.115,light));
   glint+=1.-smoothstep(.011,.017,abs(light+.065));
   diffuseColor.rgb+=vec3(.88,.84,.68)*glint*.51;
  `);
 };
 const time={value:0},returnBar={value:0};
 const water=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 water.customProgramCacheKey=()=> 'canal-current';
 water.onBeforeCompile=s=>{
  s.uniforms.solarTime=time;s.uniforms.returnBar=returnBar;
  s.vertexShader='varying vec2 bed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bed=position.xz;`);
  s.fragmentShader='varying vec2 bed;uniform float solarTime,returnBar;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=bed+vec2(-solarTime*.47,2.89);
   float ripple=sin(17.*p.y+1.6*sin(4.*p.x+solarTime));
   float foam=abs(.64*sin(7.*p.x+ripple)+.45*sin(20.*p.y+2.*p.x+solarTime));
   float edge=smoothstep(.54,.75,abs(p.y)+.039*ripple);
   diffuseColor.rgb*=.87+.09*ripple+.16*foam;
   diffuseColor.rgb+=vec3(.69,.97,1.)*(.65*smoothstep(.97,1.1,foam)+edge*.56);
   float line=abs(p.y-.065);
   float width=max(.002,fwidth(line));
   float bar=(.073/max(.073,width))*(1.-smoothstep(.024,.074+width,line));
   diffuseColor.rgb+=vec3(4.6,3.6,.93)*(bar+.36*exp(-line*12.))*returnBar;
  `);
 };
 const gold=keep(new T.MeshBasicMaterial({color:0xfffcad}));
 const haze=keep(new T.MeshBasicMaterial({color:0xffab30,transparent:true,opacity:.44,depthWrite:false,blending:T.AdditiveBlending}));
 const core=keep(new T.CylinderGeometry(1,1,1,8));
 const circle=keep(new T.TorusGeometry(.418,.026,5,40));
 const gems=[0xffac20,0x1aeccb,0xff5338].map(color=>{
  const gem=keep(new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide}));
  gem.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb+=vec3(.84,.97,1.)*smoothstep(.66,.995,vColor.g)*.79;`);
  };
  return gem;
 });
 const lit=keep(new T.MeshBasicMaterial({color:0x18ffd2}));
 const glint=keep(new T.MeshBasicMaterial({color:0x39ffca,map:glow,transparent:true,depthWrite:false,opacity:.89}));
 const halo=keep(new T.MeshBasicMaterial({color:0xffbf42,map:glow,transparent:true,opacity:.97,depthWrite:false,blending:T.AdditiveBlending}));
 const splash=keep(new T.PlaneGeometry(.94,.94));
 const sparks=keep(new T.PointsMaterial({color:0xffe77d,map:glow,size:.086,transparent:true,opacity:.86,depthWrite:false}));
 return q=>{
  // Old LOD callbacks still update the original parts. Nest them under a
  // hidden parent instead of toggling their visibility every tick.
  if(q.obj.children.length){
   const old=new T.Group();old.visible=false;old.add(...q.obj.children);q.obj.add(old);
  }
  const group=new T.Group();group.name='Sunstone Channels';q.obj.add(group);
  const part=(model,mat,parent=group)=>{
   const mesh=new T.Mesh(typeof model==='string'?kit.getObjectByName(model).geometry:model,mat);
   if(typeof model==='string')mesh.name=model;
   parent.add(mesh);return mesh;
  };
  const mirror=new T.Group();group.add(mirror);mirror.position.y=1.55;
  const banks=part('rill-bank',stone),distance=part('rill-far',stone),petals=part('poppy-bank',stone);
  const plinth=part('bronze-stand',brass),base=part('bronze-far',brass);
  const bezel=part('sun-frame',brass,mirror),frame=part('frame-far',brass,mirror);
  const socket=part('prism-catch',brass,mirror);
  const shard=part('prism-shard',gems[q.index??0],mirror);
  // The presentation mirror used by Safa carries no expedition reward.
  const lever=part('brass-lock',brass,mirror);
  part('sky-silver',silver,mirror);part('cut-water',water);
  const glimmer=part(splash,glint);
  const pin=part(circle,lit),spot=part(splash,halo),ray=part(core,gold),shine=part(core,haze);
  glimmer.rotation.x=pin.rotation.x=spot.rotation.x=-Math.PI/2;
  ray.name='sunbeam';pin.name='receiver';spot.name='reflection';
  const geometry=keep(new T.BufferGeometry());
  const dots=new T.BufferAttribute(new Float32Array(42),3);
  geometry.setAttribute('position',dots);
  const spray=new T.Points(geometry,sparks);spray.frustumCulled=false;group.add(spray);
  const rim=part(circle,gold);
  rim.rotation.x=-Math.PI/2;
  const hits=Array.from({length:4},()=>({x:0,y:0}));
  const handle={x:0,y:0};
  let near=false;
  function view(camera,w){
   const a=camera.aspect,k=Math.tan(camera.fov*Math.PI/360);
   const range=Math.max((w.side?4.07:w.compact?4.12:3.58)/k,2.55/(k*a*(w.side?.484:1))-1.55);
   const cx=w.side?range*k*a*.422:0,slide=w.side?.94:w.compact?1.55:1.08;
   camera.position.set(cx,.84+.738*range,-2.68+slide+.675*range).applyMatrix4(q.obj.matrix);
   camera.up.set(0,1,0).transformDirection(q.obj.matrix);
   camera.lookAt(point.set(cx,.84,-2.68+slide).applyMatrix4(q.obj.matrix));
   camera.updateMatrixWorld(true);
   for(let i=0;i<4;i++){
    onStone(i,tip).applyMatrix4(q.obj.matrix).project(camera);
    hits[i].x=(1+tip.x)*innerWidth*.5;hits[i].y=(1-tip.y)*innerHeight*.5;
   }
   w.stones=hits;
   tip.set(.71,-.279,.55).applyAxisAngle(axis,mirror.rotation.y).add(mirror.position).applyMatrix4(q.obj.matrix).project(camera);
   handle.x=(1+tip.x)*innerWidth*.5;handle.y=(1-tip.y)*innerHeight*.5;
   w.handle=handle;w.pinSound=springPin;
  }
  return (w,work,camera,d,t,day,map,compact,awake)=>{
   if(!q.lesson)returnBar.value=awake?1:0;
   group.visible=!!w||map<.3;
   if(!group.visible)return;
   near=!!w||d<((compact?13:18)+(near?2:0))**2;
   banks.visible=bezel.visible=plinth.visible=petals.visible=near;
   distance.visible=frame.visible=base.visible=!near;
   bezel.castShadow=plinth.castShadow=near;bezel.receiveShadow=plinth.receiveShadow=banks.receiveShadow=near;
   water.color.setScalar(.22+.78*day);
   silver.color.setScalar(.46+.54*day);
   stone.emissive.setRGB(.074,.051,.049).multiplyScalar(1-day);
   brass.emissive.copy(stone.emissive);
   time.value=t;
   const done=work.complete,v=done?q.goal:w?.beam??work.setting;
   const drift=w?.started||done||!t?0:.048*Math.sin(4*t)+.033*Math.cos(7*t);
   mirror.rotation.y=-.5*Math.atan2((v-1.5)*1.22,4.78);
   lever.visible=near;
   const latch=done&&w&&t?w.latched:done?1:0;
   const kick=w?.recoil||0;
   const deflect=kick&&t ? .53*Math.sin(Math.PI*2.45*(1-kick))*kick:0;
   lever.rotation.x=latch*latch*(3-2*latch)*.98+deflect;
   const prize=done&&t&&w?.reward?Math.min(1,Math.max(0,(w.reward-.1)/.76)):0;
   socket.visible=near&&!q.lesson;
   shard.visible=socket.visible&&(!done||!!w?.reward&&prize<1&&!!t);
   if(shard.visible){
    // Leave the groove vertically, rotate to present the cut face,
    // then fall toward the pack. No reward on merely lining up the beam.
    const rise=T.MathUtils.smoothstep(prize,0,.44),drop=T.MathUtils.smoothstep(prize,.68,1);
    shard.position.set(-.777-.23*rise+.32*drop,.057+.485*rise-1.09*drop,.092+.36*rise+.56*drop);
    shard.rotation.set(-.46-.4*rise,Math.PI*2*rise,.21*rise);
    shard.scale.setScalar((1+.84*rise)*(1-drop));
   }
   lever.material=w?.ready&&!done?gold:kick>.6?gems[2]:brass;
   if(q.lesson)mirror.rotation.y=work.angle;
   else if(w)view(camera,w);
   glimmer.visible=near&&!done;
   pin.visible=ray.visible=spot.visible=shine.visible=near||done;
   rim.visible=!!(w?.fraction&&!done&&near);
   if(rim.visible){
    onStone(q.goal,rim.position);rim.position.y=.243;
    rim.scale.setScalar(1.39-.37*w.fraction);
   }
   if(!ray.visible){spray.visible=false;return}
   pin.material=done?gold:lit;
   onStone(q.goal,pin.position);pin.position.y=.231;
   pin.scale.setScalar(done?1:1+.096*Math.sin(3*t));
   glimmer.position.copy(pin.position);
   glimmer.scale.setScalar(1.28+.14*Math.sin(3*t));
   onStone(v+drift,spot.position);
   spot.scale.setScalar(done||w?.aligned?1.36:.89);
   point.set(0,1.55,-.061);
   ray.position.copy(point).lerp(spot.position,.5);
   tip.copy(spot.position).sub(point);
   ray.scale.set(.018,tip.length(),.018);
   ray.quaternion.setFromUnitVectors(axis,tip.normalize());
   shine.position.copy(ray.position);shine.quaternion.copy(ray.quaternion);shine.scale.set(.061,ray.scale.y,.061);
   spray.visible=!!t&&near&&!!(done||w?.aligned);
   if(!spray.visible)return;
   for(let i=0;i<dots.count;i++){
    const f=(t*.73+i*.618)%1,a=i*2.4+f;
    dots.setXYZ(i,spot.position.x+Math.sin(a)*f*.39,.22+f*.65,spot.position.z+Math.cos(a)*f*.38);
   }
   dots.needsUpdate=true;
  };
 };
}
