import {WORLD_RADIUS,add,sub,scale,dot,cross,length,normalize,sampleSurface,tangentBasis} from '../world/world-data.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const MARINE_BEHAVIOR={fish:{cruise:.85,escape:2.8,turn:2.6,close:1.7,rush:5,release:7},ray:{cruise:.6,escape:1.7,turn:1.35,close:2.5,rush:4,release:6}};
export function createMarineMotion(point){return {position:[...point.position],heading:[...point.heading],mode:'cruise',speed:0,target:[...point.position],time:null};}
function turnToward(from,to,limit){const angle=Math.acos(clamp(dot(from,to),-1,1));if(angle<1e-7)return [...to];let axis=cross(from,to);if(length(axis)<1e-7)axis=tangentBasis(from).right;else axis=normalize(axis);const a=Math.min(angle,limit);return normalize(add(scale(from,Math.cos(a)),scale(cross(axis,from),Math.sin(a))));}
export function stepMarineMotion(state,home,time,players=[],kind='fish',visitor=null){
 const cfg=MARINE_BEHAVIOR[kind];if(!cfg)return home;
 const elapsed=state.time===null?0:time-state.time;state.time=time;
 // A hidden reef or a resumed tab must not fast-forward through creatures/terrain.
 const dt=clamp(elapsed,0,.1);if(!dt)return {...home,position:[...state.position],heading:[...state.heading]};
 let nearest=null,distance=Infinity;for(const p of players){const d=length(sub(p.position,state.position));if(d<distance){distance=d;nearest=p;}}
 const rushing=nearest&&length(nearest.velocity||[0,0,0])>2.5;
 // A slow diver can win back the nearest fish after a startle. A second
 // swimmer or a sudden kick still sends it into its normal escape turn.
 const curious=visitor&&nearest===visitor&&distance>1.32&&distance<7;
 const alarm=!curious&&nearest&&(distance<cfg.close||rushing&&distance<cfg.rush||state.mode==='flee'&&distance<cfg.release);
 if((state.avoidUntil||0)>time){state.mode='avoid';}
 else if(alarm&&state.mode!=='flee'){
  let away=sub(state.position,nearest.position);if(length(away)<.1)away=state.heading;away=normalize(away);
  // Commit to an escape point, rather than continuously orbiting the swimmer.
  state.target=add(state.position,scale(away,cfg.release+2));state.mode='flee';
 }else if(!alarm)state.mode='cruise';
 if(alarm&&length(sub(state.target,state.position))<1)state.target=add(state.position,scale(normalize(sub(state.position,nearest.position)),cfg.release));
 const target=state.mode!=='cruise'?state.target:curious?state.pass:home.position,delta=sub(target,state.position),wanted=length(delta)>.01?normalize(delta):state.heading;
 const heading=turnToward(state.heading,wanted,cfg.turn*dt),alignment=Math.max(0,dot(heading,wanted)),speed=(state.mode!=='cruise'?cfg.escape:Math.min(cfg.cruise,length(delta)*1.5))*alignment**3;
 state.speed+=clamp(speed-state.speed,-4*dt,2.5*dt);if(alignment<.35)state.speed=0;
 let next=add(state.position,scale(heading,state.speed*dt)),n=normalize(next),floor=WORLD_RADIUS+sampleSurface(n)+.45,ceiling=WORLD_RADIUS-.45;
 const safeRadius=clamp(length(next),floor,ceiling),corrected=scale(n,safeRadius),travel=length(sub(corrected,state.position));
 const crowded=players.some(p=>length(sub(corrected,p.position))<.85&&length(sub(corrected,p.position))<length(sub(state.position,p.position)));
 state.heading=heading;
 if(floor>ceiling||travel>cfg.escape*dt+.025||crowded){
  state.speed=0;const up=normalize(state.position),side=tangentBasis(up,state.heading).right;let selected=side,best=-Infinity;
  for(const candidate of [side,scale(side,-1),scale(state.heading,-1)]){const probe=add(state.position,scale(candidate,1.5)),pn=normalize(probe);if(WORLD_RADIUS+sampleSurface(pn)+.45>length(probe)||length(probe)>ceiling)continue;const score=players.length?Math.min(...players.map(p=>length(sub(probe,p.position)))):dot(candidate,home.heading);if(score>best){best=score;selected=candidate;}}
  state.target=add(state.position,scale(selected,cfg.release));state.mode='avoid';state.avoidUntil=time+1.5;
 }
 else{
  const motion=sub(corrected,state.position);if(length(motion)>1e-6)state.heading=normalize(motion);else state.heading=heading;
  state.position=corrected;
 }
 return {normal:normalize(state.position),position:[...state.position],heading:[...state.heading],tail:Math.sin(time*(state.mode==='flee'?12:7.5))*(state.mode==='flee'?.48:.34),mode:state.mode,speed:state.speed};
}
