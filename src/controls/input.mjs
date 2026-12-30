import {normalize,sub,scale,dot} from '../world/world-data.mjs';
import {SWIM_SPEED,SWIM_SPRINT_SPEED} from '../movement/swimming-motion.mjs';
import {installPanelGestures} from './panel-gestures.mjs';

export function createInput({target,canvas,joystick,jumpButton,actionButton,glideButton,runButton,cameraButton,onCameraToggle=()=>{},onGlideChange=()=>{},onAction,onMenu,onJournal,onBackpack=()=>{},onMap,onLook}){
 const keys=new Set(),bindings=[],stick={x:0,y:0,id:null,touchId:null},look={id:null,x:0,y:0};
 // Keep the last flight gesture separate from the next walking command.
 const airborneKeys=new Set(),axes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight'];
 let wingX=0,wingY=0,coasting=false,pace='';
 function indicate(value){
  if(pace!==value){pace=value;joystick?.setAttribute('data-pace',value)}
 }
 function resetStick(){wingX=wingY=0;coasting=false;indicate('')}
 let motorOff,queuedUntil=0,travel='',armed=false;
 let outside=false,blocked=true,keepFlightWhileBlocked=false,lookEnabled=false,jumpPending=false,glide=false,running=false,latched=null,reframe=true;
 const pointers=new Map(),buttonPointers=new Map(),held=new Set();
 const hasTouch=(touches,id)=>{for(let i=0;i<touches.length;i++)if(touches[i].identifier===id)return true;return false;};
 bindings.push(installPanelGestures(globalThis.document));
 const setGlide=value=>{glide=value;glideButton?.setAttribute('aria-pressed',String(value));onGlideChange(value);};
 const bind=(el,type,fn,opts)=>{if(!el)return;el.addEventListener(type,fn,opts);bindings.push(()=>el.removeEventListener(type,fn,opts));};
 // Suppress native long-press menus on held game controls without cancelling
 // pointer/touch activation, scrolling in journals, or copying invitation links.
 for(const surface of [canvas,joystick,jumpButton,actionButton,glideButton,runButton,cameraButton]){
  for(const event of ['contextmenu','selectstart'])bind(surface,event,e=>e.preventDefault());
 }
 const clear=(preserveFlight=false)=>{for(const [id,button]of buttonPointers){button.setAttribute('data-held','false');try{button.releasePointerCapture?.(id);}catch{}}buttonPointers.clear();held.clear();for(const [el,id]of [[canvas,look.id],[joystick,stick.id]]){if(id!==null){try{el?.releasePointerCapture?.(id);}catch{}}}for(const id of pointers.keys()){try{canvas.releasePointerCapture?.(id);}catch{}}pointers.clear();look.id=null;airborneKeys.clear();resetStick();travel='';motorOff=undefined;stick.id=null;stick.touchId=null;armed=false;running=false;if(preserveFlight!==true)setGlide(false);runButton?.setAttribute('aria-pressed','false');keys.clear();jumpButton?.setAttribute('data-key-held','false');actionButton?.setAttribute('data-key-held','false');stick.x=stick.y=0;queuedUntil=0;jumpPending=false;latched=null;reframe=true;if(joystick)joystick.style.setProperty('--stick-transform','translate(0px,0px)');};
 const syncKeys=()=>{jumpButton?.setAttribute('data-key-held',String(keys.has('Space')));actionButton?.setAttribute('data-key-held',String(keys.has('KeyE')));runButton?.setAttribute('aria-pressed',String((travel?armed:running)||keys.has('ShiftLeft')||keys.has('ShiftRight')));};
 const editable=e=>['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName);
 bind(target,'keydown',e=>{
  if(editable(e)||e.target?.isContentEditable||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;
  // Scroll keys and native button activation belong to open dialogs.
  if((blocked||e.target?.tagName==='BUTTON'||e.target?.tagName==='SUMMARY')&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'){onMenu();return;}
  if(e.code==='KeyB'){onBackpack();return;}
  if(e.code==='KeyM'){onMap();return;}
  if(blocked)return;
  // A hidden action must not latch a key or queue descent across the handoff.
  if(e.code==='KeyG'&&glideButton?.hidden)return;
  keys.add(e.code);syncKeys();
  if(e.code==='Space')jumpPending=true;
  if(e.code==='KeyE')onAction();
  if(e.code==='KeyG')setGlide(!glide);
  if(e.code==='KeyJ')onJournal();
  if(e.code==='KeyC')onCameraToggle();
 });
 bind(target,'keyup',e=>{keys.delete(e.code);airborneKeys.delete(e.code);syncKeys();});bind(target,'blur',clear);bind(target,'pagehide',clear);
 bind(globalThis.document,'visibilitychange',()=>{if(globalThis.document.hidden)clear();});
 bind(globalThis.window,'orientationchange',clear);
 // Safari also emits native gesture events when two gameplay fingers move.
 // Keep native page zoom out of panels as well as game controls. A single
 // scrolling finger is untouched; the world camera still owns its pinch input.
 const gameGesture=e=>{const panel=e.target?.closest?.('dialog,.launch')||globalThis.document?.querySelector?.('dialog[open]');if(panel||(!blocked||lookEnabled)&&(stick.id!==null||pointers.size||buttonPointers.size||e.target===canvas||e.target===joystick||e.target?.closest?.('.touch-controls')))e.preventDefault();};
 for(const event of ['gesturestart','gesturechange','gestureend'])bind(target,event,gameGesture,{passive:false});
 for(const event of ['touchstart','touchmove'])bind(target,event,e=>{if(e.touches?.length>1)gameGesture(e);},{passive:false});

 // Both globe and ground cameras accept one-finger orbit and two-finger zoom.
 bind(canvas,'pointerdown',e=>{
  if(!lookEnabled||pointers.size>=2)return;
  e.preventDefault();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touchId:null});
  try{canvas.setPointerCapture?.(e.pointerId);}catch{} // Interrupted iOS capture can throw.
 });
 bind(canvas,'touchstart',e=>{
  for(const t of e.changedTouches||[]){
   let nearest=null,dist=Infinity;
   for(const p of pointers.values()){
    const d=Math.abs(p.x-t.clientX)+Math.abs(p.y-t.clientY);
    if(p.touchId===null&&d<dist){nearest=p;dist=d;}
   }
   if(nearest)nearest.touchId=t.identifier;
  }
 },{passive:true});
 bind(canvas,'pointermove',e=>{if(!lookEnabled||!pointers.has(e.pointerId))return;e.preventDefault();const old=pointers.get(e.pointerId);let other,cameraChanged;
  if(pointers.size>1)for(const p of pointers.values())if(p!==old)other=p;
  if(other){const before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>8&&after>8)cameraChanged=onLook(0,0,Math.log(before/after)*18);}
  else cameraChanged=onLook((e.clientX-old.x)*.006,(e.clientY-old.y)*.0045,0);
  old.x=e.clientX;old.y=e.clientY;if(cameraChanged!==false)reframe=true;
 });
 const endLook=e=>{if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);try{canvas.releasePointerCapture?.(e.pointerId);}catch{}};
 bind(canvas,'pointerup',endLook);bind(canvas,'pointercancel',endLook);bind(canvas,'lostpointercapture',e=>pointers.delete(e.pointerId));
 for(const event of ['pointerup','pointercancel'])bind(target,event,endLook,true);
 for(const event of ['touchend','touchcancel'])bind(target,event,e=>{
  if(!e.touches)return;
  for(const [pointerId,p] of pointers)if(!e.touches.length||p.touchId!==null&&!hasTouch(e.touches,p.touchId))endLook({pointerId});
 },{capture:true,passive:true});
 bind(canvas,'wheel',e=>{if(!lookEnabled)return;e.preventDefault();onLook(0,0,Math.sign(e.deltaY)*1.4);},{passive:false});
 const stickUpdate=e=>{
 const r=joystick.getBoundingClientRect(),radius=r.width*.34;
 let x=(e.clientX-r.left-r.width/2)/radius,y=(r.top+r.height/2-e.clientY)/radius;
 const l=Math.hypot(x,y);
 if(l>1){x/=l;y/=l;}
 // Crossing centre or turning at least 45 degrees is fresh intent, even
 // when the gesture changes between render frames.
 if(coasting&&l<.2)x=y=0;
 if((wingX||wingY)&&((!x&&!y)||l<=.08||x*wingX+y*wingY<Math.SQRT1_2*Math.min(l,1)*Math.hypot(wingX,wingY))){
  if(coasting){latched=null;reframe=true}
  resetStick();
 }
 stick.x=x;stick.y=y;joystick.style.setProperty('--stick-transform',`translate(${x*radius}px,${-y*radius}px)`);};
 bind(joystick,'pointerdown',e=>{if(blocked||stick.id!==null)return;e.preventDefault();stick.id=e.pointerId;latched=null;reframe=true;try{joystick.setPointerCapture?.(e.pointerId);}catch{}stickUpdate(e);});
 bind(joystick,'pointermove',e=>{if(stick.id===e.pointerId&&!blocked)stickUpdate(e);});
 const endStick=e=>{if(stick.id!==e.pointerId)return;const id=stick.id;stick.id=null;stick.touchId=null;try{joystick.releasePointerCapture?.(id);}catch{}resetStick();stick.x=stick.y=0;latched=null;reframe=true;joystick.style.setProperty('--stick-transform','translate(0px,0px)');};
 bind(joystick,'pointerup',endStick);bind(joystick,'pointercancel',endStick);bind(joystick,'lostpointercapture',endStick);
 // A release can land outside the control when mobile capture is interrupted.
 for(const event of ['pointerup','pointercancel'])bind(target,event,endStick,true);
 bind(joystick,'touchstart',e=>{if(stick.id!==null&&stick.touchId===null)stick.touchId=e.changedTouches?.[0]?.identifier??null;},{passive:true});
 const endTouch=e=>{if(stick.id!==null&&e.touches&&(e.touches.length===0||stick.touchId!==null&&!hasTouch(e.touches,stick.touchId)))endStick({pointerId:stick.id});};
 for(const event of ['touchend','touchcancel'])bind(target,event,endTouch,{capture:true,passive:true});
 // Every action owns its pointer, including non-primary touches alongside the stick.
 function actionButtonBinding(button,activate){
  if(!button)return;
  let touchId=null;
  // Use opens a dialog on pointerdown. Consume its native tap even
  // when opening the dialog has already cleared the held pointer.
  bind(button,'touchstart',e=>{
   if(button===actionButton&&e.cancelable)e.preventDefault();
   if(held.has(button)&&touchId===null)touchId=e.changedTouches?.[0]?.identifier??null;
  },{passive:button!==actionButton});
  bind(button,'pointerdown',e=>{if(blocked||button.hidden||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(held.has(button))return;
   if(Number.isFinite(e.pointerId)){buttonPointers.set(e.pointerId,button);held.add(button);touchId=null;try{button.setPointerCapture?.(e.pointerId);}catch{}button.setAttribute('data-held','true');}activate();
  });
  const release=e=>{if(buttonPointers.get(e.pointerId)!==button)return;buttonPointers.delete(e.pointerId);held.delete(button);if(button===runButton){armed=false;syncKeys();}touchId=null;button.setAttribute('data-held','false');try{button.releasePointerCapture?.(e.pointerId);}catch{}};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])bind(button,event,release);
  for(const event of ['pointerup','pointercancel'])bind(target,event,release,true);
  for(const event of ['touchend','touchcancel'])bind(target,event,e=>{if(held.has(button)&&e.touches&&(!e.touches.length||touchId!==null&&!hasTouch(e.touches,touchId)))for(const [id,b]of buttonPointers)if(b===button)release({pointerId:id});},{capture:true,passive:true});
  // Keyboard/assistive activation is kept; pointer-generated clicks cannot fire twice.
  bind(button,'click',e=>{if(!blocked&&!button.hidden&&!e.pointerType&&!(e.detail>0))activate();});
 }
 actionButtonBinding(cameraButton,onCameraToggle);
 actionButtonBinding(jumpButton,()=>{jumpPending=true;});
 actionButtonBinding(actionButton,onAction);
 actionButtonBinding(glideButton,()=>setGlide(!glide));
 actionButtonBinding(runButton,()=>{
  // Hold a sheet or brake while steering with the other hand. Assistive
  // activation without a pointer uses a toggle, cleared on any transition.
  if(outside&&held.has(runButton))running=false;
  else if(travel)armed=held.has(runButton)||!armed;
  else running=!running;
  syncKeys();
 });
 return {
  sample(normal,forward,walker=null,work=false,onFoot=false){
   if(outside!==onFoot){outside=onFoot;running=false;syncKeys();}
   if(blocked)return {moveX:0,moveY:0,forward,jump:false,glide:keepFlightWhileBlocked&&glide,sprint:false};
   const mode=walker?.mode==='sail'||walker?.mode==='glide'?walker.mode:'';
   if(coasting&&(!walker||work))resetStick();
   if(walker&&running){
    // The cockpit uses the toggle as its brake. Never inherit it on foot.
    running=false;syncKeys();
   }
   const radius=Math.hypot(stick.x,stick.y);
   const leftWing=travel==='glide'&&mode!=='glide';
   if(mode!==travel){
    if(travel==='glide'&&!mode&&walker&&!work){
     // Carry a forward approach into the next stride along the flight
     // heading, even with the camera looking back. Drop dive and bank.
     const land=walker.mode==='walk'||walker.mode==='run';
     const ahead=land&&wingY>Math.abs(wingX);
     let stride=ahead;
     for(const code of airborneKeys){
      if(land&&(code==='KeyW'||code==='ArrowUp'))stride=true;
      else keys.delete(code);
     }
     coasting=!ahead&&!!(wingX||wingY);
     latched=stride?walker.heading:null;reframe=!stride;
    }else resetStick();
    airborneKeys.clear();
    travel=mode;running=armed=false;syncKeys();
   }
   if(travel==='glide'){
    for(const code of axes)if(keys.has(code))airborneKeys.add(code);
    wingX=radius>.08?stick.x:0;wingY=radius>.08?stick.y:0;
   }
   const active=radius>.08&&!coasting;
   const dx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
   const dy=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
   let x=(active?stick.x:0)+dx,y=(active?stick.y:0)+dy;
   // Outer travel takes over from the old Run toggle. Keep flight, craft
   // brakes, sail trim and workshop axes linear. Match speed at the seam.
   const paceStick=active&&walker&&!travel&&!work&&!glide&&!dx&&!dy;
   const rim=.84,fast=paceStick&&radius>=(pace==='fast'?.76:rim);
   indicate(coasting?'coast':fast?'fast':'');
   if(paceStick&&!keys.has('ShiftLeft')&&!keys.has('ShiftRight')){
    const water=walker.mode==='swim'||walker.mode==='dive';
    const ratio=water?SWIM_SPEED/SWIM_SPRINT_SPEED:5/9;
    const t=Math.max(0,(radius-rim)/(1-rim));
    const gain=fast?(Math.min(1,radius/rim)*ratio+(1-ratio)*t)/radius:1/rim;
    x*=gain;y*=gain;
   }
   // Physical up means lift. Only deployed wings use negative pitch
   // on the wire. Keep launch, ground, sail and cockpit axes unchanged.
   if(travel==='glide'&&y)y=-y;
   const trim=travel&&(armed||keys.has('ShiftLeft')||keys.has('ShiftRight'));
   if(trim){
    x=Math.min(1,Math.max(-1,x));
    // Preserve the full steering axis. Deliberate opposite pitch overrides.
    const direction=travel==='sail'?1:-1;
    y=y*direction<-.18?Math.min(1,Math.max(-1,y)):direction;
   }
   const length=Math.hypot(x,y);if(!trim&&length>1){x/=length;y/=length;}
   // Keep one camera reference for the entire touch gesture, including center pauses.
   // Otherwise camera-follow turns can become fresh steering on every tiny movement.
   if(length>.04||stick.id!==null&&!coasting){if(!latched||reframe)latched=[...forward];latched=normalize(sub(latched,scale(normal,dot(latched,normal))));}else latched=null;
   reframe=false;
   // A second tap just before the boots land belongs to the next
   // stride. Send one normal jump pulse on contact. No replay of a
   // held key or stored command across a wing, swim, ship or menu.
   // A brake press arriving one tick after touchdown must not jump again.
   // Repeat the desired state while airborne so a lost packet cannot
   // invert the switch. Never send a power tap as a jump across touchdown.
   const motor=mode==='glide'&&walker.flight?.gear===2;
   if(!motor||!glide)motorOff=undefined;
   else if(jumpPending&&walker.flight.energy>0)motorOff=!(motorOff??walker.flight.cut);
   let jump=jumpPending&&!leftWing&&!(mode==='glide'&&walker.flight?.gear>0);jumpPending=false;
   const landing=walker&&walker.mode==='jump'&&!glide&&walker.flight?.phase==='idle'
     &&walker.flight.reason!=='cancelled'&&dot(walker.velocity,normal)<0;
   if(landing&&jump){
    queuedUntil=performance.now()+115;jump=false;
   }else if(!landing){
    if(queuedUntil&&performance.now()<=queuedUntil&&!glide&&walker?.grounded
      &&(walker.mode==='walk'||walker.mode==='run'))jump=true;
    queuedUntil=0;
   }
   const sample={moveX:x,moveY:y,forward:latched||forward,jump,glide,vertical:(keys.has('Space')||held.has(jumpButton)?1:0)-(!outside&&(keys.has('KeyG')||held.has(glideButton))?1:0),sprint:!travel&&(!!fast||keys.has('ShiftLeft')||keys.has('ShiftRight')||running||outside&&held.has(runButton))};
   if(motorOff!==undefined)sample.motorOff=motorOff;
   return sample;
  },finishGlide(){if(!glide)return false;setGlide(false);return true;},bindActionButton:actionButtonBinding,setBlocked(value,allowLook=false,preserveFlight=false){const nextLook=!value||allowLook;if(value!==blocked||nextLook!==lookEnabled){clear(preserveFlight||keepFlightWhileBlocked);}keepFlightWhileBlocked=value&&preserveFlight;blocked=value;lookEnabled=nextLook;},clear,dispose(){clear();bindings.forEach(f=>f());},get blocked(){return blocked;}
 };
}
