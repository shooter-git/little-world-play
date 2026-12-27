// Capture on the persistent document: instrument buttons may be replaced after
// every response. Do not leave Safari to interpret a repeated tap as page zoom.
export function installPanelGestures(doc){
 if(!doc?.addEventListener)return ()=>{};
 const listeners=[],scope=el=>el?.closest?.('dialog[open],.launch'),control=el=>el?.closest?.('button,a[href],summary');
 let touch=null,last=null;
 const bind=(name,fn)=>{const options={capture:true,passive:false};doc.addEventListener(name,fn,options);listeners.push(()=>doc.removeEventListener(name,fn,options));};
 const reset=()=>{touch=null;last=null;};
 bind('touchstart',e=>{
  if(e.touches.length!==1){if(touch||scope(e.target)){if(e.cancelable)e.preventDefault();}reset();return;}
  const t=e.touches[0];touch=scope(e.target)?{id:t.identifier,x:t.clientX,y:t.clientY,time:e.timeStamp,target:e.target,moved:false}:null;
 });
 bind('touchmove',e=>{
  if(e.touches.length>1){if(touch||scope(e.target)){if(e.cancelable)e.preventDefault();}reset();return;}
  const t=[...e.touches].find(t=>t.identifier===touch?.id);
  if(t&&Math.hypot(t.clientX-touch.x,t.clientY-touch.y)>10){touch.moved=true;last=null;}
 });
 bind('touchend',e=>{
  const start=touch,t=[...e.changedTouches].find(t=>t.identifier===start?.id);touch=null;
  if(!start||!t||e.touches.length||start.moved||e.timeStamp-start.time>500||!e.cancelable)return;
  if(Math.hypot(t.clientX-start.x,t.clientY-start.y)>10)return;
  const repeated=last&&e.timeStamp-last.time<400&&Math.hypot(t.clientX-last.x,t.clientY-last.y)<30;
  last={time:e.timeStamp,x:t.clientX,y:t.clientY};
  const button=control(start.target);
  if(button){
   // Cancelling touchend suppresses the browser's compatibility click. Deliver
   // one activation ourselves, synchronously, preserving the user's gesture.
   e.preventDefault();
   // A press-and-hold control already answers on pointerup. Keep the
   // native click suppressed without synthesising a second activation.
   if(button.hasAttribute?.('data-pointer-release'))return;
   if(button.isConnected&&scope(button)&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'&&control(doc.elementFromPoint(t.clientX,t.clientY))===button)button.click();
  }else if(repeated&&!start.target?.closest?.('input,textarea,select,[contenteditable=true]'))e.preventDefault();
 });
 bind('touchcancel',reset);
 bind('gesturestart',e=>{if(scope(e.target)||doc.querySelector('dialog[open]')){if(e.cancelable)e.preventDefault();reset();}});
 bind('gesturechange',e=>{if(scope(e.target)||doc.querySelector('dialog[open]')){if(e.cancelable)e.preventDefault();reset();}});
 doc.addEventListener('visibilitychange',reset);
 return ()=>{reset();listeners.forEach(remove=>remove());doc.removeEventListener('visibilitychange',reset);};
}
