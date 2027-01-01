import * as T from '../../../../vendor/three.module.min.js';
import {TIDELOG} from './pressmark-art.mjs';
import {paper} from './pressmark.mjs';
import {HARBOR_PULSE,ROUTE_DATE} from './coastal-investigation-layout.mjs';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const entry='Crossed via lower siphon channel. Harbour bell sounding through the foundation: two beats, three beats, two beats. Check resonance below Tideglass reef.';
const record='“The tide marks reset every night. Something beneath this coast doesn’t. It’s keeping strict time.”';
const bands=[106,296,488,667];
const label=['date','crossing','bell','signature'];
// Work in page space so a resized window and a camera change preserve the copy.
export function traceLine(cells,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
 for(let i=0;i<cells.length;i++){
  const x=656+56*(i%8)-a.x,y=bands[i>>3]-a.y;
  const u=d?clamp((dx*x+dy*y)/d,0,1):0;
  if((x-dx*u)**2+(y-dy*u)**2<101**2)cells[i]=1;
 }
 return cells;
}
export function play({panel,read,exit,cue,scratch,hear}){
 const root=document.createElement('section');
 root.id='instrument';root.dataset.scene='landing';
 root.innerHTML=`<div class="head"><button class="back" aria-label="Leave the desk">←</button>
 <div class="region">Shell Cove</div><div class="name">Far Landing</div><div class="hint"></div></div>
 <div class="glass" role="img"><div class="timbre" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
 <div class="read" role="status"></div>
 <div class="commands"><button data-play="press"></button><button data-play="listen">Listen</button></div>`;
 const $=s=>root.querySelector(s),glass=$('.glass'),press=$('[data-play=press]'),listen=$('[data-play=listen]');
 const ring=$('.timbre'),status=$('.read');
 const lens=new T.PerspectiveCamera(53,1,.018,1900),aim=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2();
 const source=paper(),page=paper(),ctx=page.getContext('2d');
 const mask=document.createElement('canvas');mask.width=576;mask.height=768;
 const graphite=mask.getContext('2d'),cells=new Uint8Array(32);
 const overlay=new T.CanvasTexture(page);
 overlay.flipY=false;overlay.colorSpace=T.SRGBColorSpace;overlay.generateMipmaps=false;overlay.minFilter=T.LinearFilter;
 let mounted,drag,voice,phase,dirty=true,edge=0,frame,live=true,change=0,upload=0,playing=-Infinity,lastBeat=-1;
 let fallback=false;const born=performance.now();
 const gap=()=>cells.indexOf(0)>>3;
 function set(stage){
  phase=root.dataset.stage=stage;
  const [hint,caption,action]={
   blocked:['The clasp bears the mark of the lower channel.','Follow the current under the flooded road first.','Leave the desk'],
   fold:['Pull a clean sheet from the spine across Rowan’s entry.',ROUTE_DATE+' · 09:40 · Rowan','Lay paper flat'],
   trace:['Rub the paper over the writing. Short strokes work too.',
    'Copying the '+label[gap()]+' · '+Math.round(100*cells.reduce((a,b)=>a+b,0)/32)+'%', 'Trace the '+label[gap()]],
   answer:['The wood is humming. Tap the desk to answer it.','A brass tag rings under the lamp.','Tap the wood'],
   sending:['Tucking the copy into the journal…','Waiting for the expedition.','Saving…'],
   saved:['Record 03  ·  '+record,read().coastal.account?'Landing Ledger Copy · In your journal':'Copy saved · Show Nori at Shellsong Lighthouse.','Leave the desk'],
  }[stage];
  $('.hint').textContent=hint;status.textContent=caption;press.textContent=action;
  press.disabled=stage==='sending';listen.hidden=stage==='blocked';
  glass.setAttribute('aria-label',stage==='blocked'?hint:ROUTE_DATE+', 09:40. Rowan. '+entry);
  dirty=true;
 }
 function bell(){
  voice?.stop();voice=hear('harbour-pulse');playing=performance.now();lastBeat=-1;
  ring.hidden=false;
 }
 function mark(a,b){
  traceLine(cells,a,b);
  graphite.lineCap='round';graphite.strokeStyle='#433340';graphite.lineWidth=202;
  graphite.beginPath();graphite.moveTo(a.x-576,a.y);graphite.lineTo(b.x-576+.01,b.y);graphite.stroke();
  scratch(.6);dirty=true;
  if(gap()===-1){set('answer');bell()}
  else set('trace');
 }
 function draw(){
  ctx.drawImage(source,0,0);
  if(phase==='blocked'){
   ctx.fillStyle='#f6dbab';ctx.fillRect(583,0,569,768);
   ctx.fillStyle='#603223';ctx.font='italic 55px Georgia,serif';
   ctx.fillText('Lower channel',684,374);ctx.fillText('—',823,464);
  }
  if(edge>0&&phase!=='saved'){
   ctx.save();ctx.beginPath();ctx.rect(576,0,576*edge,768);ctx.clip();
   ctx.fillStyle='rgba(250,238,207,.89)';ctx.fillRect(576,0,576,768);
   for(let i=0;i<4;i++){
    ctx.fillStyle='#b560365e';ctx.fillRect(606,bands[i]+67,490,2);
    if(i===gap()) {ctx.fillStyle='#ae411d';ctx.fillRect(604,bands[i]-38,10,76)}
   }
   if(phase==='trace'){
    graphite.globalCompositeOperation='source-in';
    graphite.drawImage(source,-576,0);graphite.globalCompositeOperation='source-over';
    ctx.drawImage(mask,576,0);
   }else if(phase!=='fold')ctx.drawImage(source,576,0,576,768,576,0,576,768);
   ctx.restore();
  }
  if(phase==='fold'){
   const x=576+edge*576;
   ctx.fillStyle='#fff7dd';ctx.fillRect(x-33,0,46,768);
   ctx.fillStyle='#a44424';ctx.fillRect(x-32,286,92,124);
   ctx.fillStyle='#ffedab';ctx.font='bold 72px serif';ctx.fillText('›',x,369);
  }
  overlay.needsUpdate=true;dirty=false;
 }
 function uv(e){
  if(fallback){
   const b=page.getBoundingClientRect();
   return {x:1152*(e.clientX-b.left)/b.width,y:768*(e.clientY-b.top)/b.height};
  }
  if(!mounted)return null;
  ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,lens);
  const p=ray.intersectObject(mounted.leaves,false)[0]?.uv;
  return p?{x:p.x*1152,y:p.y*768}:null;
 }
 function advance(){
  if(phase==='saved'||phase==='blocked')return exit();
  if(phase==='fold'){edge=1;set('trace');bell();return}
  if(phase==='trace'){
   const y=bands[gap()];mark({x:641,y},{x:1070,y});return;
  }
  if(phase!=='answer'||read().coastal.ledger)return;
  change=performance.now();set('sending');cue('coast-mechanism');
  panel.querySelector('[data-coastal="salt-ledger:record"]')?.click();
 }
 glass.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0)return;
  const p=uv(e);
  if(phase==='fold'&&(!p||Math.abs(p.x-576)>151))return;
  if(phase==='trace'&&(!p||p.x<548))return;
  if(phase==='answer'&&p)return;
  if(!['fold','trace','answer'].includes(phase))return;
  glass.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,p,phase,x:e.clientX,y:e.clientY};
  if(phase==='trace')mark(p,p);
 };
 glass.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||drag.phase!==phase)return;
  const p=uv(e);
  if(phase==='fold'){
   edge=clamp(p?(p.x-576)/576:(e.clientX-drag.x)/(.43*glass.clientWidth),0,1);dirty=true;
  }else if(phase==='trace'){
   if(p&&p.x>520)mark(drag.p||p,p);
   drag.p=p&&p.x>520?p:null;
  }
 };
 glass.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(d.phase!==phase)return;
  if(phase==='fold'){
   if(edge>.61||Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)advance();
   else {edge=0;dirty=true}
  }else if(phase==='answer'&&!uv(e)&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)advance();
 };
 glass.onlostpointercapture=glass.onpointercancel=e=>{
  if(drag?.id!==e.pointerId)return;
  drag=null;if(phase==='fold'){edge=0;dirty=true}
 };
 press.onkeydown=e=>{
  if((e.key==='Enter'||e.key===' ')&&e.repeat)e.preventDefault();
 };
 $('.back').onclick=()=>exit();press.onclick=advance;listen.onclick=bell;
 panel.append(root);panel.dataset.field='play';
 const state=()=>read().coastal.ledger?'saved':read().coastal.passage?'fold':'blocked';
 set(state());ring.hidden=true;press.focus({preventScroll:true});
 function tick(t){
  if(!live)return;
  const next=state();
  if((next==='saved'||phase==='blocked'||next==='blocked')&&phase!==next){drag=null;set(next)}
  if(phase==='sending'&&t-change>5000){set('answer');status.textContent='No reply yet. Move closer to the desk and try again.'}
  if(!mounted&&!fallback&&t-born>3500){
   fallback=true;glass.append(page);
   const image=new Image();
   image.onload=()=>{if(live&&fallback){source.getContext('2d').drawImage(paper(image),0,0);dirty=true}};
   image.src='./assets/stream/'+TIDELOG+'.webp';
  }
  if(dirty&&t-upload>=40){draw();upload=t}
  if(!ring.hidden){
   const beat=((voice?.elapsed()??(t-playing))-120)/300;
   const index=HARBOR_PULSE.findLastIndex(v=>v<=beat);
   if(index!==lastBeat){
    lastBeat=index;
    for(let i=0;i<4;i++)ring.children[i].classList.toggle('on',i<=index);
   }
   if(beat>9)ring.hidden=true;
  }
  frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 return {atGate:true,view(camera,mill,stations){
  const book=stations.get('salt-ledger')?.book;
  if(!book||fallback&&drag)return;
  if(fallback){page.remove();fallback=false}
  if(book!==mounted){
   mounted=book;source.getContext('2d').drawImage(book.paint.image,0,0);
   book.leaves.material.map=overlay;dirty=true;
  }
  const b=glass.getBoundingClientRect(),w=innerWidth,h=innerHeight;
  if(!b.width||!b.height)return;
  const scale=Math.min(b.width/.969,b.height/.728,1190);
  const m=book.root.matrixWorld;book.root.updateWorldMatrix(true,true);
  lens.position.set(0,2.02,.336).applyMatrix4(m);lens.up.set(0,1,0).transformDirection(m);
  lens.lookAt(aim.set(0,.962,.019).applyMatrix4(m));
  lens.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*scale*1.104)));
  lens.setViewOffset(w,h,(w-b.width)/2-b.left,(h-b.height)/2-b.top,w,h);
  lens.updateMatrixWorld(true);return lens;
 },dispose(){
  live=false;cancelAnimationFrame(frame);voice?.stop();root.remove();
  if(mounted)mounted.leaves.material.map=mounted.paint;
  overlay.dispose();
 }};
}
