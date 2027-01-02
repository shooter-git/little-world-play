import {stageStep,atHollow,departureSites,inTrial,mantleTrial,BREATH,CALL_IN,HELLO,RIDGE} from '../story/chapter-three/departure.mjs';
export function shoreAction(d,p){
 const o=d.observations;
 if(!o||!atHollow(p))return null;
 if(!o.bail)return 'inspect-shore';
 if(o.ridgeLit||o.signalAge!=null)return null;
 return o.firstFlash?'shutter:second':'shutter:first';
}
export const shutterLabel=k=>k==='inspect-shore'?'Set down the Tide Lantern':k==='shutter:first'?'Flash the shutter':'Flash once more';
export function shoreStep(d,p){
 const o=d.observations||{};
 if(d.flags.includes('complete'))return '';
 if(o.signalAge!=null&&!o.ridgeLit)return 'Watch the ridge for three heartbeats';
 if(o.bail&&!o.ridgeLit)return atHollow(p)?shutterLabel(shoreAction(d,p)):'Return to the lamp seat';
 if(!o.bail&&atHollow(p))return 'Set down the Tide Lantern';
 if(!p.records?.includes('aster-walk-tested'))return 'Walk a few paces';
 if(!p.records.includes('aster-jump-tested'))return 'Try a small jump';
 if(!p.records.includes('aster-marker-placed'))return 'Plant the return marker in instruments';
 if(!p.records.includes('aster-personal-thrust-tested'))return 'Unfold Trailjet and hold thrust';
 if(!p.records.includes('aster-brake-tested'))return 'Brake while crossing the cleft';
 if(!o.bail)return 'Look for the lamp seat by the arch';
 return '';
}
import {environment,excursionStatus,surfaceFrame} from '../story/chapter-three/flight/departure-flight.mjs';
import {departureHud,courseStatus} from '../story/chapter-three/flight/departure-navigation.mjs';
import {nextFlightStation} from '../story/chapter-three/departure-missions.mjs';
import {WORLD_RADIUS,tangentBasis,add,dot,cross,normalize,sub,scale,length} from '../world/world-data.mjs';

