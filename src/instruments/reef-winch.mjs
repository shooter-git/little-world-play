// Pull in short runs. A pawl keeps every centimetre earned when the tide
// catches the weave. Only the two durable transitions travel over the network.
export function createWinch(id){
 const site=id.endsWith('-3')?2:id.endsWith('-2')?1:0;
 return {id,site,progress:0,tension:0,locked:false,held:false,assist:false,clock:0,spin:0};
}
export function wind(w,dt){
 dt=Math.max(0,Math.min(dt,.1));
 w.clock+=dt;
 const current=.5+.5*Math.sin(w.clock*(1.8+w.site*.5)+w.site);
 const load=[.65,.95,.81][w.site]+current*[.12,.52,.32][w.site];
 const turning=w.assist?!w.locked:w.held||w.spin>0;
 if(turning&&!w.locked){
  const pull=w.assist?.81:1+Math.min(.7,w.spin*3);
  w.progress=Math.min(1,w.progress+dt*.44*pull/(.82+.32*load));
  w.tension=Math.min(1,w.tension+dt*pull*load);
  if(w.tension>=1)w.locked=true;
 }else{
  w.tension=Math.max(0,w.tension-dt*1.57);
  if(!turning&&w.tension<.26)w.locked=false;
 }
 w.spin=Math.max(0,w.spin-dt);
}

