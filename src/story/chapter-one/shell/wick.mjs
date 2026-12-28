// Shellsong. The rope and ratchet are local. Only lighting the wick
// spends supplies and the host still decides range, inventory and credit.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {WICK} from './wick-art.mjs';
const V=T.Vector3,turn=Math.PI*2,cap=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
function noise(rate,fire){
 const a=new Float32Array(Math.ceil(rate*(fire?.78:.122)));
 let b=0,j=789;
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  j=(Math.imul(1664525,j)+1013904223)>>>0;
  b+=(j/2147483648-1-b)*(fire?.12:.67);
  a[i]=fire?b*(.7*Math.exp(-t*44)+1.7*Math.sin(t*6.8)*Math.exp(-t*4))+.26*Math.sin(713*t)*Math.exp(-9*t):
   (b*.43+.235*Math.sin(1205*t)+.137*Math.sin(3950*t))*Math.exp(-48*t);
 }
 return a;
}
const pawl=r=>noise(r,false),spark=r=>noise(r,true);
export function windlass({epoch,send,leave,knock,awake,quiet}){
 let hold=false,goal=0,origin=0,tooth=0,age=0,wait=0;
 const w={epoch,id:'shell-landmark',wick:true,step:'hoist',height:0,oil:0,lever:0,elapsed:0,retry:false,
  hold(v){
   // A short pull always catches at least one third, even if a previous
   // tap is still animating. Cancelling a gesture keeps only actual lift.
   if(v&&!hold)origin=Math.max(goal,w.height);
   hold=v;
  },
  release(){
   if(hold&&w.step==='hoist')goal=cap(Math.max(goal,origin+.34));
   else if(w.step!=='hoist')w.press();
   hold=false;
  },
  press(){
   if(w.step==='hoist')goal=cap(Math.max(goal,w.height)+.34);
   else if(w.step==='prime'){w.step='fill';age=0;knock?.(pawl,.75,'wick-ratchet')}
   else if(w.step==='strike'){
    w.step='wait';wait=0;w.retry=false;send();
   }else if(w.step==='lit')w.close();
  },
  close(){
   if(w.step==='closed')return;
   w.step='closed';hold=false;w.detach?.();leave();
  },
  tick(dt,_,valid){
   if(w.step==='closed')return;
   if(!valid)return w.close();
   const reduced=quiet();
   dt=Math.min(.1,Math.max(0,dt));age+=dt;
   if(awake()&&w.step!=='lit'){
    w.step='lit';hold=false;w.height=w.oil=1;w.elapsed=0;knock?.(spark,1,'shell-fire');
   }
   switch(w.step){
    case 'hoist':{
     if(hold)goal=cap(Math.max(goal,w.height+dt*.365));
     w.height=Math.min(goal,w.height+dt*.63);
     const n=Math.floor(w.height*16);
     if(n>tooth){tooth=n;knock?.(pawl,.94+.04*(n%3),'wick-ratchet')}
     if(w.height>=1){age=0;hold=false;w.step='rise'}
     break;
    }
    case 'rise':
     w.elapsed=reduced?1:cap(age/1.95);
     if(w.elapsed===1){w.step='prime';age=0}break;
    case 'fill':
     w.oil=reduced?1:cap(age/.7);
     if(w.oil===1){w.step='strike';age=0}break;
    case 'wait':
     w.lever=cap((wait+=dt)*6);
     if(wait>=4){w.step='strike';w.retry=true;w.lever=0}
     break;
    case 'lit':
     w.lever=1;w.elapsed+=dt;break;
   }
   w.refresh?.();
  }
 };
 return w;
}
function open(options){
 const w=windlass(options),d=document.createElement('dialog');
 d.id='reef-winch';d.className='saltbox wick';d.setAttribute('aria-label','Shellsong Lighthouse');
 d.innerHTML='<div class="winch-top"><div><small>Shell Cove</small><h2>Shellsong Lighthouse</h2></div><button data-close aria-label="Step away">×</button></div><button data-wick></button><p role="status"></p>';
 const b=d.querySelector('[data-wick]'),p=d.querySelector('p');
 const labels={hoist:'Hold the wheel or tap to hoist the crates.',rise:'Up the spiral stair…',prime:'Open the oil feed on the right.',fill:'Oil is rising to the wick.',strike:'Pull the ivory lever to strike a spark.',wait:'Striking a spark…',lit:'The light is back. Return to Nori.'};
 let pointer=null,key=null,last='';
 function release(){pointer=null;key=null;w.hold(false)}
 function start(){if(w.step==='hoist')w.hold(true)}
 function end(){
  pointer=null;key=null;w.release();
  w.refresh();
 }
 w.refresh=()=>{
  const stage=w.step;
  if(stage===last){
   if(stage==='hoist'&&options.quiet()){
    const n=Math.round(w.height*100);
    if(n!==w.percent){p.textContent='Hoist '+n+'% · Hold the wheel or tap.';w.percent=n}
   }
   return;
  }
  last=stage;release();
  const label=w.retry?'Move closer or strike the spark again.':labels[stage];
  p.textContent=label;
  b.hidden=!['hoist','prime','strike','lit'].includes(stage);
  b.setAttribute('aria-label',stage==='lit'?'Return to the beach':label);
  b.textContent=stage==='lit'?'Return to the beach':'';
  b.classList.toggle('ashore',stage==='lit');
 };
 w.project=v=>{
  if(b.hidden||w.step==='lit')return;
  const x=((1+v.x)*50).toFixed(2),y=((1-v.y)*50).toFixed(2);
  if(x!==w.x||y!==w.y){b.style.left=x+'%';b.style.top=y+'%';w.x=x;w.y=y}
 };
 b.onpointerdown=e=>{
  if(pointer!=null||key||e.button)return;
  pointer=e.pointerId;b.setPointerCapture(pointer);e.preventDefault();start();
 };
 b.onpointerup=e=>{if(e.pointerId===pointer)end()};
 b.onlostpointercapture=b.onpointercancel=e=>{if(e.pointerId===pointer)release()};
 b.onclick=e=>{if(!e.detail){w.press();w.refresh()}};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(!['Space','Enter','KeyE'].includes(e.code)||e.target===d.querySelector('[data-close]')&&e.code!=='KeyE')return;
  e.preventDefault();if(e.repeat||key||pointer!=null||b.hidden)return;
  key=e.code;start();
 };
 d.onkeyup=e=>{if(e.code===key){e.preventDefault();end()}};
 d.oncancel=e=>{e.preventDefault();w.close()};d.querySelector('[data-close]').onclick=w.close;
 window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
 w.detach=()=>{
  release();window.removeEventListener('blur',release);document.removeEventListener('visibilitychange',release);
  d.close();d.remove();document.body.classList.remove('at-winch');
 };
 w.refresh();document.body.classList.add('at-winch');document.body.append(d);d.showModal();d.focus({preventScroll:true});
 return w;
}

