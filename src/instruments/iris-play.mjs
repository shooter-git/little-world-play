import {WORK_RECIPES} from '../world/world-data.mjs';

const guides={
 mirror:['Steer the light','Light the marked stone.','The channel is lit.','Sunstone'],
 valve:['Balance the vent','Settle the needle between the green pins.','The vent breathes steadily.','Ember Heights'],
 lens:['Align the stars','Match the gold stars to the empty rings.','The stars are in focus.','Northlight']
};

export function instrumentContext(action){
 if(action?.kind!=='resource'||!action.secondary)return action;
 const g=guides[WORK_RECIPES[action.region]?.model];
 return g?{...action,label:g[0],description:g[1],secondary:null,instrument:true}:action;
}

export function makeSight(site,setting){
 const {id,workIndex:i,model:kind,region}=site;
 const goal=WORK_RECIPES[region].target[i];
 const route=[goal];
 return {id,kind,i,goal,route,aim:route[0],value:setting,pressure:setting,beam:setting,latched:0,lit:0,
  zoom:[.64,1.38,.58][i],time:0,step:0,hold:0,help:false,started:false,aligned:false};
}

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function adjust(w,axis,value){
 if(w.ready||w.sent||w.done)return;
 w.started=true;w.help=false;w.last=w.time;
 if(axis==='zoom')w.zoom=clamp(value,.55,1.45);
 else w.value=clamp(value,0,3);
}

export function settle(w,elapsed){
 if(w.done||w.sent||w.ready)return;
 const dt=clamp(elapsed,0,.1);
 w.time+=dt;
 const valve=w.kind==='valve',lens=w.kind==='lens';
 if(w.help){
  w.started=true;
  w.value+=clamp(w.aim-w.value,-dt*1.45,dt*1.45);
  if(lens)w.zoom+=clamp(1-w.zoom,-dt*.46,dt*.46);
 }
 // A heavy gauge lags the handwheel. Longer pipes pulse as steam arrives.
 const surge=valve?Math.sin(w.time*(2+w.i))*(.04+w.i*.048):0;
 w.pressure+=(w.value+surge-w.pressure)*(1-Math.exp(-dt*(4-w.i*.6)));
 if(w.kind==='mirror'){
  w.beam+=(w.value-w.beam)*(1-Math.exp(-dt*15));
  if(Math.abs(w.beam-w.value)<.002)w.beam=w.value;
 }
 w.delta=w.aim-(valve?w.pressure:w.value);
 w.aligned=Math.abs(w.delta)<(lens?.088:valve?.22:.145)&&(!lens||Math.abs(1-w.zoom)<.085);
 if(w.kind==='mirror'&&Math.abs(w.beam-w.aim)>.145)w.aligned=false;
 if(valve&&Math.abs(w.value-w.goal)>.22)w.aligned=false;
 const span=valve?1.24:lens?.5:.56;
 w.hold=w.aligned&&w.started?Math.min(span,w.hold+dt):0;
 w.fraction=w.hold/span;
 if(w.hold>=span){
  w.lit|=1<<w.aim;
  w.step++;w.last=w.time;
  if(w.step>=w.route.length){w.ready=true;w.beam=w.value=w.goal;w.zoom=1;w.pressure=w.goal;}
  else{w.aim=w.route[w.step];w.hold=w.fraction=0;w.aligned=false;}
 }
}

export function advice(w){
 if(w.done)return guides[w.kind][2];
 if(w.sent)return 'Waiting for the expedition…';
 if(w.ready)return w.kind==='mirror'?'Light steady. Set the lock.':'Aligned. Secure the setting.';
 if(w.help)return 'Guiding the instrument…';
 if(w.aligned&&w.started)return w.kind==='valve'?'Steady…':'Hold there…';
 if(w.kind==='lens'&&Math.abs(w.delta)<.088)return w.zoom<1?'Spread the gold stars.':'Draw the stars closer.';
 if(w.kind==='valve'&&Math.abs(w.value-w.goal)<.18)return 'Let the needle settle.';
 if(!w.offline&&w.time-(w.last||0)<5){
  if(w.kind==='mirror')return 'Aim across the canal.';
  if(w.kind==='valve')return 'Follow the red needle.';
  return 'Turn the star field.';
 }
 if(w.kind==='valve'){
  return w.value<w.goal?'Open the vent a little.':'Ease the vent closed.';
 }
 if(w.kind==='mirror'&&Math.abs(w.delta)<.145)return 'Touch the beam to begin.';
 if(w.kind==='mirror')return w.delta>0?'Sweep the beam right.':'Sweep the beam left.';
 return w.delta>0?'Rotate left. Align the stars.':'Rotate right. Align the stars.';
}

