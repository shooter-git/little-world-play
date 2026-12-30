import {latchAt} from '../story/chapter-two/coast/ratchet.mjs';
import {paintWatch} from '../instruments/nightwatch.mjs';
import {paintGust} from '../story/chapter-two/heights/gust.mjs';
import {paintPump} from '../story/chapter-three/workshop/bellows.mjs';
import {paintSight} from '../story/chapter-two/heights/swallow.mjs';
import {paintCrown} from '../story/chapter-one/tideglass/sounders.mjs';
import {paintGlass} from '../story/chapter-one/starglass.mjs';
import {paintChime} from '../story/chapter-two/heights/chime.mjs';
import {paintReef} from '../story/chapter-one/tideglass/nacre.mjs';
import {drawRubbing} from '../story/chapter-two/charcoal.mjs';
import {paintStops} from '../story/chapter-one/clover/rain-mill.mjs';
// Canvas instruments in CSS pixels. Hit zones come from the same projection as
// the needle, lever, plate or star. All marks are from the actual simulation.
const gold='#ffdf95',cream='#fff7d9',mint='#94ffef',ink='#062331',brass='#a76326',tau=Math.PI*2;
const pictures=new Map();
function image(name){
 if(!pictures.has(name)){
  const pic=new Image();if(name.startsWith('items/'))pic.src='./assets/'+name+'.png';else pic.src='./assets/'+name+'.webp';pictures.set(name,pic);
 }
 const p=pictures.get(name);return p.naturalWidth?p:null;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function drawField(c,m,W,H,t,a,g,since){
 const targets=[],cx=W/2,cy=H/2,w=Math.min(W,810),h=H;
 const hit=(k,x,y,w,h,label)=>targets.push({k,x,y,w,h,label});
 const draw=(img,x,y,w,h)=>{if(img?.width)c.drawImage(img,x-w/2,y-h/2,w,h)};
 const circ=(x,y,r,col,stroke,n=1)=>{
  c.beginPath();c.arc(x,y,Math.max(0,r),0,tau);
  if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke()}
 };
 function line(points,col,n=2){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=n;c.stroke();
 }
 function fade(x,y,r,col){
  const l=c.createRadialGradient(x,y,0,x,y,r);
  l.addColorStop(0,col);l.addColorStop(1,col.slice(0,7)+'00');circ(x,y,r,l);
 }
 function type(s,x,y,size=15,col=cream,limit=w){
  c.save();c.font='650 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle='#00131fd6';c.lineJoin='round';c.lineWidth=3;c.strokeText(s,x,y,limit);
  c.fillStyle=col;c.fillText(s,x,y,limit);c.restore();
 }
 function tick(x,y,ang,r,d,col,width=2){
  const dx=Math.sin(ang),dy=-Math.cos(ang);
  line([[x+dx*r,y+dy*r],[x+dx*d,y+dy*d]],col,width);
 }
 function metal(x,y,r){
  const l=c.createLinearGradient(x-r,y-r,x+r,y+r);
  ['#734224','#ffecad','#b6702a','#ffdd87','#653415'].forEach((s,i)=>l.addColorStop(i*.25,s));
  return l;
 }
 function rim(x,y,r){
  circ(x,y+2,r+1,'#000e18a0');circ(x,y,r,metal(x,y,r),'#2a2116',1.3);
  circ(x,y,r*.88,'#092b35','#361f18',1.5);circ(x,y,r*.78,null,'#927548');
 }
 function sparkle(x,y,r,col){
  fade(x,y,r*3,col+'6a');circ(x,y,r*.46,col);
  for(let i=0;i<4;i++)tick(x,y,i*tau/4,0,r*(i%2?1:1.55),col,1.7);
 }
 function dial(d,i,x,y,r){
  const n=d.items.length,b=4.1/(n-1);
  const ang=k=>b*k-2.05;
  const dragging=g&&g.k.split('/')[1]===String(i);
  const dx=dragging?g.x-g.sx:0,dy=dragging?g.sy-g.y:0;
  const value=clamp(dragging?g.origin+(Math.abs(dx)>Math.abs(dy)?dx:dy)/(n===5?23:55):d.value,0,n-1);
  const f=a[d.name]=t?(a[d.name]??value)*.67+value*.33:value;
  const theta=ang(f);
  fade(x,y,r*1.6,'#000d19d9');rim(x,y,r*.85);
  for(let j=0;j<n;j++){
   const q=ang(j),px=x+Math.sin(q)*r*.93,py=y-Math.cos(q)*r*.93;
   tick(x,y,q,r*.6,r*.91,ink,6);tick(x,y,q,r*.62,r*.91,j===d.value?mint:cream,3);
   circ(px,py,4.2,j===d.value?mint:gold,ink,1);
   hit('step/'+i+'/'+j,px,py,Math.max(24,r*.65),Math.max(24,r*.65),d.caption+' · '+d.names[j]);
  }
  c.save();c.translate(x,y);c.rotate(theta);
  const wheel=image('sounding/winder');
  circ(0,0,r*.54,'#12505c',brass,3);
  if(wheel)draw(wheel,0,0,r*1.68,r*1.68);
  else for(let j=0;j<6;j++)tick(0,0,j*tau/6,r*.1,r*.47,gold,3);
  tick(0,0,0,r*.2,r*.8,ink,8);tick(0,0,0,r*.2,r*.8,mint,4);
  circ(0,0,r*.14,metal(0,0,r*.13),ink);c.restore();
  hit('dial/'+i,x,y,r*1.13,r*1.13,'Turn '+d.caption+' · '+d.names[d.value]);
  const width=Math.min(r*2.42,w/m.dials.length-4);
  type(d.caption,x,y+r*.94,clamp(r*.31,12,16),cream,width);
  type(d.names[Math.round(value)],x,y+r*.94+18,clamp(r*.3,12,15),mint,width);
 }
 function pulses(lines,y,gap){
  const width=Math.min(w*.83,540);
  lines.forEach((row,j)=>{
   const Y=y+j*gap,u=width/(row.length-1),left=cx-width/2;
   fade(cx,Y,width*.66,'#001522cc');
   type(row.label,cx,Y-24,14,j?mint:cream,width);
   line([[left-9,Y],[left+width+9,Y]],ink,17);line([[left-8,Y],[left+width+8,Y]],'#8fbabf',1);
   for(let n=0;n<row.length;n++){
    const X=left+u*n;
    if(row.hits.includes(n)){
     const col=j?mint:gold;
     if(Math.abs((t/220)%row.length-n)<.55)fade(X,Y,23,col+'ba');
     line([[X,Y-10],[X,Y+10]],col,5);
     circ(X,Y,2.1,ink);
    }else circ(X,Y,2,'#75a6af');
   }
  });
 }
 function lens(screen,x,y,sw,sh){
  c.save();c.translate(x,y);c.scale(1,sh/sw);
  const r=sw*.5;
  circ(0,0,r+4,ink,metal(0,0,r),5);circ(0,0,r,null,gold,1);c.clip();
  c.scale(1,sw/sh);draw(screen,0,0,sw,sh);
  const shade=c.createRadialGradient(0,0,sh*.28,0,0,sw*.51);
  shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#00132080');c.fillStyle=shade;c.fillRect(-r,-sh/2,sw,sh);
  c.restore();
 }
 c.clearRect(0,0,W,H);c.lineCap='round';
 const mode=m.mode;
 if(m.gust){paintGust(c,m,W,H,t,g,{hit,circ,line,type,fade});return targets}
 if(m.pump){paintPump(c,m,W,H,t,g,{hit,circ,line,type,fade,sparkle});return targets}
 if(m.rig){
  paintSight(c,m,W,H,t,g,{image,circ,hit,line,type,fade});
  return targets;
 }
 if(m.chime){
  paintChime(c,m,t,g,{hit,fade,sparkle,line,type});
  return targets;
 }
 if(m.reef){
  paintReef(c,m,W,H,t,g,{hit,draw,circ,line,fade,type,rim,sparkle,image});
  return targets;
 }
 if(mode==='door'&&m.practice){
  for(const name of ['door','opened']){
   const pic=image('sounding/'+name);
   if(!pic)continue;
   const k=Math.max(w/pic.width,h/pic.height);
   c.globalAlpha=name==='door'?1:m.gate;
   draw(pic,cx,cy,pic.width*k,pic.height*k);
  }
  c.globalAlpha=1;
 }
 if(mode==='truss'&&!m.traces.length){
  c.save();c.translate(cx,h*.31);c.rotate(m.tilt*Math.PI/180);const img=image('yard-stock');
  if(img){const sw=Math.min(w*.84,h*.72);draw(img,0,0,sw,sw*img.height/img.width)}
  c.restore();
 }
 if(mode==='paper'){
  const sw=Math.min(w,h*1.6,720),sh=sw/2;
  draw(image('sounding/recorder'),cx,cy,sw,sh);
  for(let j=0;j<(m.lamp?2:1);j++)for(const n of [0,3,5,9]){
   const x=cx+sw*(n-4.5)*.068,y=cy+sh*(j-.5)*.22;
   line([[x,y-sh*.08],[x,y+sh*.08]],j?'#923f26':ink,5);
  }
  type('20 Rainmoot',cx,cy-sh*.29,Math.max(13,sw*.034),ink,sw*.45);
  if(m.lamp)fade(g?g.x:cx+sw*.29*Math.sin(t*.0015),cy,sw*.2,'#fffbc8ef');
  hit(m.actions[0],cx,cy,sw,sh);
 }
 if(mode==='scope'){
  paintWatch(c,m,W,H,t,{hit,circ,line,fade,sparkle,image,draw,lens});return targets;
 }
 if(mode==='chart'){
  paintGlass(c,m,W,H,t,g,{hit,fade,circ,line,type,sparkle,image,lens});
  return targets;
 }
 if(mode==='crown'){
  paintCrown(c,m,W,H,t,g,{hit,fade,circ,line,type,sparkle,image});
  return targets;
 }
 if(['dock','flight'].includes(mode)&&m.traces.length){
  const gap=Math.min(70,h*.18);
  pulses(m.traces,mode==='flight'?h*.71:cy-gap*.55,gap);
 }
 if(mode==='flight'&&m.screen){
  const sw=Math.min(w,h*(m.traces.length?.99:1.6));draw(m.screen,cx,h*(m.traces.length?.31:.5),sw,sw*.515);
 }
 if(mode==='course'){
  const r=Math.min(h*.26,w*.21);
  for(const [i,name] of ['outer','direct'].entries()){
   const sign=i?1:-1,side=i?.46:1.25,pts=[];
   for(let j=0;j<=40;j++){
    const f=j/40;
    pts.push([cx+sign*side*Math.sin(Math.PI*f)*r,cy+r*(1-2*f)]);
   }
   line(pts,ink,8);line(pts,m.course===name?mint:gold,3);
   const [x,y]=pts[Math.floor(t/110)%41];sparkle(x,y,7,cream);
   type(i?'Direct':'Wide',cx+sign*r*1.54,cy+24,15,i?(m.course==='direct'?mint:gold):(m.course==='outer'?mint:gold));
   hit('course:'+name,cx+sign*w*.22,cy,w*.43,r*1.9);
  }
  circ(cx,cy+r,r*.2,'#477766',cream,2);circ(cx,cy-r,r*.14,'#4598bb',mint,2);
  type('Aster',cx,cy-r-30);type('Aven',cx,cy+r+35);
 }
 if(mode==='spring'){
  if(m.done||m.locked)return targets;
  const {x,y,r}=m.mount||{x:cx,y:cy,r:44};
  if(!m.mount)type('Lift ↑',x,y,19,cream);
  const u=g?clamp((g.sy-g.y)/Math.min(89,Math.max(54,H*.123)),0,1):0;
  if(!g){
   const py=y-r*.86-(t?Math.sin(t*.005)*3:0);
   line([[x-8,py],[x,py-8],[x+8,py]],ink,6);
   line([[x-8,py],[x,py-8],[x+8,py]],gold,3);
  }else{
   c.beginPath();c.arc(x,y,r,-tau/4,-tau/4+tau*u);c.strokeStyle=u>=.78?mint:gold;c.lineWidth=3;c.stroke();
  }
  hit('free',x,y,2*r,2*r,'Lift the red bindings');
  return targets;
 }
 if(mode==='release'||mode==='rig'&&m.stage<2){
  const up=mode==='rig'?m.stage===0:m.up;
  const dy=g?clamp((g.y-g.sy)*(up?-1:1),0,105):0;
  const travel=Math.min(105,h*.27),sign=up?-1:1;
  const y=cy+sign*((m.done?1:dy/105)-.5)*travel;
  line([[cx,cy-travel/2],[cx,cy+travel/2]],ink,19);
  line([[cx,cy-travel/2],[cx,cy+travel/2]],gold,4);
  circ(cx,cy+sign*travel/2,14,ink,mint,3);
  line([[cx-40,y],[cx+40,y]],ink,28);line([[cx-40,y],[cx+40,y]],metal(cx,y,30),21);
  rim(cx,y,27);type(m.done?'✓':up?'↑':'↓',cx,y,22,mint);
  hit(m.actions[0],cx,y,118,60);
 }
 if(mode==='watch'){
  const r=Math.min(w*.35,h*.33);
  for(let n=0;n<4;n++){
   const ang=tau*n/4+tau/8;
   c.beginPath();c.arc(cx,cy,r,ang-.24,ang+.24);c.strokeStyle=cream;c.lineWidth=3;c.stroke();
  }
  for(let n=0;n<4;n++)tick(cx,cy,tau*n/4,6,18,gold,2);
  hit(m.actions[0],cx,cy,r*2,r*2);
 }
 if(mode==='rubbing'&&!m.hardware)drawRubbing(c,m,W,H,g,image);
 if(mode==='winch'&&m.mount){
  const {x,y,r}=m.mount;
  if(!m.raised){
   const a=m.wind*tau;
   c.beginPath();c.arc(x,y,r+.5,0,a/3);c.strokeStyle=m.wind>=latchAt?mint:gold;c.lineWidth=3;c.stroke();
   if(m.wind<latchAt){
    const q=t?.45+.14*Math.sin(t*.004):.52;
    c.globalAlpha=q;
    circ(m.mount.pinX,m.mount.pinY,r*.155,null,gold,2);
    c.globalAlpha=1;
   }
   hit('raise',x,y,2*r,2*r,'Turn the winch clockwise');
  }
  return targets;
 }
 if(mode==='winch'){
  const r=Math.min(w*.32,h*.34);
  c.save();c.translate(cx,cy);c.rotate(m.wind*tau);
  draw(image('sounding/winder'),0,0,r*3,r*3);c.restore();
  c.beginPath();c.arc(cx,cy,r*1.18,-Math.PI/2,-Math.PI/2+tau*(m.raised?1:m.wind/3));c.strokeStyle=m.raised?mint:gold;c.lineWidth=5;c.stroke();hit('raise',cx,cy,2*r,2*r);
 }
 if(mode==='reference'){
  m.actions.forEach((k,i)=>{
   const x=cx+(i-1)*w*.31,y=cy+Math.abs(i-1)*30;
   rim(x,y,Math.min(55,w*.14));type(m.sources.get(k).textContent,x,y,15);hit(k,x,y,w*.28,75);
  });
 }
 if(mode==='touch'){
  const k=m.actions[0],r=Math.min(54,w*.14,h*.2);
  if(k!=='exit'){
   fade(cx,cy,r*1.6,'#001b2cd8');
   for(let j=0;j<3;j++)circ(cx,cy,r*(.72+.14*j+Math.sin(t*.003-j)*.047),null,j===0?gold:'#ffedbc99',1.6);
   for(let j=0;j<4;j++)tick(cx,cy,j*tau/4,r*.61,r*.95,gold,3);
   sparkle(cx,cy,10,mint);hit(k,cx,cy,2*r,2*r);
  }
 }
 if(mode==='water'||mode==='sluice')paintStops(c,m,W,H,t,g,hit,image);
 else if(m.dials.length===1){
  const d=m.dials[0],n=d.items.length;
  const y=h*.75,s=Math.min(w*.34,164),r=Math.min(h*.14,w*.15,68);
  if(['tension','switch'].includes(mode)){
   const Y=h*.41;
   const f=a.pointer=t?(a.pointer??d.value)*.8+.2*d.value:d.value;
   const angle=(f-(n-1)/2)*.93;
   rim(cx,Y,r*.71);
   tick(cx,Y,angle,-r*.48,r*1.13,ink,14);tick(cx,Y,angle,-r*.48,r*1.13,gold,8);
   circ(cx+Math.sin(angle)*r, Y-Math.cos(angle)*r,r*.2,metal(cx,Y,r*.2),ink);
   circ(cx,Y,7,brass,gold,2);
   hit('dial/0',cx,Y,2*r,2*r,'Turn the handle');
  }
  line([[cx-s*(n-1)/2,y],[cx+s*(n-1)/2,y]],ink,12);
  line([[cx-s*(n-1)/2,y],[cx+s*(n-1)/2,y]],gold,2);
  for(let j=0;j<n;j++){
   const X=cx+(j-(n-1)/2)*s,sel=d.value===j;
   rim(X,y,sel?17:11);circ(X,y,sel?8:4,sel?mint:gold);type(d.names[j],X,y+32,14,sel?mint:cream,s-4);
   hit('step/0/'+j,X,y,s*.98,70,d.names[j]);
  }
 }else if(m.dials.length){
  const n=m.dials.length,space=Math.min(w/n,160,h*.46),r=Math.min(space*.42,h*.145);
  const Y=h-r*1.08-27;
  m.dials.forEach((d,i)=>dial(d,i,cx+(i-(n-1)/2)*space,Y,r));
 }
 if(since<1){
  const R=Math.min(w,h)*.22;c.globalAlpha=1-since;
  for(let i=0;i<12;i++){
   const angle=i*2.4,r=R*(.4+since*(i%3+1)*.28);
   sparkle(cx+Math.sin(angle)*r,cy+Math.cos(angle)*r,3,gold);
  }
  c.globalAlpha=1;
 }
 return targets;
}
