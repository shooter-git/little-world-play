// The existing expedition actions stay intact; only their mobile disclosure changes.
export function installMobileToolbar(){
 const toggle=document.getElementById('toolbar-toggle'),nav=document.getElementById('expedition-toolbar');
 const mobile=matchMedia('(pointer:coarse),(max-width:700px)');
 const hud=document.getElementById('hud'),mini=document.getElementById('mini-map-button');
 let open=false;
 function fit(){
  const navBox=nav.getBoundingClientRect(),mapBox=mini.getBoundingClientRect(),navLeft=toggle.getBoundingClientRect().left-nav.offsetWidth+1;
  const crowded=open&&mapBox.right+8>navLeft;
  hud.classList.toggle('toolbar-crowded',crowded);mini.inert=crowded;
  // Landscape flight instruments share the top row; hide only when they collide.
  const flight=document.getElementById('flight-instrument');
  if(flight){const box=flight.getBoundingClientRect();flight.style.visibility=open&&!flight.hidden&&box.y<navBox.bottom&&box.right+8>navLeft?'hidden':'';}
 }

 function show(value){
  open=mobile.matches&&value;
  document.body.classList.toggle('toolbar-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Hide expedition controls':'Show expedition controls');
  nav.inert=mobile.matches&&!open;
  fit();
 }
 toggle.addEventListener('click',()=>show(!open));
 nav.addEventListener('click',event=>{if(event.target.closest('button'))show(false);});
 document.addEventListener('pointerdown',event=>{
  if(open&&!nav.contains(event.target)&&!toggle.contains(event.target))show(false);
 });
 document.addEventListener('keydown',event=>{
  if(open&&event.key==='Escape'){
   event.preventDefault();event.stopImmediatePropagation();show(false);toggle.focus({preventScroll:true});
  }
 },true);
 mobile.addEventListener('change',()=>show(false));
 window.addEventListener('resize',()=>show(false));
 show(false);
}
