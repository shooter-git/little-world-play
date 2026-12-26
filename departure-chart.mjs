import {BODIES,environment,surfaceFrame} from './departure-flight.mjs';
import {courseStatus} from './departure-navigation.mjs';

const w=640,h=330;
const dot=(p,axis)=>p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2];
const fourSeconds=ship=>ship.position.map((n,i)=>n+ship.velocity[i]*4);

// Fit the entire route with equal metres per pixel on both axes. Leave room
// below each world for its caption, even above or behind the home planet.
export function chartProjection(ship,nav){
 const local=nav.scope==='local',basis=local?surfaceFrame(ship.position):null;
 // The dynamics frame names the port axis 'right'. Chart x grows to starboard.
 if(local)basis.right=basis.right.map(x=>-x);
 const project=local?p=>{
  const delta=p.map((n,i)=>n-ship.position[i]);
  return [dot(delta,basis.right),dot(delta,basis.forward)];
 }:p=>p;
 const next=fourSeconds(ship),points=[project(ship.position),project(next),project(nav.destination)];
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 function include([x,y],r){
  left=Math.min(left,x-r);right=Math.max(right,x+r);
  bottom=Math.min(bottom,y-r);top=Math.max(top,y+r);
 }
 for(const point of points)include(point,local?6:28);
 if(!local)for(const body of BODIES)include(body.centre,body.radius);
 const scale=Math.min((w-98)/(right-left),(h-88)/(top-bottom));
 const centreX=(left+right)*.5,centreY=(top+bottom)*.5;
 const xy=position=>{
  const p=project(position);
  return [w*.5+(p[0]-centreX)*scale,h*.5-11-(p[1]-centreY)*scale];
 };
 const heading=local?Math.atan2(-dot(ship.heading,basis.forward),dot(ship.heading,basis.right)):Math.atan2(-ship.heading[1],ship.heading[0]);
 return {xy,scale,heading,next};
}

export function paintDepartureChart(canvas,ship,target='aster'){
 if(!canvas||!ship)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 const nav=typeof target==='object'?target:courseStatus(ship,target),local=nav.scope==='local';
 const {xy,scale,heading,next}=chartProjection(ship,nav);
 const [x,y]=xy(ship.position),[tx,ty]=xy(nav.destination),[vx,vy]=xy(next);
 const circle=(cx,cy,r)=>{ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);};
 ctx.fillStyle='#0a262e';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#96d9ce22';ctx.lineWidth=1;ctx.beginPath();
 for(let u=40;u<w;u+=40){ctx.moveTo(u,0);ctx.lineTo(u,h);}
 for(let v=5;v<h;v+=40){ctx.moveTo(0,v);ctx.lineTo(w,v);}
 ctx.stroke();
 ctx.font='600 25px system-ui';ctx.textAlign='center';
 if(!local)for(const body of BODIES){
  const [u,v]=xy(body.centre),radius=Math.max(4,body.radius*scale);
  ctx.fillStyle=body.id==='aster'?'#a75b40':'#296c73';
  ctx.strokeStyle=body.id==='aster'?'#f9c28e':'#8ae5cd';ctx.lineWidth=2;
  circle(u,v,radius);ctx.fill();ctx.stroke();
  ctx.globalAlpha=.28;circle(u,v,radius+7);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle='#f6edcb';ctx.fillText(body.name,u,v+radius+34);
 }
 ctx.strokeStyle='#ffcf76';ctx.lineWidth=3;ctx.setLineDash([9,9]);
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);
 ctx.strokeRect(tx-8,ty-8,16,16);
 if(local){
  const centre=Math.max(144,Math.min(w-144,tx));
  ctx.fillStyle='#ffe3a4';ctx.fillText(nav.target,centre,ty<48?ty+36:ty-19,260);
 }
 ctx.strokeStyle='#8ceace';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(vx,vy);ctx.stroke();
 ctx.fillStyle='#8ceace';circle(vx,vy,6);ctx.fill();
 ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.fillStyle='#fff3c9';ctx.strokeStyle='#10232b';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-11,-10);ctx.lineTo(-5,0);ctx.lineTo(-11,10);ctx.closePath();
 ctx.fill();ctx.stroke();ctx.restore();
 const offset=local?'':' Sideways offset from chart plane '+Math.round(Math.abs(ship.position[2]))+' metres.';
 const label=environment(ship.position).body.name+' vicinity. '+nav.target+' '+Math.round(nav.range)+' metres away, closing '+nav.closing.toFixed(1)+' metres per second. Closest projected approach '+Math.round(nav.closest)+' metres.'+offset;
 if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
}
