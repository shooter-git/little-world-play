import {rockBlocks,stoneWall} from '../world/terrain/bedrock.mjs';
import {WORLD_RADIUS,sampleSurface,normalize,add,sub,scale,dot,cross,tangentBasis,offsetNormal,positionAt,FLIGHT_CLIFF,length} from '../world/world-data.mjs';
import {COAST} from '../world/coast-data.mjs';
import {newChapterOne} from '../story/chapter-one/chapter-one.mjs';
import {sampleSunlight} from '../world/environment.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const SAILBOARD={id:'sailboard',category:'tool',name:'Foldaway sailboard',description:'Sail along the coast. Steer left and right, push forward for speed, pull back to slow, and jump over a small swell. Leave the board to swim beside it and climb back on nearby. Pack it away from your backpack, then launch it again from suitable water.',verb:'Launch / remount'};
export const hasSailboard=sim=>(sim.chapterOne?.sailStage||0)>=2;
export const newSail=()=>({active:false,parked:null,parkedHeading:null,speed:0,hop:0,lift:0,bank:0});
export const WIND_RIBBONS=[offsetNormal(FLIGHT_CLIFF,14,4),offsetNormal(FLIGHT_CLIFF,36,9),offsetNormal(FLIGHT_CLIFF,56,13)].map((normal,i)=>({normal,position:positionAt(normal,[25,23,20][i])}));
export const WIND_LANDING=offsetNormal(FLIGHT_CLIFF,70,16);
const near=(a,b,r)=>length(sub(a,b))<=r;
const validHeading=(h,n)=>Array.isArray(h)&&h.length===3&&h.every(Number.isFinite)&&Math.abs(length(h)-1)<.001&&(!n||Math.abs(dot(h,n))<.001);
export function parkedBoardHeading(s){return validHeading(s.parkedHeading,s.parked)?[...s.parkedHeading]:tangentBasis(s.parked).forward;}
export function validSail(s){return s===undefined||!!s&&typeof s==='object'&&typeof s.active==='boolean'&&Number.isFinite(s.speed)&&s.speed>=0&&s.speed<=20&&Number.isFinite(s.hop)&&s.hop>=0&&s.hop<=3&&Number.isFinite(s.lift)&&Math.abs(s.lift)<=12&&Number.isFinite(s.bank)&&Math.abs(s.bank)<=1&&(s.parked===null||Array.isArray(s.parked)&&s.parked.length===3&&s.parked.every(Number.isFinite)&&Math.abs(length(s.parked)-1)<.001)&&(s.parkedHeading==null||!!s.parked&&validHeading(s.parkedHeading,s.parked));}
export function dismountBoard(p){const s=p.sail;if(!s?.active)return;s.active=false;s.parked=[...p.normal];s.parkedHeading=tangentBasis(p.normal,p.heading).forward;s.speed=0;s.bank=0;s.hop=0;s.lift=0;p.velocity=[0,0,0];p.mode='swim';p.grounded=false;p.position=scale(p.normal,WORLD_RADIUS+.88);}
export function boardAction(sim,p){
 if(!hasSailboard(sim))return {ok:false,message:'Help Nori restore the lighthouse, then prepare the board at the sheltered bay.'};
 p.sail??=newSail();if(p.sail.active){dismountBoard(p);return {ok:true,changed:true,kind:'tool',entityId:'sailboard',message:'Swimming beside your board. Use the board again to climb back on.'};}
 if(p.mode==='glide'||length(p.position)>WORLD_RADIUS+4||p.diving)return {ok:false,message:'Come to the surface near the shore before launching your sailboard.'};
 let n=null,heading=p.heading;
 if(p.sail.parked&&!rockBlocks(p.sail.parked,0,4)&&near(p.position,scale(p.sail.parked,WORLD_RADIUS+1),8)){n=p.sail.parked;heading=parkedBoardHeading(p.sail);}
 else if(sampleSurface(p.normal)<-1.2&&!rockBlocks(p.normal,0,4))n=p.normal;
 else for(let radius=2;radius<=6&&!n;radius+=2)for(let i=0;i<12;i++){const candidate=offsetNormal(p.normal,Math.cos(i*Math.PI/6)*radius,Math.sin(i*Math.PI/6)*radius);if(sampleSurface(candidate)<-1.5&&!rockBlocks(candidate,0,4)){n=candidate;break;}}
 if(!n)return {ok:false,message:'Walk to the water’s edge or swim out a little, then launch or recall the board.'};
 p.sail={...newSail(),active:true};p.normal=[...n];p.position=scale(n,WORLD_RADIUS+1.12);p.heading=tangentBasis(n,heading).forward;p.velocity=[0,0,0];p.diving=false;p.surfacing=false;p.grounded=false;p.mode='sail';p.flight.phase='idle';p.flight.reason='water';sim._inputs.delete(p.id);
 return {ok:true,changed:true,kind:'tool',entityId:'sailboard',cue:'board-launch',message:'Left and right carve a turn. Forward builds speed; back slows down. Jump for a little wave hop.'};
}
export function packBoard(sim,p){
 if(!hasSailboard(sim))return {ok:false,kind:'tool',entityId:'sailboard',message:'You do not have a sailboard yet.'};
 const changed=!!(p.sail?.active||p.sail?.parked);
 if(p.sail?.active){dismountBoard(p);sim._inputs.delete(p.id);}
 p.sail=newSail();
 return {ok:true,changed,kind:'tool',entityId:'sailboard',message:changed?'Sailboard folded and packed away.':'Your sailboard is already packed away.'};
}
export function sailStep(sim,p,input,dt,collision){
 const s=p.sail;if(!s?.active)return false;if(!hasSailboard(sim)){dismountBoard(p);return false;}
 const n=p.normal,turn=clamp(input.moveX||0,-1,1),angle=-turn*1.18*dt*(.35+.65*Math.min(1,s.speed/5));
 const heading=normalize(add(scale(p.heading,Math.cos(angle)),scale(cross(n,p.heading),Math.sin(angle))));
 const target=(input.moveY||0)<-.1?Math.max(0,3+(input.moveY||0)*3):(input.moveY||0)>.1?10+(input.moveY||0)*5:0;
 s.speed+=clamp(target-s.speed,((input.moveY||0)<-.1?-7:-1.5)*dt,3.8*dt);s.bank+=(turn*.35-s.bank)*Math.min(1,dt*5);
 if(input.jumpPending){if(s.hop===0&&s.speed>3){s.lift=4.4;p.jumpAt=sim.time;}input.jumpPending=false;}
 if(s.lift||s.hop){s.lift-=14*dt;s.hop=Math.max(0,s.hop+s.lift*dt);if(!s.hop)s.lift=0;}
 let next=normalize(add(scale(n,WORLD_RADIUS),scale(heading,s.speed*dt)));
 if(sampleSurface(next)>-1||stoneWall(n,next,.1+s.hop,1,4,.02)||collision(sim,n,next,.2+s.hop)!==next){next=n;s.speed=Math.max(0,s.speed-12*dt);}
 p.normal=next;p.heading=tangentBasis(next,heading).forward;p.position=scale(next,WORLD_RADIUS+1.12+s.hop);p.velocity=add(scale(p.heading,s.speed),scale(next,s.lift));p.grounded=false;p.mode='sail';p.diving=false;p.scoping=false;p.flight.phase='idle';
 return true;
}
export function boardContext(sim,id){const p=sim.players[id],n=p?.sail?.parked;if(!n||p.sail.active||!near(p.position,scale(n,WORLD_RADIUS+1),8))return null;return {id:'tool:sailboard',entityId:'tool:sailboard',kind:'board',label:'Climb onto sailboard',description:'Your board is waiting beside you.',distance:length(sub(p.position,scale(n,WORLD_RADIUS+1))),secondary:null};}
export function chapterActivity(sim,p,poi){
 const c=sim.chapterOne??=newChapterOne();
 if(poi.kind==='flight-trail')return {ok:true,changed:false,kind:'activity',message:sim.quests.clover===4?'Jun: Take a running launch along the ridge. Pass the three wind ribbons in order, then land among the flowers beyond. No hurry—come back for another go whenever you like.':'Help Jun with the orchard, then come back for a flight to try.'};
 if(poi.kind==='board-work'){
  if(sim.quests.shell!==4)return {ok:false,message:'Restore the lighthouse and celebrate with Nori first.'};
  if(c.sailStage===0){c.sailStage=1;return {ok:true,changed:true,kind:'activity',message:'The fin slots into place. Now raise the mast and rig the sail.'};}
  if(c.sailStage===1){c.sailStage=2;return {ok:true,changed:true,kind:'activity',cue:'board-launch',message:"Nori: Wind on your shoulder. Wide turn first—don’t try to look clever on your first tack. Nobody hands out medals for coming back dry."};}
  return {ok:true,changed:false,kind:'activity',message:c.sailStage===3?"Nori: Iona’s beacon is beyond those little skerries. Follow the coast if you want the long run. Watch your keel over the coral, or she’ll lecture you till dusk. I’ll keep the tower lit.":'Your borrowed board is in the backpack. Place the two markers out in the sheltered cove.'};
 }
 if(poi.kind==='channel-marker'){
  if(c.sailStage<2)return {ok:false,message:'Prepare the folding sailboard at the workbench first.'};if(!p.sail?.active)return {ok:false,message:'Approach aboard the sailboard to secure this channel marker.'};
  p.sail.speed=0;const bit=poi.id.endsWith('1')?1:2;if(c.markers&bit)return {ok:true,changed:false,kind:'activity',message:'This marker is already secure.'};c.markers|=bit;const complete=c.markers===3;if(complete)c.sailStage=3;
  return {ok:true,changed:true,kind:'activity',cue:complete?'restore':'board-marker',message:complete?'Both markers are secure. The board is yours. Nori is back at the jetty.':'The first marker is secure. Carry a little speed toward the other marker; a small wave hop is yours to try.'};
 }
 if(poi.kind==='coast-watch'){const changed=!sim.observed.includes(poi.id);if(changed)sim.observed.push(poi.id);return {ok:true,changed,kind:'observation',message:poi.region==='shell'?'A sheltered beach, a curve of sand and another stretch of coast to explore. Recorded in your field journal.':'The clear water reveals fish moving between reef colonies. Iona’s landing is nearby; the reef siphon will let you linger below.'};}
 return null;
}
export function activityContext(sim,p,poi){const c=sim.chapterOne||newChapterOne();if(poi.kind==='flight-trail')return {label:'Read Jun’s flight notes',description:'An optional ribbon flight with a broad flower landing.'};if(poi.kind==='board-work')return {label:c.sailStage===0?'Fit the sailboard fin':c.sailStage===1?'Rig the sail':c.sailStage===2?'Review marker errand':'Visit the sailboard workbench',description:c.sailStage<2?'Nori’s optional coastal errand.':c.sailStage<3?`${(c.markers&1?1:0)+(c.markers&2?1:0)}/2 markers secured · borrowed board`:'Board earned · the coast is yours to explore.'};if(poi.kind==='channel-marker')return {label:c.markers&(poi.id.endsWith('1')?1:2)?'Inspect secured marker':'Secure channel marker',description:'Sail close and use the hand control.'};return {label:'Explore this coastal stop',description:poi.description};}
export function flightLesson(sim,p){const c=sim.chapterOne;if(!c||sim.quests.clover<4||c.landed)return;const next=c.ribbons===0?0:c.ribbons===1?1:c.ribbons===3?2:-1;if(next>=0&&p.mode==='glide'&&near(p.position,WIND_RIBBONS[next].position,9))c.ribbons|=1<<next;if(c.ribbons===7&&p.grounded&&near(p.position,positionAt(WIND_LANDING,1),19))c.landed=true;}
export function returnGreeting(sim,p){
 const c=sim.chapterOne;
 if(c?.sailStage===3&&sim.quests.tideglass===0)return "Nori: Not bad. Didn’t even lose a boot. Board’s yours—folds flat to the pack. Iona’s beacon is beyond those little skerries. Follow the coast if you want the long run. Watch your keel over the coral, or she’ll lecture you till dusk. I’ll keep the tower lit.";
 if(!c||c.sailStage!==3||sim.quests.tideglass<4||!sampleSunlight(sim.time,p.normal).night)return null;
 c.nightReturn=true;
 return "Nori: Back in one piece. Anything down there worth losing sleep over?";
}
