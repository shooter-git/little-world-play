// The painted line, the gap between grass clumps and the two banks of
// flowers all follow this curve. Work in the local great-circle frame.
import {PASSES,WORLD_RADIUS as R,cross,dot,normalize} from '../world-data.mjs';

export const paths=[];
for(let i=1;i<PASSES.winds.length;i++){
 const a=PASSES.winds[i-1],b=PASSES.winds[i];
 if(a.id.slice(0,a.id.lastIndexOf('-'))!==b.id.slice(0,b.id.lastIndexOf('-')))continue;
 const axis=normalize(cross(a.normal,b.normal)),f=cross(axis,a.normal);
 const span=Math.acos(dot(a.normal,b.normal))*R;
 paths.push({a:a.normal,b:b.normal,axis,f,span,reach:Math.sin(span/R),curve:1-dot(a.normal,b.normal)});
}
export function bend(t){
 return 4.7*Math.sin(t*Math.PI)**2*Math.sin(t*6.28);
}
export function nearTrail(n,radius){
 return paths.filter(p=>Math.abs(dot(n,p.axis))*R<radius+6&&dot(n,p.a)>.78&&
  dot(n,p.f)*R>=-radius-2&&dot(n,p.f)<=p.reach+(radius+2)/R);
}
const project=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function inTrail(n,sections,margin){
 for(const p of sections){
  const lateral=project(p.axis,n)*R;
  if(Math.abs(lateral)>margin+5)continue;
  const q=project(p.f,n),x=project(p.a,n);
  if(x<.78||q*R < -margin||q>p.reach+margin/R)continue;
  const t=Math.max(0,Math.min(1,q/(p.reach*x+q*p.curve)));
  if(Math.abs(lateral-bend(t))<margin)return true;
 }
 return false;
}
