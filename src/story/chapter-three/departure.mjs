import {flightStations,observeFlightStation,missionNavigation} from './departure-missions.mjs';
import {moveCargo,cargoExit} from './workshop/departure-cargo.mjs';
import {newWorkshop,workshopStep,checkRib,validWorkshop} from './workshop/departure-workshop.mjs';
import {ASTER_FIELDWORK,asterFieldTarget} from './aster/departure-fieldwork.mjs';
import {departureGround} from './aster/departure-ground.mjs';
import {shoreLocal} from './flight/departure-obstacles.mjs';
import {courseStatus} from './flight/departure-navigation.mjs';
import {DEPARTURE_COLLIDERS} from './aster/departure-colliders.mjs';
import {DEPARTURE_SITES} from './aster/departure-layout.mjs';
import {DEPARTURE_STORY,DAWNWELL,FAREWELL,FIRST_YARD,WRIST_TEST} from './departure-story.mjs';
import {newFlightSession,join,step,command,restore,environment,length,gravityAt,EXPLORER_CLEARANCE,excursionStatus} from './flight/departure-flight.mjs';
import {BIOMES,offsetNormal,positionAt,tangentBasis,normalize,add,scale,sub,dot,cross,WORLD_RADIUS} from '../../world/world-data.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export const DEPARTURE_FLAGS=['yard','frame','ground-fire','hop','condenser','cooler','air-bench','coast','power','guidance','pack-rig','ridge','air-proof','pack-proof','upper','rehearsal','course','arrival','shore','complete'];
// Old expeditions adjusted both pods with one grip. Keep the existing position
// until the first adjustment, then detach the controls for good.
export function starboard(b){return b.otherJet??(2-Math.abs(2-b.jet))}
export function aligned(b){return b.jet===2&&starboard(b)===2}
export function newDeparture(){return {version:1,workshop:newWorkshop(),flags:[],records:[],pad:'slip',arrangement:'balanced',route:'shelter',begun:false,bench:{drain:0,foot:0,line:0,brace:0,mount:0,trim:0,intake:0,return:0,seal:0,collector:0,reserve:0,yaw:0,damping:0,jet:0,otherJet:1,latch:0,intakeClosed:0,bypass:0},machine:{coolant:0,load:0,sway:0,temperature:18,pressure:0,float:0,cargo:0,proof:0,cargoX:0,cargoZ:7},flight:newFlightSession(),crew:{},observations:{},marker:null};}
// Authored sites are static for the lifetime of a world. Keep terrain sampling
// and allocation out of every player/wildlife collision query.
const siteCache=new WeakMap();
export function departureSites(world){let sites=siteCache.get(world);if(!sites){sites=DEPARTURE_SITES.map(s=>({...s,kind:'departure',position:positionAt(s.normal),scale:1}));siteCache.set(world,sites);}return sites;}
export function departureCrew(sim,id){return sim.departure?.crew?.[id]||null;}
export function departureActive(sim,id){return !!departureCrew(sim,id)?.active;}
export function departureCraft(sim,id){return sim.departure?.flight.players?.[id]||null;}
const has=(d,k)=>d.flags.includes(k);
function earn(d,k){if(!has(d,k))d.flags.push(k);}
function evidence(d,index){if(!d.records.includes(index))d.records.push(index);}
export function departureAct(d){if(!has(d,'yard'))return 0;if(!has(d,'hop'))return 1;if(!has(d,'coast'))return 2;if(!has(d,'ridge'))return 3;if(!has(d,'upper'))return 4;if(!has(d,'course'))return 5;return 6;}
export function departureLead(sim){const d=sim.departure||newDeparture(),act=departureAct(d);return {act,...DEPARTURE_STORY[act],complete:has(d,'complete'),target:act===2&&!has(d,'condenser')?'departure-tidal':act===3&&!has(d,'guidance')?'departure-ridge':'departure-yard'};}
function near(sim,id,site){if(sim.departure?.crew[id]?.active)return false;const p=sim.players[id],q=departureSites(sim.world).find(s=>s.id===site);return p&&q&&length(sub(p.position,q.position))<18;}
function crew(sim,id){if(!safeId(id))return null;const d=sim.departure;if(!d.crew[id]&&Object.keys(d.crew).length>=4)return null;return d.crew[id]??=( {active:false,viewReady:false,assist:false,flightTest:0,quiet:0,reference:0,changed:0,coastDistance:0,lastPosition:null,peak:0,excursionStart:null,airTest:0,packTest:0,message:''});}
function result(message,ok=true,cue='departure-fit'){return {ok,kind:'departure',message,changed:ok,cue:ok?cue:null};}
export const BEARING_HOLD=1.6;
export function stageReady(c,f,e=environment(f.position)){
 return f.mode==='flight'&&f.stage==='attached'&&e.body.id==='little-world'&&e.altitude>180&&c.peak>180&&c.coastTime>2&&c.restart===true;
}
export function stageStep(c,f,e=environment(f.position)){
 if(c.flightTest!==6)return '';
 if(c.bearingTime===BEARING_HOLD)return '';
 if(e.body.id!=='little-world'||e.altitude<=180||!(c.peak>180))return 'Climb above 180 m over Aven';
 if(!(c.coastTime>2))return 'Coast for over 2 seconds';
 if(!c.restart)return 'Tap thrust to restart';
 if(f.stage==='attached')return 'Pull the red stage handle down';
 return 'Hold steady · Let the cup settle';
}
// The first fittings belong to the shared frame. Letters travel with each
// pilot. Old ships that have left the hoist already carry their instruments.
const fittings=['cell','cup','atlas','chart','cone'],letters=['cedar','note'];
export function cabinItems(d,id){
 const built=d.workshop.hoisted||d.flags.includes('frame');
 const launched=d.flight.players[id]?.records?.includes('aster-excursion-returned');
 const fitted=built?31:d.observations.rack||0;
 const kept=launched?3:d.crew[id]?.keepsakes||0;
 return {fitted,kept};
}
// A sighting holds only this pilot's vehicle. No timed choices in the eyepiece.
const passes=[['mount','turn','scope','lee'],['shade','shore','scale','read']];
function validWindow(d,c,f){
 if(!c.active||c.flightTest!==4||f?.mode!=='flight'||f.world!=='little-world'||!has(d,'guidance')||!has(d,'pack-rig'))return false;
 const records=c.stationRecords??[],pass=passes[records.length];
 if(!pass?.includes(c.windowStep)||(records.length&&records[0]!=='lee-view')||c.windowAway)return false;
 const q=flightStations(4)[records.length],e=environment(f.position);
 return e.clearance>=q.height-18&&e.clearance<=140&&length(sub(e.up,q.normal))*WORLD_RADIUS<=24&&length(f.velocity)<=32;
}
function optics(d,c,f,arg){
 const [trip,step,...args]=String(arg).split(',');
 const reject=()=>({...result('Check the sight and try again.',false,null),silent:true});
 if(!validWindow(d,c,f)||trip!==String(f.trip)||step!==c.windowStep)return reject();
 if(args.length===1&&args[0]==='back'){
  delete c.windowStep;c.windowAway=true;c.quiet=0;
  c.message='Brake briefly, then coast to look again.';
 }else{
  if(args.length!==(step==='shore'?2:1)||args.some(v=>!/^\d{1,3}(?:\.\d{1,2})?$/.test(v)))return reject();
  const [x,y]=args.map(Number);
  const good=step==='turn'?x>=82&&x<=98:step==='shore'?Math.hypot(x-31,y-54)<=12:
   step==='scale'?Math.abs(x-100)<=4:step==='read'||step==='lee'?x===1:x>=95&&x<=100;
  if(!good)return reject();
  const n=c.stationRecords?.length??0,pass=passes[n],next=pass[pass.indexOf(step)+1];
  if(next)c.windowStep=next;
  else{
   (c.stationRecords??=[]).push(flightStations(4)[n].id);delete c.windowStep;c.quiet=0;
   c.message=n?'Both views recorded. Bring Wayfarer home.':'Glare across the water. Compare the windward view.';
  }
 }
 return {...result(c.message,true,null),silent:true};
}
export function departureAction(sim,id,target){
 const d=sim.departure;if(!d||!sim.observatory?.reported)return result('Finish the Signal Crown investigation before starting this journey.',false);
 if(!sim.players[id])return result('Join the expedition before operating equipment.',false);
 const c=crew(sim,id);if(!c)return result('Explorer identity is unavailable.',false);
 const [prefix,action,arg]=String(target).split(':');if(prefix!=='departure')return null;
 const f=departureCraft(sim,id),atYard=near(sim,id,'departure-yard'),atTide=near(sim,id,'departure-tidal'),atRidge=near(sim,id,'departure-ridge');
 if(action==='optics')return optics(d,c,f,arg);
 if(action==='fit-drive'){
  if(c.active||!atRidge||!has(d,'guidance')||has(d,'pack-rig')||d.observations.drive!=='loose')return result('The harness is not waiting for a drive.',false);
  if(Object.values(d.crew).some(q=>q.working))return result('Wait for the stand to stop.',false);
  // Wing upgrades belong to the expedition. Never consume a travel unlock.
  d.observations.drive=sim.wingTier>=2?'sunspindle':'spare';
  d.machine.proof=0;
  return result('The crystal clicks into the harness.');
 }
 if(action==='seat'){
  const box=d.observations;
  const fit=fittings.indexOf(arg),token=letters.indexOf(arg);
  if(fit>=0&&atYard&&has(d,'yard')&&box.drawing&&d.workshop.formed&&!d.workshop.hoisted&&!has(d,'frame')&&
     !Object.values(d.crew).some(p=>p.working==='load')){
   if((box.rack||0)&(1<<fit))return result('Already seated.',false);
   box.rack=(box.rack||0)|(1<<fit);
   return result('Seated on the dash.',true,null);
  }
  if(token>=0&&has(d,'course')&&c.active&&f?.mode==='landed'&&f.world==='little-world'){
   if((c.keepsakes||0)&(1<<token))return result('Already tucked away.',false);
   c.keepsakes=(c.keepsakes||0)|(1<<token);
   return result(token?'The card is secure.':'The sprig rests beside the pinecone.',true,null);
  }
  return result('Return to the cabin when it’s safe.',false);
 }
 if(action==='view'&&['ready','hold'].includes(arg)){c.viewReady=arg==='ready';return {...result(c.viewReady?'Controls ready.':'Holding safely while the view loads.',true,null),silent:true};}
 if(action==='begin'){d.begun=true;return {...result('The old service yard below Ember Heights is a place to begin.'),milestone:'rowans-trail'};}
 if(action==='assist'){c.assist=!c.assist;return result(c.assist?'Flight stabilisation enabled. You still choose thrust, direction and when to land.':'Direct flight controls enabled.');}
 if(action==='pad'&&atYard&&!has(d,'frame')&&['slip','terrace'].includes(arg)){d.pad=arg;d.machine.proof=0;return result(arg==='slip'?'Sheltered slip selected. Drain the channel and support the low side.':'Open terrace selected. Brace the exposed side before the lift.');}
 if(action==='arrangement'&&atYard&&!c.active&&['balanced','supplies'].includes(arg)){d.arrangement=arg;return result(arg==='balanced'?'Cabin load centred for gentle handling.':'Storage moved aft: more room, a heavier steering response.');}
 if(action==='route'&&atTide&&['shelter','current'].includes(arg)){d.route=arg;return result(arg==='shelter'?'Use the broad sheltered passage. Keep the load clear of the bottom.':'Use the open service rail. Trim the bladder to counter the current.');}
 if(action==='set'){
  const [key,raw]=String(arg).split('='),value=Number(raw);if((key!=='otherJet'&&key!=='bypass'&&!Object.hasOwn(d.bench,key))||!Number.isInteger(value)||value<0||value>4)return result('Unknown adjustment.',false);
  const tidal=['intake','return','seal'].includes(key),ridge=['collector','reserve','yaw','damping','jet','otherJet','latch'].includes(key);
  if(!(atYard||tidal&&atTide||ridge&&atRidge)||c.active)return result('Make this adjustment beside its workbench.',false);
  const cooling=has(d,'cooler')&&!has(d,'air-bench');
  if(key==='bypass'&&(!cooling||!atYard||value>1))return result('The bypass belongs to the cooling loop.',false);
  if(cooling&&tidal&&!atYard)return result('The condenser is in the service berth.',false);
  if(cooling&&key==='seal'){
   if(value!==2||d.bench.seal>=2)return result('The union only needs one quarter turn.',false);
   if(!d.observations.seep)return result('Put the loop under pressure to find the leak.',false);
   // The wrench closes the union. Let the impeller coast down before the repeat test.
   for(const person of Object.values(d.crew))if(person.working==='cool')person.working=null;
   d.machine.coolant=0;
  }
  if(key==='jet'||key==='otherJet'||key==='latch'){
   if(!has(d,'guidance')||has(d,'pack-rig')||d.observations.drive==='loose')return result('The harness is not on the stand.',false);
   if(Object.keys(d.crew).some(k=>k!==id&&d.crew[k].working))return result('A companion is operating the stand.',false);
   if(key!=='latch'&&value>2)return result('That stop is beyond the end of the slide.',false);
   if(key==='latch'&&value>=3&&!aligned(d.bench))return result('The catch springs back. Both slides must meet the brass stops.',false);
   if(d.bench.otherJet===undefined){
    const previous=starboard(d.bench);
    d.bench.jet=d.bench.otherJet=previous;
   }
   if(key!=='latch'&&value!==2)d.bench.latch=0;
  }
  d.bench[key]=value;d.machine.proof=0;return result('Adjustment set. Run the load and watch what changes.');
 }
 if(action==='recorder'&&atYard&&has(d,'yard')){if(arg==='crown'){d.observations.crownMounted=true;return result('The Crown record is seated beside the worn trial strip. Tilt the drafting lamp to compare their marks.');}if(arg==='lamp'&&d.observations.crownMounted){d.observations.drawing=true;evidence(d,0);return result('20 Rainmoot. The last stroke matches the Crown. Someone ran this hoist after Rowan vanished. A Builder hull plan lies under the flap.');}}
 if(action==='work'){
  if(arg==='steer'&&has(d,'guidance'))return result('Both winds are recorded.',false);
  if(arg==='air'&&(!atYard||!has(d,'air-bench')))return result('Test the cooling loop first.',false);
  if(arg==='cool'&&(!atYard||!has(d,'cooler')||has(d,'air-bench')||Object.keys(d.crew).some(k=>k!==id&&d.crew[k].working==='cool')))return result('The pump is unavailable.',false);
  if(arg==='pack'&&(d.observations.drive==='loose'||!(atYard||atRidge)||!has(d,'guidance')||has(d,'pack-rig')||Object.keys(d.crew).some(k=>k!==id&&d.crew[k].working)))return result('The harness is unavailable.',false);
  if(c.active||!(atYard||atTide||atRidge))return result('Stand beside the equipment to operate it.',false);
  if(!['lift','form','roll','load','float','cool','air','steer','pack'].includes(arg))return result('Choose a test.',false);
  if(c.working!==arg&&(arg==='cool'||Object.values(d.crew).some(person=>person.working==='cool')))d.machine.coolant=0;
  // Each proof measures uninterrupted time on this rig with this operator.
  if(c.working!==arg)d.machine.proof=0;
  for(const other of Object.values(d.crew))other.working=null;
  d.begun=true;c.working=arg;return {...result(arg==='float'?'The haul line is yours. Swim beside the load and guide it through the passage.':'The test is running. You can adjust it while watching the response.'),resume:['float','form','roll'].includes(arg)};
 }
 if(action==='rib'&&atYard&&d.observations.drawing){const ok=checkRib(d.workshop,c.assist);if(d.workshop.formed)c.working=null;return result(ok?(d.workshop.formed?'The three bends follow the cabin profile. The reusable jig has formed the frame stock. Brace and mount it before the hoist test.':'Bend seated. Feed the stock to the next marked bend.'):'The stock does not yet follow the template. Bend further, or ease the lever back.',ok);}
 if(action==='stop'){if(c.working==='cool')d.machine.coolant=d.machine.proof=0;c.working=null;return result('Test paused; your adjustments are retained.');}
 if(action==='fit-cooler'&&atYard&&has(d,'condenser')){
  if(!has(d,'cooler')){
   // The bladder controls and the newly fitted coolant loop use different valves.
   d.bench.intake=d.bench.return=d.bench.seal=d.bench.bypass=d.machine.coolant=d.machine.proof=0;
  }
  earn(d,'cooler');return result('The recovered condenser is fitted. Open the return, close the bypass and trace the circulation.');}
 if(action==='recall'&&atYard&&!c.active&&f?.world==='little-world'&&f.mode==='landed'&&f.homeBerth){f.position=[...f.homeBerth];f.checkpoint={world:'little-world',position:[...f.position]};f.heading=normalize(f.position);f.velocity=[0,0,0];return result('Wayfarer is recovered to its service berth. Your flight records and fitted equipment are retained.');}
 if(action==='board'&&has(d,'frame')&&!c.active){
  const existing=d.flight.players[id];
  if(existing&&length(sub(sim.players[id].position,existing.position))>10)return result('Wayfarer is waiting where you landed. Follow its journal bearing.',false);
  if(!existing&&!atYard)return result('Your craft is in the service yard.',false);
  const ship=join(d.flight,id),site=departureSites(sim.world)[0];
  if(!existing){ship.position=positionAt(offsetNormal(site.normal,3,d.pad==='terrace'?4:0),2);ship.checkpoint={world:'little-world',position:[...ship.position]};ship.homeBerth=[...ship.position];ship.world='little-world';ship.heading=normalize(ship.position);ship.velocity=[0,0,0];ship.mode='landed';}
  ship.approach=d.course||'outer';ship.qualifiedAir=has(d,'air-proof');ship.qualifiedPack=has(d,'pack-rig');ship.coolingReady=has(d,'air-bench');ship.arrangement=d.arrangement;c.active=true;c.viewReady=false;c.working=null;c.message='Seated in Wayfarer. Hold thrust to fire on the stand, or launch when ready.';return result(c.message);
 }
 if(action==='leave'&&c.active&&f?.mode==='landed'&&f.world==='little-world'){
  const p=sim.players[id],normal=offsetNormal(normalize(f.position),5,0);p.normal=normal;p.position=positionAt(normal,1);p.velocity=[0,0,0];p.grounded=false;p.mode='jump';c.active=false;c.viewReady=false;return result('Back on Aven. Wayfarer stays where you landed; its position is in the flight journal.');
 }
 if(action==='flight'&&c.active&&f){
  if(arg==='launch'&&has(d,'ridge')&&!has(d,'upper')&&(!has(d,'pack-proof')||!has(d,'air-proof')))return result('Step outside to prove the Mantle and Trailjet before climbing higher.',false);
  if(arg==='intake'&&mantleTrial(d,f)){
   if(!c.sealed){
    c.sealed=true;c.airTest=0;
    return result('Outside line shut. Watch the wrist dial.',true,'departure-air');
   }
   c.sealed=false;
   if(c.airTest<BREATH*2){c.airTest=0;return result('Outside air again. Close the line for two full breaths to check the seal.');}
   if(!f.records.includes('mantle-cycled'))f.records.push('mantle-cycled');
   return result('Two clean breaths. Outside line open.',true,'departure-reference');
  }
  if(arg==='fold-pack'&&f.mode==='excursion'&&!f.qualifiedPack)return result('Fit the Trailjet first.',false);
  if(arg==='fold-pack'&&f.mode==='excursion'&&f.packFolded&&f.world==='little-world'&&gateBlocked(sim,f.position,false))return result('Clear the timber before spreading the arms.',false);
  if(arg==='launch'&&!has(d,'ground-fire'))return result('Prove the restrained drive on the stand before the first hop.',false);
  if(arg==='leave-cabin'&&f.world!=='little-world'&&!has(d,'air-proof'))return result('Prove the breathing mantle before the sealed excursion.',false);
  if(arg==='commission-prototype-equipment')return result('Equipment must pass its own tests.',false);
  if(!['launch','abort','separate','board','leave-cabin','bailout','return-to-berth','jump','fold-pack'].includes(arg))return result('Unknown flight action.',false);
  if(arg==='separate'&&c.flightTest===6&&!stageReady(c,f))return result(stageStep(c,f)||'The cup has a reading.',false);
  const beforeMode=f.mode,ok=command(d.flight,id,arg);if(ok&&f.mode!=='flight'){delete c.windowStep;delete c.windowAway;}
  if(ok&&f.mode!=='excursion')clearTrial(c);
  if(ok&&beforeMode!=='landed'&&f.mode==='landed')recordLanding(d,c,f);
  // Recovery can restock the cabin, but only a walk back and a real boarding finish the chapter.
  if(ok&&arg==='board'&&beforeMode==='excursion'&&f.world==='aster'&&d.observations.ridgeLit&&f.records.includes('aster-excursion-returned'))earn(d,'complete');
  if(ok&&arg==='launch'){
   if(has(d,'course')){
    f.approach=d.course||'outer';
    c.destination=f.world==='aster'?'little-world':'aster';
   }
   c.flightTest=!has(d,'hop')?2:!has(d,'coast')?3:!has(d,'ridge')?4:!has(d,'upper')?5:!has(d,'rehearsal')?6:7;c.lowTrace=false;c.stationRecords=[];c.reference=c.changed=0;delete c.callSeconds;delete c.bearingTime;c.peak=0;c.quiet=0;c.restart=false;c.coastTime=0;c.courseTurn=0;c.startHeading=[...f.heading];}
  return result(ok?f.lastMessage:'That action is outside the current safe envelope.',ok,arg==='separate'?'departure-stage':'departure-fit');
 }
 if(action==='bearing'&&arg==='test'&&c.active&&f){const nav=missionNavigation(c,f,environment(f.position));if(!nav)return result('Both views are recorded. Return safely to keep the flight report.',false);if(nav.hold&&!nav.climb)return result(nav.maneuver);
  f.heading=nav.direction;
  return result(nav.climb?nav.maneuver:'Aligned with the dial. You control thrust and braking.');}
 if(action==='bearing'&&c.active&&f&&['aster','little-world'].includes(arg)){c.destination=arg;f.heading=courseStatus(f,arg).direction;return result('Facing the course bearing. Thrust and braking remain under your control.');}
 if(action==='listen'&&c.active&&f?.mode==='flight'){
  const e=environment(f.position);if(c.quiet<1||e.clearance<12)return result('Climb clear of the yard, then coast with the drive quiet before recording.',false);
  if(arg!=='reference')return result('Use the original harbour call once. Leave the transmitter dark to listen.',false);
  if(c.flightTest!==5){
   if(c.flightTest!==2&&c.flightTest!==3)return result('Use the dial to follow this flight test.',false);
   c.lowTrace=true;return result('Cutting the drive clears the bearing. Watch the heat on the way down.',true,'departure-reference');
  }
  if(c.reference&&c.callSeconds!=null)return result('The transmitter is dark. Let the tape run.',false);
  if(c.peak<=120||e.altitude<110)return result('Climb above 120 m and coast in the upper air.',false);
  c.reference=1;c.changed=0;c.callSeconds=0;
  return {...result('Four beats sent. Watch the tape.',true,null),resume:true};
 }
 if(action==='course'&&atYard&&has(d,'rehearsal')&&['outer','direct'].includes(arg)){
  // Only change the next trip. A companion already under way owns the
  // approach currently on his dial, even if the yard revises its chart.
  d.course=arg;
  for(const ship of Object.values(d.flight.players))if(ship.mode==='landed'&&ship.world==='little-world')ship.approach=arg;
  earn(d,'course');evidence(d,5);
  return result((arg==='outer'?'Outer course':'Direct line')+' marked. Aven’s berth is on the return line.');
 }
 if(action==='marker'&&c.active&&f?.world==='aster'&&f.mode==='excursion'){const env=environment(f.position);if(env.clearance>1.2)return result('Settle on the shore before planting the return marker.',false);d.marker=add(env.body.centre,scale(env.up,env.body.radius+departureGround('aster',env.up)));c.marker=[...d.marker];if(!f.records.includes('aster-marker-placed'))f.records.push('aster-marker-placed');return result('Return marker planted. The cabin bearing remains on your display.');}
 if(action==='field'&&c.active&&f?.world==='aster'&&f.mode==='excursion'){
  const item=ASTER_FIELDWORK.find(q=>q.id===arg);if(!item)return result('Unknown field observation.',false);const env=environment(f.position),n=asterFieldTarget(item);if(length(sub(env.up,n))*140>5)return result('Move closer to the feature to make this comparison.',false);
  d.observations.asterField??=[];if(!d.observations.asterField.includes(arg))d.observations.asterField.push(arg);return result(item.text,true,'departure-reference');
 }
 if((action==='inspect-shore'||action==='shutter')&&has(d,'arrival')&&c.active&&f?.world==='aster'&&f.mode==='excursion'){
  if(!atHollow(f))return result('Follow the receiving direction beyond the tidal cleft to the raised shelf.',false);
  const o=d.observations;
  if(action==='inspect-shore'){
   if(!o.bail){o.bail=true;earn(d,'shore');evidence(d,6);}
   return {...result('Your Tide Lantern fits. Under the lip, a fern stamped into a brass bail. Mira’s spare lamp. Rowan stood here.'),resume:true};
  }
  if(!o.bail||o.ridgeLit||o.signalAge!=null)return result('The shutter is still.',false);
  // Distinct actions prevent a retried packet or a rapid double click from sending both flashes.
  if(arg==='first'&&!o.firstFlash)o.firstFlash=true;
  else if(arg==='second'&&o.firstFlash)o.signalAge=0;
  else return result('Wait for the shutter to open.',false);
  return {...result(arg==='first'?'Short.':'Short, short.',true,'departure-fit'),resume:true};
 }
 return result('This is not ready yet. Your journal keeps the next useful step.',false);
}
function recordLanding(d,c,f){
  if(c.flightTest===2&&c.peak>12&&has(d,'ground-fire')&&c.lowTrace){earn(d,'hop');evidence(d,1);}
  if(c.flightTest===3&&c.stationRecords?.length===2&&c.lowTrace&&c.courseTurn>.45&&c.coastTime>1&&c.peak>45&&c.coastDistance>80&&has(d,'cooler')&&has(d,'air-bench')){earn(d,'coast');evidence(d,2);}
  if(c.flightTest===4&&c.stationRecords?.length===2&&c.courseTurn>.6&&c.peak>80&&has(d,'guidance')&&has(d,'pack-rig')){earn(d,'ridge');evidence(d,3);}
  if(c.flightTest===5&&c.callSeconds>=CALL_END&&c.peak>120&&has(d,'ridge')&&has(d,'air-proof')&&has(d,'pack-proof')&&c.reference&&c.changed){earn(d,'upper');evidence(d,4);}
  if(c.flightTest===6&&c.restart&&c.coastTime>2&&c.peak>180&&has(d,'upper')&&c.bearingTime===BEARING_HOLD)earn(d,'rehearsal');
  if(f.world==='aster'&&has(d,'course'))earn(d,'arrival');

  c.peak=0;c.coastDistance=0;
 }
