import {chartMarks} from '../story/chapter-three/flight/departure-navigation.mjs';

// Project the pilot's two aim points into the engraved chart. Globe radii and
// the cross-track dimension are exaggerated to give a finger room to draw.
const {turn,bay}=chartMarks(),cx=296+421*turn[0]/bay[0],cy=435-(turn[1]-bay[1])*.44;
const names={outer:'Outer course',direct:'Direct line',home:'Return to Aven'};
const tones={outer:'#155787',direct:'#ac391c',home:'#09675c'};
const pins={outer:[416,188],direct:[527,598],home:[559,839]};
const A=[212,663],B=[798,437],start=[296,584],end=[717,435],back=[726,514],berth=[306,710];
function curve(a,b,c,d){
 return Array.from({length:65},(_,i)=>{
  const t=i/64,u=1-t;
  return a.map((x,j)=>x*u*u*u+3*b[j]*u*u*t+3*c[j]*u*t*t+d[j]*t*t*t);
 });
}
export const paths={
 outer:curve(start,[380,320],[cx-150,cy-26],[cx,cy]).concat(curve([cx,cy],[cx+113,cy+21],[753,333],end).slice(1)),
 direct:curve(start,[413,551],[569,503],end),
 home:curve(back,[592,796],[492,815],berth)
};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function nearest(p,k){
 let gap=Infinity,index=0;
 const points=paths[k];
 for(let i=0;i<points.length;i++){
  const d=distance(p,points[i]);
  if(d<gap){gap=d;index=i}
 }
 return {gap,f:index/(points.length-1),k};
}
export function locate(p,chosen){
 if(distance(p,start)<55)return 'aven';
 if(distance(p,A)<117||distance(p,berth)<54)return chosen?'home':'aven';
 if(distance(p,B)<95||distance(p,end)<54)return 'aster';
 for(const [k,pt] of Object.entries(pins))if(Math.abs(pt[0]-p[0])<155&&Math.abs(pt[1]-p[1])<56)return k;
 const hits=['direct','outer','home'].map(k=>nearest(p,k)).sort((a,b)=>a.gap-b.gap);
 return hits[0].gap<76?hits[0].k:null;
}
const title=k=>k==='outer'?'Cooler burns · More fuel · Room to turn':'Less fuel · More heat · Brake early';
export function chartBench(root,{cue,scratch,commit}){
 const glass=root.querySelector('.glass'),hint=root.querySelector('.hint'),status=root.querySelector('.read');
 const page=document.createElement('div'),c=document.createElement('canvas');
 page.className='linen-map';c.setAttribute('aria-hidden','true');page.append(c);glass.append(page);
 const ctx=c.getContext('2d'),targets={};
 let drag,choice,saved,pending=0,message='',dirty=true,size=0,animation,stamp;
 const images={};
 const plates={
  linen:new URL('../../assets/folio/linen.webp',import.meta.url),
  worlds:new URL('../../assets/folio/worlds.webp',import.meta.url),
  pencil:new URL('../../assets/folio/pencil.webp',import.meta.url)
 };
 for(const [k,url] of Object.entries(plates)){
  const img=new Image();
  img.onload=()=>{images[k]=img;dirty=true};
  img.src=url.href;
 }
 const stop=new AbortController(),on=(el,name,fn)=>el.addEventListener(name,fn,{signal:stop.signal});
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function animate(k){
  animation=moving?{k,at:performance.now()}:null;dirty=true;
 }
 function choose(k,trace=false){
  if(pending)return;
  if(k==='home'&&choice){
   if(choice===saved){choice=null;message='This course is already marked.';dirty=true;return}
   pending=performance.now();message='Marking the return…';dirty=true;cue('departure-reference');
   commit(choice);return;
  }
  if(k!=='outer'&&k!=='direct'){
   message=choice?'Mark the return at Aven.':'Choose the blue or red line first.';dirty=true;return;
  }
  choice=k;message='';cue('heights-mechanism');
  if(!trace)animate(k);
  else dirty=true;
 }
 function cancel(){
  const g=drag;
  if(!g)return;
  drag=null;dirty=true;
  if(page.hasPointerCapture(g.id))page.releasePointerCapture(g.id);
 }
 const point=e=>{const r=page.getBoundingClientRect();return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*1000/r.height]};
 on(page,'pointerdown',e=>{
  if(pending||drag||e.button!==0||!e.isPrimary)return;
  const p=point(e),hit=locate(p,choice);
  if(!hit&&distance(p,start)>76)return;
  e.preventDefault();page.setPointerCapture(e.pointerId);
  if(page.contains(document.activeElement))document.activeElement.blur();
  animation=null;message='';dirty=true;
  drag={id:e.pointerId,p,hit,fromHome:!choice&&distance(p,start)<180||distance(p,start)<64||hit==='aven',
   back:!!choice&&(hit==='aster'||distance(p,back)<74),last:0,travel:0};
 });
 function move(e){
  if(!drag||e.pointerId!==drag.id)return;
  const p=point(e),g=drag;
  g.travel=Math.max(g.travel,distance(g.p,p));
  if(g.travel<28)return;
  if(!g.k){
   if(g.back||g.hit==='home'&&choice)g.k='home';
   else if(g.fromHome){
    if(distance(p,start)<88)return;
    g.k=nearest(p,'outer').gap<nearest(p,'direct').gap?'outer':'direct';
   }else if(g.hit==='outer'||g.hit==='direct')g.k=g.hit;
  }
  if(!g.k)return;
  const aim=nearest(p,g.k),there=distance(p,g.k==='home'?A:B)<126;
  if(aim.gap>135&&!there)return;
  g.f=there?1:aim.f;
  if(Math.abs(g.last-g.f)>.055){scratch?.(.55);g.last=g.f}
  dirty=true;
 }
 on(page,'pointermove',move);
 on(page,'pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  move(e);const g=drag;cancel();
  if(g.travel<28){choose(g.hit);return}
  if(g.f>=.88&&distance(point(e),g.k==='home'?berth:end)<152){choose(g.k,true);return}
  message=g.k==='home'?'Follow the dotted line back to Aven.':'Finish the stroke at Aster, or tap a route.';
 });
 for(const ev of ['pointercancel','lostpointercapture'])on(page,ev,e=>{if(e.pointerId===drag?.id)cancel()});
 on(window,'blur',cancel);on(window,'resize',cancel);on(document,'visibilitychange',cancel);
 for(const [k,[x,y]] of Object.entries(pins)){
  const b=document.createElement('button');b.type='button';b.dataset.route=k;
  b.setAttribute('aria-label',names[k]+(k==='home'?' and save the course':' · '+title(k)));
  b.setAttribute('data-pointer-release','');b.style.cssText='left:'+x/10+'%;top:'+y/10+'%';
  b.onclick=e=>{if(!e.detail&&!e.pointerType)choose(k)};
  page.append(b);targets[k]=b;
 }
 function key(e){
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||pending||drag)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const k=e.key==='ArrowLeft'?'outer':'direct';
   choose(k);targets[k].focus({preventScroll:true});
  }else if(e.key==='e'&&!e.target.closest('.commands')||e.key==='Enter'&&e.target.dataset.route){
   const k=e.target.dataset.route;
   choose(choice&&(!k||k===choice)?'home':k||'outer');
  }else if(e.key==='e'&&e.target.closest('.commands')){e.target.click()}
  else return;
  e.stopPropagation();e.preventDefault();
 }
 function update(current,alert){
  if(saved!==current){
   cancel();saved=current;choice=null;pending=0;animation=null;message='';dirty=true;
  }
  if(pending&&performance.now()-pending>3000){pending=0;message='Check the flight journal, or mark the return again.';dirty=true}
  const n=Math.min(1540,Math.round(page.clientWidth*Math.min(devicePixelRatio,2)));
  if(!n)return;
  if(size!==n){size=n;c.width=c.height=n;ctx.setTransform(n/1000,0,0,n/1000,0,0);dirty=true}
  if(stamp!==alert){stamp=alert;dirty=true}
  if(!dirty&&!animation)return;
  dirty=false;
  const chosen=drag?.k&&drag.k!=='home'?drag.k:choice;
  set(hint,drag?.k&&drag.k!=='home'?'Finish the stroke at the pin on Aster.':chosen?'Trace the green return to Aven, or tap Aven to save.':saved?'Trace another route to change the flight plan.':'Draw from Aven to Aster, or tap a route.');
  set(status,alert||message||(chosen?title(chosen):saved?names[saved]+' · Return marked':'Three bearings meet at the gap in the cliffs.'));
  targets.home.disabled=!choice;
  for(const k of ['outer','direct'])targets[k].setAttribute('aria-pressed',String((choice||saved)===k));
  let tip=drag?.f!=null?drag:animation;
  if(animation){
   animation.f=Math.min(1,(performance.now()-animation.at)/420);
   if(animation.f>=1)animation=null;
  }
  paintChart(ctx,images,choice,saved,tip);
 }
 return {update,key,cancel,dispose(){cancel();stop.abort();page.remove();c.width=c.height=1}};
}

