import {ridgeReading} from '../chapter-two/heights/ridge-feedback.mjs';
import {haulReading} from './workshop/haul-feedback.mjs';
import {recorderDesk,wireLamp,bellDesk,paintLiftFeedback} from './workshop/departure-lift-feedback.mjs';
import {balance,frameDesk} from './workshop/copperbend.mjs';
import {ASTER_FIELDWORK,asterFieldTarget} from './aster/departure-fieldwork.mjs';
import {paintDepartureChart} from './flight/departure-chart.mjs';
import {departureObjective,flightTestStatus} from './departure-objectives.mjs';
import {pilotGuidance as departureHud,shoreAction,shutterLabel,shoreStep} from '../../flight/flight-dial.mjs';
import {cabinItems,CALL_OUT,CALL_IN,HELLO,CALL_END,starboard,departureLead,departureCraft,departureCrew,departureAct} from './departure.mjs';
import {DEPARTURE_STORY,DAWNWELL,FAREWELL} from './departure-story.mjs';
import {environment,length,excursionStatus} from './flight/departure-flight.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label,selected=false)=>`<button data-departure="${esc(action)}"${selected?' aria-pressed="true"':''}>${esc(label)}</button>`;
const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
const group=(...items)=>'<div class="panel-actions">'+items.join('')+'</div>';
const setting=(d,key,title,labels=['Closed','Low','Balanced','Open','High'],hint=null)=>`<fieldset class="departure-setting"><legend>${esc(title)}</legend>${hint?`<p class="departure-setting-hint" data-lift-check="${key}" data-ready="${hint.ok}">${esc(hint.text)}</p>`:''}${group(...labels.map((l,i)=>button('set:'+key+'='+i,l,(key==='otherJet'?starboard(d.bench):key==='bypass'?d.bench.bypass??0:d.bench[key])===i)))}</fieldset>`;
export function departureJournal(sim,id){const d=sim.departure;if(!d.begun&&!d.flags.length)return `<section class="chapter journal-current"><span class="eyebrow">Chapter 2 complete</span><h3>Another dawn</h3><p>Water, wind and stone have led you to a light on Aster. Your next journey begins with a way to reach it.</p><div class="chapter-actions">${button('begin','Begin Chapter Three')}<button data-milestone="rowans-trail">Remember the journey</button></div></section>`;const lead=departureLead(sim),o=departureObjective(d,id);return `<section class="chapter journal-current"><span class="eyebrow">${lead.complete?'Part One complete':'Your current trail · Chapter 3'}</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p><div class="chapter-actions">${button('journal','Read the flight journal')}${o.target?`<button data-secret="${o.target}">Set waypoint ↗</button>`:''}</div>${!d?.begun?button('begin','Begin the next journey'):''}</section>`;}
// Only earned records receive an image URL. Each large print is independent
// of the thumbnails so opening the log does not preload a chapter of art.
const flightArt=[
 ['journey-yard','The hoist rails and workbench beneath the yard’s red flags'],
 ['wayfarer-cabin','Wayfarer with a blue sight glass, paired red boosters and brass landing legs'],
 ['condenser-load','Two pale floats strapped to a green condenser on brass runners'],
 ['ridge-station','The ridge counterweight and two collectors beneath green flags'],
 ['trailjet','Copper thrust units hinged to either side of the leather Trailjet'],
 ['breathing-mantle','The breathing mantle’s reserve bottle, pressure dial and mask'],
 ['aster-shore','An empty brass socket beside the turquoise seam of the stone arch']
];
const shoreArt={
 'shore-rim':'Blue crystals on a sandstone ridge under a thin band of sky',
 'tidal-cleft':'Two high water marks on the walls of the narrow cleft',
 'quiet-receiver':'Two brass arms beneath the receiver’s stone hood',
 'clear-horizon':'A blue and green Aven above the water'
};
function leaf(key,title,art,alt,text,question){
 const src='./assets/'+art;
 return `<details class="log-leaf" data-leaf="${key}">
  <summary><img src="${src}-leaf.webp" width="48" height="48" loading="lazy" alt=""><span>${esc(title)}</span></summary>
  <div class="log-sheet"><img src="${src}-record.webp" width="576" height="576" alt="${esc(alt)}" loading="lazy" decoding="async">
   <div><p>${esc(text)}</p>${question?`<p>${esc(question)}</p>`:''}</div>
  </div>
 </details>`;
}
function conversation(title,lines){
 return `<details class="log-leaf"><summary>${title}</summary>${lines.map(([who,line])=>`<p><strong>${esc(who)}</strong> · ${esc(line)}</p>`).join('')}</details>`;
}
function flightLog(d,id,f,objective,message){
 const work=d.records.map(i=>{
  const {title,investigation}=DEPARTURE_STORY[i];
  if(i===6&&!d.observations.bail)return leaf(i,title,...flightArt[i],'I found a worked lamp seat above the tide.','Return to the stone hollow with the Tide Lantern.');
  const tail=i===2&&!d.flags.includes('air-proof')?'If I shut the outside line, will the cabin hold enough air?':i===6&&d.flags.includes('complete')&&d.observations.ridgeLit?DEPARTURE_STORY[6].dialogue.text:investigation.unknown;
  return leaf(i,title,...flightArt[i],investigation.earned,tail);
 });
 const field=(d.observations.asterField||[]).map(key=>{
  const item=ASTER_FIELDWORK.find(q=>q.id===key);
  return leaf(item.id,item.name,item.id,shoreArt[item.id],item.text);
 });
 const group=(name,items)=>items.length?`<section class="log-section"><h4>${name}</h4>${items.join('')}</section>`:'';
 const links=(objective.target?`<button data-secret="${esc(objective.target)}">Find the next work site ↗</button>`:'')+
  (f?.world==='little-world'?`<button data-secret="craft:${esc(id)}">Find Wayfarer ↗</button>`:'');
 return `<section class="log-heading"><h3>${esc(objective.title)}</h3><p role="status">${esc(message||objective.text)}</p>
  ${links?`<div class="chapter-actions">${links}</div>`:''}</section>`+
  group('Flight notes',work)+
  (d.flags.includes('upper')?finishedTape()+conversation('The tape at Dawnwell',DAWNWELL):'')+
  (d.flags.includes('course')?'<p><strong>'+(d.course==='outer'?'Outer course':'Direct line')+'</strong> · '+(d.course==='outer'?'Coast wide and realign for the cove.':'Brake early for the gap.')+' Return bearing marked for Aven.</p><details class="log-leaf" data-tide><summary>Nori’s tide card</summary><img loading="lazy" width="800" height="480" style="display:block;width:100%;height:auto" src="./assets/tideline.webp" alt="A dashed line leads back to the lighthouse. Mark the way back as carefully as the way out."></details><button data-do="watch-farewell">Return to the farewell</button>'+conversation('Seven friends at the cradle',FAREWELL):'')+group('On Aster',field)+
  '<button class="primary" data-do="resume">Back to exploring</button>';
}
function finishedTape(){
 const marks=(beats,ink)=>beats.map(t=>`<i class="${ink}" style="left:${3+t*94/CALL_END}%"></i>`).join('');
 return `<figure class="receiver-copy"><figcaption>Harbour call and return</figcaption>
  <div role="img" aria-label="Four sent. Five received. Three seconds of silence, then two short marks.">${marks(CALL_OUT,'sent')}${marks(CALL_IN,'reply')}${marks(HELLO,'short')}</div>
  <small>Four out · Five back · Three seconds later, two short marks</small></figure>`;
}
export function departurePanel(sim,id,site='departure-yard',message=''){return '<div class="departure-panel">'+departureContent(sim,id,site,message)+'</div>';}
function departureContent(sim,id,site,message){
 const d=sim.departure,c=departureCrew(sim,id),f=departureCraft(sim,id),has=k=>d.flags.includes(k),act=departureAct(d),a=DEPARTURE_STORY[act];
 const objective=departureObjective(d,id);if(site==='departure-yard'&&has('yard')&&!d.observations.drawing)message=d.observations.crownMounted?'The Crown record slides into place below the old strip.':'The lift held steady. The recorder has power again.';let content=`<p class="instrument-feedback" role="status">${esc(message||objective.text)}</p>`;
 if(site==='journal')return flightLog(d,id,f,objective,message);
 if(c?.active&&f?.mode==='landed'&&f.world==='little-world'&&!has('hop')){
  const proved=has('ground-fire');
  return `<p class="eyebrow">Wayfarer · ${proved?'First hop':'First fire'}</p>
  <h3>${proved?'A sound between burns':'Will both engines answer?'}</h3>
  <p>${proved?'Rise above 12 m. Release thrust and leave the brake alone so the receiver can hear. When you catch the signal, seal the cabin for the ride down.':'The clamps are locked. Hold the rocket button or Space for three seconds. You can stop and start the engines without losing time.'}</p>
  ${proved?group(button('flight:launch','Arm the first hop')):''}
  <button class="primary" data-do="resume">${proved?'Back to the controls':'Take the controls'}</button>
  ${group(button('leave','Step onto Aven'))}`;
 }
 if(c?.active&&f){
  if(has('course')&&f.mode==='landed'&&f.world==='little-world'){
   const {kept}=cabinItems(d,id);
   content+=group(...(kept&1?[]:[button('seat:cedar','Tuck the cedar beside the pinecone')]),...(kept&2?[]:[button('seat:note','Clip the note to the chart')]));
  }
  const shutter=shoreAction(d,f),next=f.mode==='excursion'&&f.world==='aster'?shoreStep(d,f):'';
  if(shutter)content+=button(shutter,shutterLabel(shutter));
  if(next&&!shutter&&!(message||objective.text).includes(next))content+=`<p>${esc(next)}</p>`;
  const e=environment(f.position),status=excursionStatus(f);return content+`<canvas class="departure-course-chart" width="640" height="330" role="img" aria-label="Course and velocity chart"></canvas><div class="route-key"><span>Bearing</span><span>Motion over 4 seconds</span></div><p class="departure-chart-reading"></p><p>On the dial, gold points toward the bearing and blue shows drift. A ring means there’s no turn to make.</p><div class="departure-test-status">${flightTestStatus(d,id).map(([text,done])=>`<p>${done?'✓':'○'} ${esc(text)}</p>`).join('')}</div>`+`<p class="departure-flight-readings">${esc(e.body.name)} · ${esc(f.mode)} · Height above ground ${Math.max(0,e.clearance).toFixed(0)} m · Speed ${length(f.velocity).toFixed(1)}</p><p class="flight-reserves">${flightReserves(f)}</p>${group(...(f.mode==='landed'&&(!has('ridge')||has('pack-proof')&&has('air-proof'))?[button('flight:launch','Launch')]:[]),...(f.mode==='flight'?[button('flight:abort','Recover in the sealed cabin'),...(c.flightTest<6&&f.stage==='attached'?[button('flight:separate','Release recoverable drive stage')]:[])]:[]))}${!has('course')&&[3,4].includes(c.flightTest)?group(button('bearing:test','Face the next receiving area'))+'<p>The dial follows the curve of Aven. Check your clearance as you fly. Near the station, slow to 32 m/s or less and coast.</p>':''}${has('course')&&f.mode!=='excursion'?group(button('bearing:aster','Face Aster approach'),button('bearing:little-world','Face the way home')):''}${f.mode!=='excursion'?group(button('assist',c.assist?'Stabilisation on':'Enable stabilisation',c.assist)):''}${c.changed&&c.callSeconds===CALL_END?finishedTape():''}${f.mode==='pod'?button('flight:return-to-berth','Finish recovery at the safe berth'):''}${f.mode==='landed'&&(f.world==='aster'||has('pack-rig'))?group(button('flight:leave-cabin',f.world==='aster'?'Begin sealed excursion':'Test Trailjet outside the cabin')):''}${f.mode==='landed'&&f.world==='little-world'?button('leave','Step onto Aven'):''}${f.mode==='excursion'?group(button('flight:jump','Jump'),...(f.qualifiedPack?[button('flight:fold-pack',f.packFolded?'Unfold Trailjet':'Fold Trailjet')]:[]),...(f.world==='little-world'&&f.qualifiedPack?[button('assist',c.assist?'Jump brake assist on':'Assist jump braking',c.assist)]:[]),...(f.world==='aster'?[button('marker','Place return marker')]:[]),button('flight:board',status.canBoard?'Board the cabin':'Return beside the cabin to board')):''}${f.mode==='excursion'&&f.world==='aster'?group(...ASTER_FIELDWORK.filter(q=>Math.hypot(...asterFieldTarget(q).map((x,i)=>(x-e.up[i])*140))<6).map(q=>button('field:'+q.id,q.name))):''}${f.mode==='excursion'&&f.world==='little-world'?'<p>At the yard, test the collar for two breaths, then reopen the intake. Brake to a soft landing after a powered hop. Fold both arms before walking through the timber frame.</p>':''}<p>${f.mode==='excursion'?'Walk with the stick. Unfold Trailjet for thrust; brake to settle your motion. Your air and pack power are separate. Return beside the cabin to board and recharge.':'The drive control provides thrust. Steer with the stick. Brake to reduce motion. A quiet coast makes the recorder useful. High recovery keeps the cabin sealed.'}</p><button class="primary" data-do="resume">Return to the controls</button>`;}
 if(site==='departure-ship')content+=`<h3>Wayfarer</h3><p>The craft keeps your last landing position. Board when you are ready.</p>${button('board','Climb into Wayfarer')}`;
 if(site==='departure-yard'){
  if(!has('yard'))return bellDesk(d,id)+group(button('journal','Read the flight journal'),'<button data-do="resume">Back to exploring</button>');
  else if(!d.observations.drawing)return content+recorderDesk(d)+group(button('journal','Read the flight journal'),'<button data-do="resume">Back to exploring</button>');
  else if(!has('frame')){
   const w=d.workshop;
   const crew=Object.keys(d.crew).some(k=>k!==id&&['form','load','roll'].includes(d.crew[k].working));
   const leave=group(...(c?.working&&c.working!=='load'?[button('stop','Pause equipment')]:[]),button('journal','Flight journal'),'<button data-do="resume">Back to exploring</button>');
   if(crew)return '<p class="instrument-feedback">A crewmate has the controls. Take over only when they are ready.</p>'+button('work:'+(w.hoisted?'roll':w.formed?'load':'form'),'Take the controls')+leave;
   if(!w.formed)return `<div class="bell-drawing"><img src="./assets/wayfarer-cabin-record.webp" alt="A small cabin with a round window and two boosters"><p>A window facing the open sky. No name, no destination. Only the curve of a cabin to follow.</p></div><h3>Form the cabin ribs</h3><p>Pull the lever down or hold Space until the copper meets the stop. Seat each bend with Seat or E. Pull back to ease it out.</p>${group(button('work:form','Operate the forming lever'),w.bends[w.jaw]>0?button('rib','Seat this bend'):'',button('assist',c?.assist?'Handling assistance on':'Enable handling assistance',c?.assist))}${message?content:''}${leave}`;
   if(w.hoisted)return `<img class="cart-plate" src="./assets/yard-stock.webp" alt="Wayfarer’s ribs strapped to the cradle"><h3>Bring her to the rails</h3><p>Push forward to roll. Steer sideways to turn in place. Line the wheels up with the brass tracks. Pull back to reverse.</p>${button('work:roll','Guide the loaded cradle')}${leave}`;
   const {fitted}=cabinItems(d,id);
   const parts=['cell','cup','atlas','chart','cone'],names=['Resonance Cell','Listening Cup','Star Atlas','Parallax Chart','Rowan’s pinecone'];
   const items=parts.flatMap((k,i)=>fitted&(1<<i)?[]:[button('seat:'+k,'Place '+names[i])]);
   return frameDesk(d,id,button)+(items.length&&!c?.working?group(...items):'')+leave;
  }
  if(has('condenser')&&!has('cooler'))content+=button('fit-cooler','Fit the recovered condenser');
  if(has('cooler')&&!has('air-bench'))content+=`<h3>Trace the circulation</h3><p>Watch the blue sight glass and follow the water back to the drive.</p>${setting(d,'intake','Cooling intake')}${setting(d,'return','Return line')}${setting(d,'bypass','Bypass',['Open','Closed'])}${d.bench.seal>=2?'<p>Lower union seated.</p>':button('set:seal=2','Lower union · Turn Rook’s wrench clockwise')}${button('work:cool','Run the cooling load')}`;
  if(has('air-bench')&&!has('air-proof'))content+=`<h3>Prove independent air</h3><p>Seal the joint, establish flow and close the outside intake. The reserve must hold with the intake isolated.</p>${setting(d,'seal','Joint seal')}${setting(d,'return','Regulator flow')}${setting(d,'intakeClosed','Outside intake',['Open','Mostly open','Half closed','Isolated','Isolated and checked'])}${button('work:air','Run the sealed-circuit test')}`;
  if(has('frame')){
   const recover=f?.world==='little-world'&&f.mode==='landed'&&f.homeBerth?button('recall','Recover landed craft to yard'):'';
   if(!has('ground-fire'))return `<div class="bell-drawing"><img src="./assets/wayfarer-cabin-record.webp" alt="Wayfarer’s cabin"><p>The curve on the page is a cabin now. Time to hear her engines.</p></div><h3>First fire</h3><p>${esc(objective.text)}</p>${group(button('board','Climb into Wayfarer'),recover)}${group(button('journal','Flight journal'),'<button data-do="resume">Back to exploring</button>')}`;
   content+=group(button('board','Climb into Wayfarer'),recover);
  }
  if(has('rehearsal'))content+=`<h3>Eira’s parallax chart</h3><p>The coastal trace, ridge sighting and orbital bearing cross in one narrow bay. The signal comes from beyond the cliffs.</p><p>Trace either course from Aven to Aster, then trace the dotted return to Aven. You can also tap a course and tap Aven. Use the arrow keys to choose, then Enter to mark the return.</p>${group(button('course:outer','Wide outer approach'),button('course:direct','Direct approach'))}`;
 }
 if(site==='departure-tidal'&&has('hop')){
  if(has('condenser'))content=`<h3>Condenser recovered</h3><p>${esc(objective.text)}</p>`;
  else{
   const h=haulReading(d,id);
   const path=d.route==='shelter'?'Follow the gold arrows, then turn right between the blue fins.':'Follow the gold arrows straight past the last pair of lights.';
   content=`<h3>Bring the condenser into the light</h3>${group(button('route:shelter','Sheltered passage',d.route==='shelter'),button('route:current','Service rail',d.route==='current'))}
    <p>${path} Stay within five metres of the load.</p>
    <div class="instrument-feedback haul-gauge"><strong data-haul-level>${h.level} · ${h.trend}</strong>
    <div class="haul-track" aria-hidden="true"><i style="left:${d.machine.float*25}%"></i></div>
    <div role="status" data-haul-hint>${h.hint}</div>
    ${h.working?`<button data-do="hold-lift"${d.bench.return===d.bench.intake?' disabled':''}>Match valves · hold lift</button>`:''}</div>
    ${setting(d,'seal','Load sling',['Loose','Hooked','Secured','Tensioned','Checked'])}
    ${setting(d,'intake','Lift bladder intake')}${setting(d,'return','Bladder release')}
    ${h.working?'':button('work:float','Take the haul line')}`;
  }
 }

 if(site==='departure-ridge'){
  if(!has('coast')||has('pack-rig')){
   content=`<h3>${has('pack-rig')?'Both tests complete':'Waiting for the coast flight'}</h3><p>${esc(objective.text)}</p>`;
  }else{
   const r=ridgeReading(sim,id),got=r.got;
   content=`<section class="instrument-feedback ridge-gauge">
    <strong data-ridge-title>${esc(r.label)}</strong><div class="ridge-strip" aria-hidden="true"><i style="width:${r.progress}%"></i></div>
    <p role="status" data-ridge-hint>${esc(r.hint)}</p></section>`;
   if(r.source&&!r.busy)content+=button('fit-drive',r.source==='spare'?'Fit Rook’s spare drive':'Move the Sunspindle drive to the harness');
   else if(r.pack)content+='<h3>A smaller pair of wings</h3><p>Both wind tests held. Now load the Trailjet harness. Slide each nozzle towards the body. The needle shows the pull. Lock the catch under power.</p>';
   else content+=`<p class="ridge-pair">${got.includes('lee')?'✓':'○'} Lee &nbsp; · &nbsp; ${got.includes('windward')?'✓':'○'} Windward</p>`;
   if(r.next&&!r.busy)content+='<p>Only the outer ends count. Your settings travel with you.</p><button class="primary" data-do="resume">Walk to the next mark</button>';
   else if(!r.busy&&!r.source){
    content+=r.running?'<p>Test running. Adjust the controls as the load settles.</p>':button('work:'+r.job,r.pack?'Load the harness':'Test the moving load');
    content+=r.pack?setting(d,'jet','Left slide',['Outer','Middle','Inner'])+setting(d,'otherJet','Right slide',['Outer','Middle','Inner'])+setting(d,'latch','Folded latch',['Open','Resting','Engaged','Locked','Secured']):
     setting(d,'collector','Collector balance',['Far left','Left','Balanced','Right','Far right'])+
     setting(d,'reserve','Power reserve',['Empty','Low','Half','High','Full'])+
     setting(d,'yaw','Nose trim',['Lowest','Low','Centre','High','Highest'])+
     setting(d,'damping','Damping',['Off','Light','Medium','Firm','Full']);
   }
   if(c?.working)content+=button('stop','Pause equipment');
  }
  return content+group(button('journal','Read the flight journal'))+(content.includes('data-do="resume"')?'':'<button class="primary" data-do="resume">Back to exploring</button>');
 }
 content+=`${site==='departure-tidal'||site==='departure-yard'&&!has('yard')?'':`<div class="departure-readings" role="status"><p>Load ${(d.machine.load*100).toFixed(0)}% · Sway ${d.machine.sway.toFixed(2)} · Loop ${Math.round((d.machine.coolant??0)*100)}% · Temperature ${d.machine.temperature.toFixed(0)} · Air ${(d.machine.pressure*100).toFixed(0)}%</p><p>Lift ${d.machine.float.toFixed(1)} · Condenser travel ${(d.machine.cargo*100).toFixed(0)}%</p></div>`}${group(button('stop','Pause equipment'),button('journal','Read the flight journal'))}<button class="primary" data-do="resume">Back to exploring</button>`;
 return content;
}
function flightReserves(f){
 return `Heat ${f.heat.toFixed(0)}° · Air ${f.air.toFixed(0)}% · Pack ${f.pack.toFixed(0)}% · Drive ${f.reserve.toFixed(0)}%`;
}
export function paintDepartureReadings(root,sim,id){
 const d=sim.departure,m=d.machine;
 paintLiftFeedback(root,d,id);
 const load=root.querySelector('[data-proof]');
 if(load){
  const {progress,tilt,hint}=balance(d);
  setText(load,progress+'%');setText(root.querySelector('[data-level]'),hint);
  const cart=root.querySelector('.truss img');
  cart.style.transform='translateY('+(-progress*.09)+'%) rotate('+tilt.toFixed(1)+'deg)';
 }
 wireLamp(root);
 const bar=root.querySelector('.ridge-strip i');
 if(bar){
  const r=ridgeReading(sim,id);
  setText(root.querySelector('[data-ridge-title]'),r.label);
  setText(root.querySelector('[data-ridge-hint]'),r.hint);
  const width=r.progress+'%';
  if(bar.style.width!==width)bar.style.width=width;
 }
 const track=root.querySelector('.haul-track i');
 if(track){
  const h=haulReading(d,id);
  setText(root.querySelector('[data-haul-level]'),h.level+' · '+h.trend);
  setText(root.querySelector('[data-haul-hint]'),h.hint);
  const at=(m.float*25).toFixed(1)+'%';
  if(track.dataset.at!==at){track.dataset.at=at;track.style.left=at;}
 }
 const el=root.querySelector('.departure-readings');
 if(el)setText(el,`Load ${Math.round(m.load*100)}% · Sway ${m.sway.toFixed(2)} · Loop ${Math.round((m.coolant??0)*100)}% · Temperature ${Math.round(m.temperature)}° · Air ${Math.round(m.pressure*100)}% · Lift ${m.float.toFixed(1)} · Load travel ${Math.round(m.cargo*100)}%`);
 const status=root.querySelector('.departure-flight-readings');
 if(!status)return;
 const f=departureCraft(sim,id);
 if(!f)return;
 const nav=departureHud(d,id,sim.world),e=environment(f.position);
 paintDepartureChart(root.querySelector('.departure-course-chart'),f,nav);
 setText(root.querySelector('.departure-chart-reading'),`Projected miss ${nav.closest.toFixed(0)} m · Braking distance ${nav.brakeDistance.toFixed(0)} m${nav.scope==='local'?' · Local surface view':` · Chart-plane offset ${Math.abs(f.position[2]).toFixed(0)} m`}`);
 setText(root.querySelector('.flight-reserves'),flightReserves(f));
 setText(status,`${e.body.name} · ${f.mode} · Clearance ${e.clearance.toFixed(0)} m · Speed ${nav.speed.toFixed(1)} m/s · ${nav.target} ${nav.range.toFixed(0)} m · Closing ${nav.closing.toFixed(1)} m/s. ${nav.maneuver}`);
}
