import {RETURN_SAMPLES} from '../../chapter-two/heights/heights-layout.mjs';
// Read-only feedback for the actual lift criteria in departureTick.
export function liftFeedback(d,id){
  const b=d.bench,m=d.machine,local=d.crew[id]?.working==='lift',running=local||Object.values(d.crew).some(c=>c.working==='lift'),complete=d.flags.includes('yard');
  const target=d.pad==='slip'?3:2;
  const checks={
    drain:{ok:b.drain>=3,text:b.drain>=3?'The channel drains freely.':'The outlet is restricted. Open the drain farther.'},
    foot:{ok:Math.abs(b.foot-target)<=1,text:Math.abs(b.foot-target)<=1?'The footing supports this pad.':b.foot<target?'The footing is too low for this pad. Raise it.':'The footing is too high for this pad. Lower it.'},
    line:{ok:b.line===2,text:b.line===2?'The haul line pulls evenly.':'The haul line pulls unevenly. Move it towards Balanced.'}
  };
  const ready=Object.values(checks).every(x=>x.ok);
  const phase=complete?'complete':!running?'idle':m.load<=.8?'raising':!ready?'adjusting':'holding';
  const hint=!checks.drain.ok?'Water is pooling. Open the drain.':!checks.foot.ok?(b.foot<target?'Raise the footing to meet the gold marks.':'Lower the footing to meet the gold marks.'):!checks.line.ok?'Pull the bell to the middle and let go.':'Keep the bell steady for two seconds.';
  const [title,detail]={
    idle:['Lift test ready',ready?'Start the lift. Keep it steady for two seconds.':'Lift the bell to power the recorder. Tune the three controls as it rises.'],
    raising:['Raising the test weight',hint],
    adjusting:['The lift needs adjustment',hint],
    holding:['Holding steady','The flywheel is charging the recorder.'],
    complete:['Lift test passed','The yard is ready. The recorder has power again.']
  }[phase];
  return {phase,title,detail,checks,running,local,complete,load:Math.round(m.load*100),hold:complete?100:phase==='holding'?Math.min(99,Math.round(m.proof/2*100)):0};
}

const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
export function paintLiftFeedback(root,d,id){
  const panel=root.querySelector('[data-lift-feedback]');if(!panel)return;
  const state=liftFeedback(d,id);
  const canvas=panel.querySelector('canvas');
  if(canvas?.getContext&&!canvas.closest?.('[data-field]')){
    canvas.reading={...state,...d.bench,pad:d.pad,sway:d.machine.sway};
    canvas.wake?.();
    if(!canvas.mounted){
      canvas.mounted=true;
      import('../../chapter-one/tideglass/sounding.mjs').then(m=>m.mountBell(canvas)).catch(()=>{canvas.mounted=false;});
    }
  }
  setText(panel.querySelector('[data-lift-title]'),state.title);
  setText(panel.querySelector('[data-lift-detail]'),state.detail);


  for(const key of ['load','hold']){
    const meter=panel.querySelector('[data-lift-'+key+']');
    const value=state[key]+'%';
    setText(meter,value);
    if(meter?.style&&meter.style.getPropertyValue('--raised')!==value)meter.style.setProperty('--raised',value);
  }
  for(const [key,check] of Object.entries(state.checks)){
    const node=root.querySelector('[data-lift-check="'+key+'"]');
    setText(node,check.text);
    if(node&&node.dataset.ready!==String(check.ok))node.dataset.ready=String(check.ok);
  }
}

