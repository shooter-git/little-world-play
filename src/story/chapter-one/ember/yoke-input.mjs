// One local presentation per successful host reply. This never sends
// a second craft command or changes the expedition on cancellation.
export function controls(w,dialog,find,text){
 const next=find('next'),done=[false,false];
 let drag,auto,amount=0,page=-1;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function cancel(e){
  if(e?.pointerId!=null&&e.pointerId!==drag?.id)return;
  const id=drag?.id;
  drag=null;delete dialog.dataset.drag;
  if(id!==undefined&&dialog.hasPointerCapture(id))dialog.releasePointerCapture(id);
 }
 function refresh(){
  if(w.page!==page){
   cancel();auto=null;page=w.page;
   amount=done[page]?1:0;w.stroke=amount;
   w.guide=null;
  }
  if(page>1)return;
  next.textContent=done[page]?(page?'Shoulder the harness':'Fit the crystal'):(page?'Lock it in':'Tighten bolt');
  text.textContent=done[page]?(page?'A twist, a click. The crystal catches the light.':'The cage holds firm.'):(page?'Slide the crystal into its socket.':'Pull the wrench down to tighten the last bolt.');
  if(!w.guide&&!done[page])text.textContent=page?'The crystal fits into the drive mount.':'The cage rests on the harness.';
 }
 function move(value){
  amount=clamp(value);
  w.stroke=amount;
  if(amount<1||done[page])return;
  done[page]=true;w.struck=w.time;
  w.chime?.(page?'bayonet':'tighten');
  cancel();auto=null;refresh();
 }
 function play(){
  if(page>1||done[page])return false;
  cancel();if(!auto)auto={at:w.clock,start:amount};
  return true;
 }
 function tick(){
  if(auto){
   const f=clamp((w.clock-auto.at)/.65);
   move(w.quiet?1:auto.start+(1-auto.start)*f*f*(3-2*f));
  }
 }
 function start(e){
  if(e.button!==0||!e.isPrimary||e.target!==dialog||drag||auto||page>1||done[page]||!w.guide)return;
  const {a,b}=w.guide;
  const x=e.clientX,y=e.clientY;
  const dx=b.x-a.x,dy=b.y-a.y;
  const len=Math.max(1,Math.hypot(dx,dy));
  const off=Math.hypot(x-a.x,y-a.y);
  if(off>Math.max(52,len*.82)&&!w.guide.hit(x,y))return;
  e.preventDefault();dialog.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x,y,dx:dx/len,dy:dy/len,range:Math.max(36,len*.84),start:amount};
  dialog.dataset.drag='true';
 }
 function motion(e){
  if(!drag||drag.id!==e.pointerId)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(Math.hypot(x,y)<4)return;
  drag.moved=true;
  move(drag.start+(x*drag.dx+y*drag.dy)/drag.range);
 }
 function up(e){
  if(drag?.id!==e.pointerId)return;
  motion(e);
  const tap=drag&&!drag.moved;
  cancel();if(tap)play();
 }
 dialog.addEventListener('pointerdown',start);
 dialog.addEventListener('pointermove',motion);
 dialog.addEventListener('pointerup',up);
 dialog.addEventListener('lostpointercapture',cancel);
 dialog.addEventListener('pointercancel',cancel);
 window.addEventListener('blur',cancel);
 window.addEventListener('resize',cancel);
 return {refresh,tick,play,dispose(){
  cancel();window.removeEventListener('blur',cancel);window.removeEventListener('resize',cancel);
 }};
}
