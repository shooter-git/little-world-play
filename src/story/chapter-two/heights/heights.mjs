import {WORLD_RADIUS,BIOMES,sub,dot,length,tangentBasis,normalize,offsetNormal} from '../../../world/world-data.mjs';
import {carriesSight,RIDGE_ANCHOR,ridgeCoordinates,LOCAL_SAMPLE,CHALLENGE_SAMPLE,RETURN_SAMPLES} from './heights-layout.mjs';
export const newHeights=()=>({version:2,detached:false,jun:false,screen:false,bridge:false,lock:false,balance:0,housing:0,sight:false,ridge:false,notch:false,bearing:false,rook:false,bypass:false,tension:0,phase:0,baseline:false,challenge:false,sent:-1,due:0,reply:-1,reported:false});
// A reply is the sheet on the drum. The existing earned flags mean it has
// been torn off. An old save with either flag already set keeps that paper.
export function paperOnDrum(h){
 return !h.due&&h.reply>=0&&!(h.reply?h.challenge:h.baseline);
}
export function validHeights(h,s){if(h===undefined)return true;if(!h||Array.isArray(h)||![1,2].includes(h.version))return false;
 const shape=newHeights();
 if(h.version===1)delete shape.detached;
 else if(typeof h.detached!=='boolean'||h.detached&&!h.bearing||h.rook&&!h.detached)return false;
 if(Object.keys(h).sort().join()!==Object.keys(shape).sort().join())return false;
 for(const k of ['jun','screen','bridge','lock','sight','ridge','notch','bearing','rook','bypass','baseline','challenge','reported'])if(typeof h[k]!=='boolean')return false;
 for(const k of ['balance','housing','tension','phase'])if(!Number.isInteger(h[k])||h[k]<0||h[k]>2)return false;
 if(![-1,0,1].includes(h.sent)||![-1,0,1].includes(h.reply)||!Number.isFinite(h.due)||h.due<0||h.due>s.time+3.01)return false;
 if((h.balance||h.housing)&&!h.lock||h.sight&&!h.lock||(h.tension||h.phase)&&!h.rook||h.sent===1&&!h.baseline||paperOnDrum(h)&&(!h.rook||h.sent!==h.reply))return false;
 if(h.jun&&!s.coastal?.reported||[h.screen,h.bridge,h.lock,h.sight].some(Boolean)&&!h.jun||h.ridge&&!h.sight||h.notch&&!h.sight||h.bearing&&(!h.ridge||!h.notch)||h.rook&&!h.bearing||[h.bypass,h.baseline,h.challenge,h.reported].some(Boolean)&&!h.rook||h.challenge&&!h.baseline||h.reported&&!h.challenge||h.due&&(h.sent<0||h.reply!==-1))return false;return true;}
export function heightsTick(sim){const h=sim.heights;
 // Legacy expeditions can still have a striker stuck above the jaws.
 if(h?.tension===2&&h.rook)h.tension=1;
 if(!h?.due||sim.time<h.due)return;h.reply=h.sent;h.due=0;}
export function heightsNpc(sim,id){return id==='clover-npc'&&sim.coastal?.reported||id==='ember-npc'&&sim.heights?.bearing;}
export function heightsHint(sim){if(!sim.coastal?.reported)return null;const h=sim.heights||newHeights();
 if(!h.jun)return ['The ridge in the reef record','Jun may recognise the ridge carved beside the well.','clover-npc'];
 if(!h.screen)return ['The quiet side of the wind','Follow the drifting seeds up with Canopywing, or climb under Sunspindle power. Land behind the canvas windscreen on the sheltered saddle.','ridge-approach'];
 if(h.bearing&&!carriesSight(h))return ['The red notch','At the high survey terrace, turn the brass collar a quarter turn to the left. Lift the sight from the tripod.','ridge-survey'];
 if(!h.bearing&&(!h.lock||h.balance!==1||h.housing!==2))return ['A steady reference','Release the survey instrument’s transit lock, centre its level and turn it toward the reference ridge.','ridge-survey'];
 if(!h.bearing)return ['Two lines across the landscape','Use the survey sight to compare the ridge and the notch in the coastal beacon. Record both observations.','ridge-survey'];
 if(!h.rook)return ['The mountain end','Show Rook the ridge bearing and the reef response.','ember-npc'];
 if(paperOnDrum(h))return ['At the brass cutter','Pull the paper down from the drum beneath the ram. Clip it into your journal.','mountain-response'];
 if(h.due)return ['An answer on the way','Listen for the horns. The recorder sits beneath the brass ram.','mountain-response'];
 if(!h.bypass)return ['Around the cracked mounting','At the Deep Resonator, find the split in the fork. Swing the arm to the sound side.','mountain-bypass'];
 if(h.tension!==1)return ['Bring the coupling into contact','Wind the wheel until the hanging striker rests between the green jaws.','mountain-tension'];
 if(h.phase!==1)return ['The missing voice','At the phase bench, fit the four pipes of the reef comb to the pipes above.','mountain-phase'];
 if(!h.baseline)return ['Listen before changing anything','Strike the brass ram at the contact plates. Listen for a knock from the horns.','mountain-response'];
 if(!h.challenge)return ['Change one thing','Move the red peg one hole over and strike the ram again. Does the echo copy you?','mountain-response'];
 if(!h.reported)return ['Something answered the change','Bring both records back to Rook.','ember-npc'];
 return null;}
