import {Vector3,MeshStandardMaterial,MeshBasicMaterial,DoubleSide} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SAP} from './sap-art.mjs';

const angles=[Math.PI,Math.PI/3,-Math.PI/3];
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function seating({epoch,send,cue,leave},stage){
 const times=[-1,-1,-1],targets=angles.map(()=>({x:0,y:0}));
 let count=0,clock=0,wait=0,closed=false,done=false;
 const dialog=document.createElement('dialog');
 dialog.id='reef-winch';dialog.className='sap';dialog.setAttribute('aria-label','Heartwood basin');
 dialog.innerHTML=`<div class="winch-top"><div><small>Fernwood</small><h2>Heartwood basin</h2></div><button data-close aria-label="Step away">×</button></div>
 <div class="sap-root"><p role="status"></p><button data-seed>Place a dew seed</button></div>`;
 const status=dialog.querySelector('p'),plant=dialog.querySelector('[data-seed]');
 function close(){
  if(closed)return;
  closed=true;dialog.close();dialog.remove();document.body.classList.remove('at-winch');leave();
 }
 function instruction(){
  status.textContent=count<3?['Touch a brass cup to plant a seed.','Two empty cups left.','One last seed.'][count]:'Waiting for the roots…';
  plant.disabled=count===3;
 }
 function place(i){
  if(closed||done||stage()!==2||i<0||times[i]>=0)return;
  times[i]=clock;
  cue(['dew-loam','dew-shell','dew-bells'][count++]);instruction();
  if(count===3)send();
 }
 function next(){if(done)close();else place(times.indexOf(-1));}
 const w={id:'fernwood-landmark',basin:true,epoch,targets,times,clock,rise:-1,close,
  tick(dt,phase,valid){
   if(!valid||stage()<2)return close();
   w.clock=clock+=dt;
   if(stage()>=3){
    if(!done){
     done=true;w.rise=0;plant.disabled=false;plant.textContent='Back to the path';
     status.textContent='The glass is warming.';
    }
    const last=w.rise;w.rise+=dt;
    if(last<3.6&&w.rise>=3.6){
     status.textContent='The Fernwood Waystone is awake.';cue('harbour-pulse');
    }
   }else if(count===3&&(wait+=dt)>8){
    wait=0;times.fill(-1);count=0;instruction();
    status.textContent='No response yet. Try seating the seeds again.';
   }
  }};
 dialog.querySelector('[data-close]').onclick=close;
 plant.onclick=next;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{
  if(e.code==='KeyE'||e.code==='Space'&&e.target===dialog){
   e.preventDefault();if(!e.repeat)next();
  }
  e.stopPropagation();
 };
 dialog.onclick=e=>{
  if(e.target!==dialog||done)return;
  let best=-1,d=Math.max(30,Math.min(innerWidth,innerHeight)*.13);
  targets.forEach(({x,y},i)=>{
   const n=Math.hypot(e.clientX-x,e.clientY-y);
   if(n<d){best=i;d=n;}
  });
  if(best>=0)place(best);
 };
 instruction();document.body.append(dialog);document.body.classList.add('at-winch');dialog.showModal();plant.focus({preventScroll:true});
 return w;
}

export async function createBasin(house,objects,loader){
 const shrine=objects.find(a=>a.poi?.id==='fernwood-shrine')?.obj;
 const group=await loadSculpture(loader,SAP,'sap.task');
 const rim=group.getObjectByName('basin'),dew=group.getObjectByName('dew'),pulse=group.getObjectByName('pulse');
 const wave={value:-1};
 const ceramic=new MeshStandardMaterial({vertexColors:true,roughness:.62,side:DoubleSide,map:house.getObjectByName('heartwood-frame')?.material.map||null});
 // Heartwood's brush sheet stores value only, in the red channel.
 ceramic.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    diffuseColor.rgb*=clamp(1.+(texture2D(map,vMapUv).r-.56)*1.22,.71,1.33);
   #endif`);
 };
 const sap=new MeshStandardMaterial({vertexColors:true,roughness:.28,side:DoubleSide,emissive:0x263907});
 const light=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false});
 light.onBeforeCompile=s=>{
  s.uniforms.growth=wave;
  s.vertexShader='varying float path;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   path=position.y+min(length(position.xz)*.36,1.3);`);
  s.fragmentShader='varying float path;uniform float growth;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float d=growth-path;
   outgoingLight*=smoothstep(-.35,.21,d)*(.64+.83*(1.-smoothstep(.18,1.15,d)));
   if(d<-.30)discard;
   #include <opaque_fragment>`);
 };
 group.traverse(o=>{if(o.isMesh)o.material.dispose()});
 rim.material=ceramic;dew.material=sap;pulse.material=light;
 const seeds=angles.map((a,i)=>{
  const seed=i?dew.clone():dew;
  seed.rotation.y=a;seed.position.set(.44*Math.sin(a),.105,.44*Math.cos(a));
  if(i)group.add(seed);return seed;
 });
 group.visible=false;house.add(group);
 const v=new Vector3();
 let stage=0;
 function set(q,distance,map,w){
  stage=q;group.visible=!!w?.basin||!!w?.returnBook||!map&&distance<19;
  if(!group.visible||w?.basin)return;
  pulse.visible=q>=3;wave.value=9;
  for(const seed of seeds){
   seed.visible=q>=3;seed.scale.y=.17;seed.position.y=.105;
  }
 }
 function draw(w,camera,reduced){
  const t=w.rise,awake=t>=0;
  wave.value=reduced?9:(t-.38)*2.56;
  pulse.visible=awake;
  const wide=camera.aspect>1;
  const h=Math.min(5.05,Math.max(1.33,1.12/camera.aspect)/Math.tan(camera.fov*Math.PI/360));
  function view(obj,x,y,z,ty,tz=0){
   obj.updateWorldMatrix(true,false);
   const m=obj.matrixWorld;
   camera.up.set(0,1,0).transformDirection(m);
   camera.position.set(x,y,z).applyMatrix4(m);
   camera.lookAt(v.set(0,ty,tz).applyMatrix4(m));camera.updateMatrixWorld();
  }
  if(t>=3.6&&shrine){
   const m=wide?1:1.66;
   view(shrine,1.52*m,1.5,4.23*m,1.36);
  }else if(t>1.1){
   const f=reduced?.76:ease((t-1.1)/2.2);
   view(house,.13,1.22,1.17-.79*f,1.05+4.83*f,-3.68+3.49*f);
  }else view(house,0,h,.18,.08);
  for(let i=0;i<3;i++){
   const seed=seeds[i],at=w.times[i],f=at<0||reduced?1:ease((w.clock-at)/.43);
   seed.visible=awake||at>=0;
   seed.position.y=.105+.42*(1-f);
   seed.scale.y=1-.83*f;
   const target=w.targets[i];
   v.copy(seed.position);v.y=.09;v.applyMatrix4(house.matrixWorld).project(camera);
   target.x=(v.x+1)*innerWidth/2;target.y=(1-v.y)*innerHeight/2;
  }
 }
 return {set,draw,open:callbacks=>seating(callbacks,()=>stage),
  dispose(){
   group.removeFromParent();
   for(const o of [rim,dew,pulse]){o.geometry.dispose();o.material.dispose()}
  }};
}
