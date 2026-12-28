// Sea glass from the three nets. The host alone spends the three pieces.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {OPAL} from './opal-art.mjs';
const cap=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
function clink(rate){
 const a=new Float32Array(Math.ceil(rate*.62));
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  a[i]=(.38*Math.sin(t*5347)+.17*Math.sin(t*8493)+.09*Math.sin(t*16317))*Math.exp(-10*t)*(1-Math.exp(-740*t));
 }
 return a;
}
export function harp({epoch,send,leave,awake,knock,quiet}){
 let age=0;
 const w={epoch,id:'tideglass-landmark',opal:true,step:'set',elapsed:0,slots:[0,0,0],count:0,
  press(i=w.slots.indexOf(0)){
   if(w.step==='lit')return w.close();
   if(w.step==='retry'){w.step='wait';age=0;send();w.refresh?.();return}
   if(w.step!=='set'||w.slots[i]!==0)return;
   w.slots[i]=.001;w.count++;
   knock?.(clink,.9+.22*i,'sea-glass');
   if(w.count===3)w.step='seat';
   w.refresh?.();
  },
  close(){
   if(w.step==='closed')return;
   w.step='closed';w.detach?.();leave();
  },
  tick(dt,_,valid){
   if(w.step==='closed')return;
   if(!valid)return w.close();
   dt=Math.min(.1,Math.max(0,dt));
   if(awake()&&w.step!=='lit'){
    w.step='lit';w.slots.fill(1);w.count=3;
    knock?.(clink,.56,'sea-glass');
   }
   for(let i=0;i<3;i++)if(w.slots[i]>0)w.slots[i]=quiet()?1:cap(w.slots[i]+dt*2.8);
   if(w.step==='seat'&&w.slots.every(x=>x===1)){w.step='wait';age=0;send()}
   if(w.step==='wait'&&(age+=dt)>4)w.step='retry';
   if(w.step==='lit')w.elapsed=quiet()?4:Math.min(4,w.elapsed+dt);
   w.refresh?.();
  }
 };
 return w;
}
function open(options){
 const w=harp(options),d=document.createElement('dialog');
 d.id='reef-winch';d.className='wick opal';d.setAttribute('aria-label','Tideglass Beacon');
 d.innerHTML='<div class="winch-top"><div><small>Tideglass</small><h2>Beacon</h2></div><button data-close aria-label="Step away">×</button></div><button data-wick class="ashore" hidden></button><p role="status"></p>';
 const status=d.querySelector('p'),back=d.querySelector('[data-wick]'),exit=d.querySelector('[data-close]');
 const buttons=['Lagoon','Reef-edge','Tidepool'].map((name,i)=>{
  const b=document.createElement('button');
  b.dataset.opal=i;b.setAttribute('aria-label','Set the '+name+' glass');
  b.style.cssText='position:absolute;transform:translate(-50%,-50%);width:clamp(48px,16vmin,136px);aspect-ratio:1;padding:0;background:transparent;border:0;border-radius:50%';
  d.insertBefore(b,back);b.onclick=()=>{if(!b.hidden)w.press(i)};return b;
 });
 let last='',finger=null,lastX,lastY;
 function clear(){finger=null}
 d.onpointerdown=e=>{
  if(e.button||finger!==null||e.target.dataset.opal===undefined)return;
  finger=e.pointerId;lastX=e.clientX;lastY=e.clientY;d.setPointerCapture(finger);e.preventDefault();w.press(+e.target.dataset.opal);
 };
 d.onpointermove=e=>{
  if(e.pointerId!==finger||w.step!=='set')return;
  // Include the segment between touch packets so a fast sweep on a
  // busy phone cannot skip the middle piece.
  const n=Math.ceil(Math.hypot(e.clientX-lastX,e.clientY-lastY)/20);
  for(let i=1;i<=n;i++){
   const b=document.elementFromPoint(lastX+(e.clientX-lastX)*i/n,lastY+(e.clientY-lastY)*i/n);
   if(b?.dataset.opal!==undefined)w.press(+b.dataset.opal);
  }
  lastX=e.clientX;lastY=e.clientY;
 };
 d.onpointerup=d.onpointercancel=d.onlostpointercapture=e=>{if(e.pointerId===finger)clear()};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(e.code!=='KeyE'&&!(['Enter','Space'].includes(e.code)&&e.target===d))return;
  e.preventDefault();if(!e.repeat)w.press();
 };
 back.onclick=()=>w.press();exit.onclick=w.close;d.oncancel=e=>{e.preventDefault();w.close()};
 w.project=(i,v)=>{
  const b=buttons[i];if(b.hidden)return;
  const x=Math.round((1+v.x)*5000),y=Math.round((1-v.y)*5000);
  if(b.x!==x||b.y!==y){b.x=x;b.y=y;b.style.left=x/100+'%';b.style.top=y/100+'%'}
 };
 w.refresh=()=>{
  const state=w.step+w.count;
  if(last===state)return;
  last=state;
  for(let i=0;i<3;i++)buttons[i].hidden=!!w.slots[i];
  status.textContent=w.step==='lit'?'The beacon shines again. Return to Iona.':w.step==='retry'?'No answer yet. Try again from the base.':w.count===3?'The glass settles into the brass…':w.count===2?'One piece left.':w.count?'Two pieces left.':matchMedia('(pointer: coarse)').matches?'Tap or sweep the glass into place.':'Click the glass or press E to set it.';
  back.hidden=w.step!=='lit'&&w.step!=='retry';back.textContent=w.step==='retry'?'Try again':'Back to the shore';
  if(!back.hidden||document.activeElement?.hidden)d.focus({preventScroll:true});
 };
 w.detach=()=>{clear();d.close();d.remove();document.body.classList.remove('at-winch')};
 document.body.classList.add('at-winch');document.body.append(d);w.refresh();d.showModal();d.focus({preventScroll:true});
 return w;
}
export function fitRise(geo,frame,ground){
 const p=geo.attributes.position,v=new T.Vector3(),inv=frame.clone().invert();
 for(let i=0;i<p.count;i++){
  v.set(p.getX(i),0,p.getZ(i)).applyMatrix4(frame);
  const r=ground.radiusAt(v.normalize().toArray());
  p.setY(i,p.getY(i)+v.multiplyScalar(r).applyMatrix4(inv).y);
 }
 geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
}
export async function loadOpal(loader,site,ground,nets,glow){
 const art=await loadSculpture(loader,OPAL,'opal.task'),root=site.obj;
 const brass=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.57,metalness:.17});
 const glass=brass.clone();glass.roughness=.29;
 glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  outgoingLight+=.53*vColor.rgb+vec3(.43,.82,.78)*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
  #include <opaque_fragment>`)};
 const plates=art.getObjectByName('tide-harp'),rise=art.getObjectByName('oak-rise');
 art.traverse(o=>{
  if(!o.isMesh)return;
  o.material.dispose();o.material=o.name.startsWith('sea-')?glass:brass;
  o.receiveShadow=true;o.userData.noSight=true;o.matrixAutoUpdate=true;
 });
 const chips=[0,1,2].map(i=>art.getObjectByName('sea-'+i));
 rise.rotation.y=2.713;rise.updateMatrix();
 fitRise(rise.geometry,new T.Matrix4().multiplyMatrices(root.matrix,rise.matrix),ground);
 root.add(art);
 const v=new T.Vector3(),pulse=new T.BufferGeometry(),motes=new T.BufferAttribute(new Float32Array(39*3),3);
 pulse.setAttribute('position',motes);
 const shine=new T.PointsMaterial({size:.124,map:glow,color:0xbffff7,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const bubbles=new T.Points(pulse,shine);bubbles.frustumCulled=false;bubbles.visible=false;art.add(bubbles);
 const caught=nets.map(q=>{
  const i=q.id.endsWith('-2')?1:q.id.endsWith('-3')?2:0;
  const part=chips[i].clone();part.rotation.y=Math.PI;part.visible=false;q.obj.add(part);
  return {q,part,i};
 });
 const pivot=root.getObjectByName('tide-beacon-light');
 let wasLit,age=4;
 return {open,draw(sim,camera,o,day,pos,map,dt){
  const w=o.reel?.opal?o.reel:null,lit=sim.quests.tideglass>=3,quiet=o.reducedMotion;
  if(wasLit===false&&lit)age=0;
  wasLit=lit;age=quiet||!lit?4:Math.min(4,age+dt);
  const elapsed=w?w.elapsed:age;
  const front=lit?elapsed*2.12+.48:-1;
  if(pivot.wave)pivot.wave.value=front;
  for(const {q,part,i} of caught){
   part.visible=!!q.near&&q.near.web.visible&&q.amount<.96;
   if(!part.visible)continue;
   const web=q.near.web;
   v.set((i-1)*.196,i===1?-1.08:-.884,-.17);
   web.updateMatrix();part.position.copy(v.applyMatrix4(web.matrix));
   part.scale.setScalar(.83*cap((.96-q.amount)*4));part.rotation.z=(i-1)*.33;
  }
  art.visible=!!w||map<.28&&pos.distanceToSquared(site.position)<34**2;
  if(!art.visible)return;
  plates.visible=!!w||pos.distanceToSquared(site.position)<22**2;
  brass.emissive.setHex(w?0x392615:0x100805);
  if(w){
   const a=ease(cap((elapsed-.04)/1.77)),scale=Math.tan(camera.fov*Math.PI/360);
   const close=Math.max(.546/camera.aspect,.525)/scale,wide=Math.max(2.04/camera.aspect,4.95)/scale;
   const z=1.055+close;
   camera.up.set(0,1,0).transformDirection(root.matrix);
   camera.position.set(1.57*a,1.11+1.23*a,z+(wide-z)*a).applyMatrix4(root.matrix);
   camera.lookAt(v.set(0,.879+2.19*a,.999*(1-a)).applyMatrix4(root.matrix));camera.updateMatrixWorld();
  }
  for(let i=0;i<3;i++){
   const chip=chips[i];
   chip.visible=plates.visible&&!!(w||lit);
   if(!chip.visible)continue;
   const f=w?ease(w.slots[i]):1;
   chip.position.set((i-1)*.287,.78+f*(.244-.074*Math.abs(i-1)),1.11-.11*f);
   chip.rotation.x=-.26*(1-f);chip.rotation.z=(1-i)*.36*(1-f);
   if(w)w.project(i,v.copy(chip.position).applyMatrix4(root.matrix).project(camera));
  }
  bubbles.visible=lit&&elapsed<3.98&&!quiet;
  if(bubbles.visible){
   shine.opacity=cap(3.98-elapsed)*.95;
   for(let i=0;i<motes.count;i++){
    const h=front-i%9*.146,r=.98+.31*Math.sin(h*.6)+.014*(i%9);
    motes.setXYZ(i,r*Math.sin(i*7.73+h*1.6),Math.max(.75,h),r*Math.cos(i*7.73+h*1.6));
   }
   motes.needsUpdate=true;
  }
 },dispose(){
  art.removeFromParent();for(const {part} of caught)part.removeFromParent();
  art.traverse(o=>o.geometry?.dispose());brass.dispose();glass.dispose();shine.dispose();
 }};
}
