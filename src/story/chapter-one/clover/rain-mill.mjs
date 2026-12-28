// The brass pin is at 0, 60 or 120 degrees from vertical, looking into
// the front of the mill. Work in the glass's CSS pixels for all input.
export const step=Math.PI/3;
const clamp=(x,n)=>Math.max(0,Math.min(n,x));
export function millLayout(w,h){
 const r=Math.max(1,Math.min(w*.34,(h-52)*.395,232));
 return {x:w/2+r*.04,y:h/2-10,r};
}
export function grasp(p,d,position){
 const dx=p.x-d.x,dy=d.y-p.y;
 return {last:Math.atan2(dx,dy),near:Math.hypot(dx,dy)<d.r*.24,position};
}
export function crank(g,p,d,limit){
 const x=p.x-d.x,y=d.y-p.y,a=Math.atan2(x,y);
 if(g.near){
  g.position=clamp(g.origin+(p.x-g.sx+p.y-g.sy)*.72/d.r,limit);
 }else if(Math.hypot(x,y)>d.r*.17){
  const da=a-g.last;
  g.position=clamp(g.position+Math.atan2(Math.sin(da),Math.cos(da))/step,limit);
  g.last=a;
 }
 return g.position;
}
export function paintStops(c,m,w,h,t,g,hit,image){
 const {x,y,r}=millLayout(w,h),out=m.mode==='sluice',n=out?2:3;
 const pose=g?.position??m.position;
 const shown=Math.round(pose),locked=out&&m.locked;
 if(!m.practice&&m.fittings){
  // Markings and needle live on the mesh. The projected brass stops and
  // wooden handle remain large native buttons, including under magnification.
  hit('crank',x,y,r*1.94,r*1.94,out?'Turn the return paddle':'Advance one stop');
  for(let i=out?1:0;i<n;i++){
   const a=step*i,scale=1.07*2.48/(1.025*(2.79-.257));
   const size=Math.max(46,r*.34);
   hit(out?'return':'step/0/'+i,x+Math.sin(a)*r*scale,y-Math.cos(a)*r*scale,size,size,out?'Open return channel':m.dials[0].names[i]);
  }
  return;
 }
 const gold='#ffdf9b',mint='#96fff5',ink='#001e2a';
 function arc(rad,a,b,color,weight){
  c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
  c.arc(x,y,rad,a-Math.PI/2,b-Math.PI/2);c.stroke();
 }
 function point(f,radius){return [x+Math.sin(step*f)*radius,y-Math.cos(step*f)*radius]}
 function dot(x,y,r,colour){c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 c.save();
 if(m.practice){
  const pic=image('sounding/wheel');
  c.translate(x,y);c.rotate(pose*step);
  c.shadowColor='#000b';c.shadowBlur=18;c.shadowOffsetY=11;
  if(pic)c.drawImage(pic,-r,-r,2*r,2*r);
  c.restore();c.save();
 }
 const rim=r*1.17;
 arc(rim,0,step*(n-1),ink,7);arc(rim,0,step*(n-1),gold,2);
 if(pose>0)arc(rim,0,pose*step,mint,4);
 const [px,py]=point(pose,r*.82);
 dot(px,py,Math.max(7,r*.085),ink);dot(px,py,Math.max(5,r*.065),mint);
 hit('crank',x,y,r*1.94,r*1.94,out?'Turn the return paddle':'Advance one stop');
 const size=Math.max(10,Math.min(20,r*.145));
 for(let i=0;i<n;i++){
  const [ax,ay]=point(i,rim);
  const selected=shown===i,col=locked&&i===1?'#ffba8d':selected?mint:gold;
  dot(ax,ay,size+3,ink);dot(ax,ay,size+1,col);dot(ax,ay,size-1,selected?col:ink);
  for(let j=0;j<=i;j++){
   const a=j*2*Math.PI/(i+1),len=i?size*.44:0;
   dot(ax+Math.sin(a)*len,ay-Math.cos(a)*len,Math.max(2,size*.165),selected?ink:col);
  }
  if(!out||i===1)hit(out?'return':'step/0/'+i,ax,ay,46,46,out?'Open return channel':m.dials[0].names[i]);
 }
 // The lit stream runs down the rim and into the selected brass stop.
 if(t&&!locked)for(let j=0;j<8;j++){
  const f=(t/1200+j*.125)%1;
  const [x1,y1]=point(pose,r*(.87+f*.18));
  dot(x1,y1,1.9-f,mint);
 }
 c.restore();
}

// The last part of the pull breaks the seal. Keep detent selection in
// true input space so a slow turn, a tap and a keyboard action all agree.
export function loadedAngle(fraction,locked,quiet){
 if(locked)return quiet?0:Math.min(.032,Math.max(0,fraction)*.084);
 if(quiet)return fraction;
 const f=clamp((fraction-.39)/.34,1);
 return .67*fraction+.33*f*f*(3-2*f);
}
export function millCurrent(mode,gesture,q){
 if(!gesture)return true;
 if(mode==='water')return q.inlet===gesture.origin&&q.outlet===gesture.other;
 if(mode==='sluice')return q.outlet===gesture.origin&&q.inlet===gesture.other;
 return true;
}