export function openWinch({id,name,phase,send,leave,cue,gathered}){
 const w=createWinch(id),d=document.createElement('dialog');
 w.free=[phase>0,phase>0];w.net=true;
 d.id='reef-winch';d.className='bights';d.setAttribute('aria-labelledby','winch-name');
 d.innerHTML=`<div class="winch-top"><div><small>Tideglass</small><h2 id="winch-name"></h2></div>
 <button data-close aria-label="Leave the net">×</button></div>
 <button class="eye" data-left aria-label="Free the left knot"></button>
 <button class="eye" data-right aria-label="Free the right knot"></button>
 <button class="eye" data-pull aria-label="Turn the wheel"></button>
 <div class="haul-cue"><b role="status"></b>
 <div class="winch-line" role="meter" aria-label="Rope tension" aria-valuemin="0" aria-valuemax="100"><i></i></div>
 <button data-assist>Assist</button><button data-back>Back to the reef</button></div>`;
 const find=s=>d.querySelector(s),pull=find('[data-pull]'),assist=find('[data-assist]'),back=find('[data-back]'),read=find('[role=status]'),meter=find('[role=meter]');
 const eyes=[find('[data-left]'),find('[data-right]'),pull];
 find('h2').textContent=name;
 let sent=false,elapsed=0,done=false,last=0,pointer=null,key=null,angle=0,closed=false,wait=0,stroke=0;
 const hooks=new AbortController(),opts={signal:hooks.signal,capture:true};
 const reset=()=>{w.held=false;w.spin=stroke=0;pointer=key=null;};
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
 function close(){
  if(closed)return;
  closed=true;reset();hooks.abort();d.close();d.remove();document.body.classList.remove('at-winch');leave();
 }
 w.pin=(i,x,y)=>{
  const el=eyes[i];
  if(el.hidden)return;
  if(x!==el.x||y!==el.y){
   el.x=x;el.y=y;el.style.left=100*x+'%';el.style.top=100*y+'%';
  }
 };
 function free(i){
  if(phase||sent||w.free[i])return;
  w.free[i]=true;cue('reef-vane');
  if(w.free[0]&&w.free[1])wait=.38;
  paint();
 }
 function start(){
  if(sent||phase!==1||w.locked)return;
  w.assist=false;w.held=true;stroke=0;
 }
 function release(){
  const flick=w.held&&stroke<.16;
  reset();
  if(flick)w.spin=.17;
 }
 const bearing=e=>{
  const box=pull.getBoundingClientRect();
  return Math.atan2(e.clientY-box.top-box.height/2,e.clientX-box.left-box.width/2);
 };
 for(let i=0;i<2;i++){
  const el=eyes[i];
  el.onclick=()=>free(i);
  el.onpointerdown=e=>{
   if(e.button||pointer!==null)return;
   pointer=e.pointerId;el.setPointerCapture(pointer);
   const x=e.clientX,y=e.clientY;
   el.onpointermove=ev=>{
    if(pointer!==ev.pointerId||Math.hypot(ev.clientX-x,ev.clientY-y)<16)return;
    reset();free(i);
   };
  };
 }
 pull.onpointerdown=e=>{
  if(e.button||pointer!==null||key||phase!==1)return;
  e.preventDefault();pointer=e.pointerId;pull.setPointerCapture(pointer);
  angle=bearing(e);start();
 };
 pull.onpointermove=e=>{
  if(pointer!==e.pointerId||!w.held)return;
  const a=bearing(e),delta=a-angle;
  w.spin=Math.min(.32,w.spin+Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*.105);
  angle=a;
 };
 window.addEventListener('pointerup',e=>{if(pointer===e.pointerId)release();},opts);
 for(const type of ['pointercancel','lostpointercapture'])window.addEventListener(type,e=>{if(pointer===e.pointerId)reset();},opts);
 pull.onclick=e=>{if(!e.detail&&!e.pointerType&&!key&&phase===1&&!sent){reset();w.spin=.23;}};
 assist.onclick=()=>{reset();w.assist=!w.assist;paint();};
 find('[data-close]').onclick=back.onclick=close;
 d.oncancel=e=>{e.preventDefault();close();};
 window.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.code==='Escape'){e.preventDefault();close();return;}
  if(e.code!=='KeyE'&&(e.code!=='Space'||(e.target.closest?.('button')&&e.target!==pull)))return;
  e.preventDefault();
  if(e.repeat||key||pointer!==null||sent)return;
  if(done)return close();
  if(!phase)return free(w.free[0]?1:0);
  key=e.code;start();
 },opts);
 window.addEventListener('keyup',e=>{if(e.code===key){e.preventDefault();release();}},opts);
 const pause=()=>{reset();w.assist=false;};
 window.addEventListener('blur',pause,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},opts);
 function paint(){
  const waiting=sent||wait>0;
  const label=done?gathered?.()?'Three pieces of sea glass. Follow the timber path to the beacon.':'Sea glass from the net. The shoal has a way through.':waiting?(phase?'Securing the net…':'The anchors are free…'):
   !phase?(w.free.includes(true)?'Free the other knot.':'Pull either loop off its stone.'):
   w.assist?'The wheel eases with the tide.':w.locked?(w.held?'Let go of the wheel.':'Let the line slacken…'):
   w.tension>.73?'Ease off before the line catches.':w.held?'Lift until the gold mark.':w.progress?'Hold the wheel again.':'Hold the wheel to lift the net.';
  set(read,label);
  for(let i=0;i<2;i++)eyes[i].hidden=!!phase||w.free[i];
  pull.hidden=meter.hidden=assist.hidden=phase!==1||waiting;
  back.hidden=!done;
  if(!pull.hidden){
   set(assist,w.assist?'Take over':'Assist');
   assist.setAttribute('aria-pressed',String(w.assist));
   d.dataset.strain=String(w.locked||w.tension>.73);
   meter.setAttribute('aria-valuenow',Math.round(w.tension*100));
   meter.firstChild.style.transform='scaleX('+w.tension+')';
  }
 }
 w.tick=(dt,current,valid)=>{
  if(closed)return;
  if(!valid||current==null||current<phase)return close();
  if(current!==phase){
   pause();phase=current;elapsed=wait=0;sent=false;w.free.fill(true);
   paint();d.focus({preventScroll:true});
  }
  if(phase===2&&!done){
   done=true;pause();w.progress=1;w.tension=0;cue('reef-response');
  }
  if(wait>0&&(wait-=dt)<=0){sent=true;send('release');}
  if(phase===1&&!sent){
   if(w.held)stroke+=dt;
   wind(w,dt);
   const tooth=Math.floor(w.progress*4);
   if(tooth>last&&tooth<4)cue('reef-vane');
   last=tooth;
   if(w.progress===1){sent=true;elapsed=0;pause();send('wind');}
  }else if(sent&&(elapsed+=dt)>8)return close();
  paint();
 };
 w.close=close;
 paint();document.body.append(d);document.body.classList.add('at-winch');d.showModal();d.focus({preventScroll:true});
 return w;
}