// One clock per ship for the tape. A single shared clock for the ridge, even with four explorers.
export const CALL_OUT=[0,.5,1.25,1.75],CALL_IN=[2.5,3,3.75,4.25,4.75];
export const HELLO=[CALL_IN[4]+3,CALL_IN[4]+3.45],CALL_END=HELLO[1]+.25;
export const highPulses=[...CALL_OUT,...CALL_IN,...HELLO];
export const RIDGE=[3,3.45,3.9];
export function atHollow(f){
 if(f?.world!=='aster'||f.mode!=='excursion')return false;
 const [x,y,z]=shoreLocal(f.position);
 return Math.abs(y-1)<2.5&&Math.hypot(x+4,z+2)<=3;
}
export function tickRidge(d,dt){
 const o=d?.observations;
 if(o?.signalAge==null)return;
 o.signalAge+=dt;
 if(o.signalAge>=RIDGE[2]){o.ridgeLit=true;delete o.signalAge;}
}
export function tickCall(c,dt){
 if(c.flightTest!==5||c.changed||!c.reference||c.callSeconds==null)return;
 c.callSeconds=Math.min(CALL_END,c.callSeconds+dt);
 if(c.callSeconds>=CALL_END)c.changed=1;
}
export const BREATH=2.4;
// A teammate's successful landing opens the shared route. Each explorer
// may still finish a personal check before the upper-air expedition.
export function inTrial(d,f){
 return f?.mode==='excursion'&&f.world==='little-world'&&has(d,'ridge')&&has(d,'air-proof')&&!has(d,'upper')&&!f.records.includes('personal-trial');
}
export function mantleTrial(d,f){
 return inTrial(d,f)&&!f.records.includes('mantle-cycled');
}
function clearTrial(c){
 c.airTest=c.packTest=0;c.sealed=c.packBraked=false;c.gateSide=0;c.againstWood=false;
}
function personalTrial(d,c,f,old,brake,dt){
 if(!inTrial(d,f)){
  if(c.sealed)clearTrial(c);
  return;
 }
 if(mantleTrial(d,f)){
  if(c.sealed){
   c.airTest=Math.min(2*BREATH,c.airTest+dt+1e-12);
   f.air=Math.max(0,f.air-dt*.12);
  }
  return;
 }
 const grounded=excursionStatus(f).grounded;
 if(!f.records.includes('trailjet-landing')){
  if(!grounded){
   if(f.thrust>0&&f.records.includes('aven-jump-tested')&&f.records.includes('aven-walk-tested'))c.packTest=Math.min(1,c.packTest+dt);
   if(brake&&c.packTest>=.08&&length(old.velocity)>1&&!f.packFolded)c.packBraked=true;
  }else{
   if(c.packBraked&&c.packTest>=.08&&Math.abs(dot(old.velocity,normalize(f.position)))<9)f.records.push('trailjet-landing');
   c.packTest=0;c.packBraked=false;
  }
  return;
 }
 // Require the entire doorway, in either direction. The centre plane alone
 // is ambiguous when a fixed tick ends exactly on it, or a player steps back.
 const [x,,z]=old.local,along=z+6;
 if(!grounded||!f.packFolded||Math.abs(x-4)>.16){c.gateSide=0;return;}
 if(Math.abs(along)<.85)return;
 const side=Math.sign(along);
 if(c.gateSide===-side){
  if(!f.records.includes('folded-clearance-proved'))f.records.push('folded-clearance-proved');
  f.records.push('personal-trial');earn(d,'pack-proof');c.message=WRIST_TEST;clearTrial(c);
 }else c.gateSide=side;
}
export function departureTick(sim,p,input,dt,predicting=false){
 const d=sim.departure,c=d?.crew[p.id];if(!c)return false;
 if(c.working){
  const b=d.bench,m=d.machine,operation=c.working,atYard=near(sim,p.id,'departure-yard'),atTide=near(sim,p.id,'departure-tidal'),atRidge=near(sim,p.id,'departure-ridge');
  if(operation==='cool'&&!atYard){m.coolant=m.proof=0;c.working=null;return false}
  if(!(atYard||atTide||atRidge)){c.working=null;return false;}
  let pass=false;
  if(operation==='lift'&&atYard){m.load=Math.min(1,m.load+dt*.22);m.sway+=(Math.abs(b.line-2)*.3-m.sway)*dt;pass=b.drain>=3&&Math.abs(b.foot-(d.pad==='slip'?3:2))<=1&&b.line===2&&m.load>.8;if(pass&&m.proof>2)earn(d,'yard');}
  if(operation==='load'&&atYard&&has(d,'yard')&&d.observations.drawing&&d.workshop.formed){m.sway+=(Math.abs(b.trim-2)*.45+(b.brace<2?.6:0)-m.sway)*dt;pass=b.brace>=2&&b.mount>=1&&Math.abs(b.trim-2)<=.5&&m.sway<.15;if(pass&&m.proof>2)d.workshop.hoisted=true;}
  if(['form','roll'].includes(operation)&&atYard&&d.observations.drawing){workshopStep(d.workshop,operation,input,dt,c.assist);if(d.workshop.rolled){earn(d,'frame');c.working=null;}return true;}
  if(operation==='float'&&atTide&&has(d,'hop')){m.float=clamp(m.float+(b.intake-b.return)*dt*.16,0,4);pass=m.float>1.3&&m.float<2.7&&b.seal>=2;if(pass){const site=departureSites(sim.world)[1],basis=tangentBasis(site.normal),delta=sub(p.position,site.position),x=dot(delta,basis.right),z=-dot(delta,basis.forward),distance=Math.hypot(x-m.cargoX,z-m.cargoZ);if(distance<5&&Math.hypot(input.moveX,input.moveY)>.1){moveCargo(m,d.route,x,z,dt);}}if(cargoExit(d.route,m.cargoX,m.cargoZ)){m.cargo=1;earn(d,'condenser');c.working=null;}}
  if(operation==='cool'&&atYard&&has(d,'cooler')&&!has(d,'air-bench')){
   // A dry inlet, short circuit, leaking union and sealed loop have different head.
   // This gauge never contributes to the later breathing reserve.
   const feed=b.intake>=2,route=feed&&b.return>=3&&b.bypass===1;
   const tight=route&&b.seal>=2;
   const head=!feed?0:!route?0.13:tight?1:0.46;
   const previous=m.coolant??0;
   m.coolant=previous+(head-previous)*Math.min(1,dt*1.45);
   if(route&&!tight&&m.coolant>=.425)d.observations.seep=true;
   const flowing=tight&&m.coolant>=.8;
   m.temperature+=((flowing?24:feed?62:49)-m.temperature)*Math.min(1,dt*(flowing?.97:.42));
   pass=flowing&&m.temperature<30;
   if(pass&&m.proof>3){earn(d,'air-bench');c.working=null;}
  }
  if(operation==='air'&&atYard&&has(d,'air-bench')){m.pressure+=(b.seal>=3&&b.return>=2?1-m.pressure:-m.pressure)*dt*.5;pass=b.intakeClosed>=3&&m.pressure>.85;if(pass&&m.proof>3){earn(d,'air-proof');c.working=null;}}
  if(operation==='steer'&&atRidge&&has(d,'coast')){
   const site=departureSites(sim.world)[2],x=dot(sub(p.position,site.position),tangentBasis(site.normal).right),exposure=x<-6?'lee':x>6?'windward':null,target=exposure==='lee'?1:exposure==='windward'?3:2,balance=Math.abs(b.collector-2)+Math.abs(b.yaw-target);
   m.sway+=(balance*.4-m.sway)*dt*(.5+b.damping*.25);pass=balance===0&&b.reserve>=2&&b.damping>=2&&m.sway<.1;
   if(pass&&m.proof>3){earn(d,'power');if(exposure){d.observations.ridgeExposures??=[];if(!d.observations.ridgeExposures.includes(exposure))d.observations.ridgeExposures.push(exposure);}if(d.observations.ridgeExposures?.length===2&&!has(d,'guidance')){
     // Older saves past this point already have a working harness.
     earn(d,'guidance');d.observations.drive='loose';c.working=null;pass=false;
    }}
  }
  if(operation==='pack'&&(atYard||atRidge)&&has(d,'guidance')&&d.observations.drive!=='loose'){pass=aligned(b)&&b.latch>=3;if(pass&&m.proof>3){earn(d,'pack-rig');c.working=null;}}
  m.proof=pass?m.proof+dt:0;
 }
 if(!c.active)return false;if(!c.viewReady||c.windowStep)return true;const f=d.flight.players[p.id];if(!f){c.active=false;return false;}
 if(f.mode==='flight')tickCall(c,dt);
 const e=environment(f.position),forward=normalize(input.forward||f.heading),basis=tangentBasis(e.up,Math.abs(dot(e.up,forward))<.95?forward:tangentBasis(e.up).forward);
 const assistBrake=c.assist&&inTrial(d,f)&&!f.packFolded&&c.packTest>=.08&&(input.vertical||0)<=0;
 const brake=!!input.sprint||assistBrake;
 const throttle=brake&&f.mode==='excursion'&&f.world==='little-world'?0:Math.max(0,input.vertical||0);
 let heading=[...f.heading];
 if(f.mode!=='excursion'){
  if(Math.abs(input.moveX)+Math.abs(input.moveY)>.001){
   let horizontal=sub(heading,scale(e.up,dot(heading,e.up)));if(length(horizontal)<.001)horizontal=basis.forward;horizontal=normalize(horizontal);
   const yaw=input.moveX*dt*1.5,side=cross(e.up,horizontal);horizontal=add(scale(horizontal,Math.cos(yaw)),scale(side,Math.sin(yaw)));
   const pitch=clamp(Math.asin(clamp(dot(heading,e.up),-1,1))-input.moveY*dt*1.2,-Math.PI*.49,Math.PI*.49);
   heading=normalize(add(scale(e.up,Math.sin(pitch)),scale(horizontal,Math.cos(pitch))));
  }
 }else heading=normalize(add(scale(e.up,.8),add(scale(basis.forward,input.moveY),scale(basis.right,input.moveX))));
 if(c.assist&&brake){heading=normalize(scale(f.velocity,-1));}
 // The outer approach diverts extra propellant through the proved
 // cooling loop during outbound burns. Local trials and returns keep the
 // normal mixture. The pilot still steers and meters all thrust.
 const flowReturn=has(d,'course')&&f.approach==='outer'&&c.destination!=='little-world'&&f.checkpoint.world==='little-world'&&f.world==='space';
 const control={heading,throttle,brake,flowReturn,fire:f.mode==='landed'&&throttle>0,walk:add(scale(basis.forward,input.moveY),scale(basis.right,input.moveX))};
 if(input.jumpPending&&f.mode==='excursion'){command(d.flight,p.id,'jump');input.jumpPending=false;}
 // Existing seats can span a save migration or a companion's successful bench test.
 f.coolingReady=has(d,'air-bench');
 const wasMode=f.mode,oldPosition=f.position,oldVelocity=f.velocity;step(d.flight,p.id,control,dt);
 if(f.mode==='excursion'&&f.world==='little-world'){
  const oldNormal=normalize(oldPosition),height=length(f.position)-WORLD_RADIUS-EXPLORER_CLEARANCE;
  const before=yardLocal(sim,oldPosition);
  // Let the bevels guide a folded pack into the narrow opening on touch.
  if(f.packFolded&&has(d,'pack-rig')&&Math.abs(before[0]-4)<.36&&Math.abs(before[2]+6)<1.6&&excursionStatus(f).grounded){
   const [x,,z]=yardLocal(sim,f.position);
   if(Math.abs(z-before[2])>Math.abs(x-before[0])*.8){
    const side=tangentBasis(departureSites(sim.world)[0].normal).right;
    f.position=add(f.position,scale(side,clamp(4-x,-dt*3,dt*3)));
   }
  }
  const bump=gateBlocked(sim,f.position,f.packFolded)&&!gateBlocked(sim,oldPosition,f.packFolded);
  if(bump&&!c.againstWood)c.tap=(c.tap||0)%255+1;
  c.againstWood=bump||!!c.againstWood&&!f.packFolded&&Math.abs(before[2]+6)<1.28&&Math.abs(before[0]-4)<1.56&&before[1]<3.5;
  if(departureCollision(sim,oldNormal,normalize(f.position),height,f.packFolded?.35:.65)===oldNormal||bump){f.position=oldPosition;f.velocity=[0,0,0];}
  personalTrial(d,c,f,{velocity:oldVelocity,local:yardLocal(sim,f.position)},brake,dt);
 }else if(wasMode==='excursion')clearTrial(c);
 if(f.records.includes('ground-fire-observed'))earn(d,'ground-fire');
 if(c.flightTest===6&&f.mode==='flight'){
  const high=e.body.id==='little-world'&&e.altitude>180;
  const quiet=throttle===0&&!brake;
  // Older flights allowed a restart after one second and early separation.
  // Let those pilots finish the coast and take a fresh reading on this trip.
  if(c.restart&&!(c.coastTime>2))c.restart=false;
  if(!c.restart){
   if(high&&quiet)c.coastTime=(c.coastTime||0)+dt;
   else if(high&&throttle>0&&f.thrust>0&&c.coastTime>2)c.restart=true;
   else c.coastTime=0;
  }
  if(f.stage==='separated'&&c.bearingTime!==BEARING_HOLD){
   const steady=Math.hypot(input.moveX||0,input.moveY||0)<.12;
   if(high&&quiet&&steady&&c.restart&&c.coastTime>2){
    c.bearingTime=Math.min(BEARING_HOLD,(c.bearingTime||0)+dt);
   }else c.bearingTime=Math.max(0,(c.bearingTime||0)-dt*1.4);
  }
 }else{
  if(throttle===0&&f.mode==='flight')c.coastTime=(c.coastTime||0)+dt;
  if(throttle>0&&c.coastTime>1)c.restart=true;
 }
 if(f.mode==='flight'&&c.startHeading)c.courseTurn=Math.max(c.courseTurn||0,Math.acos(clamp(dot(c.startHeading,f.heading),-1,1)));
 if(f.mode==='flight'&&e.clearance>8&&c.quiet>.2&&e.altitude<110)c.lowTrace=true;
 if(throttle||brake)delete c.windowAway;
 // A predicting client must wait for the host before blocking pilot input.
 const station=c.flightTest===4?null:observeFlightStation(c,f,e);if(station){c.message=station.name+' recorded. '+(c.stationRecords.length===2?'Both views agree. Return safely to keep this comparison.':'Fly to the second view and compare it with this trace.');if(c.flightTest===3)c.lowTrace=true;}
 c.peak=Math.max(c.peak,e.clearance);c.quiet=throttle===0&&!brake?c.quiet+dt:0;
 if(c.lastPosition&&f.mode==='flight')c.coastDistance+=length(sub(f.position,c.lastPosition));c.lastPosition=[...f.position];
 if(!has(d,'course')&&f.mode==='flight'&&((!has(d,'air-bench')&&e.clearance>55)||(!has(d,'guidance')&&e.clearance>95)||(!has(d,'air-proof')&&e.clearance>140))){command(d.flight,p.id,'abort');c.message='This configuration has reached its tested envelope. The sealed cabin is recovering; all observations are kept.';}
 if(!predicting&&c.flightTest===4&&has(d,'guidance')&&has(d,'pack-rig')&&f.mode==='flight'&&!c.windowAway)observeFlightStation(c,f,environment(f.position));
 if(wasMode!=='landed'&&f.mode==='landed')recordLanding(d,c,f);
 return true;
}
export function validDeparture(d){try{
 if(d===undefined)return true;if(!d||d.version!==1||!['slip','terrace'].includes(d.pad)||!['balanced','supplies'].includes(d.arrangement)||!['shelter','current'].includes(d.route)||typeof d.begun!=='boolean')return false;
 if(!Array.isArray(d.flags)||new Set(d.flags).size!==d.flags.length||d.flags.some(k=>!DEPARTURE_FLAGS.includes(k)))return false;
 const required={frame:['yard'],'ground-fire':['frame'],hop:['ground-fire'],condenser:['hop'],cooler:['condenser'],'air-bench':['cooler'],coast:['hop','cooler','air-bench'],power:['coast'],guidance:['power'],'pack-rig':['guidance'],ridge:['coast','guidance','pack-rig'],'air-proof':['air-bench'],'pack-proof':['pack-rig'],upper:['ridge','air-proof','pack-proof'],rehearsal:['upper'],course:['rehearsal'],arrival:['course'],shore:['arrival'],complete:['shore']};if(d.flags.some(k=>(required[k]||[]).some(before=>!has(d,before))))return false;
 if(!Array.isArray(d.records)||new Set(d.records).size!==d.records.length||d.records.some(i=>!Number.isInteger(i)||i<0||i>6))return false;
 if(d.records.some(i=>!has(d,['yard','hop','coast','ridge','upper','course','shore'][i])))return false;
 if(!validWorkshop(d.workshop)||has(d,'frame')&&!d.workshop.rolled)return false;const base=newDeparture();
 // Pre-bypass saves keep completed proofs and the original handle positions.
 if(!Object.hasOwn(d.bench,'bypass'))delete base.bench.bypass;
 else if(d.bench.bypass>1)return false;
 if(!Object.hasOwn(d.machine,'coolant'))delete base.machine.coolant;
 else if(d.machine.coolant>1)return false;
 if(!Object.hasOwn(d.bench,'otherJet'))delete base.bench.otherJet;
 if(Object.keys(d.bench).length!==Object.keys(base.bench).length||Object.keys(base.bench).some(k=>!Number.isInteger(d.bench[k])||d.bench[k]<0||d.bench[k]>((k==='otherJet'||k==='jet'&&'otherJet' in base.bench)?2:4)))return false;
 if(Object.keys(base.machine).some(k=>!finite(d.machine[k])||d.machine[k]<(k.startsWith('cargo')?-20:0)||d.machine[k]>1e5))return false;
 restore(d.flight);if(Object.keys(d.flight.legacy||{}).length||Object.keys(d.flight.players).length>4)return false;if(!d.crew||Object.keys(d.crew).length>4||Object.entries(d.crew).some(([id,c])=>!safeId(id)||typeof c.active!=='boolean'||typeof c.assist!=='boolean'||c.active&&!d.flight.players[id]||['quiet','reference','changed','coastDistance','peak','airTest','packTest'].some(k=>!finite(c[k])||c[k]<0||c[k]>1e8)))return false;
 for(const [id,c]of Object.entries(d.crew)){if(c.tap!==undefined&&(!Number.isInteger(c.tap)||c.tap<0||c.tap>255)||c.againstWood!==undefined&&typeof c.againstWood!=='boolean')return false;
  if('windowStep' in c&&!validWindow(d,c,d.flight.players[id])||'windowAway' in c&&typeof c.windowAway!=='boolean')return false;
  if('keepsakes' in c&&(!has(d,'course')||!Number.isInteger(c.keepsakes)||c.keepsakes<1||c.keepsakes>3))return false;
  if(c.sealed!==undefined&&typeof c.sealed!=='boolean'||c.sealed&&(!c.active||c.airTest>2*BREATH||d.flight.players[id]?.mode!=='excursion'||d.flight.players[id]?.world!=='little-world')||c.gateSide!==undefined&&![0,-1,1].includes(c.gateSide))return false;
  if(c.viewReady!==undefined&&typeof c.viewReady!=='boolean'||c.working!=null&&!['lift','form','roll','load','float','cool','air','steer','pack'].includes(c.working)||c.destination!==undefined&&!['aster','little-world'].includes(c.destination)||c.lastPosition!==null&&(!Array.isArray(c.lastPosition)||c.lastPosition.length!==3||!c.lastPosition.every(finite)))return false;}
 for(const c of Object.values(d.crew))if(c.stationRecords!==undefined&&(!Array.isArray(c.stationRecords)||new Set(c.stationRecords).size!==c.stationRecords.length||c.stationRecords.some(id=>!flightStations(c.flightTest).some(q=>q.id===id))))return false;
 if(Object.keys(d.flight.players).some(id=>!d.crew[id])||Object.keys(d.flight.players).length&&!has(d,'frame'))return false;
 if(!d.observations||typeof d.observations!=='object'||Array.isArray(d.observations))return false;if(d.observations.asterField!==undefined&&(!Array.isArray(d.observations.asterField)||new Set(d.observations.asterField).size!==d.observations.asterField.length||d.observations.asterField.some(id=>!ASTER_FIELDWORK.some(q=>q.id===id))))return false;
 const o=d.observations;
 if('drive' in o&&(!has(d,'guidance')||!['loose','sunspindle','spare'].includes(o.drive)||
    o.drive==='loose'&&(has(d,'pack-rig')||Object.values(d.crew).some(c=>c.working==='pack'))))return false;
 if('rack' in o&&(!has(d,'yard')||!d.workshop.formed||!Number.isInteger(o.rack)||o.rack<1||o.rack>31))return false;
 if('seep' in o&&!has(d,'cooler'))return false;
 for(const k of ['bail','firstFlash','ridgeLit','seep'])if(k in o&&o[k]!==true)return false;
 if(o.bail&&!has(d,'shore')||o.firstFlash&&!o.bail||o.ridgeLit&&!o.firstFlash)return false;
 if('signalAge' in o&&(!o.firstFlash||o.ridgeLit||!finite(o.signalAge)||o.signalAge<0||o.signalAge>=RIDGE[2]))return false;
 for(const c of Object.values(d.crew))if('bearingTime' in c&&(!finite(c.bearingTime)||c.bearingTime<0||c.bearingTime>BEARING_HOLD||c.flightTest!==6))return false;
 for(const c of Object.values(d.crew))if('callSeconds' in c&&(!finite(c.callSeconds)||c.callSeconds<0||c.callSeconds>CALL_END||!c.reference||c.flightTest!==5||!!c.changed!==(c.callSeconds===CALL_END)))return false;
 if(d.marker!==null&&(!Array.isArray(d.marker)||d.marker.length!==3||!d.marker.every(finite)))return false;return true;
 }catch{return false;}}