// The flight wire format uses positive port yaw. Convert once at the pilot's
// controls, before local prediction and transmission. Trailjet uses walking axes.
export function pilotAxes(value,ship){
 if(value.moveX&&(ship?.mode==='armed'||ship?.mode==='flight'))value.moveX=-value.moveX;
 return value;
}
const awards=['','ground-fire','hop','coast','ridge','upper','rehearsal'];
const heights=[0,0,12,45,80,120,180];
function testStep(c,p,e,nav,test){
 const peak=Math.max(c.peak||0,e.clearance);
 if(test===1)return 'Hold thrust for 3 seconds';
 if(test===2){
  if(peak<=12)return 'Climb above 12 m';
  if(!c.lowTrace)return e.altitude>=110?'Descend below 110 m altitude':e.clearance<=8?'Climb above 8 m':'Coast without braking to listen';
 }else if(test===3||test===4){
  const q=nextFlightStation(c);
  if(q){
   const gap=length(sub(e.up,q.normal))*WORLD_RADIUS;
   if(gap>24)return nav.target+' · Aim for '+q.height+' m clearance';
   if(e.clearance<q.height-18)return 'Climb to '+(q.height-18)+' m clearance';
   if(nav.speed>32)return 'Brake to 32 m/s or less';
   if(test===4)return c.windowAway?'Brake, then coast to look again':'Coast without braking to sight Aster';
   return 'Coast without braking to record';
  }
  if(peak<=heights[test])return 'Climb above '+heights[test]+' m';
  if(!(c.courseTurn>(test===3?.45:.6)))return 'Turn over '+(test===3?26:35)+'° from launch';
  if(test===3&&!(c.coastTime>1))return 'Coast for over a second';
  if(test===3&&!(c.coastDistance>80))return 'Fly beyond 80 m of travel';
 }else if(test===5){
  if(peak<=120)return 'Climb above 120 m';
  if(c.reference&&!c.changed&&c.callSeconds!=null){
   const t=c.callSeconds;
   if(t<CALL_IN[0])return 'Harbour call · Watch the tape';
   if(t<CALL_IN[4])return 'Listening  ·  '+'◆ '.repeat(CALL_IN.filter(x=>x<=t).length);
   return t<HELLO[0]?'Five beats  ·  Listen…':t<HELLO[1]?'Short':'Short, short';
  }
  if(c.callSeconds==null||!c.changed){
   if(e.altitude<110)return 'Climb to 110 m altitude';
   if(!(c.quiet>=1))return 'Coast without braking for a second';
   return 'Press the star to send the harbour reference';
  }
 }else if(test===6)return stageStep(c,p,e);
 return '';
}
function trialBearing(nav,p,world){
 const site=departureSites(world)[0],axis=tangentBasis(site.normal);
 const crossbar=add(site.position,add(scale(axis.right,4),scale(axis.forward,6)));
 const delta=sub(crossbar,p.position),across=dot(delta,axis.forward);
 const destination=add(crossbar,scale(axis.forward,across>=0?1.4:-1.4));
 const line=sub(destination,p.position);
 return {...nav,title:'Rook’s wooden hatch',target:'Frame',range:length(delta),direction:normalize(line),destination,
  maneuver:!p.packFolded?'Fold the jets to fit':Math.abs(dot(delta,axis.right))>.3?'Line up between the arrows':'Walk straight through'};
}
export function pilotGuidance(d,id,world){
 const nav=departureHud(d,id),p=d.flight.players[id],c=d.crew[id],e=environment(p.position);
 const hold=maneuver=>({...nav,hold:true,maneuver});
 if(p.mode==='excursion'){
  if(inTrial(d,p)&&p.pack>0){
   const guide=(title,maneuver)=>({...hold(maneuver),title});
   if(mantleTrial(d,p))return guide('Breathing Mantle',!c.sealed?'Shut the outside line':c.airTest<2*BREATH?'Hold the seal for two breaths':'Open the outside line');
   if(c.againstWood)return guide('Timber frame',p.packFolded?'Centre between the arrows':'Step back and fold the jets');
   if(!p.records.includes('trailjet-landing')){
    const step=c.packBraked?'Keep braking to a soft landing':c.packTest>=.08?(c.assist?'Release thrust · assisted brake':'Release thrust · hold brake'):
     !p.records.includes('aven-walk-tested')?'Take a running start':p.packFolded?'Unfold the Trailjet':excursionStatus(p).grounded?'Run and hold jump for lift':'Pulse thrust before landing';
    return guide('Trailjet · short hop',step);
   }
   if(world)return trialBearing(nav,p,world);
  }
  if(p.world==='aster'&&d.flags.includes('arrival')){
   const action=shoreAction(d,p),age=d.observations?.signalAge;
   if(action)return hold(shutterLabel(action));
   if(age!=null)return hold(age<RIDGE[0]?'Wait  ·  '+'♥ '.repeat(Math.floor(age)+1):age<RIDGE[1]?'A light on the ridge':'Short, short');
   const step=shoreStep(d,p);
   if(step&&p.air>30)return {...nav,maneuver:step};
  }
  if(p.world==='little-world'&&p.records.includes('personal-trial')&&!d.flags.includes('upper'))nav.title='Trial complete · Wayfarer';
  if(excursionStatus(p).canBoard)return hold('Open instruments to board');
  if(nav.range<3.5)return hold('Slow below 4 m/s to board');
  const maneuver=p.air<=30?'Low air · Return to cabin':p.packFolded?'Pack folded · Unfold for thrust':p.pack<=0?'Pack empty · Return on foot':'Cabin bearing · '+Math.ceil(nav.range)+' m';
  return {...nav,maneuver};
 }
 if(p.mode==='pod')return hold('Sealed recovery · Automatic descent');
 if(p.mode==='landed'){
  if(p.world==='little-world'&&d.flags.includes('rehearsal')&&!d.flags.includes('course'))return hold('Leave the cabin · Plot a course at the yard');
  if(p.world==='little-world'&&d.flags.includes('ridge')&&!d.flags.includes('pack-proof'))return hold(d.flags.includes('air-proof')?'Step out for the personal trial':'Leave the cabin · test the air bench');
  if(!d.flags.includes('ground-fire'))return hold('Hold thrust for 3 seconds');
  return {...hold('Open instruments for next steps'),title:p.world==='aster'?'Wayfarer · Aster':'Wayfarer · At rest'};
 }
 if(p.mode==='flight'&&(p.reserve<=0||p.heat>=85)){
  return hold(p.reserve<=0?'Drive empty · Open instruments for recovery':'Drive hot · Release thrust to cool');
 }
 if(!d.flags.includes('course')){
  const test=c.flightTest||1;
  if(d.flags.includes(awards[test]))return hold('Test recorded · Open instruments');
  const step=testStep(c,p,e,nav,test);
  if(step){
   if(nav.scope!=='local')return hold(step);
   return {...nav,maneuver:step};
  }
  if(test===6)return {...hold(nav.speed>=30?'Brake below 30 m/s before landing':'Land gently or use sealed recovery'),title:'Orbital bearing fixed',target:'Clearance',range:e.clearance};
  return {...courseStatus(p,'little-world'),hold:true,title:'Flight test '+test+' · Trace ready',maneuver:nav.speed>=30?'Brake below 30 m/s before landing':'Land gently or use sealed recovery'};
 }
 if(e.body.id!==(c.destination||'aster')&&e.clearance<e.body.atmosphere+25)return hold('Climb clear of the atmosphere');
 const outbound=c.destination!=='little-world',wide=outbound&&nav.turning;
 const margin=outbound&&!wide&&p.approach==='direct'?170:100;
 const maneuver=nav.skirt?nav.maneuver:nav.range<nav.brakeDistance+margin&&nav.speed>=25?(wide?'Brake for the turn':'Brake for approach'):nav.range<100?'Approach below 30 m/s':nav.closing<.1?'Face the bearing · Tap thrust':nav.closest>80?'Correct course with short burns':'On course · Coast';
 return {...nav,title:wide?'Outer course · Turn':outbound?(p.approach==='outer'?'Outer course · Cove':'Direct line · Cove'):'Return to Aven',maneuver};
}

