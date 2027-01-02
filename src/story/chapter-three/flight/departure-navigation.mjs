import {missionNavigation} from '../departure-missions.mjs';
import {BODIES,environment,length} from './departure-flight.mjs';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),unit=a=>scale(a,1/(length(a)||1));
// The chart uses the same marks as the pilot dial. Distances here are in
// world metres. The two painted globes on the linen are enlarged for clarity.
export function chartMarks(){
 const b=BODIES[1];
 return {turn:add(b.centre,[-350,650,0]),bay:add(b.centre,[0,b.radius+7,0])};
}
export function courseStatus(p,target='aster'){
 const b=BODIES.find(b=>b.id===target)||BODIES[1],marks=b.id==='aster'?chartMarks():null,destination=marks?(p.approach==='outer'&&length(sub(p.position,b.centre))>750?marks.turn:marks.bay):p.homeBerth||[0,BODIES[0].radius+2,0],delta=sub(destination,p.position),range=length(delta),speed=length(p.velocity),closing=range?dot(p.velocity,unit(delta)):0,t=speed>.1?Math.max(0,dot(delta,p.velocity)/(speed*speed)):0,miss=length(sub(delta,scale(p.velocity,t))),brakeDistance=speed*speed/70;
 const e=environment(p.position),inside=e.body.id!==b.id&&e.clearance<e.body.atmosphere+25;
 // The expanded horizon can hide the return berth or the outer turn.
 // Keep distances and braking relative to the real destination.
 const home=BODIES[0],radial=sub(p.position,home.centre),aim=unit(delta);
 const along=-dot(radial,aim);
 const skirt=!inside&&range>60&&along>0&&along<range&&length(add(radial,scale(aim,along)))<home.radius;
 let direction=inside?e.up:aim;
 if(skirt){
  const up=unit(radial),across=sub(aim,scale(up,dot(aim,up)));
  // A course exactly through the centre has no preferred meridian.
  const axis=Math.abs(up[1])<.9?[0,1,0]:[1,0,0];
  const tangent=length(across)>.0001?unit(across):unit(sub(axis,scale(up,dot(axis,up))));
  const climb=Math.max(0,Math.min(.6,(home.radius+home.atmosphere+25-length(radial))/150));
  direction=unit(add(tangent,scale(up,climb)));
 }
 return {skirt,target:b.name,turning:!!marks&&destination===marks.turn,destination,direction,range,closing,speed,closest:miss,closestIn:t,brakeDistance,maneuver:skirt?'Follow Aven’s curve until the bearing clears the horizon.':inside?'Climb above the atmosphere before turning towards your destination.':closing<-.5?'You are moving away. Turn towards the bearing and add a short drive burn.':range<brakeDistance+100?'Brake now. Watch relative speed fall before the approach.':miss>80?'A short correction can bring the closest approach nearer the shore.':'Coast and watch the approach. Brake before reaching the shore.'};
}

function pointStatus(p,q){const delta=sub(q.destination,p.position),range=length(delta),speed=length(p.velocity),t=speed>.1?Math.max(0,dot(delta,p.velocity)/(speed*speed)):0;return {...q,range,speed,closing:range?dot(p.velocity,unit(delta)):0,closest:length(sub(delta,scale(p.velocity,t))),closestIn:t,brakeDistance:speed*speed/70,scope:'local'};}
export function departureHud(d,id){
 const p=d.flight.players[id],c=d.crew[id],e=environment(p.position),nav=courseStatus(p,c?.destination||'aster');
 if(p.mode==='excursion'){
  const delta=sub(p.parkedPosition,p.position),range=length(delta);
  return pointStatus(p,{...nav,target:'Wayfarer',destination:p.parkedPosition,direction:unit(delta),range,title:'Trailjet · sealed excursion',maneuver:range<3.5?'Beside the cabin · open instruments to board.':`Return cabin ${Math.round(range)} m · Air ${Math.round(p.air)}% · Pack ${Math.round(p.pack)}%`});
 }
 if(!d.flags.includes('course')){const mission=missionNavigation(c,p,e);if(mission)return pointStatus(p,{...nav,...mission,title:`Wayfarer · flight test ${c.flightTest}`});
  if([3,4].includes(c?.flightTest)&&c.stationRecords?.length===2){const home=courseStatus(p,'little-world');return {...home,title:'Both views recorded',maneuver:'Return to a safe landing, or use sealed recovery. The comparison will be kept.'};}
  const goals={1:'Keep the craft secured. Hold thrust to prove the drive.',2:'Climb above 12 m, then coast quietly and land.',3:'Climb above 45 m, make a turning coastal pass, coast and land.',4:'Climb above 80 m, make a controlled turn and return.',5:'Climb above 120 m. Coast; compare reference and changed signals.',6:'Climb beyond 180 m. Coast, restart, release the stage and recover.'};
  return {...nav,title:`Wayfarer · flight test ${c?.flightTest||1}`,maneuver:p.mode==='pod'?'Sealed recovery · open instruments to return to your berth.':goals[c?.flightTest||1],target:'Clearance',range:Math.max(0,e.clearance)};
 }
 return {...nav,title:'Wayfarer · flight controls'};
}
// Small attitude/bearing instrument replaces the Aven map during flight.
export function paintDepartureCompass(canvas,p,nav){
 const ctx=canvas?.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height,r=Math.min(w,h)*.34,x=w/2,y=h/2;
 ctx.clearRect(0,0,w,h);ctx.strokeStyle='#b9c9b3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
 const up=environment(p.position).up,heading=unit(sub(p.heading,scale(up,dot(p.heading,up)))),east=unit([up[1]*heading[2]-up[2]*heading[1],up[2]*heading[0]-up[0]*heading[2],up[0]*heading[1]-up[1]*heading[0]]),dir=nav.direction,angle=Math.atan2(dot(dir,east),dot(dir,heading));
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle='#e0c780';ctx.beginPath();ctx.moveTo(0,-r*.8);ctx.lineTo(-r*.22,r*.12);ctx.lineTo(0,0);ctx.lineTo(r*.22,r*.12);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle='#dbe5d5';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();
 canvas.setAttribute('aria-label',`${nav.title}. ${nav.maneuver}`);
}