// A shallow fan over a local copy of the actual shore triangles. Only the
// fragment directly under the rotating optic receives the warm reflection.
function sweep(terrain,base){
 const geo=terrain.geometry,idx=geo.index.array,coords=geo.attributes.position;
 const vert=[],p=new V(),inv=base.clone().invert(),centre=new V().setFromMatrixPosition(base);
 for(let i=0;i<idx.length;i+=3){
  if(p.fromBufferAttribute(coords,idx[i]).distanceToSquared(centre)>31**2)continue;
  for(let j=0;j<3;j++){
   p.fromBufferAttribute(coords,idx[i+j]).applyMatrix4(inv);
   vert.push(p.x,p.y,p.z);
  }
 }
 const shore=new T.BufferGeometry();
 shore.setAttribute('position',new T.Float32BufferAttribute(vert,3));
 const ray=new V(),gain={value:0};
 const draw=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  blending:T.AdditiveBlending,uniforms:{ray:{value:ray},gain},
  vertexShader:'varying vec3 point;void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 point; uniform vec3 ray; uniform float gain;
  void main(){
   float d=dot(point.xz,ray.xz),s=abs(dot(point.xz,vec2(ray.z,-ray.x)));
   float f=smoothstep(9.,18.,d)*(1.-smoothstep(19.,26.,d));
   float glow=1.-smoothstep(.12,1.,s/max(.1,.17*d));
   gl_FragColor=vec4(mix(vec3(1.,.58,.22),vec3(1.,.95,.76),glow*glow),glow*f*gain);
  }`});
 const spill=new T.Mesh(shore,draw),beam=new T.Group();beam.add(spill);spill.name='Shellsong · tide reflection';
 const rays=[],shade=[];
 function vertex(d,a){
  const w=.167*d;
  rays.push(w*Math.cos(a),8.85-.52*d+w*.73*Math.sin(a),d);
  shade.push((d<2?.94:d<15?.45:.18)*( .75+.25*Math.sin(a)));
 }
 for(let i=0;i<24;i++)for(const [l,r] of [[1.03,13],[13,22.3]]){
  const a=turn*i/24,b=turn*(i+1)/24;
  vertex(l,a);vertex(l,b);vertex(r,a);vertex(r,a);vertex(l,b);vertex(r,b);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rays,3));g.setAttribute('wash',new T.Float32BufferAttribute(shade,1));
 const haze=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,uniforms:{gain},
  vertexShader:'attribute float wash;varying float halo;varying vec3 edge;varying vec3 local;void main(){halo=wash;local=position;edge=normalMatrix*normalize(vec3(position.x,position.y-8.85+.52*position.z,.03));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float halo;varying vec3 edge;varying vec3 local;uniform float gain;void main(){float fade=smoothstep(0.,.65,abs(normalize(edge).z))*(1.-smoothstep(14.,22.,local.z));gl_FragColor=vec4(1.,.78,.42,halo*gain*.21*fade);}'});
 const fan=new T.Mesh(g,haze);beam.add(fan);
 return {beam,set(visible,a,day){
  beam.visible=visible;
  if(visible){ray.set(Math.sin(a),0,Math.cos(a));fan.rotation.y=a;gain.value=.75-.48*day}
 },dispose(){g.dispose();haze.dispose();draw.dispose();shore.dispose()}};
}

export function mountWick(model,site,terrain,glow){
 const base=site.obj.matrix,pivot=site.obj.getObjectByName('beacon_lens');
 const room=new T.Scene(),out=new T.Group(),gallery=new T.Group(),lens=new T.Group();
 out.matrixAutoUpdate=false;out.matrix.copy(base);out.name='Shellsong · gallery';
 room.background=new T.Color(0x814628);
 room.add(new T.HemisphereLight(0xfff3d8,0xffb688,1.57));
 const key=new T.DirectionalLight(0xffe8b8,1.58);key.position.set(1,4,2);room.add(key);
 const spill=new T.PointLight(0xffda8c,1.9,4);spill.position.set(.7,2,1.26);room.add(spill);
 const surface=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.68,metalness:.11});
 const glass=surface.clone(),fire=surface.clone(),bar=surface.clone();
 glass.emissive.set(0xff9323);fire.emissive.set(0xff9912);bar.emissive.set(0xff5704);
 const part=(name,parent=room,mat=surface)=>{
  const m=model.getObjectByName('wick-'+name);m.material.dispose();m.material=mat;parent.add(m);return m;
 };
 const plaster=surface.clone();
 plaster.onBeforeCompile=shader=>{
  shader.vertexShader='varying float cut;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=position.z;');
  shader.fragmentShader='varying float cut;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','if(cut>.605)discard;');
 };
 const stair=part('stair',room,plaster),drum=part('drum'),wheel=part('wheel'),line=part('line'),sling=part('sling'),cargo=part('load',sling);
 wheel.position.set(-.42,.683,1.217);
 gallery.position.y=8.85;out.add(gallery);gallery.add(lens);
 part('stand',gallery);part('prisms',lens,glass);part('flame',lens,fire);
 const oil=part('oil',gallery,bar),lever=part('striker',gallery);
 oil.position.set(.686,-.294,.02);lever.position.set(0,-.468,.445);
 const drops=new Float32Array(20*3),flecks=new T.BufferGeometry();
 flecks.setAttribute('position',new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage));
 const sparks=new T.Points(flecks,new T.PointsMaterial({color:0xffcd57,map:glow,size:.071,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 sparks.frustumCulled=false;gallery.add(sparks);
 const sun=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffba40,blending:T.AdditiveBlending,depthWrite:false}));
 sun.position.z=.17;sun.scale.setScalar(1.48);gallery.add(sun);
 const light=sweep(terrain,base);out.add(light.beam);
 const up=new V(0,1,0).transformDirection(base),v=new V(),aim=new V();
 const view=new T.PerspectiveCamera(55,1,.05,20);
 const models=[stair,drum,wheel,line,sling,cargo,...gallery.children,...lens.children].filter(m=>m.isMesh);
 const vec=(x,y,z)=>v.set(x,y,z).applyMatrix4(base);
 let hadFocus=false,turnOffset=0;
 return {out,room,view,open,draw(sim,camera,options,day,pos,mapBlend){
  const w=options.reel?.wick?options.reel:null;
  const lit=sim.quests.shell>=3;
  const roomView=w&&(w.step==='hoist'||w.step==='rise');
  const distant=pos.distanceToSquared(site.position);
  if((w&&!hadFocus)||options.reducedMotion)turnOffset=0;
  hadFocus=!!w;
  const lighting=w?.step==='lit',sail=lighting&&(options.reducedMotion||w.elapsed>1.26);
  if(lighting){
   turnOffset=(options.reducedMotion?-.29:-.89+Math.max(0,w.elapsed-1.26)*.55)-pivot.rotation.y;
  }
  if(!w&&turnOffset&&!lit)turnOffset=0;
  if(lit)pivot.rotation.y+=turnOffset;
  const a=pivot.rotation.y;
  light.set(lit&&!roomView&&(!w||sail)&&distant<135**2&&mapBlend<.15,a,day);
  gallery.visible=!!w&&!roomView&&!sail;
  pivot.visible=!gallery.visible;
  if(!w)return false;
  const aspect=camera.aspect,quiet=options.reducedMotion;
  if(roomView){
   const h=w.height,s=w.step==='rise'?ease(w.elapsed):0;
   const lift=quiet?0:1.12*h+4.24*s;
   wheel.rotation.z=quiet?0:-h*turn*1.5;
   sling.position.y=.04+lift;line.position.y=2.192+lift;line.scale.y=7.77-line.position.y;
   spill.position.y=2+lift;drum.visible=wheel.visible=s<.24;
   view.aspect=aspect;view.fov=aspect<.76?69:61;view.updateProjectionMatrix();
   const y=.914+lift*(.24+.76*s)+.7*Math.sin(s*Math.PI);
   view.position.set(-.128+.15*s,y+.061,aspect<.76?3.62:3.29);
   view.lookAt(-.197,y,0);view.updateMatrixWorld();
   w.project(v.copy(wheel.position).project(view));
   return true;
  }
  if(sail){
   const z=Math.min(1,aspect/1.3),distance=17/z;
   camera.up.copy(up);
   camera.position.copy(vec(-distance,5.9+distance*.24,6+distance*.12));
   camera.lookAt(aim.set(0,3.7,8.6).applyMatrix4(base));camera.updateMatrixWorld();
   return false;
  }
  const r=Math.max(2.88,1.95/aspect);
  camera.up.copy(up);
  camera.position.copy(vec(.035,8.89,r));camera.lookAt(aim.set(.04,8.68,0).applyMatrix4(base));camera.updateMatrixWorld();
  // Cut only the intervening rail and front posts in the inspection view.
  camera.near=r-.646;camera.updateProjectionMatrix();
  lever.rotation.z=-1.08*w.lever;
  oil.scale.y=.025+.975*w.oil;bar.emissiveIntensity=.18+.68*w.oil;
  fire.emissiveIntensity=lighting?2.3:0;glass.emissiveIntensity=lighting?.155:0;
  sparks.visible=lighting&&!quiet&&w.elapsed<.64;
  if(sparks.visible){
   const t=w.elapsed;
   for(let i=0;i<20;i++){
    const speed=.52+.68*(i%6)/6;
    drops[3*i]=speed*t*Math.sin(i*2.4);
    drops[3*i+1]=t*(1.28+speed*Math.cos(i*2.4)-2*t);
    drops[3*i+2]=.155+.29*t*(1+i%3/3);
   }
   sparks.material.opacity=1-ease(t/.64);flecks.attributes.position.needsUpdate=true;
  }
  sun.visible=lighting;sun.material.opacity=quiet?.35:.36+.32*Math.exp(-w.elapsed*3);
  if(w.step==='prime')vec(.685,8.99,.087);
  else vec(.235,8.21,.521);
  w.project(v.project(camera));
  return false;
 },dispose(){
  pivot.visible=true;light.dispose();sun.material.dispose();flecks.dispose();sparks.material.dispose();
  for(const m of models)m.geometry?.dispose();
  for(const mat of [surface,glass,fire,bar,plaster])mat.dispose();
  room.clear();out.removeFromParent();
 }};
}
export async function loadWick(loader,site,terrain,glow){
 return mountWick(await loadSculpture(loader,WICK,'wick.task'),site,terrain,glow);
}