export function openSight({site,setting,send,leave,cue}){
 const w=makeSight(site,setting),valve=w.kind==='valve',lens=w.kind==='lens';
 const mirror=w.kind==='mirror',marks=WORK_RECIPES[site.region].settings;
 const g=guides[w.kind],dialog=document.createElement('dialog');
 // Share the same unobscured safe areas and hardware input ownership as the reef.
 dialog.id='reef-winch';dialog.className=mirror?'iris canal':'iris';dialog.setAttribute('aria-labelledby','iris-name');
 const row=(name,title,left,right)=>`<div class="iris-row" data-axis="${name}"><button type="button" aria-label="${left}">${name==='zoom'||valve?'−':'‹'}</button>
 <label>${title}<input aria-label="${title}" type="range" min="0" max="300" step="1"></label>
 <button type="button" aria-label="${right}">${name==='zoom'||valve?'+':'›'}</button></div>`;
 dialog.innerHTML=`<div class="winch-top"><div><small>${g[3]} &nbsp; / &nbsp; ${lens?['Lantern','Wing','Gate'][w.i]:'Restoration'}</small><h2 id="iris-name"></h2></div>
 <button type="button" aria-label="Leave instrument" data-close>×</button></div>
 <div class="winch-desk">
 <div class="winch-read"><b role="status"></b><strong></strong></div>
 <div class="iris-time"><i></i></div>
 ${row('turn',valve?'Flow':lens?'Rotation':'Beam',valve?'Close valve':'Turn left',valve?'Open valve':'Turn right')}
 ${lens?row('zoom','Focus','Narrow focus','Widen focus'):''}
 <div class="winch-tools"><span></span><button type="button" data-assist aria-pressed="false">Assist</button><button type="button" data-lock hidden>Lock</button></div>
 </div>`;
 const find=s=>dialog.querySelector(s),lock=find('[data-lock]'),assist=find('[data-assist]'),status=find('[role=status]'),count=find('strong'),fill=find('.iris-time i'),tip=find('.winch-tools span');
 find('h2').textContent=site.name;
 const hooks=new AbortController(),opts={signal:hooks.signal,capture:true};
 let closed=false,wait=0;
 const layout=()=>{w.side=innerHeight<=540;w.compact=innerHeight<=715;};
 layout();window.addEventListener('resize',layout,opts);
 function close(){
  if(closed)return;
  closed=true;hooks.abort();dialog.close();dialog.remove();document.body.classList.remove('at-winch');leave();
 }
 w.close=close;
 find('[data-close]').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close();};
 // Touch browsers may suppress the synthetic click after a drag. Handle
 // detent taps on pointer down, keeping keyboard and switch clicks intact.
 function press(button,fn){
  button.setAttribute('data-pointer-release','');
  button.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return;
   e.preventDefault();fn();
  };
  button.onclick=e=>{if(!e.detail&&!e.pointerType)fn();};
 }
 function axis(name){
  const container=find('[data-axis="'+name+'"]'),slider=container.querySelector('input');
  const zoom=name==='zoom';
  const input=()=>{
   const raw=slider.valueAsNumber;
   let v=zoom?.55+raw*.003:raw/100;
   if(!zoom&&lens)v=3-v;
   if(!zoom&&Math.abs(v-Math.round(v))<.072)v=Math.round(v);
   adjust(w,name,v);
  };
  slider.oninput=input;
  const buttons=container.querySelectorAll('button');
  for(let i=0;i<2;i++)press(buttons[i],()=>{
   const sign=i?1:-1;
   adjust(w,name,zoom?w.zoom+.1*sign:Math.round(w.value)+sign*(lens?-1:1));
  });
  return ()=>{
   const v=zoom?(w.zoom-.55)/.003:100*(lens?3-w.value:w.value);
   if(slider.valueAsNumber!==Math.round(v))slider.value=String(Math.round(v));
   const label=mirror?marks[Math.round(w.value)]:zoom?Math.round(w.zoom*100)+'%':(v/100).toFixed(1);
   if(slider.getAttribute('aria-valuetext')!==label)slider.setAttribute('aria-valuetext',label);
  };
 }
 // Drag on the glass, clear of the control panel. A full sweep spans
 // the detents. A vertical stroke changes star spacing independently.
 let gesture=null;
 dialog.onpointerdown=e=>{
  if(e.target!==dialog||w.done||gesture||e.button!==0)return;
  if(w.ready){
   if(w.handle&&Math.hypot(e.clientX-w.handle.x,e.clientY-w.handle.y)<38){
    e.preventDefault();lock.click();
   }
   return;
  }
  e.preventDefault();dialog.setPointerCapture(e.pointerId);
  if(mirror&&!w.started&&w.value===w.aim)adjust(w,'turn',w.value);
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,v:w.value,z:w.zoom};
 };
 dialog.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=gesture.y-e.clientY;
  const span=Math.max(120,Math.min(innerHeight*.42,innerWidth*(w.side?.33:.64)));
  if(lens&&!gesture.axis&&Math.max(Math.abs(dx),Math.abs(dy))>4)gesture.axis=Math.abs(dx)>Math.abs(dy)?'turn':'zoom';
  if(gesture.axis==='zoom')adjust(w,'zoom',gesture.z+dy*.9/span);
  else if(!lens||gesture.axis)adjust(w,'turn',gesture.v+(lens?-1:1)*dx*3/span);
 };
 dialog.onpointerup=e=>{
  if(e.pointerId!==gesture?.id)return;
  if(w.stones&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<10){
   const r=Math.max(23,(w.stones[1].x-w.stones[0].x)*.5);
   let closest=r;
   for(let i=0;i<4;i++){
    const p=w.stones[i],d=Math.hypot(p.x-e.clientX,p.y-e.clientY);
    if(d<closest){closest=d;adjust(w,'turn',i)}
   }
  }
  gesture=null;
 };
 dialog.onpointercancel=dialog.onlostpointercapture=e=>{if(e.pointerId===gesture?.id)gesture=null;};
 window.addEventListener('blur',()=>{gesture=null;},opts);
 const turn=axis('turn'),focus=lens?axis('zoom'):null;
 const text=(el,s)=>{if(el.textContent!==s)el.textContent=s;};
 function paint(){
  turn();focus?.();
  text(status,advice(w));
  text(count,w.done?'Done':mirror?marks[Math.round(w.value)]:'');
  text(tip,w.done?'The setting is saved.':w.ready?mirror?'Press the brass lever.':'Ready to lock':w.offline?'Use the guide or Assist.':mirror?'Face '+marks[w.goal].toLowerCase()+' · tap or drag':g[1]);
  fill.style.transform='scaleX('+(w.done?1:w.fraction||0)+')';
  assist.setAttribute('aria-pressed',String(w.help));text(assist,w.help?'Stop':'Assist');
  const show=!!(w.ready||w.done);
  if(show===lock.hidden){
   const move=!find('[data-close]').matches(':focus');
   assist.hidden=show;lock.hidden=!show;dialog.classList.toggle('seated',show);
   if(move)(show?lock:assist).focus({preventScroll:true});
  }
  lock.disabled=!!w.sent&&!w.done;
  text(lock,w.done?'Continue':'Lock');
 }
 press(assist,()=>{w.help=!w.help;});
 lock.onclick=()=>{
  if(w.done)return close();
  if(w.ready&&!w.sent){w.sent=true;wait=0;paint();send('align:'+w.goal);}
 };
 window.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(mirror&&e.target.tagName!=='BUTTON'&&['ArrowRight','ArrowLeft'].includes(e.code)){
   e.preventDefault();adjust(w,'turn',Math.round(w.value)+(e.code==='ArrowRight'?1:-1));return;
  }
  if(e.code==='Escape'){e.preventDefault();close();}
  if((e.code==='KeyE'||e.code==='Space'&&e.target.tagName!=='BUTTON')&&!e.repeat){
   e.preventDefault();if(w.ready||w.done)lock.click();
  }
 },opts);
 document.body.append(dialog);document.body.classList.add('at-winch');dialog.showModal();
 find('input').focus({preventScroll:true});
 w.tick=(dt,phase,valid)=>{
  if(!valid||phase==null)return close();
  if(phase===1&&!w.done){
   w.done=true;w.beam=w.pressure=w.value=w.goal;w.zoom=1;w.step=w.route.length;
   cue(lens?'observatory-record':valve?'heights-record':'coast-record');
   lock.disabled=false;
  }
  if(w.sent&&!w.done&&(wait+=dt)>8)return close();
  if(w.done&&mirror)w.latched=Math.min(1,w.latched+dt*3.4);
  const step=w.step;
  settle(w,dt);
  if(w.step!==step)cue(w.ready?'observatory-fit':'reef-vane');
  paint();
 };
 settle(w,0);paint();
 return w;
}
