// Scene 03. One planted state per terrace, one transient gesture per visitor.
import {DoubleSide,Group,MeshStandardMaterial,TextureLoader,SRGBColorSpace,Vector3,Color} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {orchardGate} from './wicket.mjs';
import {SHEAF,GLAZE} from './sheaf-art.mjs';
const ease=v=>v<0?0:v>1?1:v*v*(3-2*v);
const tips=['Draw a furrow down the soil.','Lift the brass ring on the sluice.','Sweep across the ripe grain.','Sungrain packed for the mill.'];
const steps=['sow','water','reap'];
const action=['Sow the row','Lift the sluice','Gather the grain','Back to the path'];
export function fieldHands(id,name,{epoch,send,leave},phase){
 let current=phase,pending=false,closed=false,age=10,drag=null,wait=0;
 const d=document.createElement('dialog');
 d.id='reef-winch';d.className='sap sheaf';d.setAttribute('aria-label',name);
 d.innerHTML='<div class="winch-top"><div><small>Clover Fields</small><h2></h2></div><button data-close aria-label="Step away">×</button></div><div class="sap-root"><p role="status"></p><button data-seed></button></div>';
 d.querySelector('h2').textContent=name;
 const label=d.querySelector('p'),go=d.querySelector('[data-seed]');
 function close(){
  if(closed)return;
  closed=true;cancel();d.close();d.remove();document.body.classList.remove('at-winch');leave();
 }
 function message(){
  const growing=current===2&&age<1.36;
  const text=pending?'Waiting for the terrace…':growing?(age<.54?'Water runs down the furrows.':'The heads are turning gold.'):tips[current];
  if(label.textContent!==text)label.textContent=text;
  if(go.textContent!==action[current])go.textContent=action[current];
  go.disabled=pending||growing||age<(current===3?.65:.39);
 }
 function finish(){
  if(closed||pending||go.disabled)return;
  if(current===3)return close();
  pending=true;wait=0;message();send(steps[current]);
 }
 function cancel(){drag=null;w.amount=0}
 const w={id,epoch,sheaf:true,amount:0,path:[{},{}],close,
  tick(dt,next,valid){
   if(closed||!valid||next==null||next<current)return close();
   age+=dt;
   if(next!==current){current=next;age=w.quiet?5:0;pending=false;cancel()}
   if(pending&&(wait+=dt)>6)pending=false;
   message();
  }
 };
 d.onpointerdown=e=>{
  if(e.target!==d||drag||go.disabled||current===3||e.button!==0)return;
  const [a,b]=w.path;
  if(!Number.isFinite(a.x))return;
  const backwards=current===2&&e.clientX>(a.x+b.x)*.5;
  const start=backwards?b:a,end=backwards?a:b;
  const dx=end.x-start.x,dy=end.y-start.y,len=Math.hypot(dx,dy);
  if(len<1)return;
  const wide=Math.min(innerWidth,innerHeight);
  const x=e.clientX-start.x,y=e.clientY-start.y;
  const radius=current===1?Math.max(38,wide*.097):wide*.25;
  if(Math.abs(x*dy-y*dx)>radius*len||Math.abs(x*dx+y*dy)>len*Math.max(44,len*.64))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:dx/len,dy:dy/len,length:Math.max(26,len*.52)};
  d.setPointerCapture(e.pointerId);e.preventDefault();
 };
 function move(e){
  if(drag?.id!==e.pointerId)return;
  w.amount=Math.max(0,Math.min(1,((e.clientX-drag.x)*drag.dx+(e.clientY-drag.y)*drag.dy)/drag.length));
 }
 d.onpointermove=move;
 d.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  move(e);const done=w.amount>=.9;cancel();if(done)finish();
 };
 d.onlostpointercapture=d.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
 d.onkeydown=e=>{
  if(e.code==='KeyE'||(e.code==='Space'||e.code==='Enter')&&(e.target===d||e.target===go)){
   e.preventDefault();if(!e.repeat)finish();
  }
  e.stopPropagation();
 };
 d.oncancel=e=>{e.preventDefault();close()};
 d.querySelector('[data-close]').onclick=close;go.onclick=finish;
 message();document.body.append(d);document.body.classList.add('at-winch');d.showModal();go.focus({preventScroll:true});
 return w;
}

