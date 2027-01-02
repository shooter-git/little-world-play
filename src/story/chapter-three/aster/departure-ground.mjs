import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
import {radialContact} from '../workshop/departure-contact.mjs';
import {sampleSurface} from '../../../world/world-data.mjs';
// Aster's compressed, authored arrival region. Ocean elsewhere; no claim of
// actual chemistry or indigenous life. The same sampler builds its visible mesh.
export function asterBaseSurface(n){
 const distance=Math.acos(Math.max(-1,Math.min(1,n[1])))*140;
 const shore=Math.max(0,Math.min(1,(70-distance)/24));
 const x=n[0]*140,z=n[2]*140;
 const ridge=3+4*Math.exp(-((x+16)**2+(z-22)**2)/180);
 const cleft=3.8*Math.exp(-(((z-16)/3.3)**2))*Math.exp(-((x/28)**8));
 return -3+shore*(ridge+3-cleft);
}
export const ASTER_SHORE_NORMAL=[0,140/Math.hypot(140,29),29/Math.hypot(140,29)];
export function asterSurface(n){const base=asterBaseSurface(n),q=ASTER_SHORE_NORMAL;if(n[0]*q[0]+n[1]*q[1]+n[2]*q[2]<.98)return base;const delta=n.map((v,i)=>(v-q[i])*140),x=delta[0],z=-delta[1]*q[2]+delta[2]*q[1],edge=Math.max(Math.abs(x)-10,Math.abs(z)-9);if(edge>=7)return base;let blend=Math.max(0,Math.min(1,1-edge/7));blend=blend*blend*(3-2*blend);const plane=(140+asterBaseSurface(q))/(n[1]*q[1]+n[2]*q[2])-140;return base*(1-blend)+plane*blend;}
const avenContact=radialContact(R,512,256,sampleSurface,{refined:true}),asterContact=radialContact(140,256,128,asterSurface);
export function departureTerrain(body,normal){return (body==='aster'?asterContact:avenContact)(normal);}
export function departureGround(body,normal){return Math.max(-.2,departureTerrain(body,normal));}