export function surveyBearings(world){const p=world.pois.find(p=>p.id==='ridge-survey'),b=tangentBasis(p.normal),bearing=n=>{const d=sub(n,p.normal);return (Math.atan2(dot(d,b.right),dot(d,b.forward))*180/Math.PI+360)%360;};return {ridge:bearing(offsetNormal(RIDGE_ANCHOR,0,-35)),notch:bearing(world.pois.find(p=>p.id==='ridge-reference').normal),coast:bearing(world.pois.find(p=>p.id==='shell-landmark').normal),mountain:bearing(world.pois.find(p=>p.id==='mountain-entry').normal)};}
export const angleDistance=(a,b)=>Math.abs(((a-b+540)%360)-180);
export function heightsContext(sim,poi){if(!sim.coastal?.reported)return null;if(poi.region==='ember'&&!sim.heights?.rook)return null;return {label:'Examine '+poi.name.toLowerCase(),description:poi.id==='ridge-nest'?'Watch the sheltered ledge.':'Look at the surroundings and the instrument together.'};}
export function heightsAction(sim,p,poi,command){const h=sim.heights??=newHeights(),fail=message=>({ok:false,kind:'heights',entityId:poi.id,message});if(length(sub(p.position,poi.position))>3.5)return fail('Move beside the instrument to use it.');if(!sim.coastal?.reported)return fail('Share the reef response with Iona first.');const before=JSON.stringify(h),observed=sim.observed.length;let message='',cue='heights-mechanism';
 if(poi.id==='clover-npc'){h.jun=true;message="Jun: Well. I owe Rowan an apology. I thought he was just dodging orchard chores up on that shelf—watching clouds to put off a long hike home. Turns out there’s an old survey bench tucked right behind the upper saddle, invisible from down here. Read the seeds—that rising thermal will lift your Canopywing straight up to the shelf, or you can punch straight up under Sunspindle power if you’ve got Rook’s prop mounted. Just watch the crosswind when you come in. Drop behind the canvas windscreen. And if you misjudge it, the meadow below is wide enough for another run.";}
 else if(poi.id==='ember-npc'){if(!h.bearing)return fail('Record the survey bearing first.');
 if(!carriesSight(h))return fail('The survey sight is still on the tripod at Copperwind. Turn the red notch to lift it free.');
 if(paperOnDrum(h))return fail('Rook: Don’t leave that sheet on the drum. Pull it down against the cutter, just below the ram.');
 h.rook=true;if(h.challenge){h.reported=true;message="Rook: Okay. That’s not a loose rock, and it’s not an echo. Something out there heard you change the beat and changed right back. Could be an old automated relay. Could be someone standing beside one. Safa’s workshop mark. Keep both strips dry and take them straight down to Dawnwell—she’s the only one on Aven I trust not to lose her head over this.";cue='heights-record';}else if(command==='help')message="Rook: Throw the linkage onto the good tine. Crank the striker up until it sits between the green jaws, slide the reef comb under all four pipes, and give the brass ram a clean hit. Then shift the red interval peg one slot and hit it again. Don’t rush the gap.";else message="Rook: Well, damn it. I’ve spent six months tearing my own pipes apart hunting for an echo fault at this end—and you just brought me the sound of the far end. Old resonator vault’s right below the deck. Years back, before the island went quiet, keepers used to strike the brass ram down there and time the rebound off the sea cliffs. Then one side of the tuning fork developed a hairline crack and everybody wrote the vault off as scrap. Let’s see if the clean tine still carries.";}
 else {if(!h.jun)return fail('Show Jun the reef’s ridge drawing first.');if(poi.region==='ember'&&!h.rook)return fail('Show Rook your bearing before adjusting this station.');if(!command)return {ok:true,changed:false,kind:'heights',entityId:poi.id};switch(poi.id){
 case 'ridge-approach':message='A broad meadow lies below the saddle. Rising seed heads mark local lift beside the slope; the cloth hangs more quietly behind the screen. Land there, or circle back through the meadow. No progress is lost by another approach.';break;
 case 'ridge-screen':if(command!=='free')return fail('Release the screen from its sheltered side.');h.screen=true;message='The rope slips off the cleat. The wind gathers the canvas against the far post.';break;
 case 'ridge-bridge':if(command!=='lower')return fail('Lower the bridge from this terrace.');h.bridge=true;message='The bridge settles onto its opposite support. The return path stays open for future visits.';break;
 case 'ridge-reference':message='The old notch faces along the charted lighthouse bearing. The lighthouse itself lies below this horizon; the notch preserves the coastal reference. Compare this beacon from the survey terrace.';break;
 case 'ridge-nest':if(!sim.observed.includes(poi.id))sim.observed.push(poi.id);message='Cliff swallows tuck their nests into the sheltered hollow. They leave on the rising air and return behind the screen. Recorded in your field journal.';cue='heights-record';break;
 case 'ridge-survey':{
 if(command==='detach'){
  if(!h.bearing)return fail('Record both views before freeing the sight.');
  if(carriesSight(h))return {ok:true,changed:false,kind:'heights',entityId:poi.id,message:'The sight is already in the pack.'};
  h.detached=true;
  message='The brass lugs slide free. The survey sight is in your pack, still set to the ridge.';
  cue='bayonet';break;
 }
 if(h.bearing&&h.version===2)return fail(carriesSight(h)?'The sight is in your pack.':'Both views are recorded. Turn the red pin to the top.');
 if(!h.screen)return fail('Free the wind screen before using the exposed survey terrace.');const [key,value]=command.split('=');if(key==='unlock'){h.lock=true;message='The transit pin slides free. The level and housing can move independently.';}else if(key==='balance'||key==='housing'){if(!h.lock)return fail('Release the transit lock first.');if(!['0','1','2'].includes(value))return fail('Choose a marked setting.');h[key]=+value;message=key==='balance'?(h.balance===1?'The bubble rests between the engraved lines.':'The bubble sits outside the operating band.'):(h.housing===2?'The housing follows the inscribed reference ridge.':'The reference ridge is outside the housing marks.');}
 else if(key==='sight'){if(!h.lock||h.balance!==1||h.housing!==2)return fail('Unlock, level and orient the instrument before fitting the sight.');if(h.version===1&&!h.sight){h.version=2;h.detached=false}
 h.sight=true;message='Look through the glass. Compare the ridge outline and coastal notch.';}
 else if(key==='ridge'||key==='notch'){if(!h.sight||h.balance!==1||h.housing!==2)return fail('Prepare the levelled survey sight first.');const angle=Number(value);if(!Number.isFinite(angle)||angle<0||angle>=360)return fail('Choose a bearing on the survey dial.');if(angleDistance(angle,surveyBearings(sim.world)[key])>7)return fail('The reference is outside the sight. Turn toward it, or use assisted sighting.');h[key]=true;h.bearing=h.ridge&&h.notch;message=h.bearing?'The two references fix the line toward Ember Heights. Rowan wrote: Record 02 · Under the sight hood · “09:05 from the high shelf. Watched a dark pinprick cross the morning stars—slow, steady, moving straight against the high wind. Not a bird. Not cloud.” A high object need not follow local wind. Look under the glass for the red pin.':'Observation recorded. Compare the other reference to complete the bearing.';if(h.bearing&&!sim.secrets.echoes.includes('clover'))sim.secrets.echoes.push('clover');cue='heights-record';}else return fail('Use the marked survey controls.');break;}
 case 'mountain-entry':message='Follow the handrail to the broken fork. The brass ram stands at the far end. The contact plates show both as separate traces.';break;
 case 'mountain-bypass':if(!['isolate','restore'].includes(command))return fail('Choose a route for the linkage.');h.bypass=command==='isolate';message=h.bypass?'The right fork hums. Wind the striker up between the green jaws.':'The original mounting is connected again. Isolate it to obtain a clear reading.';break;
 case 'mountain-tension':if(!['0','1','2'].includes(command))return fail('Choose a tension setting.');
 // Resolve the slip atomically. No delayed command can undo another player's pull.
 h.tension=command==='0'?0:1;
 message=command==='2'?'The catch slips three teeth. The weight settles between the green jaws.':h.tension?'The coupling makes contact. The suspended weight settles in the engraved band.':'The slack coupling cannot carry the full response.';
 break;
 case 'mountain-phase':if(!['0','1','2'].includes(command))return fail('Choose a comparison position.');h.phase=+command;message=h.phase===1?'The four pipes join. The old reef call can travel through the mountain.':'The pipes are still apart. Slide the comb until the ends meet.';break;
 case 'mountain-response':
 // Match the sheet as well as the site. A second player releasing a stale
 // drag cannot take the next sheet, or reset a call already in flight.
 if(command==='tear-first'||command==='tear-second'){
  if(!paperOnDrum(h)||command!==(h.reply?'tear-second':'tear-first'))return fail('That strip isn’t on the drum.');
  if(h.reply){
   h.challenge=true;
   if(!sim.secrets.echoes.includes('ember'))sim.secrets.echoes.push('ember');
   message='Both strips are clipped inside your journal. A scrap of Rowan’s notes was tucked behind the roll.';
  }else{
   h.baseline=true;
   message='The first strip is in your journal. What if you change the call?';
  }
  cue='heights-record';break;
 }
 if(paperOnDrum(h))return fail('Pull the paper off the drum before striking again.');
 if(!h.bypass||h.tension!==1||h.phase!==1)return fail('Route the fork around the crack, centre the weight and join the pipes first.');if(!['baseline','change'].includes(command))return fail('Choose a pattern to send.');if(h.due)return fail('The pulse is on its way. Wait for the returning trace.');if(command==='change'&&!h.baseline)return fail('Record the ordinary response before changing the outgoing pattern.');h.sent=command==='change'?1:0;h.reply=-1;h.due=sim.time+3;message='The outgoing pulse travels into the mountain. Listen to the horns.';cue=h.sent?'mountain-send-b':'mountain-send-a';break;
 default:return fail('This place has no adjustable instrument.');}}
 return {ok:true,changed:JSON.stringify(h)!==before||observed!==sim.observed.length,kind:'heights',entityId:poi.id,message,cue};}
