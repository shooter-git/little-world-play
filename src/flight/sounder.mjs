// The tape and the lights use the pilot's saved clock. Reading a late snapshot
// reconstructs all the ink, without replaying old flashes or sending anything.
import {CALL_OUT,CALL_IN,HELLO,CALL_END,highPulses} from '../story/chapter-three/departure.mjs';
import {environment} from '../story/chapter-three/flight/departure-flight.mjs';

export function reading(d,id){
 const c=d?.crew[id],f=d?.flight.players[id];
 if(!c?.active||c.flightTest!==5||f?.mode!=='flight'||(d.flags.includes('upper')&&c.callSeconds==null))return null;
 const t=c.callSeconds??-1;
 if(t<0){
  const e=environment(f.position);
  const hint=!(c.peak>120)?'Climb past 120 m':e.altitude<110||e.clearance<12?'Climb into clear air':
   !(c.quiet>=1)?'Release thrust and brake for 1 s':'';
  return {t,hint:hint||'Press the star to send',ready:!hint};
 }
 const count=highPulses.filter(x=>x<=t).length;
 const age=t-highPulses[count-1],light=age<.23;
 const hint=t>=CALL_END?'Tape ready · Land safely':t>=HELLO[1]?'Short, short':t>=HELLO[0]?'Short':
  t>=CALL_IN[4]?'Five beats · Listen…':t>=CALL_IN[0]?'Receiving · '+(count-CALL_OUT.length):
  t>=CALL_OUT[3]+.23?'Power off · Listening…':'Sending · '+count;
 return {t,hint,count,transmit:light&&t<CALL_IN[0],receive:light&&t>=CALL_IN[0]};
}

const at=x=>237-13*x;
export function printTape(cxt,t){
 cxt.clearRect(0,0,360,100);
 if(t<0)return;
 for(const beat of highPulses){
  if(beat>t)break;
  const x=at(t-beat);
  if(beat>=HELLO[0]){
   cxt.fillStyle='#a12e18';cxt.fillRect(x-1.9,46,3.8,8);
  }else if(beat<CALL_IN[0]){
   cxt.fillStyle='#8f4427';cxt.fillRect(x-1.55,38,3.1,15);
  }else{
   cxt.fillStyle='#12393c';cxt.fillRect(x-1.7,41,3.4,21);
  }
 }
}

export function cellInstrument(hud,send){
 const unit=document.createElement('div');
 unit.id='sounder';
 unit.innerHTML='<img alt="" draggable="false"><canvas width="1080" height="300" aria-hidden="true"></canvas><i></i><b></b><b></b><button type="button" aria-label="Send the harbour reference" aria-keyshortcuts="T">★</button><span role="status" aria-atomic="true"></span>';
 const [plate,paper,needle,outgoing,returning,key,caption]=unit.children;
 const ctx=paper.getContext('2d');ctx.scale(3,3);
 let state=null,guard=0,painted;
 function fire(){
  if(!state?.ready||performance.now()<guard||document.hidden||hud.hidden||
     document.body.matches('.modal,.chat-composing,.map-view')||document.querySelector('dialog[open]'))return;
  guard=performance.now()+650;key.blur();send('listen:reference');
 }
 function shortcut(e){
  if(e.code!=='KeyT'||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||
     e.target?.isContentEditable||e.target?.matches?.('input,textarea,select'))return;
  fire();
 }
 key.onclick=fire;
 plate.onload=()=>unit.classList.add('enamel');
 return (d,id)=>{
  const r=state=reading(d,id);
  if(!r){
   if(unit.parentNode){
    unit.remove();hud.removeAttribute('data-sounder');window.removeEventListener('keydown',shortcut);
    guard=0;painted=undefined;
   }
   return;
  }
  if(!unit.parentNode){
   if(!plate.hasAttribute('src'))plate.src=new URL('../../assets/folio/sounder.webp',import.meta.url).href;
   hud.append(unit);hud.dataset.sounder='';window.addEventListener('keydown',shortcut);
  }
  if(painted===r.t&&caption.textContent===r.hint)return;
  painted=r.t;
  if(caption.textContent!==r.hint)caption.textContent=r.hint;
  key.disabled=!r.ready;
  key.classList.toggle('down',r.t>=0&&r.t<CALL_IN[0]);
  outgoing.classList.toggle('lit',!!r.transmit);
  returning.classList.toggle('lit',!!r.receive);
  needle.style.transform='rotate('+(r.receive?44:r.transmit?12:r.ready?-12:-42)+'deg)';
  printTape(ctx,r.t);
 };
}