const leaf=new Color('#62ba54'),gold=new Color('#fff5df');
const up=new Vector3(),point=new Vector3();
export function mountTerraces(sites,art,map){
 map.colorSpace=SRGBColorSpace;map.flipY=false;
 const stone=new MeshStandardMaterial({map,vertexColors:true,side:DoubleSide,roughness:.93,emissiveMap:map,emissive:0x434144});
 const grain=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.78,emissive:0x191305});
 const water=grain.clone();water.emissive.set('#178594');water.roughness=.32;
 const shimmer={value:0};
 water.onBeforeCompile=s=>{
  s.uniforms.brookTime=shimmer;
  s.vertexShader='varying vec3 channel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n channel=position;');
  s.fragmentShader='uniform float brookTime; varying vec3 channel;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float silt=sin(channel.x*69.+sin(channel.z*31.));
   float wave=sin(channel.z*23.-brookTime+silt)*.5+.5;
   diffuseColor.rgb+=vec3(.28,.45,.46)*smoothstep(.88,1.,wave)*smoothstep(-.2,.8,silt);`);
 };
 const parts=['furrows','sluice','seed','stream','sungrain','sheaf','stubble'];
 const roots=[],geometries=new Set();
 for(const suffix of ['','-hill'])for(const key of parts){
  const o=art.getObjectByName(key+suffix);
  geometries.add(o.geometry);
  o.material.dispose();o.material=key==='furrows'||key==='sluice'?stone:key==='stream'?water:grain;
  o.receiveShadow=true;
 }
 const group=new Group();
 for(const site of sites){
  const tile=art.clone(true),crop=grain.clone();
  // Sprout only behind the advancing front of the water. The same
  // root-height pivot works on both meshes. Reuse the compiled program.
  const sweep={value:2};
  crop.onBeforeCompile=s=>{
   s.uniforms.growthFront=sweep;
   s.vertexShader='uniform float growthFront;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.y=.079+(transformed.y-.079)*smoothstep(-.17,.37,growthFront-position.z);');
  };
  const beds=['','-hill'].map(suffix=>parts.map(key=>tile.getObjectByName(key+suffix)));
  for(const row of beds)row[4].material=crop;
  group.add(tile);
  roots.push({site,tile,beds,crop,sweep,phase:-1,time:5,far:false});
 }
 function set(work,dt,clock,pos,reel,quiet){
  shimmer.value=quiet?0:clock*9;
  for(const plot of roots){
   const {site,tile,beds,crop}=plot,id=site.poi.id;
   const phase=work[id].phase,d2=pos.distanceToSquared(site.position);
   const hands=reel?.sheaf&&reel.id===id?reel:null;
   if(plot.phase!==phase){
    plot.time=!quiet&&plot.phase>=0&&phase===plot.phase+1&&d2<400?0:5;
    plot.phase=phase;
   }
   const t=plot.time=quiet?5:Math.min(5,plot.time+dt);
   if(!site.obj.visible&&!hands)continue;
   const far=!hands&&d2>(plot.far?121:169);
   if(plot.far!==far){
    for(const item of beds[+plot.far])item.visible=false;
    plot.far=far;
   }
   const [soil,gate,seed,stream,stalk,bundle,stubble]=beds[+far];
   const drag=hands?.amount||0;
   const wet=phase>=2;
   plot.sweep.value=phase===2?-1.16+Math.min(3,t*3.1):2;
   const fill=wet?ease(t/.62):0;
   const growth=phase===3?1:wet?ease((t-.31)/.84):0;
   const cut=phase===3?ease(t/.37):phase===2?drag*.52:0;
   soil.visible=gate.visible=true;
   gate.position.y=.214*(phase===1?drag:phase===2?1:phase===3?1-ease(t/.44):0);
   seed.visible=phase===0?drag>0:phase===1||phase===2&&t<.71;
   if(seed.visible){
    seed.scale.z=phase===0?drag:1;
    seed.position.z=phase===0?-.74*(1-drag):0;
   }
   stream.visible=phase===2||phase===3&&t<.91;
   if(stream.visible){
    stream.scale.z=phase===3?1-ease(t/.91):fill;
    stream.position.z=-.945*(1-stream.scale.z);
    stream.position.y=quiet?0:.002*Math.sin(9*clock);
   }
   stubble.visible=phase===3&&t>=.24;
   stalk.visible=phase===2||phase===3&&t<.37;
   if(stalk.visible){
    const scale=(.045+growth*.955)*(1-.89*cut);
    stalk.scale.y=scale;
    stalk.position.y=.074*(1-scale);
    stalk.rotation.z=quiet||far?0:(.024*Math.sin(3.14*clock+site.poi.workIndex)-.035)*scale;
    crop.color.copy(leaf).lerp(gold,ease((t-.62)/.68));
    if(phase===3)crop.color.copy(gold);
   }
   bundle.visible=phase===3&&t>.14;
   if(bundle.visible){
    const f=ease((t-.14)/.42);
    bundle.position.set(.67*f,.084-.055*f,-.22);
    bundle.scale.setScalar(f);bundle.rotation.z=-.18*f;
   }
   tile.visible=true;
  }
 }
 function frame(reel,camera,quiet){
  if(!reel?.sheaf)return;
  const plot=roots.find(r=>r.site.poi.id===reel.id);
  const m=plot.site.obj.matrix;
  reel.quiet=quiet;
  const dist=Math.max(1.98,1.68/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
  camera.up.copy(up.set(0,1,0).transformDirection(m));
  camera.position.set(.12*dist,.23+dist*.80,.61*dist).applyMatrix4(m);
  camera.lookAt(point.set(0,.23,-.11).applyMatrix4(m));camera.updateMatrixWorld();
  const project=(i,x,y,z)=>{
   point.set(x,y,z).applyMatrix4(m).project(camera);
   const t=reel.path[i];
   t.x=(1+point.x)*innerWidth/2;t.y=(1-point.y)*innerHeight/2;
  };
  if(plot.phase===1){project(0,0,.52,-.92);project(1,0,1.3,-.92)}
  else if(plot.phase===2){project(0,-.95,.59,0);project(1,.95,.59,0)}
  else{project(0,0,.105,-.65);project(1,0,.105,.83)}
 }
 return {art:group,stone,set,frame,open(id,callbacks,phase){
  const plot=roots.find(r=>r.site.poi.id===id);
  return fieldHands(id,plot.site.poi.name,callbacks,phase);
 },install(){
  for(const {site,tile,beds}of roots){
   for(const o of beds[1])o.visible=false;
   site.obj.add(tile);
   for(const o of site.obj.children)if(o!==tile)o.visible=false;
  }
 },dispose(){
  for(const {tile,crop}of roots){tile.removeFromParent();crop.dispose()}
  for(const g of geometries)g.dispose();
  map.dispose();stone.dispose();grain.dispose();water.dispose();
 }};
}
export async function terraces(sites,loader){
 const art=await loadSculpture(loader,SHEAF,'sheaf.task');
 try{
  const map=await new TextureLoader().loadAsync('./assets/stream/'+GLAZE+'.webp');
  return mountTerraces(sites,art,map);
 }catch(e){
  art.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
  throw e;
 }
}

// A missing gate must never prevent using or saving the terraces.
export async function addWicket(fields,loader,jun,ground,scene,warm,disposed){
 const gate=await orchardGate({ground,jun,loader,material:fields.stone});
 try{
  if(!disposed())await warm(gate.art);
  if(disposed())gate.dispose();
  else{scene.add(gate.art);fields.gate=gate}
 }catch(e){gate.dispose();throw e}
}
