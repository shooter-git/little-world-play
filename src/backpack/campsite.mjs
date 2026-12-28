import {positionAt,length,sub} from '../world/world-data.mjs';
import {DAY_SECONDS,sampleSunlight} from '../world/environment.mjs';
export const CAMP_RANGE=8;
const connected=sim=>[...(sim._connected??Object.keys(sim.players))].sort();
export const campNearby=(sim,id,owner)=>!!sim.players[id]&&!!sim.players[owner]?.camp&&length(sub(sim.players[id].position,positionAt(sim.players[owner].camp)))<=CAMP_RANGE;
// Keep a joining peer in the vote until their authoritative position arrives.
const participants=(sim,owner)=>connected(sim).filter(id=>!sim.players[id]||campNearby(sim,id,owner));
export function campTime(sim,id){
 const sun=sim.players[id]?.campSun;
 if(!sun||typeof sun.owner!=='string'||!Number.isFinite(sun.offset)||sun.offset<0||sun.offset>DAY_SECONDS||
    !Array.isArray(sun.normal)||sun.normal.length!==3||!campNearby(sim,id,sun.owner))return sim.time;
 const origin=sim.players[sun.owner].camp;
 if(!origin.every((q,i)=>q===sun.normal[i]))return sim.time;
 return sim.time+sun.offset;
}
export function campContext(sim,id){return Object.values(sim.players).filter(p=>campNearby(sim,id,p.id)).map(p=>({id:'camp:open:'+p.id,entityId:'camp:open:'+p.id,owner:p.id,kind:'camp',label:'Use campsite',description:p.id===id?'Your tent · rest or pack away.':'Shared campsite · rest together.',distance:length(sub(sim.players[id].position,positionAt(p.camp))),secondary:null})).sort((a,b)=>a.distance-b.distance)[0]||null;}
const finish=(sim,phase,reason,now)=>{sim.campRest={...sim.campRest,phase,reason,expiresAt:now+3000};};
export function updateCampRest(sim,now=Date.now()){
 for(const id in sim.players)if(sim.players[id].campSun&&campTime(sim,id)===sim.time)delete sim.players[id].campSun;
 const r=sim.campRest;if(!r)return;
 if(r.expiresAt<=now){if(r.phase==='pending')finish(sim,'cancelled','No time change: the invitation expired.',now);else sim.campRest=null;return;}
 if(r.phase!=='pending')return;
 if(JSON.stringify(participants(sim,r.owner))!==JSON.stringify(r.members)||!campNearby(sim,r.requester,r.owner)||JSON.stringify(sim.players[r.owner]?.camp)!==JSON.stringify(r.normal))finish(sim,'cancelled','No time change: the group or campsite changed.',now);
}
function advance(sim,now){
 const r=sim.campRest;let delta=0;
 const local=r.members.length<connected(sim).length;
 const start=local?campTime(sim,r.requester):sim.time;
 for(let seconds=1;seconds<=DAY_SECONDS+2;seconds++){
  const sun=sampleSunlight(start+seconds,r.normal);
  if(r.period==='night'?sun.night:sun.timeOfDay===(r.period==='dusk'?'Dusk':'Dawn')){delta=seconds;break;}
 }
 if(!delta){finish(sim,'cancelled','That time of day is unavailable here.',now);return false;}
 // With anyone out on the ridge, only the camp party sees the new light.
 // The shared expedition, weather fronts and quest clock keep running.
 if(local){
  const offset=(start-sim.time+delta)%DAY_SECONDS;
  for(const id of r.members)sim.players[id].campSun={owner:r.owner,normal:r.normal,offset};
  finish(sim,'done','The light changes here until you leave camp. The trail keeps its own time.',now);
  return true;
 }
 for(const id of r.members)delete sim.players[id].campSun;
 sim.time+=delta;
 // Change the clock without simulating an entire day of movement or replaying jumps.
 for(const input of sim._inputs.values())input.at+=delta;
 for(const p of Object.values(sim.players))if(Number.isFinite(p.jumpAt))p.jumpAt+=delta;
 for(const a of Object.values(sim.wildlife||{}))if(Number.isFinite(a.until))a.until+=delta;
 sim._wildlifeTick=Math.floor((sim.time+1e-7)*10);
 finish(sim,'done',r.period==='dusk'?'Dusk settles around the campsite.':r.period==='night'?'Night settles around the campsite.':'Morning arrives at the campsite.',now);return true;
}
export function campsiteAction(sim,p,target,now=Date.now()){
 updateCampRest(sim,now);
 const [,verb,...tail]=target.split(':'),key=tail.join(':');
 if(verb==='vote'){
  const [nonce,answer]=tail,r=sim.campRest;
  if(!r||r.phase!=='pending'||r.id!==nonce||!r.members.includes(p.id)||!['yes','no'].includes(answer)||tail.length!==2)return {ok:false,message:'This rest invitation is no longer available.'};
  if(answer==='no'){finish(sim,'cancelled','No time change: an explorer chose to keep playing.',now);return {ok:true,changed:true,kind:'rest'};}
  if(!r.accepted.includes(p.id))r.accepted.push(p.id);
  if(r.members.every(id=>r.accepted.includes(id)))advance(sim,now);
  return {ok:true,changed:true,kind:'rest'};
 }
 const owner=key||p.id;
 if(!['open','pack','night','dusk','morning'].includes(verb)||!campNearby(sim,p.id,owner))return {ok:false,message:'Move closer to the pitched tent.'};
 if(verb==='open')return {ok:true,changed:false,kind:'campsite',entityId:owner};
 if(verb==='pack'){
  if(owner!==p.id)return {ok:false,message:'Only the explorer who pitched this tent can pack it away.'};
  p.camp=null;updateCampRest(sim,now);return {ok:true,changed:true,kind:'tool',entityId:'camp',message:'Camp packed away.'};
 }
 if(sim.campRest?.phase==='pending')return {ok:false,message:'A rest invitation is already open.'};
 const members=participants(sim,owner);if(!members.includes(p.id))return {ok:false,message:'Reconnect before inviting the group to rest.'};
 sim._restSerial=(sim._restSerial||0)+1;
 sim.campRest={id:now.toString(36)+'-'+sim._restSerial.toString(36),requester:p.id,owner,normal:[...sim.players[owner].camp],period:verb,members,accepted:[p.id],phase:'pending',reason:'',expiresAt:now+30000};
 if(members.length===1)advance(sim,now);
 return {ok:true,changed:true,kind:'rest',message:members.length>1?'Rest invited. Everyone at camp must agree.':sim.campRest.reason};
}
export function validCampRest(r){
 if(r==null)return true;
 const id=s=>typeof s==='string'&&s.length>0&&s.length<=128;
 const list=a=>Array.isArray(a)&&a.length>0&&a.length<=4&&a.every(id)&&new Set(a).size===a.length;
 return !!r&&typeof r==='object'&&!Array.isArray(r)&&typeof r.id==='string'&&/^[a-z0-9]+-[a-z0-9]+$/.test(r.id)&&r.id.length<=40&&id(r.requester)&&id(r.owner)&&['night','dusk','morning'].includes(r.period)&&['pending','done','cancelled'].includes(r.phase)&&Number.isFinite(r.expiresAt)&&r.expiresAt>0&&r.expiresAt<1e16&&typeof r.reason==='string'&&r.reason.length<=100&&Array.isArray(r.normal)&&r.normal.length===3&&r.normal.every(Number.isFinite)&&Math.abs(Math.hypot(...r.normal)-1)<.001&&list(r.members)&&list(r.accepted)&&r.members.includes(r.requester)&&r.accepted.includes(r.requester)&&r.accepted.every(x=>r.members.includes(x));
}
