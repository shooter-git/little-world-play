import {Vector3} from '../../../vendor/three.module.min.js';
import {tangentBasis} from '../world-data.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

// Swim in the still water above the ledge. Taking the height of the seabed
// under each nose would drag a fish several metres down as it crossed the lip.
export function createGlassfins(site){
 const origin=new Vector3(...site.position),up=new Vector3(...site.normal),b=tangentBasis(site.normal);
 const right=new Vector3(...b.right),forward=new Vector3(...b.forward),lamp=new Vector3(),local=new Vector3();
 const shoal=Array.from({length:24},(_,i)=>({
  x:0,y:0,z:0,vx:0,vy:0,vz:1,phase:i*2.39996,side:i%2?1:-1,
  lane:Math.floor(i/2)%4,band:Math.floor(i/8),scale:.34+.065*Math.sin(8.5*i)
 }));
 let last=null,t=0,patience=0,trust=0,steps=0;
 function update(time,p,reduced,light){
  const dt=last===null?0:clamp(time-last,0,.15);
  const initial=last===null;last=time;
  if(!initial&&(!dt||reduced))return shoal;
  steps++;t+=dt;
  local.fromArray(p.position).sub(origin);
  const x=local.dot(right),y=local.dot(up),z=local.dot(forward);
  const speed=Math.hypot(...p.velocity);
  const settled=p.mode==='dive'&&p.lanternOn&&light?.visible&&speed<.42&&local.lengthSq()<13;
  patience=settled?Math.min(5,patience+dt):0;
  if(settled)lamp.set(0,.18,0).applyMatrix4(light.matrixWorld).sub(origin);
  const lx=clamp(lamp.dot(right),-1.24,1.24),ly=clamp(lamp.dot(up),.92,3.2),lz=clamp(lamp.dot(forward),-1.85,1.85);
  trust+=(smooth((patience-.85)/3.25)-trust)*(1-Math.exp(-dt*2.6));
  const ease=initial?1:1-Math.exp(-dt*4);
  for(const f of shoal){
   const a=f.phase;
   // Each pair flies a separate return path. A short exchange is followed by
   // a long pause against the current, with small corrective tail strokes.
   const wave=(t+.2+.15*f.lane+.27*f.band+.19*Math.sin(a))/7.6;
   const angle=Math.PI*(Math.floor(wave)+smooth((wave%1-.54)/.43));
   f.current=(Math.floor(wave+.24)%2?1:-1);
   const arc=Math.sin(angle)*f.side;
   const u=.59*(f.lane-1.5)+.18*Math.sin(a*2.4)+.027*Math.sin(t*.47+a);
   const v=1.47+.405*f.band+.014*Math.cos(t*.54+a)+.14*u;
   let tx=u+.33*arc,ty=v+.22*arc,tz=f.side*(.91+.22*Math.sin(a))*Math.cos(angle)+.045*Math.sin(t*.36+a);
   // A few scouts close first, the rest hold a loose crescent behind them.
   const curious=trust*(1-f.band*.17);
   const edge=lx>.12?-1:1;
   tx+=curious*(lx+u*.8+edge*(.38+.18*f.band)-tx);
   ty+=curious*(ly+.34*f.band+.09+.025*Math.cos(t*.51+a)-ty);
   tz+=curious*(lz+.53*f.side+.049*Math.sin(t*.39+a)-tz);
   const dx=tx-x,dy=ty-y,dz=tz-z,r=Math.hypot(dx,dy,dz);
   const space=.76+Math.min(.86,speed*.19)-trust*.2;
   if(r<space){
    const push=(space-r)/Math.max(.1,r);
    tx+=dx*push;ty+=dy*push;tz+=dz*push;
   }
   // Keep a little water between neighbours when the shoal converges.
   if(!initial)for(const other of shoal){
    if(f===other)continue;
    const dx=tx-other.x,dy=ty-other.y,dz=tz-other.z;
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2<.16){
     const gap=.55*(.4/Math.sqrt(Math.max(d2,.0001))-1);
     tx+=gap*dx;ty+=gap*dy;tz+=gap*dz;
    }
   }
   tx=clamp(tx,-1.58,1.5);tz=clamp(tz,-1.88,1.88);
   ty=clamp(ty,.71+.29*Math.max(0,tx)+.18*Math.max(0,-tz),3.51);
   const step=Math.min(ease,(initial?100:dt*1.56)/Math.max(.001,Math.hypot(tx-f.x,ty-f.y,tz-f.z)));
   const vx=(tx-f.x)*step,vy=(ty-f.y)*step,vz=(tz-f.z)*step;
   f.x+=vx;f.y+=vy;f.z+=vz;
   if(dt){f.vx=vx/dt;f.vy=vy/dt;f.vz=vz/dt;}
  }
  return shoal;
 }
 return {update,origin,up,right,forward,stats:()=>({steps,trust,count:shoal.length})};
}
