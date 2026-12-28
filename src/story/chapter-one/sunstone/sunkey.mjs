// The brass windlass is local. Only a normal host landmark interaction
// can use up the glass or illuminate the court for the party.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SUNKEY} from './sunkey-art.mjs';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>x*x*(3-2*x);
function strike(rate){
 const a=new Float32Array(Math.round(rate*.76));
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  a[i]=(.31*Math.sin(4923*t)+.16*Math.sin(12301*t)+.09*Math.sin(19438*t))*Math.exp(-7.2*t)*(1-Math.exp(-619*t));
 }
 return a;
}
export function wind({epoch,send,awake,quiet,leave,knock}){
 let wait=0,clicks=0;
 const w={epoch,id:'sunstone-landmark',sunkey:true,phase:'turn',age:0,aim:0,travel:0,
  advance(amount=1){
   if(w.phase==='retry'){wait=0;w.phase='waiting';send();return}
   if(w.phase!=='turn'||!Number.isFinite(amount))return;
   w.aim=Math.min(3,w.aim+Math.max(0,amount));
  },
  close(){if(w.phase!=='closed'){w.phase='closed';w.detach?.();leave()}},
  tick(dt,_,valid){
   if(w.phase==='closed')return;
   if(!valid)return w.close();
   const step=Math.min(.1,Math.max(0,dt));
   if(awake()){
    if(w.phase!=='lit'){
     w.phase='lit';w.aim=w.travel=3;
     knock?.(strike,.59,'dawnwell');
    }
    w.age=Math.min(5,w.age+step);
   }else{
    w.travel=quiet()?w.aim:Math.min(w.aim,w.travel+step*3.4);
    while(clicks<Math.floor(w.travel)){knock?.(strike,.79+.21*clicks,'dawnwell');clicks++}
    if(w.phase==='turn'&&w.travel>=3){w.phase='waiting';send()}
    if(w.phase==='waiting'&&(wait+=step)>5)w.phase='retry';
   }
   w.sync?.();
  }};
 return w;
}
function open(opts){
 const w=wind(opts),d=document.createElement('dialog');
 d.id='reef-winch';d.className='wick opal';d.setAttribute('aria-label','Dawnwell Observatory');
 d.innerHTML='<div class="winch-top"><div><small>Sunstone</small><h2>Dawnwell</h2></div><button data-close aria-label="Step away">×</button></div><button data-turn aria-label="Turn the brass ring"></button><button data-wick class="ashore" hidden></button><p role="status"></p>';
 const [close,ring,next]=d.querySelectorAll('button'),hint=d.querySelector('p');
 ring.style.cssText='position:absolute;left:50%;top:50%;width:min(94vw,58dvh);height:min(94vw,58dvh);transform:translate(-50%,-50%);background:transparent;box-shadow:none;border:none;border-radius:50%;touch-action:none;cursor:grab';
 let id=null,angle,start,x,y,moved=false,previous;
 const a=e=>Math.atan2(e.clientY-innerHeight*.5,e.clientX-innerWidth*.5);
 ring.onpointerdown=e=>{
  if(id!==null||e.button!==0)return;
  id=e.pointerId;ring.setPointerCapture(id);
  start=w.aim;angle=a(e);moved=false;x=e.clientX;y=e.clientY;
 };
 ring.onpointermove=e=>{
  if(e.pointerId!==id||Math.hypot(e.clientX-innerWidth*.5,e.clientY-innerHeight*.5)<16)return;
  const delta=a(e)-angle;
  if(!moved&&Math.hypot(e.clientX-x,e.clientY-y)<=10)return;
  moved=true;angle=a(e);
  w.advance(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*3/Math.PI);
 };
 ring.onpointerup=e=>{
  if(e.pointerId!==id)return;
  id=null;
  if(moved)w.advance(Math.max(Math.floor(start)+1,Math.round(w.aim))-w.aim);
 };
 ring.onpointercancel=ring.onlostpointercapture=e=>{if(id===e.pointerId)id=null};
 // A quick second tap may arrive via panel-gestures as a synthetic
 // click. Only the click path advances a stationary press.
 ring.onclick=e=>{if(!moved||e.detail===0)w.advance();moved=false};
 close.onclick=()=>w.close();
 next.onclick=()=>w.phase==='lit'?w.close():w.advance();
 d.oncancel=e=>{e.preventDefault();w.close()};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(e.code==='KeyE'||e.code==='ArrowRight'||e.code==='ArrowLeft'||(e.code==='Enter'||e.code==='Space')&&e.target===d){
   e.preventDefault();if(!e.repeat)w.phase==='lit'?w.close():w.advance();
  }
 };
 w.sync=()=>{
  const count=Math.floor(w.travel),lit=w.phase==='lit',retry=w.phase==='retry',stage=lit&&w.age>=1.75;
  const state=w.phase+count+stage;
  if(state===previous)return;
  previous=state;
  hint.textContent=lit?(stage?'The canal shines again. Return to Safa.':'The three prisms catch the light.') : retry?'No reply from the observatory.':count===3?'The prisms settle…':count===2?'Dusk · One last turn.':count===1?'Zenith · Keep turning.':(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)?'Turn the brass ring or tap it.':'Turn the brass ring or press E.';
  ring.hidden=w.phase!=='turn';
  next.hidden=!retry&&!stage;next.textContent=retry?'Try again':'Back to the canal';
  if(document.activeElement?.hidden)d.focus({preventScroll:true});
 };
 w.detach=()=>{d.close();d.remove();document.body.classList.remove('at-winch')};
 document.body.classList.add('at-winch');document.body.append(d);w.sync();d.showModal();d.focus({preventScroll:true});
 return w;
}
export async function mountSunkey(site,dawn,loader,keep,dead,glow){
 const kit=await loadSculpture(loader,SUNKEY,'sunkey.task');
 for(const part of kit.children){
  part.material.dispose();
  if(dead())part.geometry.dispose();else keep(part.geometry);
 }
 if(dead())return;
 const pivot=site.obj.getObjectByName('objective_lens');
 const old=pivot.getObjectByName('dawnwell-sight'),far=pivot.getObjectByName('dawnwell-sight-far');
 const brass=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.14,roughness:.44}));
 const enamel=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 for(const o of kit.children)o.material=o.name==='arbor'||o.name==='wind'?brass:enamel;
 const wheel=kit.getObjectByName('wind'),eye=kit.getObjectByName('ocular');
 const pieces=['morning','noon','evening'].map((n,i)=>{
  const gem=kit.getObjectByName(n);gem.rotation.z=i*Math.PI*2/3;return gem;
 });
 kit.name='Dawnwell · three prisms';kit.visible=false;kit.userData.noSight=true;
 kit.position.set(0,.895,.17);pivot.add(kit);
 const target=new T.Vector3(),low=new T.Vector3();
 const corona=new T.Sprite(keep(new T.SpriteMaterial({color:0xffdb6d,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
 corona.position.z=.062;corona.scale.setScalar(.57);kit.add(corona);
 function view(camera,matrix,x,y,z,u,v,f){
  camera.up.set(0,1,0).transformDirection(matrix);
  camera.position.set(x,y,z).applyMatrix4(matrix);
  camera.lookAt(target.set(u,v,f).applyMatrix4(matrix));camera.updateMatrixWorld();
 }
 return {open,draw(w,camera,reduced,sim,pos,map){
  const active=w?.sunkey,done=sim.quests.sunstone>=3;
  const near=active||!far.visible&&map<.2&&site.position.distanceToSquared(pos)<(kit.visible?13:11)**2;
  if(!near&&!kit.visible)return;
  if(!near)pivot.sundial.split.value=0;
  kit.visible=!!near;
  old.layers.mask=near?0:1;
  if(!near)return;
  const travel=done?3:active?w.travel:0;
  pivot.rotation.y=0;
  pivot.sundial.split.value=done?(!active||reduced?1:ease(clamp(w.age*2.8))):0;
  wheel.rotation.z=-Math.PI*travel/3;
  eye.rotation.z=-.13*travel;
  for(let i=0;i<3;i++){
   const gem=pieces[i],locked=ease(clamp(travel-i));
   gem.visible=!!(done||active);
   gem.position.set(0,.279-.098*locked,.043).applyAxisAngle(low.set(0,0,1),gem.rotation.z);
  }
  corona.visible=done||travel>0;
  corona.material.opacity=.22*travel;
  if(!active)return;
  const range=.714/(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect*1.55));
  if(!done)view(camera,site.obj.matrix,0,2.945,.93+range,0,2.945,.93);
  else if(w.age<1.75||!dawn?.channel){
   view(camera,site.obj.matrix,0,.68,2.82,0,3.55,.58);
  }else{
   dawn.obj.visible=true;
   view(camera,dawn.obj.matrix,-4.24,1.19,-1.59,.31,.057,-2.813);
  }
 }};
}
