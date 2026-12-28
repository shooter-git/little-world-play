import {tangentBasis,WORLD_RADIUS} from '../../../world/world-data.mjs';
export const pierYaw=-1.009;
export const bend=z=>z<2.6?0:.64*Math.sin((z-2.6)*Math.PI/15.47)*Math.min(1,(z-2.6)/4);
export function width(z){
 const a=Math.abs(z),b=Math.abs(z-33.54);
 return a<2.54?2.35-.61*Math.max(0,a-1.02):b<2.92?2.64-.62*Math.max(0,b-1):1.13+Math.min(.74,Math.max(0,z-50)*.42);
}
// Protect the deck from decorative growth. Do not change any random draws.
export function underDeck(world){
 const site=world.pois.find(o=>o.id==='shell-npc');
 if(!site)return ()=>false;
 const {forward,right}=tangentBasis(site.normal),c=Math.cos(pierYaw),s=Math.sin(pierYaw);
 const project=(n,r)=>(n[0]*r[0]+n[1]*r[1]+n[2]*r[2])*(WORLD_RADIUS+1.4);
 return n=>{
  if(Math.abs(n[0]-site.normal[0])>.25||Math.abs(n[1]-site.normal[1])>.25||Math.abs(n[2]-site.normal[2])>.25)return false;
  const e=project(n,right),f=project(n,forward),z=c*f-s*e;
  return z>-3.35&&z<55&&Math.abs(-c*e-s*f-bend(z))<width(z)+.88;
 };
}