export function departureCollision(sim,oldNormal,nextNormal,height,clearance=.48){
 for(const site of departureSites(sim.world)){
  if(length(sub(nextNormal,site.normal))*WORLD_RADIUS>24)continue;
  const basis=tangentBasis(site.normal),base=length(site.position)-WORLD_RADIUS;
  const blocked=n=>{const delta=scale(sub(n,site.normal),WORLD_RADIUS),x=dot(delta,basis.right),z=-dot(delta,basis.forward),y=height-base;
   return DEPARTURE_COLLIDERS[site.model].some(q=>y<q.centre[1]+q.half[1]&&y+1.7>q.centre[1]-q.half[1]&&Math.abs(x-q.centre[0])<q.half[0]+clearance&&Math.abs(z-q.centre[2])<q.half[2]+clearance);
  };if(blocked(nextNormal)&&!blocked(oldNormal))return oldNormal;
 }return nextNormal;
}

export function departureNpc(sim,poi){
 const d=sim.departure;
 if(!d?.begun||!sim.observatory?.reported)return null;
 const matches=name=>String(poi.name||'').toLowerCase().includes(name.toLowerCase());
 if(has(d,'course'))return FAREWELL.find(([name])=>matches(name))?.[1]||null;
 if(has(d,'upper')){
  const lines=DAWNWELL.filter(([name])=>matches(name));
  if(lines.length)return lines.map(l=>l[1]).join(' ');
 }
 if(has(d,'pack-proof')&&matches('Rook'))return WRIST_TEST;
 if(has(d,'ridge')&&matches('Rook'))return 'Try the collar and the jets down here first. I built you a practice door by the cradle.';
 const record=[...d.records].reverse().map(i=>DEPARTURE_STORY[i]).find(a=>matches(a.dialogue.speaker));
 return record?.dialogue.text||(matches('Rook')?FIRST_YARD:null);
}

function yardLocal(sim,position){const site=departureSites(sim.world)[0],b=tangentBasis(site.normal),delta=sub(position,site.position);return [dot(delta,b.right),dot(delta,site.normal),-dot(delta,b.forward)];}
function gateBlocked(sim,position,folded){if(!sim.departure.flags.includes('pack-rig'))return false;const [x,y,z]=yardLocal(sim,position),radius=folded?.35:.65;if(y-EXPLORER_CLEARANCE>2.55||y+.8<0)return false;if(Math.abs(z+6)>.5+radius)return false;return [-.66,.66].some(dx=>Math.abs(x-4-dx)<.17+radius)||y+.8>2.25&&Math.abs(x-4)<.85+radius;}
