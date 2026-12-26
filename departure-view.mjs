import {ridgeReading} from './ridge-feedback.mjs';
import {haulReading} from './haul-feedback.mjs';
import {liftFeedback,paintLiftFeedback} from './departure-lift-feedback.mjs';
import {workshopGuidance} from './departure-workshop.mjs';
import {ASTER_FIELDWORK,asterFieldTarget} from './departure-fieldwork.mjs';
import {paintDepartureChart} from './departure-chart.mjs';
import {departureObjective,flightTestStatus} from './departure-objectives.mjs';
import {pilotGuidance as departureHud} from './flight-dial.mjs';
import {departureLead,departureCraft,departureCrew,departureAct} from './departure.mjs';
import {DEPARTURE_STORY} from './departure-story.mjs';
import {environment,length,excursionStatus} from './departure-flight.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label,selected=false)=>`<button data-departure="${esc(action)}"${selected?' aria-pressed="true"':''}>${esc(label)}</button>`;
const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
const group=(...items)=>'<div class="panel-actions">'+items.join('')+'</div>';
const setting=(d,key,title,labels=['Closed','Low','Balanced','Open','High'],hint=null)=>`<fieldset class="departure-setting"><legend>${esc(title)}</legend>${hint?`<p class="departure-setting-hint" data-lift-check="${key}" data-ready="${hint.ok}">${esc(hint.text)}</p>`:''}${group(...labels.map((l,i)=>button('set:'+key+'='+i,l,d.bench[key]===i)))}</fieldset>`;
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
   <div><p>${esc(text)}</p><p>${esc(question)}</p></div>
  </div>
 </details>`;
}
function flightLog(d,id,f,objective,message){
 const work=d.records.map(i=>{
  const {title,investigation}=DEPARTURE_STORY[i];
  return leaf(i,title,...flightArt[i],investigation.earned,investigation.unknown);
 });
 const field=(d.observations.asterField||[]).map(key=>{
  const item=ASTER_FIELDWORK.find(q=>q.id===key);
  return leaf(item.id,item.name,item.id,shoreArt[item.id],item.text,item.conclusion);
 });
 const group=(name,items)=>items.length?`<section class="log-section"><h4>${name}</h4>${items.join('')}</section>`:'';
 const links=(objective.target?`<button data-secret="${esc(objective.target)}">Find the next work site ↗</button>`:'')+
  (f?.world==='little-world'?`<button data-secret="craft:${esc(id)}">Find Wayfarer ↗</button>`:'');
 return `<section class="log-heading"><h3>${esc(objective.title)}</h3><p role="status">${esc(message||objective.text)}</p>
  ${links?`<div class="chapter-actions">${links}</div>`:''}</section>`+
  group('Flight notes',work)+group('On Aster',field)+
  '<button class="primary" data-do="resume">Back to exploring</button>';
}
const trace=(title,beats)=>`<figure class="departure-trace"><figcaption>${esc(title)}</figcaption><div class="departure-beats" aria-label="Marks at ${beats.join(', ')}">${Array.from({length:11},(_,i)=>`<span class="${beats.includes(i)?'beat':''}" aria-hidden="true">${beats.includes(i)?'│':'·'}</span>`).join('')}</div></figure>`;
export function departurePanel(sim,id,site='departure-yard',message=''){return '<div class="departure-panel">'+departureContent(sim,id,site,message)+'</div>';}
function departureContent(sim,id,site,message){
 const d=sim.departure,c=departureCrew(sim,id),f=departureCraft(sim,id),has=k=>d.flags.includes(k),act=departureAct(d),a=DEPARTURE_STORY[act];
 const objective=departureObjective(d,id);if(site==='departure-yard'&&!has('yard')){if(!message)message='Start the lift test once, then adjust the settings while it runs.';if(c?.working==='lift'&&message==='Adjustment set. Run the load and watch what changes.')message='Adjustment set. The test is still running; watch its response.';}if(site==='departure-yard'&&has('yard')&&c?.working==='lift'&&!d.observations.crownMounted)message='The lift held steady. The yard is ready; the recorder has power again.';let content=`<p class="instrument-feedback" role="status">${esc(message||objective.text)}</p>`;
 if(site==='journal')return flightLog(d,id,f,objective,message);
 if(c?.active&&f){const e=environment(f.position),status=excursionStatus(f);return content+`<canvas class="departure-course-chart" width="640" height="330" role="img" aria-label="Course and velocity chart"></canvas><div class="route-key"><span>Bearing</span><span>Motion over 4 seconds</span></div><p class="departure-chart-reading"></p><p>On the dial, gold points toward the bearing and blue shows drift. A ring means there’s no turn to make.</p><div class="departure-test-status">${flightTestStatus(d,id).map(([text,done])=>`<p>${done?'✓':'○'} ${esc(text)}</p>`).join('')}</div>`+`<p class="departure-flight-readings">${esc(e.body.name)} · ${esc(f.mode)} · Height above ground ${Math.max(0,e.clearance).toFixed(0)} m · Speed ${length(f.velocity).toFixed(1)}</p><p class="flight-reserves">${flightReserves(f)}</p>${group(...(f.mode==='landed'?[button('flight:launch','Launch')]:[]),...(f.mode==='flight'?[button('flight:abort','Recover in the sealed cabin'),...(f.stage==='attached'?[button('flight:separate','Release recoverable drive stage')]:[])]:[]))}${!has('course')&&[3,4].includes(c.flightTest)?group(button('bearing:test','Face the next receiving area'))+'<p>The dial follows the curve of Aven. Check your clearance as you fly. Near the station, slow to 32 m/s or less and coast.</p>':''}${has('course')&&f.mode!=='excursion'?group(button('bearing:aster','Face Aster approach'),button('bearing:little-world','Face the way home')):''}${f.mode!=='excursion'?group(button('assist',c.assist?'Stabilisation on':'Enable stabilisation',c.assist),...((c.flightTest>=5||has('course'))?[button('listen:reference','Send reference, then listen'),button('listen:changed','Change interval, then listen')]:[])):''}${c.reference?trace('Reference · received return',[0,2,5,8]):''}${c.changed?trace('Changed interval · received return',[0,3,5,9]):''}${f.mode==='pod'?button('flight:return-to-berth','Finish recovery at the safe berth'):''}${f.mode==='landed'&&(f.world==='aster'||has('pack-rig'))?group(button('flight:leave-cabin',f.world==='aster'?'Begin sealed excursion':'Test Trailjet outside the cabin')):''}${f.mode==='landed'&&f.world==='little-world'?button('leave','Step onto Aven'):''}${f.mode==='excursion'?group(button('flight:jump','Jump'),button('flight:fold-pack',f.packFolded?'Unfold Trailjet':'Fold Trailjet'),button('marker','Place return marker'),button('inspect-shore','Examine the worked shore'),button('flight:board',status.canBoard?'Board the cabin':'Return beside the cabin to board')):''}${f.mode==='excursion'&&f.world==='aster'?group(...ASTER_FIELDWORK.filter(q=>Math.hypot(...asterFieldTarget(q).map((x,i)=>(x-e.up[i])*140))<6).map(q=>button('field:'+q.id,q.name))):''}${f.mode==='excursion'&&f.world==='little-world'?'<p>At the yard, pass through the narrow wooden frame with Trailjet folded. Walk and jump, unfold for a short powered lift, brake, then fold and settle back onto the ground.</p>':''}<p>${f.mode==='excursion'?'Walk with the stick. Unfold Trailjet for thrust; brake to settle your motion. Your air and pack power are separate. Return beside the cabin to board and recharge.':'The drive control provides thrust. Steer with the stick. Brake to reduce motion. A quiet coast makes the recorder useful. High recovery keeps the cabin sealed.'}</p><button class="primary" data-do="resume">Return to the controls</button>`;}
 if(site==='departure-ship')content+=`<h3>Wayfarer</h3><p>The craft keeps your last landing position. Board when you are ready.</p>${button('board','Climb into Wayfarer')}`;
 if(site==='departure-yard'){
  if(!has('yard')){const lift=liftFeedback(d,id);content=content.replace('instrument-feedback','instrument-feedback departure-yard-note');content+=`<h3>Make the yard useful</h3><p>The slip is sheltered but its drain has silted. The terrace catches more wind. Either can carry the craft once its footing and haul line are sound.</p>${group(button('pad:slip','Sheltered slip',d.pad==='slip'),button('pad:terrace','Open terrace',d.pad==='terrace'))}${setting(d,'drain','Drain outlet',undefined,lift.checks.drain)}${setting(d,'foot','Adjustable footing',['Lowest','Low','Level terrace','Level slip','Highest'],lift.checks.foot)}${setting(d,'line','Haul-line balance',undefined,lift.checks.line)}<section class="departure-lift-feedback" data-lift-feedback aria-label="Lift test"><div role="status" aria-live="polite" aria-atomic="true"><h4 data-lift-title>${lift.title}</h4><p data-lift-detail>${lift.detail}</p></div><dl class="departure-lift-meters"><div><dt>Weight raised</dt><dd data-lift-load>${lift.load}%</dd></div><div><dt>Steady hold</dt><dd data-lift-hold>${lift.hold}%</dd></div></dl></section><button data-departure="work:lift"${lift.running?' disabled':''}>${lift.running?'Lift test running':'Lift the test weight'}</button><p class="departure-lift-help">${lift.running?'The test keeps running as you adjust it. Use Pause equipment below to stop.':'Start the test once. Watch the checks; you can adjust the controls while it runs.'}</p>`;}
  else if(!d.observations.drawing)content+=`<h3>A strip beside the lift</h3><p>The recorder has power again. Your Crown record fits its brass guide. A stiff paper flap conceals part of the drawing.</p>${group(button('recorder:crown','Seat the Crown record'),button('recorder:lamp','Tilt the drafting lamp'))}`;
  else if(!d.workshop.formed)content+=`<h3>Form the cabin ribs</h3><p>The reusable jig carries a chalk profile. Bend the stock at its three marked positions. Close the panel to operate the lever. The template stop keeps the bend true; release the lever before seating it. Offcuts stay in the stock rack.</p><p>${esc(workshopGuidance(d.workshop,'form'))}</p>${group(button('work:form','Operate the forming lever'),button('rib','Seat this bend'),button('assist',c?.assist?'Handling assistance on':'Enable handling assistance',c?.assist))}`;
  else if(d.workshop.hoisted&&!has('frame'))content+=`<h3>Give the long load room</h3><p>The balanced frame is on the yard’s powered cradle. Use its remote tiller to steer it around the workshop and posts, then straighten it over the two brass launch marks. Push the stick forward to roll, sideways to steer, and pull back to reverse. The whole load must clear the turn.</p>${button('work:roll','Guide the loaded cradle')}`;
  else if(!has('frame'))content+=`<h3>Give the cabin a frame</h3><p>Fit the diagonal braces, choose a mount arrangement, then balance the suspended load. The movement of the frame shows whether its load is supported.</p>${group(button('arrangement:balanced','Centred cabin',d.arrangement==='balanced'),button('arrangement:supplies','Room for supplies',d.arrangement==='supplies'))}${setting(d,'brace','Frame bracing',['Open bay','One brace','Cross brace','Twin brace','Full bracing'])}${setting(d,'mount','Drive mount position',['Unfitted','Low cradle','Mid cradle','High cradle','Top cradle'])}${setting(d,'trim','Suspension trim')}${button('work:load','Hoist and check the load')}`;
  if(has('condenser')&&!has('cooler'))content+=button('fit-cooler','Fit the recovered condenser');
  if(has('cooler')&&!has('air-bench'))content+=`<h3>Trace the circulation</h3><p>The loop should carry heat away and return freely. A leak at the loose joint interrupts the circulation.</p>${setting(d,'intake','Cooling intake')}${setting(d,'return','Return line')}${setting(d,'seal','Joint seal',['Loose','Leaking','Seated','Sealed','Sealed and checked'])}${button('work:cool','Run the cooling load')}`;
  if(has('air-bench')&&!has('air-proof'))content+=`<h3>Prove independent air</h3><p>Seal the joint, establish flow and close the outside intake. The reserve must hold with the intake isolated.</p>${setting(d,'seal','Joint seal')}${setting(d,'return','Regulator flow')}${setting(d,'intakeClosed','Outside intake',['Open','Mostly open','Half closed','Isolated','Isolated and checked'])}${button('work:air','Run the sealed-circuit test')}`;
  if(has('frame'))content+=group(button('board','Climb into Wayfarer'),button('recall','Recover landed craft to yard'),button('stop','Pause the bench'));
  if(has('rehearsal'))content+=`<h3>Choose your departure</h3>${trace('Coastal pass · beyond the local cliff',[0,2,5,8])}${trace('Upper air · a changed response',[0,3,5,9])}<p>The edge-of-space bearing agrees with these independent records. It points to a shore, not to a person.</p><p>The independent records overlap near an Aster shore. The wider approach leaves more correction room; the direct route asks for earlier braking. Both keep a way home.</p>${group(button('course:outer','Wide outer approach'),button('course:direct','Direct approach'))}`;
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
   if(r.pack)content+='<h3>A smaller pair of wings</h3><p>Both wind tests held. Now load the Trailjet harness. The counterweight simulates lighter gravity, but we still need to test it in flight.</p>';
   else content+=`<p class="ridge-pair">${got.includes('lee')?'✓':'○'} Lee &nbsp; · &nbsp; ${got.includes('windward')?'✓':'○'} Windward</p>`;
   if(r.next&&!r.busy)content+='<p>Only the outer ends count. Your settings travel with you.</p><button class="primary" data-do="resume">Walk to the next mark</button>';
   else if(!r.busy){
    content+=r.running?'<p>Test running. Adjust the controls as the load settles.</p>':button('work:'+r.job,r.pack?'Load the harness':'Test the moving load');
    content+=r.pack?setting(d,'jet','Paired jet balance')+setting(d,'latch','Folded latch',['Open','Resting','Engaged','Locked','Secured']):
     setting(d,'collector','Collector balance',['Far left','Left','Balanced','Right','Far right'])+
     setting(d,'reserve','Power reserve',['Empty','Low','Half','High','Full'])+
     setting(d,'yaw','Nose trim',['Lowest','Low','Centre','High','Highest'])+
     setting(d,'damping','Damping',['Off','Light','Medium','Firm','Full']);
   }
   if(c?.working)content+=button('stop','Pause equipment');
  }
  return content+group(button('journal','Read the flight journal'))+(content.includes('data-do="resume"')?'':'<button class="primary" data-do="resume">Back to exploring</button>');
 }
 content+=`${site==='departure-tidal'||site==='departure-yard'&&!has('yard')?'':`<div class="departure-readings" role="status"><p>Load ${(d.machine.load*100).toFixed(0)}% · Sway ${d.machine.sway.toFixed(2)} · Temperature ${d.machine.temperature.toFixed(0)} · Air ${(d.machine.pressure*100).toFixed(0)}%</p><p>Lift ${d.machine.float.toFixed(1)} · Condenser travel ${(d.machine.cargo*100).toFixed(0)}%</p></div>`}${group(button('stop','Pause equipment'),button('journal','Read the flight journal'))}<button class="primary" data-do="resume">Back to exploring</button>`;
 return content;
}
function flightReserves(f){
 return `Heat ${f.heat.toFixed(0)}° · Air ${f.air.toFixed(0)}% · Pack ${f.pack.toFixed(0)}% · Drive ${f.reserve.toFixed(0)}%`;
}
export function paintDepartureReadings(root,sim,id){
 const d=sim.departure,m=d.machine;
 paintLiftFeedback(root,d,id);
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
 if(el)setText(el,`Load ${Math.round(m.load*100)}% · Sway ${m.sway.toFixed(2)} · Temperature ${Math.round(m.temperature)}° · Air ${Math.round(m.pressure*100)}% · Lift ${m.float.toFixed(1)} · Load travel ${Math.round(m.cargo*100)}%`);
 const status=root.querySelector('.departure-flight-readings');
 if(!status)return;
 const f=departureCraft(sim,id);
 if(!f)return;
 const nav=departureHud(d,id),e=environment(f.position);
 paintDepartureChart(root.querySelector('.departure-course-chart'),f,nav);
 setText(root.querySelector('.departure-chart-reading'),`Projected miss ${nav.closest.toFixed(0)} m · Braking distance ${nav.brakeDistance.toFixed(0)} m${nav.scope==='local'?' · Local surface view':` · Chart-plane offset ${Math.abs(f.position[2]).toFixed(0)} m`}`);
 setText(root.querySelector('.flight-reserves'),flightReserves(f));
 setText(status,`${e.body.name} · ${f.mode} · Clearance ${e.clearance.toFixed(0)} m · Speed ${nav.speed.toFixed(1)} m/s · ${nav.target} ${nav.range.toFixed(0)} m · Closing ${nav.closing.toFixed(1)} m/s. ${nav.maneuver}`);
}