function tangent(v,up){return sub(v,scale(up,dot(v,up)));}
export function dialReading(p,nav,camera){
 const up=environment(p.position).up,nose=tangent(p.heading,up);
 let forward=p.mode==='excursion'||length(nose)<.001?tangent(camera||p.heading,up):nose;
 forward=length(forward)>.001?normalize(forward):surfaceFrame(p.position).forward;
 const right=cross(forward,up);
 const bearing=v=>length(tangent(v,up))<.001?null:Math.atan2(dot(v,right),dot(v,forward));
 const angle=nav.hold?null:bearing(nav.direction);
 const pitch=v=>Math.atan2(dot(v,up),length(tangent(v,up)));
 const tilt=p.mode==='flight'&&!nav.hold?Math.round((pitch(nav.direction)-pitch(p.heading))*180/Math.PI):0;
 return {angle,tilt,drift:angle!=null&&nav.speed>2&&p.mode==='flight'?bearing(p.velocity):null};
}
let face;
export function paintDepartureCompass(canvas,p,nav,camera){
 const ctx=canvas.getContext('2d'),{angle,drift,tilt}=dialReading(p,nav,camera);
 if(!face&&typeof Image!=='undefined'){
  face=new Image();face.src=new URL('../../assets/folio/course.webp',import.meta.url).href;
 }
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(canvas.width/192,canvas.height/192);
 function circle(r,color){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 function facet(color,...pts){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 if(face?.naturalWidth)ctx.drawImage(face,-96,-96,192,192);
 else {circle(91,'#edbd67');circle(84,'#112d3c');}
 if(drift!=null){
  ctx.save();ctx.rotate(drift);facet('#76effa',-9,-59,0,-71,9,-59,0,-47);ctx.restore();
 }
 if(angle!=null){
  ctx.save();ctx.rotate(angle);
  facet('#101f29',0,-65,24,12,0,3,-24,12);
  facet('#fff2ba',0,-58,0,0,-19,6);
  facet('#ef9945',0,-58,19,6,0,0);
  facet('#ff6134',0,-58,-8,-31,8,-31);ctx.restore();
 }else{circle(31,'#efc278');circle(25,'#112d3c');}
 circle(14,'#102330');circle(10,'#ffe6a3');circle(6,'#57dad9');ctx.restore();
 const hint=Math.abs(tilt)>=5?(tilt>0?'Raise':'Lower')+' nose '+Math.abs(tilt)+'°':'';
 const turn=angle==null?'':Math.abs(angle)<.09?'Ahead':Math.round(Math.abs(angle)*180/Math.PI)+'° '+(angle<0?'left':'right');
 const label=[nav.title,nav.maneuver,turn,hint].filter(Boolean).join('. ');
 if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
 return {hint,label};
}
