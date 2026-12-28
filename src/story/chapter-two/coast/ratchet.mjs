// Each complete turn fills a notch. The first two draw in the bights.
// Only an accepted raise command latches the shared mechanism.
export const turns=3;
export const latchAt=turns-1/24;
export function windBy(past,fromX,fromY,x,y){
 if(Math.min(Math.hypot(fromX,fromY),Math.hypot(x,y))<10)return past;
 const delta=Math.atan2(fromX*y-fromY*x,fromX*x+fromY*y);
 if(Math.abs(delta)>=1.7)return past;
 // A ratchet holds the completed teeth when the player repositions a finger.
 return Math.min(turns,Math.max(Math.floor(past*8)/8,past+delta/(2*Math.PI)));
}
export function gateLift(phase){
 const u=Math.max(0,Math.min(1,phase-2));
 return u*u*(3-2*u);
}
export function chainGroan(rate){
 const data=new Float32Array(Math.ceil(.77*rate));
 let seed=77,drag=0,angle=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate;
  seed=(1664525*seed+1013904223)>>>0;
  drag+=.31*(seed/2147483648-1-drag);
  angle+=6.283185*(88+24*t+5*Math.sin(47*t)+9*drag)/rate;
  const scrape=Math.sin(angle)+.62*Math.sin(2.09*angle)+.31*Math.sin(angle*4.2);
  const tooth=t%.144;
  data[i]=Math.min(1,t*120)*Math.min(1,(.77-t)*14)*
   ((.15*scrape+.19*drag)*(.8+.2*Math.sin(89*t))+.29*Math.exp(-62*tooth)*(drag+Math.sin(2343*tooth)));
 }
 return data;
}
