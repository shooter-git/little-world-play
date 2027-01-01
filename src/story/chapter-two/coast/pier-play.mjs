import * as T from '../../../../vendor/three.module.min.js';
import {HARBOR_PULSE} from './coastal-investigation-layout.mjs';
const ends=HARBOR_PULSE.slice(1);
export const cluster=count=>ends.findIndex(end=>end>count);
export const goal=phase=>phase==='seat'?'cell':phase==='tap'?'shell':phase==='fit'?'cup':null;

// Short, non-tonal sounds from the post, with a longer damped tail as it wakes.
export function timber(rate){
 const out=new Float32Array(Math.round(rate*.42));
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  out[i]=.36*Math.sin(t*1146)*Math.exp(-24*t)+.22*Math.sin(t*3191)*Math.exp(-62*t)+.08*Math.sin(t*4036)*Math.exp(-10*t)+.15*Math.sin(i*i*7)*Math.exp(-262*t);
 }
 return out;
}

export function play({panel,read,exit,knock,cue,finish,quiet}){
 const root=document.createElement('section');
 const state={seat:0,fit:0,count:0,pulse:0};
 const eye=new T.PerspectiveCamera(42,1,.02,1800),point=new T.Vector3();
 root.id='instrument';root.dataset.scene='sounding';
 root.innerHTML=`<div class="head"><button class="back" aria-label="Leave the bench">←</button><div class="region">Tideglass</div>
 <div class="name">The sounding post</div><div class="hint"></div></div>
 <div class="glass"><button data-play="piece" data-pointer-release></button></div>
 <div class="read" role="status"></div>
 <div class="commands"><button data-play="assist"></button><button data-play="sample">Hear it</button></div>`;
 const $=s=>root.querySelector(s),glass=$('.glass'),piece=$('[data-play=piece]'),assist=$('[data-play=assist]'),sample=$('[data-play=sample]');
 let phase,drag,animation,hit=-Infinity,frame,box,layout,missing=false,locked=false;
 const born=performance.now(),groupWait=[2,3,2],abort=new AbortController();
 const next=()=>read().coastal.iona;
 function show(change){
  phase=root.dataset.stage=change;
  const i=cluster(state.count);
  const [hint,status,label]={
   seat:['Slide the emerald cell up against the wood.','The brass cradle sits behind the cell.','Seat the cell'],
   tap:['Tap the shell to sound the wood. Follow each row of pearls.',`Row ${i+1} of 3  ·  ${state.count-(ends[i-1]||0)} of ${groupWait[i]} taps`,'Tap the shell'],
   fit:['The cell keeps humming after your last tap.','Bring the brass horn to the top of the cell.','Fit the horn'],
   fitted:['The Listening Cup clicks into place.','Turn underwater. A warmer pulse points toward the sound.','Show Iona'],
   waiting:['Listening…','Waiting for the expedition.','Return to Iona'],
   shared:['Your crew fitted the Listening Cup.','The receiver is ready in your pack.','Leave the bench']
  }[phase];
  $('.hint').textContent=hint;$('.read').textContent=status;
  assist.textContent=label;piece.setAttribute('aria-label',label);
  assist.disabled=phase==='waiting';sample.hidden=!['seat','tap','fit'].includes(phase);
  piece.hidden=missing||!box||!goal(phase);layout=null;
 }
 function thump(force){
  hit=performance.now();
  knock(timber,force,'tidal-wood');
 }
 function stopDemo(){
  for(const t of timers)clearTimeout(t);
  timers.length=0;
  if(demo){state.count=original;demo=false}
 }
 const timers=[];let demo=false,original=0;
 sample.onclick=()=>{
  if(animation||drag)return;
  stopDemo();demo=true;original=state.count;state.count=0;
  let ms=75;
  for(let i=0;i<7;i++){
   timers.push(setTimeout(()=>{state.count=i+1;thump(1)},ms));
   ms+=ends.includes(i+1)?585:238;
  }
  timers.push(setTimeout(stopDemo,ms));
 };
 function release(){
  if(drag&&piece.hasPointerCapture(drag.id))piece.releasePointerCapture(drag.id);
  drag=null;
 }
 function cancel(){
  if(!drag)return;
  if(phase==='seat'||phase==='fit')state[phase]=0;
  release();
 }
 function moveTo(value,change){
  const key=phase;
  animation={key,from:state[key],start:performance.now(),to:value,change,ms:quiet()?0:value?434:215};
 }
 function act(){
  if(animation||drag||locked)return;
  stopDemo();
  if(phase==='shared')return exit();
  if(phase==='seat')return moveTo(1,'tap');
  if(phase==='fit')return moveTo(1,'fitted');
  if(phase==='tap'){
   state.count++;thump(ends.includes(state.count)?1.16:1);
   show(state.count===7?'fit':'tap');return;
  }
  if(phase==='fitted'){
   if(next())return exit();
   locked=true;show('waiting');finish();
  }
 }
 assist.onclick=act;piece.onclick=e=>{if(!e.detail&&!e.pointerType)act()};
 for(const b of [assist,piece])b.onkeydown=e=>{if(e.repeat)e.preventDefault()};
 $('.back').onclick=()=>exit();
 piece.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||animation||drag||!goal(phase))return;
  e.preventDefault();stopDemo();piece.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0};
 };
 piece.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.dist=Math.max(Math.hypot(dx,dy),drag.dist);
  if(phase==='seat'||phase==='fit'){
   const pull=phase==='seat'?-.55*dx-.84*dy:-.78*dx-.62*dy;
   state[phase]=T.MathUtils.clamp(pull/Math.max(48,Math.min(158,box.width*(phase==='seat'?.18:.31))),0,1);
  }
 };
 piece.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const tap=drag.dist<=10;
  release();
  if(tap||state[phase]>.56)act();
  else if(phase!=='tap')moveTo(0,phase);
 };
 piece.onpointercancel=piece.onlostpointercapture=cancel;
 const listen={signal:abort.signal};
 window.addEventListener('blur',cancel,listen);
 window.addEventListener('resize',()=>{cancel();layout=null},listen);
 document.addEventListener('visibilitychange',()=>{cancel();stopDemo()},listen);
 const observer=new ResizeObserver(()=>layout=null);observer.observe(glass);
 panel.append(root);panel.dataset.field='play';show('seat');assist.focus({preventScroll:true});
 function tick(t){
  if(!locked&&phase!=='shared'&&next()){
   cancel();stopDemo();animation=null;
   Object.assign(state,{seat:1,fit:1,count:7});show('shared');
  }
  if(!box&&!missing&&t-born>5000){
   missing=true;
   $('.read').textContent='The fittings are loading. You can use the controls below.';
  }
  if(animation){
   const {key,from,to,start,ms,change}=animation;
   const f=ms?T.MathUtils.clamp((t-start)/ms,0,1):1;
   state[key]=from+(to-from)*f;
   if(f===1){
    animation=null;show(change);
    if(to){cue(key==='seat'?'coast-mechanism':'observatory-fit');hit=t}
   }
  }
  state.pulse=quiet()?0:Math.max(0,1-(t-hit)/310)**2;
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 function view(camera,mill,stations,chimes,glassworks,crown,survey,pump,gust,actor,beach,spring,rigging,post){
  if(!post)return;
  if(!layout){
   box=glass.getBoundingClientRect();
   if(!box.height||!box.width)return;
   const w=innerWidth,h=innerHeight,scale=Math.min(box.width/1.155,box.height/.872,955);
   const m=post.scene.matrix;
   eye.position.set(1.24,1.72,1.447).applyMatrix4(m);eye.up.set(0,1,0).transformDirection(m);
   eye.lookAt(point.set(1.119,1.195,.19).applyMatrix4(m));
   eye.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*scale*1.35)));
   eye.setViewOffset(w,h,(w-box.width)/2-box.x,(h-box.height)/2-box.y,w,h);
   eye.updateMatrixWorld(true);layout=true;
   missing=false;piece.hidden=!goal(phase);
   if(!piece.hidden){
    const [x,y,z,dx,dy]=phase==='seat'?[1.211,1.097,.359,.205,.324]:phase==='tap'?[.813,1.121,.292,.255,.209]:[1.416,1.052,.222,.268,.272];
    point.set(x,y,z).applyMatrix4(m).project(eye);
    Object.assign(piece.style,{left:((point.x+1)*w/2-box.x)+'px',top:((1-point.y)*h/2-box.y)+'px',width:Math.max(48,scale*dx)+'px',height:Math.max(48,scale*dy)+'px'});
   }
  }
  return eye;
 }
 return {atGate:true,soundpost:state,view,dispose(){
  release();stopDemo();abort.abort();observer.disconnect();cancelAnimationFrame(frame);root.remove();
 }};
}