export function mountainTrace(h){return {outgoing:h.sent===1?CHALLENGE_SAMPLE:LOCAL_SAMPLE,reply:h.reply>=0?RETURN_SAMPLES[h.reply]:null};}
export function mountainRoof(world,n){const p=world.pois.find(p=>p.id==='mountain-entry');if(!p||length(sub(n,p.normal))*WORLD_RADIUS>30)return null;const b=tangentBasis(p.normal),d=sub(n,p.normal).map(v=>v*WORLD_RADIUS),x=dot(d,b.right),z=dot(d,b.forward);return Math.abs(x)<6.5&&z< -1&&z> -22?{bottom:length(p.position)-WORLD_RADIUS+5.1,top:length(p.position)-WORLD_RADIUS+7}:null;}
export function heightsCollision(sim,old,n,height){if(sim.heights?.screen)return n;const p=sim.world.pois.find(p=>p.id==='ridge-screen');if(!p||length(sub(n,p.normal))*WORLD_RADIUS>5||height>length(p.position)-WORLD_RADIUS+2.5)return n;const b=tangentBasis(p.normal),blocked=v=>{const d=sub(v,p.normal).map(x=>x*WORLD_RADIUS);return Math.abs(dot(d,b.right))<3.1&&Math.abs(dot(d,b.forward)-.8)<.6;};return blocked(n)&&!blocked(old)?old:n;}

export function heightsFloor(sim,n){if(!sim.heights?.bridge)return null;const p=sim.world.pois.find(p=>p.id==='ridge-bridge');if(!p||length(sub(n,p.normal))*WORLD_RADIUS>8)return null;const b=tangentBasis(p.normal),d=sub(n,p.normal).map(v=>v*WORLD_RADIUS),x=dot(d,b.right),z=dot(d,b.forward);return Math.abs(x)<1.35&&z> -6.1&&z<2.9?length(p.position)/dot(n,p.normal)-WORLD_RADIUS+.12:null;}