export function paintChart(g,images,choice,saved,tip){
 const sienna='#7a451d',ink='#163947',gold='#bc8c4a',silk='#fff3cb';
 function pen(points,color,width=2,dash=[]){
  g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();
  for(const p of points)g.lineTo(...p);
  g.stroke();g.setLineDash([]);
 }
 function ring(x,y,r,color,w=2,fill=false){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);
  if(fill){g.fillStyle=color;g.fill()}
  else{g.lineWidth=w;g.strokeStyle=color;g.stroke()}
 }
 function text(s,x,y,n,color=ink,bold=true){
  g.font=(bold?'bold ':'italic ')+n+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=color;g.fillText(s,x,y);
 }
 function globe(i,[x,y],r){
  ring(x,y,r+5,sienna,3);ring(x,y,r+14,gold);
  ring(x,y,r,i?'#8a918a':'#32706c',0,true);
  if(images.worlds)g.drawImage(images.worlds,i*384,0,384,384,x-r/.92,y-r/.92,r*2/.92,r*2/.92);
  for(let j=0;j<60;j++){
   const a=j*Math.PI/30,at=d=>[x+d*Math.cos(a),y+d*Math.sin(a)];
   pen([at(r+8),at(r+(j%5?14:22))],sienna,j%5?1:3);
  }
 }
 const active=choice||saved;
 g.lineCap='round';g.lineJoin='round';
 g.fillStyle='#f5dfac';g.fillRect(0,0,1000,1000);
 if(images.linen)g.drawImage(images.linen,0,0,1000,1000);
 g.globalAlpha=.32;
 for(let i=1;i<8;i++){
  pen([[100,i*100+80],[900,i*100+80]],sienna,1.6,[3,8]);
  pen([[100*i+50,142],[100*i+50,882]],sienna,1.6,[3,8]);
 }
 for(let i=1;i<=4;i++){
  g.beginPath();g.arc(...A,150+i*84,-1.73,.34);g.strokeStyle=sienna;g.lineWidth=1;g.stroke();
 }
 g.globalAlpha=1;
 globe(0,A,109);globe(1,B,93);
 text('Aven',205,847,57);text('Aster',811,265,57);
 // Three survey rays share the bay pin, independently of the flight plan.
 for(const p of [[505,345],[570,183],[737,117]])pen([p,end],sienna,2,[12,5,2,5]);
 for(const [k,points] of Object.entries(paths)){
  const t=tones[k],selected=k==='home'?!choice&&saved:active===k;
  const draw=tip?.k===k,marked=selected&&!draw;
  pen(points,silk,14);
  pen(points,t,marked?10:5,marked?[]:k==='home'?[4,17]:[21,12]);
  if(draw)pen(points.slice(0,Math.round(tip.f*(points.length-1))+1),t,10);
  const i=Math.floor(points.length*(k==='outer'?.34:k==='home'?.72:.48)),[x,y]=points[i];
  g.save();g.translate(x,y);g.rotate(Math.atan2(points[i+1][1]-y,points[i+1][0]-x));
  pen([[-16,-15],[4,0],[-16,15]],t,8);g.restore();
  const [x0,y0]=pins[k];
  text(k==='home'?'Way home':k==='outer'?'Outer course':'Direct line',x0,y0,k==='home'?44:47,t,k!=='home');
  if(marked){pen([[x0-85,y0+33],[x0+82,y0+31]],t,4)}
 }
 for(const [x,y] of [start,end,berth,back,[cx,cy]]){
  ring(x,y,15,silk,0,true);ring(x,y,15,sienna,4);ring(x,y,8,ink,0,true);
 }
 if(active&&!choice&&!tip)return;
 const points=paths[tip?.k||'direct'];
 const [x,y]=tip?points[Math.round(tip.f*(points.length-1))]:choice?back:start;
 const tilt=tip?.k==='home'||choice&&!tip||x>595?-.65:.72;
 g.save();g.translate(x,y);g.rotate(tilt);
 if(images.pencil){
  g.shadowColor='#40281086';g.shadowBlur=5;g.shadowOffsetY=5;g.shadowOffsetX=3;
  const length=Math.min(300,(y-56)/Math.cos(tilt));
  g.drawImage(images.pencil,-length/16,-length,length/8,length*1.012);
 }else pen([[0,0],[0,-140]],ink,11);
 g.restore();
}
