import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {BAROMETER} from './barometer-art.mjs';
const slots=[[-.325,-.298],[0,-.335],[.325,-.298]];
function clack(rate){
 const a=new Float32Array(Math.ceil(.62*rate));
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  a[i]=(.32*Math.sin(1183*t)*Math.exp(-54*t)+(.16*Math.sin(5629*t)+.09*Math.sin(9400*t))*Math.exp(-10*t))*(1-Math.exp(-1333*t));
 }
 return a;
}
// The host owns inventory, restoration and party progress. A press only
// seats the local model until the regular interaction is acknowledged.
export function mechanism({epoch,send,awake,quiet,leave,knock}){
 let wait=0;
 const w={epoch,id:'ember-landmark',barometer:true,age:0,phase:'press',ages:[-1,-1,-1],travel:0,
  press(i){
   if(w.phase!=='press'||w.ages[i]!==-1||awake())return;
   w.ages[i]=0;w.travel++;knock?.(clack,.68+.16*w.travel,'ratchet-seat');w.sync?.();
  },
  submit(){
   if((w.phase!=='retry'&&w.phase!=='press')||w.travel!==3||awake())return;
   w.phase='waiting';wait=0;send();
  },
  close(){if(w.phase!=='closed'){w.phase='closed';w.detach?.();leave()}},
  tick(dt,_,valid){
   if(w.phase==='closed')return;
   if(!valid)return w.close();
   const step=Math.min(.1,Math.max(0,dt));
   if(awake()){
    if(w.phase!=='lit'){
     w.phase='lit';w.travel=3;
     for(let i=0;i<3;i++)if(w.ages[i]<0)w.ages[i]=quiet()?1:0;
     knock?.(clack,.57,'ratchet-seat');
    }
    w.age+=step;
   }
   for(let i=0;i<3;i++)if(w.ages[i]>=0)w.ages[i]=quiet()?2:Math.min(2,w.ages[i]+step);
   if(w.phase==='press'&&Math.min(...w.ages)>=.14)w.submit();
   if(w.phase==='waiting'&&(wait+=step)>5)w.phase='retry';
   w.sync?.();
  }};
 return w;
}
function open(opts){
 const w=mechanism(opts),d=document.createElement('dialog');
 d.id='reef-winch';d.className='wick opal';d.setAttribute('aria-label','Ember Weather Station');
 d.innerHTML='<div class="winch-top"><div><small>Ember Heights</small><h2>Weather station</h2></div><button data-close aria-label="Step away">×</button></div><button data-wick class="ashore" hidden></button><p role="status"></p>';
 const [close,next]=d.querySelectorAll('button'),hint=d.querySelector('p');
 let active=null,prev;
 const buttons=w.buttons=slots.map((_,i)=>{
  const b=document.createElement('button');b.dataset.plug=i;
  b.setAttribute('aria-label','Seat '+['left','middle','right'][i]+' crystal');
  b.style.cssText='position:absolute;transform:translate(-50%,-50%);padding:0;background:transparent;border:none;box-shadow:none;touch-action:none;cursor:pointer';
  b.onpointerdown=e=>{
   if(active!==null||e.button!==0)return;
   active=e.pointerId;b.setPointerCapture(active);w.press(i);
  };
  b.onpointermove=e=>{
   if(active!==e.pointerId)return;
   const index=document.elementFromPoint(e.clientX,e.clientY)?.dataset.plug;
   if(index!==undefined)w.press(Number(index));
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(active===e.pointerId)active=null};
  b.onclick=()=>w.press(i);d.insertBefore(b,next);return b;
 });
 close.onclick=()=>w.close();
 next.onclick=()=>w.phase==='lit'?w.close():w.submit();
 d.oncancel=e=>{e.preventDefault();w.close()};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();const i=buttons.indexOf(e.target);
   buttons[(i<0?0:(i+(e.code==='ArrowRight'?1:2))%3)].focus({preventScroll:true});
  }else if(e.code==='KeyE'||(e.code==='Enter'||e.code==='Space')&&e.target===d){
   e.preventDefault();if(e.repeat)return;
   if(w.phase==='lit')w.close();else if(w.phase==='retry')w.submit();else w.press(w.ages.indexOf(-1));
  }
 };
 w.sync=()=>{
  const lit=w.phase==='lit',retry=w.phase==='retry',done=lit&&w.age>=1.65;
  const key=w.phase+w.travel+done;
  if(key===prev)return;
  prev=key;
  hint.textContent=done?'The station is awake.':lit?'The needle rises.':retry?'No reply from the station.':w.travel===3?'Listening…':w.travel?['','One seated.','Two seated.'][w.travel]:(navigator.maxTouchPoints?'Press the crystals into place.':'Press the crystals or use E.');
  buttons.forEach((b,i)=>{b.hidden=lit||retry;b.setAttribute('aria-pressed',String(w.ages[i]>=0))});
  next.hidden=!done&&!retry;next.textContent=retry?'Try again':'Step away';
  if(document.activeElement?.hidden)d.focus({preventScroll:true});
 };
 w.detach=()=>{d.close();d.remove();document.body.classList.remove('at-winch')};
 document.body.classList.add('at-winch');document.body.append(d);w.sync();d.showModal();d.focus({preventScroll:true});
 return w;
}
export async function mount(site,loader,keep,dead,glow){
 const kit=await loadSculpture(loader,BAROMETER,'barometer.task');
 for(const part of kit.children){part.material.dispose();if(dead())part.geometry.dispose();else keep(part.geometry)}
 if(dead())return;
 const near=kit.getObjectByName('bezel'),mid=kit.getObjectByName('travel'),hand=kit.getObjectByName('hand'),gem=kit.getObjectByName('amber');
 near.material=mid.material=hand.material=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.08,roughness:.46,emissive:0x28190d}));
 const rotor=kit.getObjectByName('breeze'),pivot=site.obj.getObjectByName('weather-cups');
 rotor.material=near.material;rotor.userData.noSight=true;pivot.add(rotor);
 let original;const distant=pivot.getObjectByName('ember-rotor');
 const origin=new T.Vector3().setFromMatrixPosition(site.obj.matrix),axis=new T.Vector3().setFromMatrixColumn(site.obj.matrix,0).normalize(),up=new T.Vector3().setFromMatrixColumn(site.obj.matrix,1).normalize(),north=new T.Vector3().setFromMatrixColumn(site.obj.matrix,2).normalize();
 const posts=Array.from({length:8},(_,i)=>[3.35*Math.sin(i*Math.PI/4),3.35*Math.cos(i*Math.PI/4)]);
 let bias=0;
 function aisle(target,eye,enabled,dt){
  if(!enabled||target.distanceToSquared(origin)>49){bias=0;return false}
  const v=offset.subVectors(target,origin),x=v.dot(axis),z=v.dot(north);
  v.subVectors(eye,target);
  const u=v.dot(axis),f=v.dot(north),r=Math.hypot(u,f),base=Math.atan2(u,f);
  let best=0,cost=Infinity;
  if(r>2.5&&Math.hypot(x,z)<4.5&&x*u+z*f>-r*.4){
   // Keep the boom on the same side of a post while the player moves.
   const flank=z<-.98&&Math.abs(x)<1.76;
   const range=flank?47:25;
   for(let i=-range;i<=range;i++){
    const a=i*.043,s=Math.sin(base+a),c=Math.cos(base+a);
    let loss=a*a+.72*(a-bias)**2;
    for(let j=0;j<8;j++){
     const dx=posts[j][0]-x,dz=posts[j][1]-z,t=dx*s+dz*c;
     if(t<0||t>r)continue;
     loss+=8*Math.max(0,.77-Math.abs(dx*c-dz*s))**2;
    }
    if(flank&&c<0&&z> -3.14){
     const at=Math.max(.15,z+2.64)/-c;
     if(at<r)loss+=18*Math.max(0,1.34-Math.abs(x+s*at))**2;
     if(z< -2.24&&x*s<0)loss+=7;
    }
    if(loss<cost){cost=loss;best=a}
   }
  }
  bias+=(best-bias)*(1-Math.exp(-dt*9));
  if(Math.abs(bias)<.001)return false;
  eye.addScaledVector(axis,r*Math.sin(base+bias)-u).addScaledVector(north,r*Math.cos(base+bias)-f);
  return true;
 }
 const offset=new T.Vector3();
 const gems=slots.map(([x,y],i)=>{
  const part=i?gem.clone():gem;
  part.material=keep(new T.MeshBasicMaterial({vertexColors:true}));
  part.position.set(x,y,.137);if(i)kit.add(part);
  return part;
 });
 const glint=new T.Sprite(keep(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffcb55})));
 kit.add(glint);kit.userData.noSight=true;kit.position.set(0,1.987,-2.62);site.obj.add(kit);
 for(const child of kit.children)child.userData.noSight=true;
 const target=new T.Vector3(),matrix=site.obj.matrix;
 function view(c,x,y,z,u,v,f){
  c.position.set(x,y,z).applyMatrix4(matrix);c.up.set(0,1,0).transformDirection(matrix);
  c.lookAt(target.set(u,v,f).applyMatrix4(matrix));c.updateMatrixWorld(true);
 }
 return {open,aisle,draw(reel,c,quiet,sim,pos,map){
  const d=pos.distanceToSquared(site.position),w=reel?.barometer?reel:null;
  kit.visible=!!w||d<17**2&&map<.25;
  original??=pivot.getObjectByName('ember-detail');
  rotor.visible=kit.visible&&!!original;
  if(original)original.visible=!rotor.visible&&!distant.visible;
  if(!kit.visible)return;
  near.visible=!!w||d<7**2;mid.visible=!near.visible;
  const lit=sim.quests?.ember>=3;
  let amount=0,flash=.43;
  glint.visible=false;
  for(let i=0;i<3;i++){
   const t=w?w.ages[i]:lit?2:-1,g=gems[i];
   g.visible=!!w||lit;
   const f=t<0?0:quiet||t>=1?1:1-Math.cos(t*17)*Math.exp(-6*t);
   g.position.z=.217-.081*f;
   g.material.color.setScalar(t<0?.76:1.22);
   amount+=f;
   if(!quiet&&w&&t>=0&&t<flash){
    flash=t;glint.position.copy(g.position);glint.position.z+=.072;
    glint.scale.setScalar(.47+flash);glint.material.opacity=1-flash/.43;glint.visible=true;
   }
  }
  hand.rotation.z=1.99-1.17*amount;
  if(!w)return;
  if(w.phase==='lit'&&w.age>.74&&!quiet){view(c,-2.4,6.25,Math.max(3.3,2.74/c.aspect)-.6,-1.7,5.16,-.6);return}
  const half=Math.max(1.47,1.068/c.aspect),distance=.135+half/Math.tan(c.fov*Math.PI/360);
  view(c,0,1.987,-2.62+distance,0,1.987,-2.62);
  if(w.framing===c.aspect&&w.height===innerHeight&&w.fov===c.fov)return;
  w.framing=c.aspect;w.height=innerHeight;w.fov=c.fov;
  const size=Math.max(44,Math.min(108,.157*innerHeight/half));
  w.buttons.forEach((b,i)=>{
   target.copy(gems[i].position);target.z=.182;target.add(kit.position).applyMatrix4(matrix).project(c);
   b.style.left='calc(50% + '+((i-1)*Math.max(size,Math.abs(target.x)*innerWidth*.5))+'px)';b.style.top=(1-target.y)*50+'%';
   b.style.width=b.style.height=size+'px';
  });
 }};
}
