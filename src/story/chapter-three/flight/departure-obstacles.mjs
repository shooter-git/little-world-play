import {ASTER_SHORE_NORMAL,asterSurface} from '../aster/departure-ground.mjs';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const up=ASTER_SHORE_NORMAL,right=[1,0,0],forward=[0,-up[2],up[1]],origin=up.map((x,i)=>x*(140+asterSurface(up))+(i===0?1600:0));
export function shoreLocal(position){const d=sub(position,origin);return [dot(d,right),dot(d,up),dot(d,forward)];}
export function shoreBlocked(position,{radius=.38,below=.95,above=.85}={}){const [x,y,z]=shoreLocal(position),bottom=y-below,top=y+above;
 for(const [cx,cy,cz,rx,ry,rz]of [[-9,1,-2,1.8,2,2.2],[-7,.8,-7,1.8,2,2.2],[8,1,-7,1.8,2,2.2],[9,1.3,4,1.8,2,2.2],[-4,.5,-2,.8,.5,.8]])if(bottom<cy+ry&&top>cy-ry&&((x-cx)/(rx+radius))**2+((z-cz)/(rz+radius))**2<1)return true;
 if(z<-42&&z>-61){
  for(const [cx,cz,w,h] of [[-9,-28,5.2,6],[-4,-29,5.4,8.3],[-1,-27,4.6,9.4],[4,-31,5.2,7.8],[9,-30,4.6,6]]){
   if(bottom<h*1.55-10.5&&top>-16&&((x-cx)/(w+radius))**2+((z-cz+22)/(3.54+radius))**2<1)return true;
  }
 }
 if(Math.abs(z+6)<1.02+radius&&Math.abs(x)<5.22+radius&&bottom<6.7){const opening=Math.abs(x)+radius<4.03?5*Math.sqrt(Math.max(0,1-((Math.abs(x)+radius)/4.03)**2)):0;if(top>opening)return true;}
 return false;
}

// Sweep the cabin footprint so a fast, shallow approach cannot tunnel into the arch.
export function shoreCraftBlocked(from,to){const hull={radius:2.4,below:2,above:3.5};if(shoreBlocked(from,hull))return false;const steps=Math.max(1,Math.ceil(Math.hypot(...to.map((v,i)=>v-from[i]))/.7));for(let k=1;k<=steps;k++)if(shoreBlocked(from.map((v,i)=>v+(to[i]-v)*k/steps),hull))return true;return false;}
