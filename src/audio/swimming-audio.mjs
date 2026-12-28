import {swimEffort,swimCadence} from '../movement/swimming-motion.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const inWater=mode=>mode==='swim'||mode==='dive';
export const WATER_FILES=Object.fromEntries([...Array.from({length:4},(_,i)=>`swim-stroke-${i+1}`),...Array.from({length:3},(_,i)=>`swim-under-${i+1}`),'water-entry','water-submerge','water-surface','water-exit'].map(id=>[id,`./audio/${id}.mp3`]));
export function createSwimmingSoundState(){return {mode:null,time:null,position:null,vertical:0,phase:0,strokePhase:0,lastStroke:-Infinity,lastTransition:-Infinity,index:0};}
export function swimmingSounds(state,player,time,tracked=false){
 if(!player||!Number.isFinite(time))return [];
 const mode=player.mode,speed=Math.hypot(...player.velocity),vertical=player.velocity.reduce((sum,v,i)=>sum+v*(player.normal?.[i]||0),0);
 const previous=state.mode,gap=state.time===null||time<state.time||time-state.time>1,teleported=state.position&&Math.hypot(...player.position.map((v,i)=>v-state.position[i]))>12;
 const elapsed=gap||teleported?0:Math.max(0,time-state.time),effort=swimEffort(speed);state.strokePhase=gap||teleported?time*3.5:state.strokePhase+elapsed*swimCadence(speed);const phase=Math.floor(state.strokePhase/Math.PI);
 const result=[];
 if(gap||teleported){state.lastStroke=tracked&&state.time===null?-Infinity:time;state.lastTransition=state.time===null?-Infinity:time;}
 else if(previous!==mode&&time-state.lastTransition>.35){
  let id=null,volume=.4;
  if(!inWater(previous)&&inWater(mode)){id=mode==='dive'?'water-submerge':'water-entry';volume=clamp(.33+Math.max(0,-state.vertical)*.014,.33,.65);}
  else if(previous==='dive'&&mode==='swim')id='water-surface';
  else if(previous==='swim'&&mode==='dive'){id='water-submerge';volume=.32;}
  else if(inWater(previous)&&!inWater(mode)){id='water-exit';volume=.28;}
  if(id){result.push({id,volume,rate:1});state.lastTransition=state.lastStroke=time;}
 }
 if(!tracked&&(!player.lanternOn||!(phase&1))&&!gap&&!teleported&&inWater(mode)&&speed>.65&&phase!==state.phase&&time-state.lastStroke>(.55-effort*.15)&&time-state.lastTransition>.45){
  result.push(strokeSample(state,mode,speed,time));
 }
 state.mode=mode;state.time=time;state.position=[...player.position];state.vertical=vertical;state.phase=phase;return result;
}
export function strokeSample(state,mode,speed,time){
 const effort=swimEffort(speed);
  const index=state.index++,under=mode==='dive',variant=under?[1,3,2][index%3]:[1,3,2,4][index%4];
  state.lastStroke=time;return {id:`swim-${under?'under':'stroke'}-${variant}`,volume:(under?.22:.32)+clamp(speed/4.5,0,1)*(under?.08:.16)+effort*(under?.12:.18),rate:[1,.97,1.025,.985][index%4]*(1+effort*.08)};
}
