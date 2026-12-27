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

export function openWinch({id,name,phase,send,leave,cue}){
 const w=createWinch(id),dialog=document.createElement('dialog');
 dialog.id='reef-winch';dialog.setAttribute('aria-labelledby','winch-name');
 dialog.innerHTML=`<div class="winch-top"><div><small>Tideglass &nbsp; / &nbsp; Reef rescue</small><h2 id="winch-name"></h2></div>
 <button type="button" aria-label="Leave the winch" data-close>×</button></div>
 <div class="winch-desk"><div class="winch-read"><b role="status"></b><strong></strong></div>
 <div class="winch-line" role="meter" aria-label="Rope tension" aria-valuemin="0" aria-valuemax="100"><i></i></div>
 <div class="winch-tools"><button type="button" data-pull><span aria-hidden="true"></span><b>Hold to haul</b></button><button type="button" data-assist aria-pressed="false">Assist</button></div>
 <p></p></div>`;
 const find=s=>dialog.querySelector(s),pull=find('[data-pull]'),assist=find('[data-assist]'),read=find('[role=status]'),meter=find('[role=meter]'),value=find('strong'),explain=find('p');
 find('h2').textContent=name;
 let sent=false,elapsed=0,done=false,last=0,pointer=null,key=null,angle=null,closed=false;
 const reset=()=>{w.held=false;w.spin=0;pointer=angle=key=null;};
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
 function close(){
  if(closed)return;
  closed=true;reset();hooks.abort();dialog.close();dialog.remove();document.body.classList.remove('at-winch');leave();
 }
 const hooks=new AbortController(),opts={signal:hooks.signal,capture:true};
 const layout=()=>{w.side=window.innerHeight<=540;};
 layout();window.addEventListener('resize',layout,opts);
 const release=e=>{if(pointer===e.pointerId)reset();};
 function act(){
  if(done){close();return;}
  if(phase!==1||sent)return;
  w.assist=false;w.held=true;
 }
 const bearing=e=>{
  const box=find('[data-pull] span').getBoundingClientRect();
  return Math.atan2(e.clientY-box.top-box.height/2,e.clientX-box.left-box.width/2);
 };
 pull.onpointerdown=e=>{
  if(e.button!==0||pointer!==null||key||phase!==1)return;
  e.preventDefault();pointer=e.pointerId;pull.setPointerCapture(pointer);
  angle=bearing(e);act();
 };
 pull.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  const a=bearing(e),delta=a-angle;
  w.spin=Math.min(.32,w.spin+Math.max(0,Math.atan2(Math.sin(delta),Math.cos(delta)))*.105);
  angle=a;
 };
 for(const type of ['pointercancel','pointerup','lostpointercapture'])window.addEventListener(type,release,opts);
 pull.onclick=e=>{
  if(done)return close();
  // Switch control and assistive technology can send a click with no pointer.
  if(!e.detail&&!key&&phase===1&&!sent)w.assist=!w.assist;
 };
 assist.onclick=()=>{reset();w.assist=!w.assist;};
 find('[data-close]').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close();};
 window.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.code==='Escape'){e.preventDefault();close();return;}
  if(e.code!=='KeyE'&&(e.code!=='Space'||e.target!==pull))return;
  e.preventDefault();
  if(!e.repeat&&!key&&pointer===null){key=e.code;act();}
 },opts);
 window.addEventListener('keyup',e=>{if(e.code===key){e.preventDefault();reset();}},opts);
 window.addEventListener('blur',()=>{reset();w.assist=false;},opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();w.assist=false;}},opts);
 document.body.append(dialog);document.body.classList.add('at-winch');dialog.showModal();pull.focus({preventScroll:true});
 function paint(){
  const pending=phase===0||sent;
  const label=done?'A way through the reef':pending?sent?'Securing the line…':'Freeing the anchors…':w.locked?'Ease off the line':w.tension>.73?'Release to ease tension':w.held||w.assist?'Hauling the net':w.progress?'Line held · pull again':'Lift the net';
  set(read,label);set(value,done?'Clear':Math.floor(w.progress*100)+'%');
  set(explain,done?'Watch the fish slip through.':pending?'Waiting for the expedition…':w.assist?'The winch eases off for you.':w.locked?'Let go until the rope slackens. Your progress holds.':'Hold to lift. Let go near the gold mark, then pull again.');
  set(find('[data-pull] b'),done?'Return to the reef':w.assist?'Take over':w.held?'Release to rest':'Hold to haul');
  pull.setAttribute('aria-disabled',String(!done&&pending));
  assist.hidden=done;assist.disabled=pending&&!done;assist.setAttribute('aria-pressed',String(w.assist));
  dialog.dataset.strain=String(w.locked||w.tension>.73);
  meter.setAttribute('aria-valuenow',Math.round(w.tension*100));
  meter.firstChild.style.transform='scaleX('+w.tension+')';
  find('[data-pull] span').style.transform='rotate('+w.progress*620+'deg)';
 }
 w.tick=(dt,current,valid)=>{
  if(closed)return;
  if(!valid||current==null||current<phase)return close();
  if(current!==phase){phase=current;elapsed=0;}
  if(phase===2&&!done){
   done=true;reset();w.assist=false;w.progress=1;w.tension=0;cue('reef-response');
  }
  if(phase===1&&!sent){
   wind(w,dt);
   const tooth=Math.floor(w.progress*4);
   if(tooth>last&&tooth<4)cue('reef-vane');
   last=tooth;
   if(w.progress===1){sent=true;elapsed=0;reset();send('wind');}
  }else if(!done&&(elapsed+=dt)>8)return close();
  paint();
 };
 w.close=close;
 paint();
 if(phase===0)send('release');
 return w;
}
