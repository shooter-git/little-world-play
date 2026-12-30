import {BEARING_HOLD,stageReady} from '../story/chapter-three/departure.mjs';

// Captive, spring-return grip. The plate is 100 × 200, with the grip centred
// 26 units from the top and 106 units of travel between the two brass stops.
export function stageGate(hud,send,sound){
 let held=null,guard=0,trip,ready,seen,open=false,ship;
 const plate=document.createElement('div'),key=document.createElement('button');
 plate.id='stage-gate';key.id='stage-grip';key.type='button';
 key.setAttribute('aria-label','Pull down to release the drive stage');
 key.setAttribute('aria-keyshortcuts','R');
 key.textContent='↓';
 const lights=Array.from({length:5},(_,i)=>{
  const node=document.createElement('i');node.style.top=(35.5+7.25*i)+'%';plate.append(node);return node;
 });
 const labels=document.createElement('span');
 labels.setAttribute('role','status');
 const glass=document.createElement('div');
 glass.id='return-glass';glass.hidden=true;glass.setAttribute('role','img');glass.setAttribute('aria-label','View of the returning drive');
 plate.append(key,labels,glass);
 function move(t){plate.style.setProperty('--travel',Math.min(1,Math.max(0,t))*53+'%')}
 function cancel(){
  if(!held)return;
  const id=held.id;held=null;
  if(key.hasPointerCapture(id))key.releasePointerCapture(id);
  delete plate.dataset.drag;move(0);
 }
 function allowed(){
  return open&&ready&&!hud.hidden&&!document.hidden&&performance.now()>=guard&&
   !document.body.matches('.modal,.map-view,.chat-composing')&&!document.querySelector('dialog[open]');
 }
 function pull(){
  if(!allowed())return;
  guard=performance.now()+800;
  key.blur();move(1);send('flight:separate');
 }
 key.onpointerdown=e=>{
  if(held||e.button!==0||!allowed())return;
  e.preventDefault();
  held={id:e.pointerId,y:e.clientY,travel:plate.getBoundingClientRect().height*.53};
  plate.dataset.drag='';key.setPointerCapture(e.pointerId);
 };
 key.onpointermove=e=>{if(e.pointerId===held?.id)move((e.clientY-held.y)/held.travel)};
 key.onpointerup=e=>{
  if(e.pointerId!==held?.id)return;
  const complete=e.clientY-held.y>=held.travel*.82;
  cancel();if(complete)pull();
 };
 key.onlostpointercapture=key.onpointercancel=cancel;
 // Switch access and native keyboard activation do not generate pointer drags.
 key.onclick=e=>{if(e.detail===0&&!e.pointerType)pull()};
 function shortcut(e){
  if(e.code==='KeyR'&&!e.defaultPrevented&&!held&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.isComposing&&
    !e.target?.isContentEditable&&!e.target?.matches?.('input,textarea,select'))pull();
 }
 function bind(enabled){
  const method=enabled?'addEventListener':'removeEventListener';
  window[method]('keydown',shortcut);window[method]('blur',cancel);
  window[method]('resize',cancel);document[method]('visibilitychange',cancel);
 }
 return (d,id)=>{
  const c=d?.crew[id],f=d?.flight.players[id],test=c?.flightTest===6;
  const show=c?.active&&(f?.mode==='flight'&&(test||f.stage==='attached'&&c.flightTest>=7)||f?.mode==='pod'&&test&&f.parts[0]?.returning&&!f.parts[0].rested);
  if(!show){
   if(open){cancel();bind(false);plate.remove();delete hud.dataset.gate;open=false;}
   return;
  }
  if(!open||ship!==id||trip!==f.trip){
   if(!open){
    if(!plate.dataset.loaded){
     const bg=new Image(),grip=new Image();
     bg.onload=()=>{plate.style.backgroundImage='url("'+bg.src+'")';plate.classList.add('brass')};
     grip.onload=()=>{key.style.backgroundImage='url("'+grip.src+'")';key.classList.add('brass')};
     bg.src=new URL('../../assets/folio/gate.webp',import.meta.url).href;
     grip.src=new URL('../../assets/folio/pull.webp',import.meta.url).href;
     plate.dataset.loaded='';
    }
    hud.append(plate);bind(true);open=true;
   }
   cancel();trip=f.trip;ship=id;seen=false;guard=0;
  }
  const detached=f.stage==='separated',locked=c.bearingTime===BEARING_HOLD;
  ready=!detached&&(!test||stageReady(c,f));
  if(held&&!allowed())cancel();
  if(!held)move(detached||performance.now()<guard?1:0);
  key.disabled=!ready;
  const phase=detached?locked?'fixed':'listen':ready?'ready':'locked';
  if(plate.dataset.phase!==phase)plate.dataset.phase=phase;
  const observe=detached&&f.parts[0]?.returning&&f.parts[0].age>.55&&!f.parts[0].rested;
  if(glass.hidden===observe){glass.hidden=!observe;plate.classList.toggle('tracking',observe);}
  const text=detached?locked?'Bearing fixed':f.mode==='pod'?'Returning':'Bearing '+Math.floor((c.bearingTime||0)*100/BEARING_HOLD)+'%':ready?'Pull down':'Locked';
  if(labels.textContent!==text)labels.textContent=text;
  const n=detached?(c.bearingTime||0)/BEARING_HOLD:ready?1:(c.coastTime||0)/2;
  for(let i=0;i<5;i++)lights[i].classList.toggle('lit',i+1<=n*5);
  if(locked&&!seen){seen=true;sound.cue('departure-reference')}
 };
}
