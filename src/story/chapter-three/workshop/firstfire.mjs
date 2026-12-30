import {stageGate} from '../../../flight/stage-gate.mjs';
import {cellInstrument} from '../../../flight/sounder.mjs';
import {BREATH,mantleTrial,inTrial} from '../departure.mjs';
import {environment} from '../flight/departure-flight.mjs';
export function firstReading(d,id){
 const f=d?.flight?.players[id],c=d?.crew[id];
 if(!f||!c?.active||f.world!=='little-world')return null;
 if(inTrial(d,f)||d.flags.includes('ridge')&&!d.flags.includes('pack-proof')&&d.flags.includes('air-proof')){
  if(f.mode==='landed')return {title:'Personal trial',hint:'Check the collar and jets on foot',value:0,label:'Step outside',action:'flight:leave-cabin'};
  if(mantleTrial(d,f)){
   const t=c.airTest||0,done=t>=2*BREATH,n=Math.floor(t/BREATH);
   const pressure=1-Math.cos(2*Math.PI*t/BREATH);
   return {title:!c.sealed?'Mantle · outside air':done?'Pressure steady · 2/2':'Sealed · '+(n+1)+' of 2',
    hint:!c.sealed?'Check the shoulder tank':done?'Both seals held':t%BREATH<BREATH/2?'Breathe in':'Breathe out',
    value:c.sealed?Math.round(100-9*pressure):0,label:c.sealed?'Open intake':'Close intake',action:'flight:intake',
    cue:done?'departure-reference':''};
  }
 }
 if(f.mode==='excursion')return null;
 const hop=d.flags.includes('hop'),land=f.mode==='landed';
 if(hop&&!(land&&c.flightTest===2))return null;
 const gauge=(title,hint,value,action='',label='',cue='')=>({title,hint,value:Math.round(Math.max(0,Math.min(1,value))*100),action,label,cue});
 if(hop)return gauge('First hop recorded',d.flags.includes('condenser')?'Back on Aven · Check the journal':'Next · The flooded works',1,'leave','Step out','departure-reference');
 if(!d.flags.includes('ground-fire')){
  const t=Math.min(3,f.firingSeconds||0);
  return gauge('Stand test · '+(Math.floor(t*10)/10).toFixed(1)+' / 3 s',f.thrust?'Listen to the twin drives':'Hold thrust · rocket or Space',t/3);
 }
 if(land){
  const retry=c.flightTest===2;
  return gauge(retry?'Another flight?':'Both drives steady',f.thrust?'Release thrust to arm':retry?(c.lowTrace?'Go higher · Clear 12 m':'No trace · Coast above 12 m'):'Next · Rise above 12 m and coast',1,f.thrust?'':'flight:launch','Arm hop','departure-rig');
 }
 if(f.mode==='armed')return gauge('One short burn','Hold thrust or tap to pulse',0,'pulse','1 s burst');
 const recorded=c.lowTrace&&c.peak>12;
 if(f.mode==='pod')return gauge('Sealed descent',recorded?'Quiet signal captured':'No trace · Coast before recovery',recorded?1:0);
 const e=environment(f.position),h=e.clearance,v=Math.max(0,e.up.reduce((v,x,i)=>v+x*f.velocity[i],0));
 const crest=h+v*v/(2*e.body.gravity);
 if(recorded)return gauge('Signal caught','Seal now or land gently',1,'flight:abort','Seal cabin','departure-reference');
 const release=crest>=16||h>12;
 return gauge(release?(f.thrust?'Release thrust now':'Listening…'):'Climb past 12 m',release?'Coast without braking':'Hold thrust · Watch the bar',crest/16,'flight:abort','Recover',release?'departure-rig':'');
}

// Send ordinary stick input, never a flight command or a change to the save.
export function pulseDrive(timers=globalThis){
 let remaining=0,timer=null,beat=null,neutral;
 function stop(){
  remaining=0;
  if(timer!==null){
   timers.clearInterval(beat);timers.clearTimeout(timer);timer=null;
   neutral();
  }
 }
 return {
  start(forward,send){
   stop();remaining=1;
   if(!send)return;
   // On a relay the simulation continues during long frames. Release independently of drawing.
   const write=vertical=>send({vertical,forward,moveX:0,moveY:0,sprint:false,glide:false,jump:false});
   neutral=()=>write(0);
   write(1);beat=timers.setInterval(()=>write(1),125);timer=timers.setTimeout(stop,1000);
  },
  apply(input,dt,ship,blocked){
   if(!remaining)return;
   if(blocked||!ship||!['armed','flight'].includes(ship.mode)||input.sprint||input.vertical){stop();return}
   input.vertical=1;
   if(timer===null)remaining=Math.max(0,remaining-dt);
  },stop
 };
}

export function firstInstrument(hud,send,sound){
 const radio=cellInstrument(hud,send);
 const gate=stageGate(hud,send,sound);
 const strip=document.createElement('div');
 strip.id='first-burn';
 strip.innerHTML='<div><strong></strong><span></span><i></i></div><button id="hop-command"></button>';
 const [title,hint,meter]=strip.firstChild.children,cmd=strip.lastChild;
 let previous='',action='',value=-1,guard=0,pressed=null;
 cmd.onpointerdown=()=>{pressed=action};
 cmd.onpointercancel=()=>{pressed=null};
 cmd.onclick=()=>{
  const expected=pressed;pressed=null;
  if(expected!==null&&expected!==action)return;
  if(action&&performance.now()>=guard){guard=performance.now()+350;cmd.blur();send(action)}
 };
 function change(el,text){if(el.textContent!==text)el.textContent=text}
 return (d,id)=>{
  radio(d,id);
  gate(d,id);
  const r=firstReading(d,id);
  if(!r){
   if(strip.parentNode){strip.remove();hud.removeAttribute('data-burn');previous=action=''}
   return;
  }
  if(!strip.parentNode){hud.append(strip);hud.dataset.burn=''}
  if(r.cue&&r.cue!==previous)sound.cue(r.cue);
  if(r.action==='leave'&&action!=='leave'){
   guard=performance.now()+700;
   cmd.style.order='-1';
  }else if(action==='leave'&&r.action!=='leave')cmd.style.order='';
  previous=r.cue;action=r.action;
  change(title,r.title);change(hint,r.hint);change(cmd,r.label);
  if(cmd.hidden===!!action)cmd.hidden=!action;
  if(r.action==='flight:intake')meter.style.background='#83f1bc';else if(meter.style.background)meter.style.background='';
  if(value!==r.value){value=r.value;meter.style.transform='scaleX('+value/100+')'}
 };
}
