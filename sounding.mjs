// Layered renders of the actual hoist. Keep this module off the launch path.
const names=['inlet','gantry','winder','shackle','sounding'];
const set=names.map(name=>{
 const img=new Image();img.src='./assets/sounding/'+name+'.webp';return img;
});
const clamp=x=>Math.min(4,Math.max(0,Math.round(x)));
export function mountBell(canvas){
 const root=canvas.closest('.bell');if(!root?.isConnected)return;
 const g=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion:reduce)');
 let drag=null,frame=0,then=0,lastPaint=0;
 const find=(key,n)=>root.querySelector('[data-departure="set:'+key+'='+n+'"]');
 function commit(key,n){
  const button=find(key,n);
  if(button&&button.getAttribute('aria-pressed')!=='true')button.click();
 }
 function point(e){
  const {left,width}=canvas.getBoundingClientRect();
  return 900*(e.clientX-left)/width;
 }
 // One authoritative command per release. A swipe preview never writes shared state.
 function attach(el,key,stage){
  el.addEventListener('pointerdown',e=>{
   if(drag||e.button!==0||!e.isPrimary)return;
   drag={el,key,id:e.pointerId,x:e.clientX,picked:null};
   if(stage)el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
   if(drag?.el!==el||e.pointerId!==drag.id)return;
   if(drag.picked===null&&Math.abs(e.clientX-drag.x)<5)return;
   if(!el.hasPointerCapture(e.pointerId))el.setPointerCapture(e.pointerId);
   const r=el.getBoundingClientRect();
   const n=stage?clamp(2+(point(e)-450)/74):clamp((e.clientX-r.left)/r.width*5-.5);
   if(n!==drag.picked){
    root.querySelector('[data-pull]')?.removeAttribute('data-pull');
    find(key,n)?.setAttribute('data-pull','');
    drag.picked=n;wake();
   }
  });
  function end(e){
   // Touch initially captures the notch. Its lost capture bubbles as the row takes over.
   if(e.type==='lostpointercapture'&&e.target!==el)return;
   if(drag?.el!==el||e.pointerId!==drag.id)return;
   const picked=drag.picked;drag=null;
   root.querySelector('[data-pull]')?.removeAttribute('data-pull');
   if(e.type==='pointerup'&&picked!==null)commit(key,picked);
   wake();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,end);
  if(!stage)el.addEventListener('keydown',e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,Home:-5,End:5}[e.key];
   if(!delta)return;
   e.preventDefault();
   const n=clamp(Number(e.target.dataset.departure.split('=')[1])+delta);
   find(key,n).focus({preventScroll:true});commit(key,n);
  });
 }
 attach(canvas,'line',true);
 root.querySelectorAll('[data-row]').forEach(el=>attach(el,el.dataset.row,false));
 let line=canvas.reading.line,drain=canvas.reading.drain,foot=canvas.reading.foot,lift=canvas.reading.load;
 function ink(x,y,u,v,w,c){
  g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function icon(i,x,y,w,angle=0){
  if(!set[i].naturalWidth)return;
  g.save();g.translate(x,y);g.rotate(angle);g.drawImage(set[i],-w/2,-w/2,w,w);g.restore();
 }
 function wake(){if(!frame)frame=requestAnimationFrame(draw);}
 canvas.wake=wake;
 Promise.allSettled(set.map(i=>i.decode())).then(wake);
 function draw(now){
  frame=0;
  if(!canvas.isConnected||canvas.closest('dialog:not([open])'))return;
  const s=canvas.reading,reduce=motion.matches;
  if(!drag&&!reduce&&now-lastPaint<30){wake();return}
  lastPaint=now;
  const t=reduce?0:now*.001;
  const mix=reduce?1:1-Math.exp(-Math.min(66,now-then)*.021);then=now;
  const want=k=>drag?.key===k&&drag.picked!==null?drag.picked:s[k];
  line+=(want('line')-line)*mix;drain+=(want('drain')-drain)*mix;
  foot+=(want('foot')-foot)*mix;lift+=(s.load-lift)*mix;
  g.fillStyle='#7ebdcc';g.fillRect(0,0,900,450);
  if(set[0].naturalWidth)g.drawImage(set[0],0,0,900,450);
  const delta=foot-(s.pad==='slip'?3:2),oy=388+delta*13;
  // Two fixed brass stops show the tolerance of the jack, with a moving deck between.
  for(const x of [291,609]){
   ink(x,365,x,450,22,'#302d2c');ink(x,368,x,450,13,'#916038');
   ink(x,374,x,402,13,'#ffe58b');
   ink(x-14,374,x+14,374,5,'#fff6c7');ink(x-14,402,x+14,402,5,'#fff6c7');
  }
  ink(308,oy+16,592,oy+16,29,'#583926');ink(308,oy+11,592,oy+11,20,'#ad6432');
  ink(308,oy,592,oy,7,Math.abs(delta)<=1.01?'#afffea':'#ffb760');
  const level=335+drain*33;
  g.beginPath();g.moveTo(0,470);
  for(let x=0;x<=900;x+=5)g.lineTo(x,level+3*Math.sin(x*.032+t*3)+2*Math.cos(.1*x-t*4));
  g.lineTo(900,470);g.fillStyle='#0b819bd9';g.fill();g.strokeStyle='#c1faf4';g.lineWidth=4;g.stroke();
  for(let i=0;i<23;i++){
   const x=(i*143+t*41)%930-30,y=level+11+i*47%100;
   ink(x,y,x+18,y,3,'#b3ffff8a');
  }
  // Plumb line and an ivory slot show where the brass star needs to settle.
  g.setLineDash([7,9]);ink(450,62,450,376,5,'#153d4d96');g.setLineDash([]);
  g.save();g.beginPath();g.rect(362,0,176,155);g.clip();icon(1,450,51,161);g.restore();
  icon(2,502,61,173,-lift*.052);
  const dx=(line-2)*74+(s.running&&Math.abs(line-2)>.15?Math.sin(t*2.3)*s.sway*22:0);
  const x=450+dx,y=217-lift*.84-dx*dx*.00055;
  ink(450,87,x,y,14,'#573527');ink(450,87,x,y,9,'#ffd582');
  g.setLineDash([4,7]);ink(450,87,x,y,7,'#ac6829');g.setLineDash([]);
  g.save();g.translate(x,y);g.rotate(-dx*.00165);
  icon(3,0,0,208);icon(4,0,73,209);g.restore();
  if(s.hold>0){
   const a=s.hold*.01;
   const glow=g.createRadialGradient(x,y+73,1,x,y+73,123);
   glow.addColorStop(0,'rgba(255,247,150,'+(.25+.6*a)+')');glow.addColorStop(1,'#ffe28700');
   g.fillStyle=glow;g.fillRect(x-125,y-52,250,250);
   for(let i=0;i<14;i++){
    const h=(i*.37+t*.63)%1,u=x+Math.sin(i*62)*95,v=y+150-h*176;
    const r=Math.sin(h*Math.PI)*7;
    ink(u-r,v,u+r,v,3,'#fff4bb');ink(u,v-r,u,v+r,3,'#fffde0');
   }
  }
  if(!reduce&&(Math.abs(want('line')-line)+Math.abs(want('drain')-drain)+Math.abs(want('foot')-foot)+Math.abs(s.load-lift)>.012||s.running&&s.phase!=='adjusting'||s.running&&s.line!==2||drain<3))wake();
 }
 wake();
}
