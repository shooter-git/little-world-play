import {WORLD_RADIUS,WATER_LEVEL,add,sub,scale,dot,cross,length,normalize,tangentBasis,sampleSurface,offsetNormal} from '../world/world-data.mjs';
export const SPECIES={deer:{walk:1.1,flee:4.2,turn:2.6,radius:.6,stride:1.5},fox:{walk:.85,flee:3.4,turn:3.2,radius:.4,stride:.85},rabbit:{walk:.65,flee:2.6,turn:3.8,radius:.3,stride:.6},turtle:{walk:.28,flee:.55,turn:1.3,radius:.5,stride:.5},penguin:{walk:.65,flee:1.4,turn:2.4,radius:.35,stride:.6}};
// Species temperament is independent of the old randomly assigned scenery behavior.
export const TEMPERAMENT={deer:{fear:4.8,rush:8.5,release:11,notice:12},fox:{fear:3.4,rush:7,release:10,notice:11},rabbit:{fear:4.5,rush:7.5,release:10,notice:11},turtle:{space:1.8,notice:5},penguin:{space:2.1,notice:7}};
export function animalReaction(kind,distance,approachSpeed=0,mode='graze',friendly=false){
 const policy=TEMPERAMENT[kind];if(!policy)return 'graze';
 if(policy.space)return distance<policy.space?'step':distance<policy.notice?'watch':'graze';
 if(distance<2.4||!friendly&&distance<(approachSpeed>5?policy.rush:policy.fear)||mode==='flee'&&distance<policy.release)return 'flee';
 if(friendly&&distance<16)return 'follow';
 return distance<policy.notice?'watch':'graze';
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tangent=(v,n,fallback)=>{const p=sub(v,scale(n,dot(v,n)));return length(p)>1e-7?normalize(p):tangentBasis(n,fallback).forward;};
const turn=(heading,wanted,n,limit)=>{const angle=Math.atan2(dot(n,cross(heading,wanted)),clamp(dot(heading,wanted),-1,1)),a=clamp(angle,-limit,limit);return tangent(add(scale(heading,Math.cos(a)),scale(cross(n,heading),Math.sin(a))),n,heading);};
export function wildlifePosition(normal,kind,surface=sampleSurface){const h=surface(normal);return scale(normal,WORLD_RADIUS+(kind==='turtle'?Math.max(h,WATER_LEVEL-.3):h));}
const habitats=new WeakMap();
function habitatNormal(a){if(habitats.has(a))return habitats.get(a);const n=findHabitat(a);habitats.set(a,n);return n;}
function findHabitat(a){if(a.kind==='turtle'||sampleSurface(a.normal)>.1)return a.normal;for(let ring=1;ring<=15;ring++)for(let k=0;k<16;k++){const n=offsetNormal(a.normal,Math.cos(k*Math.PI/8)*ring*5,Math.sin(k*Math.PI/8)*ring*5);if(sampleSurface(n)>.2)return n;}return a.normal;}
export function createWildlife(world,time=0){return Object.fromEntries(world.animals.map(a=>{const normal=habitatNormal(a);return[a.id,{id:a.id,normal:[...normal],position:wildlifePosition(normal,a.kind),heading:tangentBasis(normal).forward,speed:0,mode:'graze',target:[...normal],until:time+.5+(a.phase%3),sequence:0,focus:''}];}));}
const spatialCaches=new WeakMap();
export function nearbyScenery(world,position){let cache=spatialCaches.get(world);if(!cache||cache.source!==world.scenery){const cells=new Map();for(const o of world.scenery||[]){const key=o.position.map(v=>Math.floor(v/16)).join(',');if(!cells.has(key))cells.set(key,[]);cells.get(key).push(o);}cache={source:world.scenery,cells,neighborhoods:new Map()};spatialCaches.set(world,cache);}const c=position.map(v=>Math.floor(v/16)),key=c.join(',');let result=cache.neighborhoods.get(key);if(!result){result=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)result.push(...(cache.cells.get([c[0]+x,c[1]+y,c[2]+z].join(','))||[]));if(cache.neighborhoods.size>=512)cache.neighborhoods.clear();cache.neighborhoods.set(key,result);}return result;}
function chooseTarget(a,state,sim){const home=habitatNormal(a);for(let attempt=0;attempt<8;attempt++){const phase=a.phase*2.399+(++state.sequence)*2.399,range=4+(state.sequence%4)*2,n=offsetNormal(home,Math.cos(phase)*range,Math.sin(phase)*range);if((a.kind==='turtle'||sampleSurface(n)>.15)&&Object.values(sim.players).every(p=>length(sub(p.normal,n))*WORLD_RADIUS>7)){state.target=n;return;}}state.target=[...state.normal];}
function escapeTarget(a,s,sim,nearest,collide){
 const away=tangent(sub(s.normal,nearest.normal),s.normal,s.heading);let best=null,bestScore=-Infinity;
 for(const angle of [0,.55,-.55,1.1,-1.1,1.6,-1.6,2.2,-2.2]){
  const direction=tangent(add(scale(away,Math.cos(angle)),scale(cross(s.normal,away),Math.sin(angle))),s.normal,s.heading),probe=normalize(add(scale(s.normal,WORLD_RADIUS),scale(direction,1.5))),ground=length(s.position)-WORLD_RADIUS,probeGround=length(wildlifePosition(probe,a.kind))-WORLD_RADIUS;
  if(a.kind!=='turtle'&&probeGround<.05||Math.abs(probeGround-ground)>1.25||collide(s.normal,probe,Math.max(ground,WATER_LEVEL-.3),SPECIES[a.kind].radius,nearbyScenery(sim.world,s.position),a.id)===s.normal)continue;
  const score=Math.min(...Object.values(sim.players).map(p=>length(sub(wildlifePosition(probe,a.kind),p.position))))-.1*Math.abs(angle);
  if(score>bestScore){bestScore=score;best=normalize(add(scale(s.normal,WORLD_RADIUS),scale(direction,14)));}
 }
 return best||normalize(add(scale(s.normal,WORLD_RADIUS),scale(away,14)));
}
export function stepWildlife(sim,dt,collide){
 for(const a of sim.world.animals){const s=sim.wildlife[a.id],cfg=SPECIES[a.kind];if(!s||!cfg)continue;const n=s.normal;let nearest=null,distance=Infinity;
  for(const p of Object.values(sim.players)){const d=length(sub(p.position,s.position));if(d<distance){distance=d;nearest=p;}}
  const previousFocus=sim.players[s.focus];if(previousFocus&&length(sub(previousFocus.position,s.position))<distance+1){nearest=previousFocus;distance=length(sub(nearest.position,s.position));}s.focus=nearest?.id||'';
  const friendly=a.behavior==='follow-food'&&(sim.inventory['Trail provisions']||0)>0;
  const reaction=nearest?animalReaction(a.kind,distance,length(nearest.velocity||[0,0,0]),s.mode,friendly):'graze';
  let wanted=s.heading,speed=0;
  if(reaction==='flee'){
   if(s.mode!=='flee'||length(sub(n,s.target))*WORLD_RADIUS<1)s.target=escapeTarget(a,s,sim,nearest,collide);
   s.mode='flee';s.until=sim.time+3;wanted=tangent(sub(s.target,n),n,s.heading);speed=cfg.flee;
  }
  else if(reaction==='step'){s.mode='walk';s.target=normalize(add(scale(n,WORLD_RADIUS),scale(tangent(sub(n,nearest.normal),n,s.heading),3)));s.until=sim.time+.8;wanted=tangent(sub(s.target,n),n,s.heading);speed=cfg.walk;}
  else if(reaction==='follow'){wanted=tangent(sub(nearest.normal,n),n,s.heading);if(distance>(s.mode==='follow'?4:6)){s.mode='follow';speed=cfg.walk;}else{s.mode='watch';s.until=sim.time+2;}}
  else if(reaction==='watch'){s.mode='watch';s.until=sim.time+1.5;wanted=tangent(sub(nearest.normal,n),n,s.heading);}
  else if(s.mode==='flee'||s.mode==='follow'){s.mode='watch';s.until=sim.time+2.5;}
  else if(s.mode==='walk'){
   const remaining=length(sub(n,s.target))*WORLD_RADIUS;
   if(remaining<.55||sim.time>s.until){s.mode='graze';s.until=sim.time+2+(s.sequence%4);}
   else{wanted=tangent(sub(s.target,n),n,s.heading);speed=cfg.walk;}
  }else if(sim.time>=s.until){chooseTarget(a,s,sim);s.mode='walk';s.until=sim.time+16;wanted=tangent(sub(s.target,n),n,s.heading);}
  // Turn in place before setting off. Translation always follows the nose.
  const heading=turn(s.heading,wanted,n,cfg.turn*dt),alignment=dot(heading,wanted);speed*=Math.pow(Math.max(0,alignment),4);
  s.speed+=clamp(speed-s.speed,-cfg.flee*4*dt,cfg.flee*2*dt);if(alignment<.35)s.speed=0;
  let next=normalize(add(scale(n,WORLD_RADIUS),scale(heading,s.speed*dt)));
  const step=length(sub(next,n))*WORLD_RADIUS;if(step<1e-8){s.heading=heading;continue;}
  const ground=length(s.position)-WORLD_RADIUS,nextGround=length(wildlifePosition(next,a.kind))-WORLD_RADIUS;
  const safe=(a.kind==='turtle'||nextGround>.05)&&(step<1e-6||Math.abs(nextGround-ground)<step*.85+.025);
  const heroBlocked=Object.values(sim.players).some(p=>{const radius=cfg.radius+.5;return length(sub(next,p.normal))*WORLD_RADIUS<radius&&length(sub(n,p.normal))*WORLD_RADIUS>=radius&&Math.abs(length(p.position)-length(s.position))<3;});
  if(!safe||heroBlocked||collide(n,next,Math.max(ground,WATER_LEVEL-.3),cfg.radius,nearbyScenery(sim.world,s.position),a.id)===n){next=n;s.speed=0;if(s.mode==='flee'&&nearest)s.target=escapeTarget(a,s,sim,nearest,collide);if(s.mode==='walk'){s.mode='graze';s.until=sim.time+.8;}}
  s.normal=next;s.position=wildlifePosition(next,a.kind);s.heading=tangent(heading,next,heading);
 }
}
export function validWildlife(states,world,time,surface=sampleSurface){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 if(!states||typeof states!=='object'||Array.isArray(states)||Object.keys(states).length!==world.animals.length)return false;
 return world.animals.every(a=>{const s=states[a.id];return s&&s.id===a.id&&vec(s.normal)&&Math.abs(length(s.normal)-1)<.001&&vec(s.position)&&length(sub(s.position,wildlifePosition(s.normal,a.kind,surface)))<.05&&vec(s.heading)&&Math.abs(length(s.heading)-1)<.001&&Math.abs(dot(s.heading,s.normal))<.001&&vec(s.target)&&Math.abs(length(s.target)-1)<.001&&Number.isFinite(s.speed)&&s.speed>=0&&s.speed<=SPECIES[a.kind].flee+.01&&['graze','walk','watch','follow','flee'].includes(s.mode)&&Number.isFinite(s.until)&&s.until>=0&&s.until<=time+30&&Number.isSafeInteger(s.sequence)&&s.sequence>=0&&s.sequence<1e9&&typeof s.focus==='string'&&s.focus.length<=128;});
}
