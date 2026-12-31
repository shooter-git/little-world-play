// Copperwind. One scene render, with the projection axis through the enamel bezel.
import {carriesSight} from './heights-layout.mjs';
import {surveyBearings} from './heights.mjs';
import {offsetNormal,positionAt,sub,dot} from '../../../world/world-data.mjs';
const rad=Math.PI/180;
const norm=n=>(n%360+360)%360;
const turn=(a,b)=>norm(b-a+180)-180;
const keyName=k=>k==='ridge'?'Winged crest':'Coastal notch';
export function terrace(world,view){
 const p=world.pois.find(q=>q.id==='ridge-survey'),beacon=world.pois.find(q=>q.id==='ridge-reference');
 const ridge=offsetNormal(p.normal,0,-14),eye=p.position.map((v,i)=>v+2.68*p.normal[i]);
 function slope(n,pos,height){
  const delta=sub(pos.map((v,i)=>v+n[i]*height),eye),rise=dot(delta,p.normal);
  return rise/Math.sqrt(dot(delta,delta)-rise*rise);
 }
 return {view,eye,aim:surveyBearings(world),slope:{ridge:slope(ridge,positionAt(ridge),2.13),notch:slope(beacon.normal,beacon.position,2.11)}};
}
export function prepareSight(m,h,r){
 const {view}=r;
 m.rig=r;m.h=h;
 m.epoch=[h.lock,h.balance,h.housing,h.sight,h.ridge,h.notch,h.detached,view.reference].join('/');
 if(h.bearing){
  m.mode='collar';m.done=carriesSight(h);
  m.title=m.done?'The empty socket':'The brass collar';
  m.hint=m.done?'The sight is in your pack.':'Turn the red pin to the top notch.';
  m.status=m.done?(h.rook?'Both bearings are in your journal.':'Show Rook the bearing at Ember Heights.'):'Record 02  ·  Both bearings saved';
  m.actions=m.done?['exit']:['detach'];
  return;
 }
 if(!h.screen){
  m.title='The exposed terrace';m.hint='Free the wind screen on the sheltered side of the saddle first.';
  m.status='The sight is locked against the wind.';m.actions=['exit'];return;
 }
 if(m.mode==='level'){
  m.title='The swallow sight';
  m.hint=!h.lock?'Pull the copper ring to free the sight.':h.balance!==1?'Slide the bubble between the two gold lines.':h.housing!==2?'Turn the needle to the twin peaks.':'Press the glass to look through the sight.';
  m.status=!h.lock?'Transit pin in place':h.balance!==1?'Level the sight':h.housing!==2?'Level steady  ·  Find the ridge mark':'Sight level and aligned';
  m.actions=!h.lock?['unlock']:h.housing===2&&h.balance===1?['sight']:[];
  return;
 }
 const ref=view.reference,delta=turn(view.angle,r.aim[ref]);
 m.title=keyName(ref);
 m.matched=Math.abs(delta)<=7;
 m.delta=delta;
 m.hint=h[ref]?'Recorded. Turn the selector to the other landmark.':m.matched?'Tap the centre of the glass to keep this view.':ref==='ridge'?'Drag the golden wings into the crosshair.':'Look for the V between two red pennants.';
 m.status=h[ref]?'Recorded  ·  One view left':m.matched?'In focus  ·  '+Math.round(view.angle)+'°':(delta<0?'‹  Turn left':'Turn right  ›')+'   ·   '+(Math.round(view.angle)%360)+'°';
 m.actions=h[ref]?['surveyAssist:']:['shutter','surveyAssist:'];
}
export function geometry(w,h){
 const r=Math.min(w*.491,h*.486,375);
 return {x:w/2,y:h/2,r,ppm:r/.855,f:r*.75/Math.tan(11.3*rad)};
}
export function pan(view,dx,focal){
 view.angle=norm(view.angle-Math.atan(dx/focal)/rad);
}
export function slide(g,p,layout){
 const {x,y,ppm}=layout;
 if(g.k.startsWith('step/0'))return Math.max(0,Math.min(2,Math.round(1+(p.x-x)/(.257*ppm))));
 if(g.k.startsWith('step/1')||g.k==='spindle'){
  const a=Math.atan2(x-p.x,y-p.y)/rad;
  return Math.max(0,Math.min(2,Math.round(2-a/60)));
 }
}
// CSS distance to the centre of the vermilion lug on the near face.
export const pinRadius=(w,h)=>Math.min(187,w*.302,h*.302);
export function pinTurn(g,p,w,h){
 const x=w/2,y=h/2;
 // Use the angle swept from first contact, so the collar never jumps
 // when a thumb lands off-centre. Reject drags through the spindle.
 if(Math.hypot(p.x-x,p.y-y)<pinRadius(w,h)*.42){g.rejected=true;return 0}
 if(g.rejected)return 0;
 const a=Math.atan2(y-p.y,p.x-x)-Math.atan2(y-g.sy,g.sx-x);
 return Math.min(1,Math.max(0,Math.atan2(Math.sin(a),Math.cos(a))*2/Math.PI));
}
export function sightCamera(lens,base,normal,right,back,v,m,rect,w,h){
 const {x,y,ppm,f}=geometry(rect.width,rect.height);
 let focal;
 lens.up.copy(normal);
 if(m.mode==='collar'){
  const range=1.52;
  v.fromArray(base.position).addScaledVector(normal,1.8);
  lens.position.copy(v).addScaledVector(back,range);
  lens.lookAt(v);
  focal=(range-.267)*pinRadius(rect.width,rect.height)/.189;
 }else if(m.mode==='level'){
  const range=2.46;
  v.fromArray(base.position).addScaledVector(normal,1.80);
  lens.position.copy(v).addScaledVector(back,range);
  lens.lookAt(v);focal=(range-.13)*ppm;
 }else{
  const {view,slope,eye}=m.rig,a=view.angle*rad;
  lens.position.fromArray(eye);
  v.copy(lens.position).addScaledVector(right,Math.sin(a)).addScaledVector(back,-Math.cos(a)).addScaledVector(normal,slope[view.reference]);
  lens.lookAt(v);focal=f;
 }
 const fov=2*Math.atan(.5*h/focal)/rad,ox=w/2-rect.left-x,oy=h/2-rect.top-y;
 if(lens.fov!==fov||lens.view?.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullWidth!==w||lens.view.fullHeight!==h){
  lens.fov=fov;lens.setViewOffset(w,h,ox,oy,w,h);
 }
 return lens;
}
export function paintSight(c,m,w,h,t,g,{image,circ,hit,line,type,fade}){
 if(!m.h.screen)return;
 const {x,y,r,ppm:u}=geometry(w,h),gold='#ffdf94',milk='#fffae0',aqua='#99ffdc',ink='#072331',glow=1+.065*Math.sin(t*.005);
 if(m.mode==='collar'){
  if(m.done||!m.hardware)return;
  const R=pinRadius(w,h);
  if(!g){
   const track=[];
   for(let j=0;j<=20;j++){
    const a=.32+j*.046;
    track.push([x+R*1.28*Math.cos(a),y-R*1.28*Math.sin(a)]);
   }
   const [X,Y]=track.at(-1);
   for(const [color,weight] of [[ink,6],[milk,2.4]]){
    line(track,color,weight);
    line([[X+12,Y-4],[X,Y],[X+6,Y+11]],color,weight);
   }
  }
  hit('detach',x+R,y,Math.max(54,.55*R),Math.max(54,.58*R),'Turn the red pin counterclockwise');
  return;
 }
 if(m.mode==='level'){
  const {lock,balance,housing}=m.h;
  const beacon=(X,Y,size)=>{
   fade(X,Y,size*1.52,'#ffd57642');
   circ(X,Y,size*glow,null,'#05222999',4);
   circ(X,Y,size*glow,null,gold,2);
  };
  if(!lock){
   const X=x+.513*u;
   beacon(X,y,.15*u);hit('unlock',X,y,Math.max(58,u*.34),Math.max(55,u*.29),'Pull the lock');
   type('›',X+.17*u,y,25,gold);return;
  }
  const span=.257*u,levelY=y+.423*u;
  for(let j=0;j<3;j++){
   hit('step/0/'+j,x+span*(j-1),levelY,Math.max(44,span),Math.max(44,.23*u),['Lower level','Centre bubble','Raise level'][j]);
   const a=(j-2)*Math.PI/3,X=x+u*.435*Math.sin(a),Y=y-u*.435*Math.cos(a);
   hit('step/1/'+j,X,Y,Math.max(44,u*.276),Math.max(44,u*.26),['Meadow','Saddle','Twin peaks'][j]);
   if(balance===1&&housing!==2&&j===2)beacon(X,Y,.149*u);
  }
  if(balance!==1)beacon(x,levelY,.114*u);
  const ready=balance===1&&housing===2;
  if(ready){
   beacon(x,y,.18*u);
   if(t)for(let i=0;i<6;i++){
    const a=i*2.4+.0004*t,q=(t*.00075+i/6)%1;
    circ(x+Math.cos(a)*u*(.18+.082*q),y+Math.sin(a)*u*(.18+.082*q),2*Math.sin(Math.PI*q),gold);
   }
  }
  hit(ready?'sight':'spindle',x,y,Math.max(44,.34*u),Math.max(44,.34*u),ready?'Look through the glass':'Turn the pointer');
  return;
 }
 const inner=r*.755,pic=image('sounding/swallow');
 c.save();
 c.beginPath();c.rect(0,0,w,h);c.moveTo(x+inner,y);c.arc(x,y,inner,0,Math.PI*2);
 c.clip('evenodd');
 const shade=c.createRadialGradient(x,y,r*.9,x,y,r*1.038);
 shade.addColorStop(0,'#05151fba');shade.addColorStop(1,'#04162900');
 c.fillStyle=shade;c.fillRect(0,0,w,h);
 if(pic){circ(x,y,r);c.clip();c.drawImage(pic,x-r,y-r,2*r,2*r)}
 else circ(x,y,r*.9,ink,gold,4);
 c.restore();
 c.save();circ(x,y,inner);c.clip();
 const edge=c.createRadialGradient(x,y,inner*.55,x,y,inner);
 edge.addColorStop(0,'#16333000');edge.addColorStop(1,'#001b2b9f');
 c.fillStyle=edge;c.fillRect(x-r,y-r,r*2,r*2);
 const focus=m.matched?aqua:milk;
 if(Math.abs(m.delta)<11.3&&!m.h[m.rig.view.reference]){
  const at=x+Math.tan(m.delta*rad)*geometry(w,h).f;
  const yy=y-inner*.63;
  line([[at-6,yy],[at,yy+6],[at+6,yy]],ink,5);
  line([[at-6,yy],[at,yy+6],[at+6,yy]],gold,2);
 }
 const at=.099*inner;
 for(const s of [-1,1]){
  for(const points of [[[x+s*at,y],[x+s*inner*.71,y]],[[x,y+s*at],[x,y+s*inner*.45]]]){
   line(points,'#04121ba0',3);line(points,focus,1.2);
  }
 }
 circ(x,y,at,null,'#002338aa',4);circ(x,y,at,null,focus,1.6);
 if(m.matched&&!m.h[m.rig.view.reference])circ(x,y,at*1.44*glow,null,aqua,1.6);
 c.restore();
 for(const s of [-1,1]){
  const X=x+s*inner*.82,lit=!m.matched&&Math.sign(m.delta)===s;
  circ(X,y,17,ink,lit?gold:'#fffad280',1.5);type(s<0?'‹':'›',X,y-2,27,lit?gold:milk);
  hit(s<0?'left':'right',X,y,46,58,s<0?'Turn left':'Turn right');
 }
 if(!m.h[m.rig.view.reference])hit('shutter',x,y,inner,inner,'Record '+m.title);
}