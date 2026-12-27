import {RIB_PROFILE} from './departure-workshop.mjs';
export function guide(w,mode,assist){
 if(mode==='form'){
  const goal=RIB_PROFILE[w.jaw],angle=w.bends[w.jaw],ok=goal-angle<=(assist?13:7);
  return {title:'Bend '+(w.jaw+1)+' of 3',value:Math.floor(angle)+'° / '+goal+'°',
   fill:angle/goal,ok,hint:ok?(angle===goal?'At the stop. Seat the bend.':'It fits. Press to the stop for a closer match.'):'Pull down on the lever or hold Press.'};
 }
 const {x,z,yaw}=w.cradle,range=Math.hypot(3-x,z);
 const aligned=Math.abs(Math.sin(yaw))<(assist?.55:.3),near=range<1.3;
 // Signed bearing from the nose, relative to the nearest end when parked.
 const diff=near?-.5*Math.atan2(Math.sin(2*yaw),Math.cos(2*yaw)):Math.atan2(3-x,z)-yaw;
 const turn=Math.atan2(Math.sin(diff),Math.cos(diff)),left=turn<0;
 const hint=w.bump?'Blocked. Back out and turn wide.':near?'Turn in place to line up the wheels.':
  Math.abs(turn)<.22?'Roll forward toward the rails.':Math.abs(turn)>2.93?'Reverse toward the rails.':'Steer '+(left?'left':'right')+' to face the brass rails.';
 return {title:aligned?'Wheels aligned':'Line up the wheels',value:range.toFixed(1)+' m',fill:Math.max(0,1-range/9),ok:aligned,hint};
}

export function workControls(hud,{clear,seat,desk,cue}){
 let mode='',lastStop=-1,lastBump=false;
 const board=document.createElement('section');
 board.id='copperbend';board.hidden=true;
 board.innerHTML='<div><strong></strong><b></b><meter max="1" aria-label="Progress"></meter><span role="status"></span></div><button type="button">Bench</button>';
 const [title,value,meter,hint,back]=board.querySelectorAll('strong,b,meter,span,button');
 const jump=hud.querySelector('#jump-touch'),action=hud.querySelector('#action-touch');
 const handle=document.createElement('div');
 handle.id='copper-lever';handle.setAttribute('aria-hidden','true');
 hud.append(board,handle);
 let drag=null;
 function release(){
  const active=drag;drag=null;
  if(active&&handle.hasPointerCapture(active.id))handle.releasePointerCapture(active.id);
 }
 handle.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  e.preventDefault();handle.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,start:e.clientY,speed:0};
 };
 handle.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  drag.speed=Math.max(-1,Math.min(1,(e.clientY-drag.start)/58));
 };
 for(const name of ['pointercancel','lostpointercapture','pointerup'])handle.addEventListener(name,e=>{
  if(drag?.id===e.pointerId)release();
 });
 window.addEventListener('blur',release);
 document.addEventListener('visibilitychange',release);

 back.onclick=desk;
 function update(d,id){
  const c=d?.crew[id],w=d?.workshop;
  const next=c?.working==='form'&&!w.formed?'form':c?.working==='roll'&&!w.rolled?'roll':'';
  if(next!==mode){
   const done=mode==='form'&&w?.formed||mode==='roll'&&w?.rolled;
   release();clear();lastStop=-1;lastBump=false;
   mode=next;board.hidden=!mode;
   if(mode)hud.dataset.shop=mode;else delete hud.dataset.shop;
   if(done){cue('departure-fit');desk(true)}
  }
  if(!mode)return mode;
  const r=guide(w,mode,c.assist),form=mode==='form';
  for(const [node,str] of [[title,r.title],[value,r.value],[hint,r.hint]])if(node.textContent!==str)node.textContent=str;
  if(meter.value!==r.fill)meter.value=r.fill;
  if(board.dataset.fit!==String(r.ok))board.dataset.fit=String(r.ok);
  if(form&&r.fill===1&&lastStop!==w.jaw){cue('departure-rig');lastStop=w.jaw}
  if(!form&&w.bump&&!lastBump)cue('departure-rig');
  lastBump=w.bump;
  if(form&&action.getAttribute('aria-label')!=='Seat bend')action.setAttribute('aria-label','Seat bend');
  if(form&&jump.getAttribute('aria-label')!=='Hold to press')jump.setAttribute('aria-label','Hold to press');
  return mode;
 }
 return {update,drive(value,blocked){
  if(blocked)release();
  if(!mode)return;
  if(mode==='form'&&drag)value.moveY=Math.abs(drag.speed)<.08?0:drag.speed;
  value.jump=false;value.sprint=false;
 },act(){
  if(!mode)return false;
  if(mode==='roll')desk();else {release();clear();seat()}
  return true;
 }};
}

export function frameDesk(d,id,button){
 const b=d.bench;
 function slide(key,name,values,ok){
  return `<div class="bell-lever" role="group" aria-label="${name}">
    <div class="bell-cap"><b>${name}</b><span data-fit="${ok}">${ok?'✓ ':''}${values[b[key]]}</span></div>
    <div class="notches" data-row="${key}">${values.map((v,i)=>`<button data-departure="set:${key}=${i}" aria-pressed="${b[key]===i}" aria-label="${name} · ${v}"><i></i></button>`).join('')}</div>
   </div>`;
 }
 const running=Object.values(d.crew).some(c=>c.working==='load');
 return `<section class="bell copper-desk">
 <div class="bell-look">
 <div class="truss"><img src="./assets/yard-stock.webp" alt="Copper cabin ribs on the lifting straps"></div>
 <div class="bell-level"><span>Load test</span><b data-proof>0%</b></div>
 <div class="bell-message" role="status"><strong>Balance the cabin</strong><span data-level></span></div>
 </div>
 <div class="bell-controls">
 ${slide('brace','Bracing',['Open bay','Single','Cross','Twin','Full'],b.brace>=2)}
 ${slide('mount','Drive mount',['Unfitted','Low','Middle','High','Top'],b.mount>=1)}
 ${slide('trim','Trim',['Far left','Left','Centre','Right','Far right'],b.trim===2)}
 <div class="panel-actions">${button('arrangement:balanced','Centred cabin',d.arrangement==='balanced')}${button('arrangement:supplies','Extra supplies',d.arrangement==='supplies')}</div>
 ${running?d.crew[id]?.working==='load'?button('stop','Lower the load'):'<p>Crew lifting</p>':button('work:load','Lift the frame')}
 </div></section>`;
}
export function balance(d){
 const b=d.bench,running=Object.values(d.crew).some(c=>c.working==='load');
 const progress=running?Math.min(99,Math.floor(d.machine.proof*50)):0;
 return {progress,tilt:running?Math.min(12,d.machine.sway*10)*(b.trim<2?-1:1):0,
  hint:b.brace<2?'The open corners flex. Cross the braces.':!b.mount?'Give the drive a place to sit.':b.trim!==2?'The straps pull unevenly. Shift the trim '+(b.trim<2?'right.':'left.'):!running?'Choose the cabin layout, then lift the frame.':d.machine.sway>=.15?'Let the swinging settle.':'Steady. Hold for two seconds.'};
}
