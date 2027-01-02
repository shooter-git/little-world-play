import {sites} from './aven-legacy-sites.mjs';
import {WORLD_RADIUS as R,sampleSurface,tangentBasis,dot,length,normalize,offsetNormal,scale} from '../world/world-data.mjs';
import {COAST} from '../world/coast-data.mjs';
import {departureGround} from '../story/chapter-three/aster/departure-ground.mjs';
import {wildlifePosition} from '../wildlife/wildlife.mjs';

const old=240;
function check(ok){if(!ok)throw Error('Invalid prior survey');}
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const unit=v=>vec(v)&&Math.abs(length(v)-1)<.001;
function nearSite(n,world){
 check(unit(n));
 let best=Math.cos(38/old),origin,key;
 for(const [id,a] of sites){
  const d=dot(a,n);
  if(d>best){best=d;origin=a;key=id;}
 }
 const target=key&&world.pois.find(o=>o.id===key);
 if(!target)return n;
 const {right,forward}=tangentBasis(origin);
 return offsetNormal(target.normal,dot(n,right)*old/best,dot(n,forward)*old/best);
}
function wet(n,world){
 const q=nearSite(n,world);
 return sampleSurface(q)<-.4?q:sampleSurface(n)<-.4?n:COAST.cove;
}
function moveExplorer(p,world){
 const {position,normal,heading}=p;
 check(vec(position)&&unit(normal)&&unit(heading)&&Math.abs(dot(heading,normal))<.05&&dot(normalize(position),normal)>.999);
 const altitude=length(position)-old;
 check(altitude>=-70&&altitude<=300);
 const swimming=p.diving||p.mode==='swim'||p.sail?.active||altitude<0;
 const q=swimming?wet(normal,world):nearSite(normal,world);
 const floor=sampleSurface(q)+1;
 p.normal=q;
 p.heading=tangentBasis(q,heading).forward;
 p.position=scale(q,R+(p.grounded?floor:p.sail?.active?1.12+p.sail.hop:Math.max(floor,altitude)));
 if(p.camp){const camp=nearSite(p.camp,world);p.camp=sampleSurface(camp)>=0?camp:sampleSurface(p.camp)>=0?p.camp:world.biomes[0].normal;}
 if(p.sail?.parked){
  const s=p.sail;
  if(s.parkedHeading)check(unit(s.parkedHeading)&&Math.abs(dot(s.parked,s.parkedHeading))<.05);
  s.parked=wet(s.parked,world);
  if(s.parkedHeading)s.parkedHeading=tangentBasis(s.parked,s.parkedHeading).forward;
 }
}
function moveShip(p,world){
 function shift(pos,landed=false){
  check(vec(pos));
  const r=length(pos);
  if(landed)check(r<=old+80);
  if(r>=900)return pos;
  check(r>=old-4);
  const n=normalize(pos),q=landed?nearSite(n,world):n;
  const ground=departureGround('little-world',q)+2;
  // Blend back to the original flight chart well before Aster.
  const radius=r+(R-old)*Math.min(1,(900-r)/480);
  return scale(q,landed?R+ground:Math.max(R+ground,radius));
 }
 const home=p.checkpoint.world==='little-world';
 if(home)p.checkpoint.position=shift(p.checkpoint.position,true);
 if(p.homeBerth)p.homeBerth=shift(p.homeBerth,true);
 if(p.parkedPosition&&home)p.parkedPosition=shift(p.parkedPosition,true);
 if(p.world!=='aster')p.position=shift(p.position,p.mode==='landed'||p.mode==='armed');
 for(const stage of p.parts)stage.position=shift(stage.position,stage.rested);
}
// Survey once at import. State sent to peers already uses the new radius.
export function currentSurvey(snapshot,world){
 if(snapshot.avenRadius!==undefined){
  check(snapshot.avenRadius===R);
  return snapshot;
 }
 const s=structuredClone(snapshot);
 s.avenRadius=R;
 check(Object.keys(s.players).length<=4);
 for(const p of Object.values(s.players))moveExplorer(p,world);
 if(s.wildlife)for(const a of world.animals){
  const w=s.wildlife[a.id];
  check(unit(w.normal)&&vec(w.position)&&dot(normalize(w.position),w.normal)>.999999);
  const altitude=length(w.position)-old;
  check(altitude>=-70&&altitude<=90);
  w.position=wildlifePosition(w.normal,a.kind);
 }
 for(const p of Object.values(s.departure?.flight?.players||{}))moveShip(p,world);
 return s;
}