export function bellDesk(d,id){
 const lift=liftFeedback(d,id),b=d.bench;
 function slide(key,name,values,reading){
  const ok=lift.checks[key].ok;
  return `<div class="bell-lever" role="group" aria-label="${name}">
    <div class="bell-cap"><b>${name}</b><span data-fit="${ok}">${ok?'✓ ':''}${reading}</span></div>
    <div class="notches" data-row="${key}">${values.map((v,i)=>`<button data-departure="set:${key}=${i}" aria-pressed="${b[key]===i}" aria-label="${name} · ${v}"><i></i></button>`).join('')}</div>
   </div>`;
 }
 return `<section class="bell" data-lift-feedback aria-label="Lift test">
 <div class="bell-look">
 <canvas width="900" height="450" role="img" aria-label="The sounding bell. Pull sideways to balance, or use the haul line below."></canvas>
 <div class="bell-level"><span>Lift <b data-lift-load>${lift.load}%</b></span><span>Steady <b data-lift-hold>${lift.hold}%</b></span></div>
 <div class="bell-message" role="status" aria-atomic="true"><strong data-lift-title>${lift.title}</strong><span data-lift-detail>${lift.detail}</span></div>
 </div>
 <div class="bell-controls">
 <div class="bell-pads">${['slip','terrace'].map((k,i)=>`<button data-departure="pad:${k}" aria-pressed="${d.pad===k}">${i?'Open terrace':'Sheltered slip'}</button>`).join('')}</div>
 ${slide('drain','Drain',['Closed','A trickle','Half open','Open','Wide open'],['Flooded','Pooling','Slow','Flowing','Clear'][b.drain])}
 ${slide('foot','Footing',['Lowest','Low','Middle','High','Highest'],lift.checks.foot.ok?'Level':b.foot<2?'Too low':'Too high')}
 ${slide('line','Haul line',['Far left','Left','Balanced','Right','Far right'],['Far left','Left','Balanced','Right','Far right'][b.line])}
 <div class="bell-start"><button class="primary" data-departure="work:lift"${lift.running?' disabled':''}>${lift.running?(lift.local?'Lift running':'Crew lifting'):lift.load?'Resume lift':'Lift the test weight'}</button><button data-departure="stop"${lift.local?'':' disabled'}>Pause</button></div>
 </div></section>`;
}

export function recorderDesk(d){
   const mounted=d.observations.crownMounted;
   const strip=RETURN_SAMPLES[1].map(t=>`<i style="left:${t*10+5}%"></i>`).join('');
   return `<button class="yard-strip" data-departure="recorder:${mounted?'lamp':'crown'}" aria-label="${mounted?'Shine the lamp over the matching marks':'Insert the Crown record in the brass guide'}"><img src="./assets/sounding/recorder.webp" width="900" height="450" alt=""><span>${strip}</span>${mounted?`<span>${strip}</span>`:''}</button>
   <h3>${mounted?'The same uneven rhythm':'A strip beside the lift'}</h3><p>${mounted?'The last two marks are a long way apart on both strips. Sweep the lamp across the paper to see what’s underneath.':'Four cuts in the paper. The brass guide has space for one more strip. Your record from Signal Crown should fit.'}</p>`+`<button class="primary" data-departure="recorder:${mounted?'lamp':'crown'}">${mounted?'Tilt the drafting lamp':'Seat the Crown record'}</button>`;
}

export function wireLamp(root){
 const strip=root.querySelector('.yard-strip');
 if(!strip||strip.wired)return;
 strip.wired=true;
 let start=null;
 strip.onpointerdown=e=>{
  if(e.isPrimary&&e.button===0){
   start=e.clientX;strip.setPointerCapture(e.pointerId);
  }
 };
 strip.onpointermove=e=>{
  if(start===null||!strip.hasPointerCapture(e.pointerId))return;
  const r=strip.getBoundingClientRect();
  strip.style.setProperty('--beam',(e.clientX-r.left)+'px');
 };
 strip.onpointerup=e=>{
  if(start===null||!strip.hasPointerCapture(e.pointerId)||Math.abs(start-e.clientX)<12)return;
  // Browsers often omit click after a swipe. Send one command on release,
  // suppressing a subsequent native click for that same pointer only.
  const suppress=event=>{
   if(event.isTrusted&&event.detail&&(!event.pointerId||event.pointerId===e.pointerId))event.stopImmediatePropagation();
  };
  strip.addEventListener('click',suppress,true);
  strip.click();
  setTimeout(()=>strip.removeEventListener('click',suppress,true),0);
 };
 strip.onlostpointercapture=()=>{start=null;strip.style.removeProperty('--beam');};
}
