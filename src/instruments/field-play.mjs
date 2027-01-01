import {feelBrass,listenLens} from '../story/chapter-two/heights/resonate.mjs';
import {porthole} from './porthole.mjs';
import {chartBench} from './chartbench.mjs';
import {rush} from '../story/chapter-two/coast/tide-rush.mjs';
import {turns,latchAt,windBy,chainGroan} from '../story/chapter-two/coast/ratchet.mjs';
import {watchState,prepareWatch,watchAction} from './nightwatch.mjs';
import {benchState,pumpAction,pumpPull,pumpView,samePumpControl} from '../story/chapter-three/workshop/bellows.mjs';
import {terrace,prepareSight,sightCamera,pan,slide,geometry,pinTurn} from '../story/chapter-two/heights/swallow.mjs';
import {fittingScale,fittingMotion,fitStep,glassState,prepareGlass,linkGlass,indexRim,pressGlass,moveRim} from '../story/chapter-one/starglass.mjs';
import {chimeMode,prepareChime,moveChime,setChime,testFork,ratchetSound,flueBreath,winchAt,glideAt} from '../story/chapter-two/heights/chime.mjs';
import {prepareReef,beatAt,pull,isReef,pose,frameRig} from '../story/chapter-one/tideglass/nacre.mjs';
import {sheet,paper,stroke,charcoalStatus} from '../story/chapter-two/charcoal.mjs';
import {step,millLayout,grasp,crank,loadedAngle,millCurrent} from '../story/chapter-one/clover/rain-mill.mjs';
// Field instruments share the simulation's existing action dispatcher. The source
// buttons remain the network capability list, never a second copy of puzzle state.
import * as T from '../../vendor/three.module.min.js';
import {tangentBasis} from '../world/world-data.mjs';
import {cabinItems,departureSites} from '../story/chapter-three/departure.mjs';
import {liftFeedback} from '../story/chapter-three/workshop/departure-lift-feedback.mjs';
import {prepareGust,gustView,moveGust,gustAction} from '../story/chapter-two/heights/gust.mjs';
import {haulReading} from '../story/chapter-three/workshop/haul-feedback.mjs';
import {balance} from '../story/chapter-three/workshop/copperbend.mjs';
import {sessionCrown,prepareCrown,crownPick,crownMotion,displayCrown,strikeCrown} from '../story/chapter-one/tideglass/sounders.mjs';
import {setCrown} from '../movement/swift-mount.mjs';
import {drawField} from '../art/field-art.mjs';

export const ready=new Promise((resolve,reject)=>{
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL('../styles/field-play.css',import.meta.url);
 link.onload=resolve;link.onerror=reject;document.head.append(link);
});
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const words=e=>(e?.getAttribute('aria-label')||e?.textContent||'').trim().replace(/\s+/g,' ');
const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const labels={bypass:'Bypass',balance:'Level',housing:'Sight base',foot:'Footing',line:'Haul line',trim:'Trim',brace:'Bracing',mount:'Mount',intake:'Intake',intakeClosed:'Isolation',return:'Return',seal:'Seal',drain:'Drain',reserve:'Reserve',collector:'Collector',yaw:'Nose trim',damping:'Damping',jet:'Left slide',otherJet:'Right slide',latch:'Latch'};
const short={ 'work:cool':'Run pump','work:air':'Test seal','work:lift':'Raise bell','work:load':'Lift cabin','work:steer':'Test load','work:pack':'Load harness','work:float':'Take line',stop:'Pause',board:'Board Wayfarer','fit-cooler':'Fit condenser','recorder:crown':'Insert record','recorder:lamp':'Tilt lamp',confirm:'Record match',baseline:'Send original',change:'Send change',sight:'Fit sight',unlock:'Unlock',record:'Record',observe:'Observe'};
const text=(node)=>short[keyOf(node)]||words(node);
function keyOf(b){
 const d=b.dataset;
 return d.departure||d.heights?.split(':')[1]||d.investigation?.split(':')[1]||d.observatory?.slice(d.observatory.indexOf(':')+1)||d.coastal?.split(':')[1]||Object.entries(d)[0]?.join(':')||'';
}

export function play({panel,site,kind,read,id,exit,cue,scratch,hear,aimCrown,surveyView,takeSurvey,refreshSurvey,practice=false}){
 const body=panel.querySelector('#panel-content'),one=s=>body.querySelector(s),all=s=>[...body.querySelectorAll(s)];
 const root=document.createElement('section');
 root.id='instrument';root.setAttribute('aria-label','Field controls');
 root.innerHTML=`<div class="head"><button class="back" aria-label="Return">←</button><div class="region"></div><div class="name"></div><div class="hint"></div><button class="help" aria-label="Instructions and alternate controls">?</button></div>
 <div class="glass"><canvas aria-hidden="true"></canvas><div class="keys"></div></div>
 <div class="read" role="status"></div><div class="commands"></div>
 <div class="guide" hidden></div>`;
 const el=s=>root.querySelector(s),canvas=el('canvas'),keys=el('.keys'),guide=el('.guide'),commands=el('.commands');
 const abort=new AbortController(),listen=(node,type,cb)=>node.addEventListener(type,cb,{signal:abort.signal});
 const reef=isReef(site);
 const sight=site==='ridge-survey'?terrace(read().world,surveyView||{angle:170,reference:'ridge'}):null;
 const crown=site==='northlight-secret'?sessionCrown(read().world):null;
 const watch=kind==='telescope'?watchState():null;
 const glass=site==='sunstone-secret'?glassState():null;
 const chime=chimeMode(site),ram={peg:Math.max(0,read().heights?.sent??0),wait:0,replyAt:0};
 if(chime)root.dataset.chime='';
 let mount,voice,track=1,signalKey=null,started=-Infinity;
 function silence(){voice?.stop();voice=null;started=-Infinity}
 function soundSignal(m,harbour=false){
  silence();
  if(!m.signal&&!harbour)return;
  track=harbour?0:1;
  const key=harbour?'harbour-pulse':m.mode==='well'?'reef-response':m.matched?'harbour-pulse':m.signal[1]===3?'reef-pulse-wide':'reef-pulse-close';
  started=performance.now();
  voice=hear?.(key);
 }
 const waitingForDoor=site==='whisperfall-inlet'&&!read().investigation.opened;
 let openedAt=null,curtain=null,fittings=null,stoppedAt=-Infinity;
 function resist(){
  const now=performance.now();
  if(now-stoppedAt>420)cue('heights-mechanism');
  stoppedAt=now;dirty=true;
 }
 const page=site==='whisperfall-panel'?paper():null;
 let releaseAt=null;
 const openedJet={released:true};
 const fitted=()=>releaseAt!==null&&(reduced.matches||performance.now()-releaseAt>880);
 function unclip(){
  if(!state?.gust?.complete||releaseAt!==null)return;
  releaseAt=performance.now();dirty=true;cue('departure-fit');
 }
 let pulled=0,freed=false;
 let listener,bench,ledge,passed='';
 function beyond(){passed=state.phase;dirty=true;commandIndex=0}
 let wind=0,auto=false,requested=0,lastPaint=0,raf,dirty=true,next=0,state,gesture,mode='',listKey='',commandIndex=0,flash=0,optical=false,notice='',until=0,prev='',activeDial=0,art={},width=0,height=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const millAxis=new T.Vector3(),lens=new T.PerspectiveCamera(43,1,.05,1300),v=new T.Vector3(),normal=new T.Vector3(),x=new T.Vector3(),z=new T.Vector3(),anchor=new T.Vector3();
 const source=()=>all('button').filter(b=>!b.matches('[data-do=resume],.yard-strip'));
 const by=k=>source().find(b=>keyOf(b)===k);
 function fire(k,from){
  const b=by(k);
  if(!b&&crown&&mode==='crown'&&state.stage==='point'&&/^aim=\d{1,3}$/.test(k)){
   // One command per release, never a stream of pointer positions.
   aimCrown?.(k);dirty=true;return;
  }
  if(!b||b.disabled)return;
  if(mode==='ram'&&(k==='change'||k==='baseline'))ram.called=performance.now();
  if(mode==='windlass'){
   if(k==='2'){
    ram.start=from??state.dials[0].value;
    ram.slip=performance.now()-(reduced.matches?620:0);
    cue('wheel-slip',ratchetSound);
   }else ram.slip=0;
  }
  if(sight){until=0;if(k.startsWith('survey'))cue('heights-mechanism')}
  if(reef&&k.startsWith('coastListen')&&state.signal){soundSignal(state);return}
  if(k.startsWith('obsLens'))optical=true;
  if(k.startsWith('obsFrame')||k.startsWith('obsPlate')||k.startsWith('register=')||k.startsWith('compare='))optical=false;
  if(k.startsWith('set:')&&b.getAttribute('aria-pressed')==='true')return;
  if(glass&&k.startsWith('obsPlate:'))cue('observatory-fit');
  if(k==='tear-first'||k==='tear-second')scratch?.(.96);
  else if(mode==='release')cue('heights-mechanism');
  else if(state?.gust||state?.pump)cue(k==='fit-drive'?'departure-fit':k.startsWith('work:')?'departure-rig':state?.pump&&k==='set:seal=2'?'tighten':k==='fit-cooler'?'departure-fit':'heights-mechanism');
  else if(!chime&&mode!=='ledge'&&!watch&&!sight&&!glass&&!crown&&!reef&&kind!=='investigation'&&!k.startsWith('coastListen'))cue('reef-vane');
  flash=performance.now();
  b.click();dirty=true;
 }
 function guideOpen(open){
  ledge?.cancel();bench?.cancel();cancel();guide.hidden=!open;if(open){
   silence();
   if(mode==='survey')refreshSurvey?.();
   if(crown?.voice){crown.voice.stop();crown.voice=null}
  }
  for(const n of root.children)if(n!==guide)n.inert=open;
  if(!open){el('.help').focus({preventScroll:true});return}
  const back=document.createElement('button');back.textContent='← Return to the instrument';back.onclick=()=>guideOpen(false);
  guide.replaceChildren(back);
  if(state.gust?.source&&!state.gust.walk){
   const help=document.createElement('p');
   help.textContent=state.hint+' Drag the crystal to the brass socket above the catch, or select the crystal and then the socket. Use the arrows and Enter, or press E to lift and E again to fit.';
   guide.append(help);back.focus({preventScroll:true});guide.scrollTop=0;return;
  }
  if(mode==='crown'&&state.stage!=='saved'){
   const help=document.createElement('p');
   help.textContent=state.hint+' Drag the part into place, or select it and then its destination. Arrow keys move focus. Enter selects. On the fork, left and right turn the arm.';
   guide.append(help);back.focus({preventScroll:true});guide.scrollTop=0;return;
  }
  if(mode==='ledge'){
   const p=document.createElement('p');
   p.textContent='Drag a loose object into place or tap it and then the gold ring. Use the arrow keys to choose and Enter to fit. Touch an object on the ledge to inspect it.';
   guide.append(p);
  }
  if(mode==='course'){
   const p=document.createElement('p');
   p.textContent='Three bearings cross at Aster’s bay. Take the blue outer course for cooler burns and more room to turn. The shorter red line uses less fuel and needs earlier braking. Draw either line to Aster or tap its name. Follow the green dots back to Aven to keep the plan. With a keyboard, use ← or → to choose, then Enter to mark the return.';
   guide.append(p);back.focus({preventScroll:true});return;
  }
  const seen=new Set();
  for(const n of all('h3,p,summary,button,figcaption,[data-level],.scope-sequence,.bell-message,.pulse-track,.departure-beats')){
   if(n.matches('[data-do=resume],.yard-strip')||n.closest('button')!==null&&!n.matches('button'))continue;
   let label=words(n);if(!label||seen.has(label)&&!n.matches('button'))continue;
   seen.add(label);
   if(n.matches('button')){
    const k=keyOf(n),btn=document.createElement('button');
    if(mode==='chart'&&k==='mount'&&!n.disabled)label=glass.fitting.seated?'Lock sight':'Seat sight';
    if(page&&k==='record'){
     label='Assisted rubbing · copy the whole sheet';
     btn.disabled=!state.lit;
    }
    if(mode==='ram'&&k.startsWith('tear-')&&state.tear!==k)continue;
    if(mode==='ram'&&state.block&&k==='baseline')label='Test the fork';
    if(chime&&mode==='ram'&&(state.busy||state.block&&k!=='baseline'||state.tear&&k!==state.tear||k==='change'&&!state.baseline))btn.disabled=true;
    if(reef&&k==='record'&&state.block&&!state.saved)btn.disabled=true;
    if(k.startsWith('set:')&&!label.includes('·'))label=labels[k.split(/[:=]/)[1]]+' · '+label;
    if(mode==='cool'&&k==='set:seal=2'&&!read().departure.observations.seep){
     label='Lower union · Check under pressure first';btn.disabled=true;
    }
    btn.textContent=(n.getAttribute('aria-pressed')==='true'?'✓ ':'')+label;btn.disabled=btn.disabled||n.disabled;
    btn.onclick=()=>{guideOpen(false);if(mode==='ram'&&k==='baseline'&&state.block)trigger('strike');else if(mode==='chart'&&k==='mount')act(glass.fitting.seated?'mount':'seat');else if(mode==='winch'||mode==='spring'||mode==='release'||mode==='collar')act(k);else fire(k)};
    guide.append(btn);
   }else{const p=document.createElement('p');p.textContent=label;guide.append(p)}
  }
  back.focus({preventScroll:true});guide.scrollTop=0;
 }
 el('.back').onclick=exit;el('.help').onclick=()=>guideOpen(true);
 function describe(){
  const s=read(),d=s.departure,o=s.observatory,h=s.heights,c=s.coastal,msg=words(one('p.instrument-feedback'));
  const allKeys=source(),actions=new Map(allKeys.map(n=>[keyOf(n),n]));
  function has(k){return actions.has(k)}
  const selected=b=>b?.getAttribute('aria-pressed')==='true';
  const m={site,kind,mode:'touch',title:panel.querySelector('#panel-title').textContent,region:({investigation:'Whisperfall',coastal:site.startsWith('reef')?'Tideglass':'Saltbound',heights:site.startsWith('mountain')?'Ember Heights':'Copperwind',observatory:'Sky archive',telescope:'Night watch',departure:'Wayfarer'})[kind],
    hint:words(one('p:not(.instrument-feedback,.eyebrow)')),status:'',dials:[],tabs:[],actions:[],traces:[],sources:actions};
  const take=(test)=>[...actions].filter(([k,b])=>test(k,b)).map(([k])=>k);
  function tab(prefix){m.tabs=take(k=>k.startsWith(prefix))}
  function dial(name,items,value,caption=labels[name]){
   const steps=items.map(k=>actions.get(k));
   m.dials.push({name,caption,items,value:value??Math.max(0,steps.findIndex(selected)),names:steps.map(b=>words(b).split(' · ').at(-1))});
  }
  if(!chime)for(const fig of all('.coast-pulse,.departure-trace')){
   const line=fig.querySelector('.pulse-track,.departure-beats');
   m.traces.push({label:words(fig.querySelector('figcaption')).split(' · ')[0],hits:[...line.children].map((p,i)=>p.matches('.hit,.beat')?i:-1).filter(i=>i>=0),length:line.children.length});
  }
  if(kind==='rigging'){
   const stage=s.chapterOne.sailStage;m.region='Shellsong';m.mode='rig';m.stage=stage;
   m.actions=has('rig:'+stage)?['rig:'+stage]:['exit'];
   m.hint=stage===0?'Draw the fin up into the slot.':stage===1?'Pull the halyard down to raise the sail.':m.hint;
   m.status=stage===0?'Fin  ·  1 / 2':stage===1?'Sail  ·  2 / 2':'Ready to launch';
  }else if(kind==='departure'){
   const crew=d.crew[id],work=crew?.working;
   const settings=take(k=>k.startsWith('set:'));
   const names=[...new Set(settings.map(k=>k.split(/[:=]/)[1]))];
   for(const name of names){
    const items=settings.filter(k=>k.startsWith('set:'+name+'='));
    dial(name,items,d.bench[name]??0,site==='departure-tidal'?({return:'Release',seal:'Sling'})[name]:name==='return'&&has('work:air')?'Flow':undefined);
   }
   m.title=words(one('h3'))||m.title;
   if(crew?.active){
    m.mode='flight';m.screen=one('.departure-course-chart');
    m.hint=words(one('.departure-flight-readings'))||m.hint;
    m.status=words(one('.departure-chart-reading'));
    m.actions=take(k=>k!=='journal'&&k!=='stop');
    if(!m.screen)m.actions.splice(has('flight:launch')?1:0,0,'exit');
    else if(m.actions.length>2)m.actions.push('exit');
   }else if(has('work:lift')){
    m.mode='lift';m.title='The counterweight';m.lift=liftFeedback(d,id);tab('pad:');
    m.hint=m.lift.detail;m.status=m.lift.title+'  ·  '+m.lift.load+'% up  ·  '+m.lift.hold+'% steady';
   }else if(has('recorder:lamp')||has('recorder:crown')){
    m.mode='paper';m.lamp=has('recorder:lamp');m.actions=[m.lamp?'recorder:lamp':'recorder:crown'];
    m.hint=m.lamp?'Sweep your light along the two strips.':'Slide the Crown record into the empty guide.';
   }else if(names.includes('brace')){
    m.mode='truss';tab('arrangement:');m.title='Balance the cabin';
    const a=balance(d);m.hint=a.hint;m.status='Load test  ·  '+a.progress+'%';m.tilt=a.tilt;
   }else if(has('work:cool')||has('work:air')){
    m.mode=has('work:air')?'air':'cool';m.running=work===m.mode;
   }else if(site==='departure-ridge'&&d.flags.includes('coast')){
    prepareGust(m,s,id,releaseAt!==null);
   }else if(site==='departure-tidal'&&names.length){
    const a=haulReading(d,id);m.mode='haul';tab('route:');m.hint=a.hint;m.status=a.level+' · '+a.trend+'   '+d.machine.float.toFixed(1)+' m';
   }else{
    m.mode='dock';m.hint=words(one('[data-ridge-hint],.instrument-feedback'))||m.hint;
    if(has('fit-cooler'))m.mode='socket';
    m.actions=take(k=>!['journal','stop'].includes(k));
    if(has('board')&&d.flags.includes('air-proof')&&!d.flags.includes('coast')){
     m.title='Independent air proved';m.hint='The reserve held. Board Wayfarer for the coast test.';
    }
    if(has('work:form'))m.hint='Lower the lever until the copper reaches the stop. Seat each bend.';
    if(has('course:outer')&&has('course:direct')){
     m.mode='course';m.title='Eira’s parallax chart';m.region='Old Service Yard';
     m.actions=take(k=>k==='recall'||d.course&&k==='board');m.course=d.course;
    }
    if(has('work:roll'))m.hint='Push forward to roll. Steer sideways to align the cradle with the tracks.';
   }
   if(m.dials.length){
    m.actions=take((k,b)=>!b.disabled&&(k.startsWith('work:')&&k!=='work:'+work||k==='stop'&&work||k==='do:hold-lift'));
    if(work&&has('work:'+work))m.actions=m.actions.filter(k=>k==='stop'||k==='do:hold-lift');
   }
   if(!m.actions.length&&!names.length&&m.mode==='dock')m.actions=['exit'];
   if(has('work:form')||has('work:roll'))m.actions=m.actions.filter(k=>k!=='assist'||!has('rib'));
   if(m.mode==='dock'&&site==='departure-yard'&&has('board')&&!has('fit-cooler')&&!one('h3')&&!d.flags.includes('air-proof'))m.title='Wayfarer';
  }else if(kind==='telescope'){
   m.mode='scope';tab(has('scopeMode:bodies')&&one('#celestial-lens')?'scopeBody:':'skyPattern:');
   m.screen=one('#celestial-lens');m.stars=all('.sky-star');m.hint=words(one('.scope-clue'));m.status=words(one('#scope-status,.scope-empty'));
   m.actions=take((k,b)=>k.startsWith('scopeMode:')&&!selected(b)||/^(scopeCentre|skyZoom|locatePlanet|track|tool)/.test(k));
   m.actions.sort((a,b)=>Number(b.startsWith('tool:'))-Number(a.startsWith('tool:')));
   if(!m.screen)prepareWatch(m,watch,s,id,one('.sky-field')?.dataset.night==='true',performance.now());
  }else if(crown&&o?.eira){
   prepareCrown(m,o,crown,performance.now(),hear);
  }else if(glass&&o?.safa&&(has('mount')||one('#observation-chart'))){
   m.screen=one('#observation-chart');
   if(optical){
    const lensCanvas=one('#observation-lens');
    if(words(one('#observation-lens-status'))!=='Choose a view.')glass.optic=lensCanvas;
    if(glass.optic)m.screen=glass.optic;
    else optical=false;
   }
   m.optical=optical;
   prepareGlass(m,o,glass,one('#observation-chart'),performance.now());
  }else if(sight&&h.bearing){
   prepareSight(m,h,sight);
  }else if(site==='ridge-survey'&&one('#survey-lens')&&h.balance===1&&h.housing===2){
   m.mode='survey';tab('surveyReference:');prepareSight(m,h,sight);
  }else if(sight){
   m.mode='level';
   if(h.lock)for(const k of ['balance','housing'])dial(k,take(x=>x.startsWith(k+'=')),h[k]);
   prepareSight(m,h,sight);
  }else if(chime){
   if(chime!=='ram')dial('direction',take((k,b)=>b.matches('[data-heights]')),undefined,'');
   prepareChime(m,h,ram,performance.now(),s.time);
  }else if(site==='whisperfall-inlet'||reef&&site!=='reef-well'){
   m.mode=reef?'vane':'water';
   const items=take((k,b)=>b.matches('[data-coastal],[data-investigation],[data-heights]'));
   dial('direction',items,m.mode==='water'?s.investigation.inlet:undefined,'');
   m.status=m.dials[0].names[m.dials[0].value];
   m.actions=take(k=>k.startsWith('coastListen:'));
   if(m.mode==='water'){
    const q=s.investigation;m.practice=practice;m.position=q.inlet;
    m.title='The inlet wheel';m.hint='Turn the handle or touch a brass mark.';
    m.status=msg.startsWith('The return paddle needs')?msg:q.opened?'The water has cleared the door.':q.outlet?'The return is latched. Find the overflow.':
     ['Settling pool · Water covers the door.','The weight rose. A ledge is clear.','Overflow · The return is still shut.'][q.inlet];
   }
   if(waitingForDoor&&s.investigation.opened){
    openedAt??=performance.now();
    if(performance.now()-openedAt>=350||reduced.matches){
     m.mode='door';m.dials=[];m.title='Behind the falls';
     m.hint='A spiral marks the passage.';m.status='Take your tide lantern into the alcove.';
     m.actions=['exit'];m.practice=practice;
     const elapsed=(performance.now()-openedAt-350)/1330;
     const f=reduced.matches?1:clamp(elapsed,0,1);
     m.gate=f*f*(3-2*f);
    }
   }
   if(reef)prepareReef(m,c,s.players[id]);
  }else{
   m.actions=take(k=>!k.startsWith('silt:'));
   if(has('raise')){
    if(!c.winch&&msg&&flash&&msg!==prev){wind=0;auto=false;requested=0}
    m.mode='winch';m.title='The tide gate';m.raised=c.winch;m.wind=wind;
    m.hint=c.winch?'The ratchet holds. Follow the current to the float well.':wind<2?'Wind clockwise to gather the slack.':'The chain is tight. Hoist the grate.';
    if(c.winch)m.actions=['exit'];
    else m.status=wind>=latchAt?(auto||requested?'Catching the ratchet…':'Release to latch the gate.'):wind<1?'First turn · Take up the chain':wind<2?'Second turn · Pull it taut':'Last turn · Lift the grate';
   }
   if(site==='whisperfall-panel'){
    m.mode='rubbing';m.sheet=page;m.lit=!!s.players[id]?.lanternOn&&s.investigation.opened;
    m.copied=s.investigation.rubbing;m.title='The survey wall';
    if(m.copied&&!page.ready){page.ready=true;page.dirty=true}
    m.hint=m.copied?'The river bends, then runs straight to the coast.':!s.investigation.opened?'The water still covers the panel.':!m.lit?'Light your tide lantern beside the panel.':page.ready?'Three stones, a bend and a straight line to the sea.':'Rub charcoal across the paper to copy the carving.';
    m.status=m.copied?'In your journal · Show Nori the route.':m.lit?charcoalStatus(page):'';
    m.actions=m.copied&&has('evidence:route')?['evidence:route']:m.copied||!m.lit?['exit']:page.ready?['record']:[];
   }
   if(site==='whisperfall-outlet'){
    const q=s.investigation;
    m.mode='sluice';m.practice=practice;m.position=q.outlet;
    m.title='The return wheel';m.locked=!q.outlet&&q.inlet!==1;
    m.hint=q.outlet?'The catch is holding.':m.locked?'An iron stop blocks the wheel.':'Pull past the catch or tap the brass mark.';
    m.status=q.opened?'The door is clear.':q.outlet?'Send the inlet into the overflow.':m.locked?'The weight is down. The side pool is empty.':'The weight is up. The wheel can turn.';
    m.actions=[];
   }
   if(site==='salt-float'){
    m.mode='spring';m.title='The tide well';m.locked=!c.winch;m.done=c.float;
    m.hint=c.float?'Dive by the flooded road. Watch the ribbon below.':m.locked?'The first cove still holds the tide back.':'Lift the red bindings to free the copper float.';
    m.status=c.float?'The water is flowing again.':m.locked?'Raise the grate at the winch.':pulled>=.78?'Let go!':pulled>0?'The wood is coming loose.':'';
    if(m.done||m.locked)m.actions=['exit'];
   }
   if(['ridge-bridge','ridge-screen'].includes(site)){
    m.mode='release';m.up=site==='ridge-screen';
    m.done=m.up?h.screen:h.bridge;
    m.hint=m.done?(m.up?'The canvas is clear.':'The far end is seated.'):(m.up?'Lift the red loop over the iron cleat.':'Draw the red handle down its brass guides.');
    if(m.done)m.actions=['exit'];
    else m.status=requested?'Releasing…':releasePull()>=1?'Let go':m.up?'Slide up or tap the loop':'Slide down or tap the handle';
   }
   if(site==='ridge-nest'||site==='reef-ravine-observation')m.mode='watch';
   if(take(k=>k.startsWith('reference=')).length){
    m.mode='reference';m.actions=take(k=>k.startsWith('reference='));
    m.hint=words(all('p').find(p=>p.textContent.includes('recorded mountain')));
   }
   if(site==='reef-well')prepareReef(m,c,s.players[id]);
  }
  if(!chime&&!m.gust&&!m.actions.length&&!m.dials.length&&!['crown','chart','rubbing','sluice','well','course'].includes(m.mode))m.actions=['exit'];
  if(['socket','air','cool'].includes(m.mode))benchState(m,d,id);
  if(msg&&prev!==msg&&(prev||flash)){notice=msg;until=performance.now()+3900}
  prev=msg;
  if(m.mode==='water'||m.mode==='sluice'){
   m.fittings=!!fittings;
   if(m.locked&&performance.now()-stoppedAt<1550)m.status='It won’t budge. Water needs to lift the weight.';
   if(gesture?.moved&&!m.locked&&!(m.mode==='sluice'&&m.position)){
    const pick=Math.round(gesture.position);
    m.status=m.mode==='sluice'?(pick?'Release to seat the latch.':'Keep pulling against the rust.'):(pick===m.position?'Keep turning to the next mark.':'Release for '+m.dials[0].names[pick].toLowerCase()+'.');
   }
  }
  if(kind==='departure'){
   const f=d.flight.players[id];
   const build=has('work:load')&&has('set:brace=2')&&!d.crew[id]?.working;
   const sailing=d.crew[id]?.active&&f?.mode==='landed'&&f.world==='little-world'&&has('flight:launch')&&d.flags.includes('course');
   const phase=build?'build':sailing?'farewell':'';
   if(passed!==phase)passed='';
   if(phase){
    m.phase=phase;m.items=cabinItems(d,id);m.course=d.course;
    const full=build?m.items.fitted===31:m.items.kept===3;
    m.actions=m.actions.filter(k=>!k.startsWith('seat:'));
    if(!passed){
     m.mode='ledge';m.dials=[];m.tabs=[];m.actions=['beyond'];
     m.title=build?'Fit the cabin':'Before we go';m.region='Wayfarer';
     m.continueLabel=build?(full?'To the hoist':'Hoist controls'):'Flight controls';
    }else m.actions.push('sill');
   }
  }
  if(!m.hint)m.hint=msg;
  if(optical&&m.mode!=='chart')optical=false;
  return m;
 }

 function releasePull(){
  if(!gesture||mode!=='release'||!state)return 0;
  return clamp((gesture.y-gesture.sy)*(state.up?-1:1)/36,0,1);
 }
 function act(k){
  if(mode==='chart'&&(k==='mount'||k==='seat')){
   const fit=glass.fitting;
   if(read().observatory.mount||state.view!=='mount'||fit.motion||fit.pending||!by('mount')||fit.seated!==(k==='mount'))return;
   const key=fit.seated?'turn':'seat';
   fit.motion={key,from:fit[key],start:performance.now()};
   gesture=null;dirty=true;return;
  }
  if(mode==='collar'&&k==='detach'){
   if(requested||state.done||!by(k))return;
   requested=performance.now();gesture=null;
   fire(k);return;
  }
  if(mode==='release'&&k!=='exit'){
   if(requested||state.done||!by(k)||by(k).disabled)return;
   requested=performance.now();gesture=null;
   fire(k);return;
  }
  if(k==='beyond')return beyond();
  if(k==='sill'){passed='';dirty=true;return}
  if(watch&&watchAction(k,watch,fire)){dirty=true;return}
  if(mode==='spring'&&k==='free'){
   if(requested||!read().coastal.winch||read().coastal.float||!by(k)||by(k).disabled)return;
   requested=performance.now();gesture=null;
   fire(k);dirty=true;return;
  }
  if(k==='raise'&&mode==='winch'){
   if(auto||requested||read().coastal.winch||!by(k)||by(k).disabled)return;
   gesture=null;
   if(wind>=latchAt||reduced.matches)latch();
   else{auto=true;dirty=true}
   return;
  }
  if(k==='release-jet'||k==='unlock-jet')return unclip();
  if(sight&&k==='shutter'){
   if(mode!=='survey')return;
   const {reference,angle}=sight.view;
   if(read().heights[reference])return;
   if(Math.abs((sight.aim[reference]-angle+540)%360-180)>7){
    notice='Keep turning until the ring shines green.';until=performance.now()+1750;dirty=true;return;
   }
   takeSurvey?.(reference+'='+angle);return;
  }
  if(reef&&(k==='replay'||k==='harbour')){soundSignal(state,k==='harbour');return}
  if(k==='exit')return exit(k);
  if(k==='return'&&mode==='sluice'&&(state.position||state.locked)){if(state.locked)resist();return}
  if(k==='chart'){optical=false;dirty=true;return}
  if(k==='left'||k==='right')return turn(k==='right'?1:-1);
  if(k==='cycle'){const a=state.tabs;fire(a[(a.findIndex(t=>by(t)?.getAttribute('aria-pressed')==='true')+1)%a.length]);return}
  fire(k);
 }
 function title(k){
  if(k==='seat')return 'Seat sight';
  if(k==='mount'&&glass)return 'Lock sight';
  if(k==='detach')return 'Turn the collar';
  if(k==='beyond')return state.continueLabel;
  if(k==='sill')return 'Cabin ledge';
  if(watch){
   if(k==='lowerGlass')return 'Lower glass';
   if(k==='raiseGlass')return 'Raise glass';
   if(k==='notes')return 'Field journal';
   if(k==='scopeCentre:')return 'Centre lens';
   if(k==='tool:telescope')return 'Raise glass';
  }
  if(k==='release-jet')return 'Release the catch';if(k==='exit'&&state.exitName)return state.exitName;if(sight){if(k==='shutter')return 'Record view';if(k==='cycle')return 'Other landmark';if(k==='sight')return 'Look through';if(k==='unlock')return 'Pull pin'}
  return k==='obsLens:archive'?'Look closer':k.startsWith('obsFrame:')?'Try '+text(state.sources.get(k)).toLowerCase():k==='exit'&&mode==='door'?'Back to the falls':k==='record'&&page?'Keep the rubbing':k==='exit'?(state.mode==='flight'?'Take controls':'Return'):k==='chart'?'Compare plates':k==='left'?'Turn left':k==='right'?'Turn right':k==='cycle'?'Next setting':state.sources.has(k)?text(state.sources.get(k)):k}
 function button(k,label=title(k)){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.dataset.play=k;b.disabled=!!by(k)?.disabled;b.onclick=()=>act(k);return b;
 }
 function wheel(items,tab){
  const track=document.createElement('div');track.className='wheel';
  const i=tab?Math.max(0,items.findIndex(k=>by(k)?.getAttribute('aria-pressed')==='true')):commandIndex;
  function shift(delta){
   const n=(i+delta+items.length)%items.length;
   if(tab)act(items[n]);else{commandIndex=n;dirty=true}
  }
  const l=button('previous','‹'),r=button('next','›'),current=button(tab?'cycle':items[i],title(items[i]));
  l.setAttribute('aria-label','Previous '+(tab?'setting':'action'));r.setAttribute('aria-label','Next '+(tab?'setting':'action'));
  l.onclick=()=>shift(-1);r.onclick=()=>shift(1);current.className='current';
  if(!tab){current.classList.add('trigger');current.textContent='›  '+current.textContent}
  track.append(l,current,r);return track;
 }
 function controls(m){
  const key=m.mode+'|'+Number(m.mode==='release'&&!!mount)+'|'+Number(!!m.matched)+'|'+[...m.tabs,...m.actions].map(k=>k+title(k)+by(k)?.getAttribute('aria-pressed')+by(k)?.disabled).join('|')+'|'+commandIndex;
  if(key===listKey)return;
  const focused=commands.contains(document.activeElement)?document.activeElement.dataset.play:null;
  listKey=key;commands.replaceChildren();
  if(m.watch){
   const row=document.createElement('div');row.className='patterns';
   for(const k of m.tabs){
    const b=button(k,title(k).replace('The ',''));
    b.setAttribute('aria-pressed',by(k).getAttribute('aria-pressed'));row.append(b);
   }
   commands.append(row);
  }else if(m.tabs.length)commands.append(wheel(m.tabs,true));
  const a=m.actions;
  if(m.mode==='release'&&mount&&!m.done){
   if(focused)keys.firstElementChild?.focus({preventScroll:true});
   return;
  }
  if(a.length>2){
   if(commandIndex>=a.length)commandIndex=0;
   commands.append(wheel(a,false));
  }else a.forEach((k,i)=>{const b=button(k);if(k.startsWith('surveyAssist'))b.textContent='Centre';if(k==='shutter')b.disabled=!m.matched;if(k.startsWith('ridge=')||k.startsWith('notch='))b.textContent=b.textContent.includes('recorded')?'Recorded':'Record';if(!i)b.className='trigger';commands.append(b)});
  if(focused)([...commands.querySelectorAll('button')].find(b=>b.dataset.play===focused)||commands.querySelector('button'))?.focus({preventScroll:true});
 }
 function change(i,n,from){
  const d=state.dials[i];if(!d)return;
  activeDial=i;
  n=clamp(Math.round(n),0,d.items.length-1);
  if(n!==d.value&&(mode==='linkage'||mode==='reeds')){
   const at=performance.now(),origin=from??glideAt(state,at,reduced.matches)??d.value;
   const ms=Math.abs(n-origin)*(mode==='linkage'?235:340);
   ram.settle=reduced.matches||ms<16?null:{from:origin,to:n,at,ms,until:at+ms};
  }
  if(n!==d.value)fire(d.items[n],from);
 }
 function turn(dir){
  if(mode==='ram')setPeg(+(dir>0));
  else if(mode==='survey'){until=0;sight.view.angle=(360+sight.view.angle+dir*4)%360;dirty=true}
  else if(mode==='crown'&&state.stage==='point')trigger(dir>0?'right':'left');
  else if(mode==='sluice'&&dir>0)act('return');
  else if(mode==='scope')fire('skyPan:'+(dir>0?'right':'left'));
  else if(mode==='chart'){
   if(state.required){indexRim(state,Math.round(glass.angle/30)*30+30*dir,fire,performance.now());dirty=true}
   else if(state.view==='blink'&&!state.optical)fire('obsPlate:'+Number(dir>0));
  }
  else if(state.dials.length)change(activeDial,state.dials[activeDial].value+dir);
 }
 function reel(nextTurn){
  const previous=wind;
  wind=state.wind=nextTurn;
  if(previous<2&&wind>=2)cue('salt-chain',chainGroan);
  else if(Math.floor(previous*6)<Math.floor(wind*6))cue('heights-mechanism');
  if(Math.floor(previous)!==Math.floor(wind)||(wind>=latchAt)!==(previous>=latchAt))dirty=true;
 }
 function latch(){
  auto=false;
  if(requested||read().coastal.winch)return;
  requested=performance.now();
  fire('raise');dirty=true;
 }
 function frame(t){
  if(!root.isConnected||!panel.open)return;
  if(!guide.hidden||!dirty&&t-lastPaint<31){raf=requestAnimationFrame(frame);return}
  if(mode==='chart'&&state?.view==='mount'){
   const fit=glass.fitting;
   const change=read().observatory.mount?null:fitStep(fit,t,reduced.matches);
   if(change){
    dirty=true;
    if(change==='mount')fire('mount');else cue('tighten');
   }
   if(fit.pending&&t-fit.pending>3000){fit.pending=0;fit.turn=0;dirty=true}
  }
  if((mode==='release'||mode==='collar')&&requested&&(t-requested>2500||state?.done)){
   requested=0;dirty=true;
  }
  if(mode==='spring'){
   const clear=read().coastal.float;
   if(clear&&!freed&&state&&!state.done)cue('tide-rush',rush);
   freed=clear;
   if(clear){gesture=null;requested=0}
   if(requested&&t-requested>3500){requested=0;dirty=true}
   if(!gesture&&!requested&&pulled&&!clear){pulled=Math.max(0,pulled-.16);dirty=true}
  }
  if(mode==='winch'){
   if(read().coastal.winch){auto=false;gesture=null}
   else if(auto){
    reel(reduced.matches?turns:Math.min(turns,wind+Math.max(0,Math.min(.08,(t-lastPaint)/1000))*(wind<2?1.72:1.06)));
    if(wind===turns)latch();
   }
   if(requested&&t-requested>3500){requested=0;dirty=true}
  }
  lastPaint=t;
  if(dirty||t>=next){
   if(gesture&&!millCurrent(mode,gesture,read().investigation))gesture=null;
   const fresh=describe();
   if(fresh.mode==='collar'&&!fresh.done&&!mount)fresh.hint='Turn the collar to free the sight.';
   if(mode!==fresh.mode){until=0;activeDial=commandIndex=0;art={};gesture=null;mode=fresh.mode;root.dataset.scene=mode==='collar'?'level':mode;root.toggleAttribute('data-pump',!!fresh.pump||!!fresh.gust);root.toggleAttribute('data-night',mode==='scope');}
   if(ledge&&(mode!=='ledge'||state?.phase!==fresh.phase)){ledge.dispose();ledge=null;keys.hidden=canvas.hidden=false}
   if(mode==='course'){
    if(!bench){
     keys.replaceChildren();keys.hidden=canvas.hidden=true;
     bench=chartBench(root,{cue,scratch,commit:k=>fire('course:'+k)});
    }
   }else if(bench){bench.dispose();bench=null;keys.hidden=canvas.hidden=false}
   if(mode==='ledge'&&!ledge){
    keys.replaceChildren();keys.hidden=canvas.hidden=true;
    ledge=porthole(root,fresh.phase,k=>fire('seat:'+k),reduced,k=>k==='note'?scratch?.(.55):cue(k==='cedar'?'heights-mechanism':'tighten'));
   }
   if(fresh.gust){
    const a=fresh.gust;
    if(a.key!==state?.gust?.key){gesture=null;art.started=t;art.lifted=false}
    root.toggleAttribute('data-drive',!!a.source);
    if(a.source&&!a.walk){
     a.lifted=!!art.lifted;
     if(a.lifted)fresh.status='Set it in the socket above the catch';
     else if(art.missed>t)fresh.status='Aim for the brass ring above the red catch';
     else if(t-art.started>3900)fresh.status='Select the crystal, then the round socket';
    }
    if(a.job===state?.gust?.job){
     a.points=state.gust.points;a.scale=state.gust.scale;a.lean=state.gust.lean;
    }
    a.assist=t-art.started>4700||read().departure.crew[id]?.assist;
    if(a.assist&&a.direct)fresh.hint=a.direct;
   }
   if(fresh.pump){
    if(fresh.pump.leaking&&!state?.pump?.leaking)cue('departure-air');
    if(state?.pump?.key!==fresh.pump.key){
     if(gesture&&!samePumpControl(state,fresh,gesture.k))gesture=null;
     art.started=t;
    }
    fresh.pump.assist=t-art.started>5300||read().departure.crew[id]?.assist;
    if(fresh.running&&fresh.pump.fault&&!fresh.pump.assist)fresh.hint=fresh.pump.clue;
   }
   if(gesture&&sight&&gesture.epoch!==fresh.epoch)gesture=null;
   if(gesture&&mode==='crown'&&gesture.stage!==fresh.stage)gesture=null;
   if(glass&&fresh.view!=='mount'){glass.fitting.motion=null;glass.fitting.pending=0}
   if(gesture&&glass&&(gesture.epoch!==glass.key||fresh.complete!==state?.complete||fresh.required!==state?.required||fresh.plate!==state?.plate))gesture=null;
   if(fresh.chime&&gesture&&(fresh.busy||fresh.tear!==state?.tear||fresh.dials[0]&&gesture.origin!==fresh.dials[0].value))gesture=null;
   if(mode==='chart'&&fresh.optical&&gesture)gesture=null;
   if(fresh.reef){
    const key=fresh.signal?.join()||'';
    if(key!==signalKey){
     if(signalKey!==null)soundSignal(fresh);
     signalKey=key;
    }
    if((fresh.saved||fresh.block)&&gesture?.k==='record')gesture=null;
    if(gesture&&fresh.dials[0]&&fresh.dials[0].value!==gesture.origin)gesture=null;
   }
   if(watch){
    root.toggleAttribute('data-canvas',!!fresh.watch?.atCamp);
    root.toggleAttribute('data-open-sky',!!fresh.watch?.wide);
    root.toggleAttribute('data-dawn',!!fresh.watch&&!fresh.watch.night);
    if(fresh.watch?.ink&&fresh.watch.ink!==state?.watch?.ink)scratch?.(.68);
   }
   if((mode==='release'||mode==='collar')&&fresh.done)gesture=null;
   if(fresh.mode==='reeds'){
    if(fresh.dials[0].value!==1)ram.breath=0;
    else if(state?.mode==='reeds'&&state.dials[0].value!==1)
     ram.breath=Math.max(t,((!reduced.matches&&fresh.settle?.to===1)&&fresh.settle.until)||0);
    fresh.breath=ram.breath;
   }
   state=fresh;dirty=false;next=t+150;
   if(bench||ledge){
    set(el('.name'),state.title);set(el('.region'),state.region);
   }else{
    canvas.hidden=mode==='spring'&&(state.locked||state.done)||(mode==='release'||mode==='collar')&&state.done;
    set(el('.name'),state.title);set(el('.region'),state.region);set(el('.hint'),state.hint);
    const alert=(mode!=='collar'||notice.startsWith('Move beside'))&&!(mode==='release'&&state.done)&&!(mode==='spring'&&state.done)&&!(mode==='winch'&&state.raised)&&(!state.pump&&!state.gust||notice.startsWith('Move beside'))&&(!chime||/^(Move beside|Show Rook|Show Jun|Share the reef)/.test(notice))&&(!reef||/^(Move beside|Pause beside|Silt visibility|Normal silt|Dive beside|Share the coastal)/.test(notice))&&until>t&&notice&&(!state.dials.length||['level','phase','switch','tension','vane','water','gallery','intake'].includes(mode))&&!['paper','water','sluice','rubbing'].includes(mode)&&(!sight||/^(Keep turning|Move beside|Free the)/.test(notice))&&
     (mode!=='chart'||notice.startsWith('Move beside'))&&
     (mode!=='crown'||notice.startsWith('Move beside'))&&
     (!['flight','dock'].includes(mode)||notice.length<125);
    const hauling=reef&&gesture?.moved&&(mode==='gallery'||mode==='intake');
    const release=hauling&&Math.round(gesture.f)!==gesture.origin;
    set(el('.read'),alert?notice:state.tear&&gesture?.pull>=.74?'Release to keep the strip.':hauling?(release?'Release to set the gate.':'Pull a little farther.'):state.status);
   }
   controls(state);
  }
  if(ledge){ledge.update(state);raf=requestAnimationFrame(frame);return}
  if(bench){
   bench.update(state.course,t<until&&notice.startsWith('Move beside')?notice:'');
   raf=requestAnimationFrame(frame);return;
  }
  if(mode==='door'&&state.gate<1){
   const f=clamp((t-openedAt-350)/1330,0,1);
   state.gate=f*f*(3-2*f);
  }
  const w=keys.clientWidth,h=keys.clientHeight;
  if(w&&h){
   if(width!==w||height!==h){
    width=w;height=h;
    const r=Math.min(devicePixelRatio,1.6,1450/Math.max(w,h));
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
    canvas.getContext('2d').setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   }
   if(mode==='collar')state.hardware=!!mount;
   if(mode==='rubbing')state.hardware=!!page.slate;
   if(state.pump)state.hardware=!!mount;
   if(mode==='crown'){
    state.hardware=!!mount;
    displayCrown(state,w,h,gesture,t,reduced.matches,cue);
   }
   if(mode==='winch'||mode==='spring'||mode==='release')state.mount=mount;
   if(chime){
    state.mount=mount;
    if(mode==='reeds'&&state.breath&&t>=state.breath&&ram.heard!==state.breath){
     ram.heard=state.breath;
     if(!gesture&&t-state.breath<300)cue('flue-breath',flueBreath);
    }
    if(mode==='linkage'||mode==='reeds'){
     const n=gesture?.moved?gesture.f:null;
     const parked=n!=null&&Math.round(n)!==gesture.origin;
     set(el('.read'),n==null?state.status:!parked?'Pull a little farther.':
      mode==='reeds'?(Math.round(n)===1?'Release to seat the comb.':'Release to slide it clear.'):
      (n>.5?'Release on the right.':'Release on the left.'));
    }
   }
   if(mode==='chart'){
    state.mount=mount||(state.view==='mount'?{x:w/2,y:h/2-.105*fittingScale(w,h),ppm:fittingScale(w,h),fallback:true}:{x:w/2,y:h/2-.083*Math.min(w/2.16,h/2.36,375),fallback:true});
   }
   if(reef){state.mount=mount;state.track=track;state.listen=beatAt(voice?.elapsed()??t-started)}
   const targets=drawField(canvas.getContext('2d'),state,w,h,reduced.matches?0:t,art,gesture,reduced.matches?2:(t-flash)/600);
   // Native focusable controls share the exact same hit zones as the art.
   const wanted=new Set();
   for(const {k,x,y,w,h,label} of targets){
    wanted.add(k);
    let b=[...keys.children].find(b=>b.dataset.play===k);
    if(!b){
     b=button(k,'');b.setAttribute('data-pointer-release','');keys.append(b);
     b.onclick=ev=>{if(ev.detail===0)trigger(k)};
    }
    if(state.watch)b.style.zIndex=wanted.size;
    if(mode==='crown'&&/^(carry|paper|pearl)\//.test(k)){
     const pressed=String(state.receiver.selected===k);
     if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
    }
    const name=label||title(k);
    if(b.getAttribute('aria-label')!==name)b.setAttribute('aria-label',name);
    const layout=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    if(b.layout!==layout){b.style.cssText=layout;b.layout=layout}
   }
   const refocus=(mode==='ram'||mode==='collar'||mode==='release'||mode==='crown'||state.pump)&&keys.contains(document.activeElement)&&!wanted.has(document.activeElement.dataset.play);
   for(const b of [...keys.children])if(!wanted.has(b.dataset.play))b.remove();
   if(refocus)(keys.firstElementChild||el('.help')).focus({preventScroll:true});
  }
  raf=requestAnimationFrame(frame);
 }
 function setPeg(n){
  if(state.pending||state.busy||state.block||!state.baseline)return;
  if(ram.peg!==n){ram.peg=n;dirty=true;cue('heights-mechanism')}
 }
 function trigger(k,g){
  if(k==='unlock-jet')return unclip();
  if(state.gust){
   const current=describe();
   if(state.gust.key!==current.gust?.key)return;
   if(current.gust.source){
    current.gust.lifted=art.lifted;
    if(k==='crystal'&&!g?.moved){
     art.lifted=!art.lifted;art.missed=0;dirty=true;cue('heights-mechanism');return;
    }
    if((k==='crystal'&&!g?.seated)||(k==='socket'&&!art.lifted)){
     art.lifted=false;art.missed=performance.now()+1800;dirty=true;return;
    }
   }
   const action=gustAction(current.gust,k.replace(/Grip$/,''),g);
   if(action)fire(action);
   else if(k==='latch'&&current.gust.pack&&current.gust.fault&&current.gust.fault!=='latch'){
    cue('heights-mechanism');art.recoil=performance.now();
   }
   return;
  }
  if(state.pump){
   const current=describe();
   if(!samePumpControl(state,current,k))return;
   const action=pumpAction(current,k,g);
   if(action)fire(action);
   return;
  }

  if(mode==='level'&&k==='spindle'){change(1,(state.h.housing+1)%3);return}
  if(mode==='crown'){strikeCrown(state,k,fire,cue,performance.now());dirty=true;return}
  if(mode==='chart'){
   if(k==='mount'||k==='seat'){act(k);return}
   if(k==='rim'||k==='reverse'||k==='trail'||state.seen&&k===glass.moving)cue('observatory-fit');
   pressGlass(state,k,fire,performance.now());dirty=true;return;
  }
  if(chime){
   if(state.tear){if(k===state.tear)fire(k);return}
   if(k==='strike'||k==='mallet'){
    if(state.busy)return;
    if(state.block){
     testFork(ram,read().heights,performance.now(),cue);dirty=true;
    }else fire(ram.peg?'change':'baseline');
    return;
   }
   if(k==='peg'){setPeg(1-ram.peg);return}
   if(k==='grip'){change(0,1-state.dials[0].value);return}
   if(k==='weight'||k==='comb'||k==='dial/0'&&mode==='windlass'){
    const f=state.dials[0].value;
    change(0,f===2?1:f+1);return;
   }
   if(k==='step/0/'+state.dials[0]?.value&&mode==='linkage'){change(0,1-state.dials[0].value);return}
  }
  const [op,i,n]=k.split('/');
  if(op==='counterweight')change(0,1-state.dials[0].value);
  else if(op==='crank'){if(mode==='sluice')act('return');else change(0,(state.position+1)%3)}
  else if(op==='step'&&reef&&!state.harbour&&state.dials[0].value===+n)change(0,1-Number(n));
  else if(op==='step')change(+i,+n);
  else if(op==='dial'){const a=state.dials[i];change(+i,(a.value+1)%a.items.length)}
  else if(op==='slide')turn((state.filter??state.dials[0]?.value)===2?-1:1);
  else if(op==='bearing')turn(1);
  else if(op!=='pan')act(k);
 }
 function point(e){
  const r=keys.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 listen(keys,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||gesture)return;
  const k=(e.target.closest('button')?.dataset.play||'pan').replace(/Grip$/,'');
  if(mode==='chart'&&state.view==='mount'&&(glass.fitting.motion||glass.fitting.pending||k!==(glass.fitting.seated?'mount':'seat')))return;
  if(mode==='collar'&&(requested||state.done||k!=='detach'))return;
  if(mode==='release'&&(k!==state.actions[0]||state.done||requested))return;
  if(mode==='spring'&&(k!=='free'||state.done||state.locked||requested))return;
  if(mode==='winch'&&(k!=='raise'||state.raised||auto||requested))return;
  const [,i]=k.split('/'),p=point(e);
  gesture={k,id:e.pointerId,x:p.x,y:p.y,sx:p.x,sy:p.y,origin:state.dials[i||0]?.value||0,prev:p.x,py:p.y,moved:false};
  if(state.gust){
   if(k==='unlock-jet'){gesture.origin=0;keys.setPointerCapture(e.pointerId);e.preventDefault();return;}
   if(k==='pan'||state.gust.walk){gesture=null;return}
   gesture.origin=state.gust.b[k];
  }
  if(sight)gesture.epoch=state.epoch;
  if(mode==='crown'){
   gesture.stage=state.stage;
   gesture.k=crownPick(state,p,k);
   if(state.stage==='point'&&k==='pan')gesture.k='none';
  }
  if(mode==='chart'){
   if(state.optical){gesture=null;return}
   gesture.epoch=glass.key;
   if(state.required){
    gesture.k=k==='reverse'?'reverse':'rim';gesture.start=glass.angle;
    gesture.pivot=Math.atan2(p.y-state.mount.y,p.x-state.mount.x)*180/Math.PI;
   }
  }
  if(chime){
   if(!mount||k==='pan'){gesture=null;return}
   if(mode==='windlass'&&state.slip){
    // A second grab takes hold of the bob where it is now.
    const at=winchAt(state,performance.now(),reduced.matches);
    if(at!=null)gesture.grab=at;
   }
   if(mode==='ram')gesture.origin=ram.peg;
   if(mode!=='ram'||k==='peg')gesture.f=gesture.grab??gesture.origin;
  }
  if(reef){
   if(!mount){gesture=null;return}
   if(k==='pan'){
    const {x,y,ppm}=mount;
    const d=Math.hypot(p.x-x,p.y-y)/ppm;
    if(mode!=='vane'||d>.54){gesture=null;return}
    gesture.k='dial/0';
   }
   if(k!=='harbour'&&k!=='replay')gesture.f=gesture.origin;
   if(k==='record'){gesture.freeX=0;gesture.freeY=-.53}
  }
  if(mode==='water'||mode==='sluice'){
   if(k==='pan'){gesture=null;return}
   Object.assign(gesture,grasp(p,millLayout(width,height),state.position),{origin:state.position,other:read().investigation[mode==='water'?'outlet':'inlet']});
  }
  keys.setPointerCapture(e.pointerId);e.preventDefault();
 });
 listen(keys,'pointermove',e=>{
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  const p=point(e);g.x=p.x;g.y=p.y;
  const dx=p.x-g.sx,dy=p.y-g.sy;
  if(Math.hypot(dx,dy)<7&&!g.moved)return;
  g.moved=true;
  if(mode==='collar'){g.turn=pinTurn(g,p,width,height);dirty=true;return}
  if(state.gust){if(g.k==='crystal')art.missed=0;moveGust(state.gust,g);return}
  if(state.pump){pumpPull(g,state,width,height);return}
  if(mode==='level'){
   const {x,y,ppm}=geometry(width,height);
   if(g.k.startsWith('step/0'))g.level=clamp((p.x-x)/(.257*ppm),-1,1);
   if(g.k==='unlock')g.pin=clamp(dx/ppm,0,.22);
   if(g.k.startsWith('step/1')||g.k==='spindle')g.needle=clamp(Math.atan2(x-p.x,y-p.y),0,Math.PI*2/3);
   return;
  }
  if(mode==='crown'){crownMotion(state,g,p);return}
  if(mode==='chart'&&state.view==='mount'){
   glass.fitting[g.k==='seat'?'seat':'turn']=fittingMotion(g,p,state.mount);return;
  }
  if(mode==='chart'&&state.required){moveRim(g,p,state);return}
  if(chime){moveChime(gesture,p,state);return}
  if(reef){if(g.k!=='replay'&&g.k!=='harbour')pull(g,p,state);return}
  if(mode==='rubbing'){
   if(state.lit&&!page.ready){
    const distance=Math.hypot(p.x-g.prev,p.y-g.py);
    const box=sheet(width,height);
    if(stroke(page,{x:g.prev,y:g.py},p,box))dirty=true;
    if(distance>1&&Math.abs(p.x-width/2)<box.width*.45&&Math.abs(p.y-height/2)<box.height*.435)
     scratch?.(Math.min(1,distance/Math.max(1,e.timeStamp-(g.when??e.timeStamp-16))));
    g.when=e.timeStamp;
   }
   g.prev=p.x;g.py=p.y;
  }else if(mode==='water'||mode==='sluice'){
   if(!(mode==='sluice'&&state.position))crank(g,p,millLayout(width,height),mode==='water'?2:1);
   if(state.locked&&!g.stuck){g.stuck=true;resist()}
  }else if(mode==='spring'){
   const u=clamp(-dy/Math.min(89,Math.max(54,height*.123)),0,1);
   if(u>=.78&&pulled<.78)cue('heights-mechanism');
   pulled=u;dirty=true;
  }else if(mode==='winch'){
   const x=mount?.x??width/2,y=mount?.y??height/2;
   reel(windBy(wind,g.prev-x,g.py-y,p.x-x,p.y-y));
   g.prev=p.x;g.py=p.y;
  }else if(mode==='scope'){
   if(state.watch?.wide||state.watch?.slip)return;
   const ax=p.x-g.prev,ay=p.y-g.py;
   if(Math.max(Math.abs(ax),Math.abs(ay))>18){
    fire('skyPan:'+(Math.abs(ax)>Math.abs(ay)?ax>0?'left':'right':ay>0?'up':'down'));g.prev=p.x;g.py=p.y;
   }
  }else if(mode==='survey'){
   until=0;pan(sight.view,p.x-g.prev,geometry(width,height).f);
   g.prev=p.x;dirty=true;
  }
 });
 listen(keys,'pointerup',e=>{
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  gesture=null;
  const p=point(e),dx=p.x-g.sx,dy=p.y-g.sy;
  if(mode==='chart'&&state.view==='mount'){
   if(g.epoch!==glass.key)return;
   const key=g.k==='seat'?'seat':'turn';
   if(!g.moved&&Math.hypot(dx,dy)<7){act(g.k);return}
   const t=fittingMotion(g,p,state.mount);
   // Accept a thumb release inside the mouth of the cup.
   const caught=t>=(key==='seat' ? .8 : .88);
   glass.fitting[key]=caught?t:0;
   if(caught)act(g.k);
   return;
  }
  if(mode==='collar'){
   if(g.k!=='detach'||g.epoch!==state.epoch)return;
   if((!g.moved&&Math.hypot(dx,dy)<7)||pinTurn(g,p,width,height)>=.88)act('detach');
   else dirty=true;
   return;
  }
  if(mode==='crown'&&/^(carry|pearl|paper)\//.test(g.k)){
   // Some phones coalesce a quick flick into just down and up.
   if(Math.hypot(dx,dy)>=7)g.moved=true;
   crownMotion(state,g,p);
   strikeCrown(state,g.k,fire,cue,performance.now(),g);dirty=true;return;
  }
  if(state.gust){
   if(Math.hypot(dx,dy)>=7){g.moved=true;g.x=p.x;g.y=p.y;moveGust(state.gust,g)}
   trigger(g.k,g);return;
  }
  const [op,i]=g.k.split('/');
  if(state.pump){
   if(Math.hypot(dx,dy)>=7){g.moved=true;g.x=p.x;g.y=p.y;pumpPull(g,state,width,height)}
   trigger(g.k,g);return;
  }
  if(mode==='survey'&&Math.abs(dx)>6&&!g.moved)g.moved=true;
  if(mode==='survey'&&g.moved){until=0;pan(sight.view,p.x-g.prev,geometry(width,height).f);dirty=true;return}
  if(mode==='level'&&g.moved){
   if(g.k==='unlock'){if(dx>20&&Math.abs(dy)<65)fire('unlock');return}
   const n=slide(g,p,geometry(width,height));
   if(n!==undefined)change(i==='0'?0:1,n);
   return;
  }
  if(chime&&state.dials.length&&g.origin!==state.dials[0].value)return;
  if(chime&&(g.moved||Math.hypot(dx,dy)>=7)){
   moveChime(g,p,state);
   if(g.k===state.tear){if(g.pull>=.74)trigger(g.k)}
   else if(g.k==='peg')setPeg(Math.round(g.f));
   else if(g.k==='mallet'){if(dx<-mount.ppm*.29)trigger('strike')}
   else if(g.k==='strike'){if(Math.hypot(dx,dy)<mount.ppm*.43)trigger('strike')}
   else change(0,g.f,g.f);
   return;
  }
  if(reef&&g.moved){
   if(g.k==='harbour'||g.k==='replay')return;
   pull(g,p,state);
   if(mode==='well'){if(g.f&&g.k==='record'&&!state.saved&&!state.block)act('record')}
   else change(0,g.f);
   return;
  }
  if(mode==='paper'&&Math.abs(dx)>28){act(state.actions[0]);return}
  if(mode==='spring'){
   if(!g.moved||pulled>=.78)act(g.k);
   return;
  }
  if(mode==='winch'&&g.moved){if(wind>=latchAt)act('raise');return}
  if(mode==='rubbing'){
   if(state.lit&&!page.ready&&(g.moved||Math.hypot(dx,dy)>=7)&&stroke(page,{x:g.prev,y:g.py},p,sheet(width,height)))dirty=true;
   return;
  }
  if(mode==='water'||mode==='sluice'){
   dirty=true;
   if(!millCurrent(mode,g,read().investigation))return;
   if(state.locked){if(!g.stuck)resist();return}
   if(mode==='sluice'&&state.position)return;
   if(!g.moved&&Math.hypot(dx,dy)<7){trigger(g.k);return}
   const n=Math.round(crank(g,p,millLayout(width,height),mode==='water'?2:1));
   if(mode==='water')change(0,n);
   else if(n)act('return');
   return;
  }
  if(mode==='release'){
   if(!state.done&&g.k===state.actions[0]&&((!g.moved&&Math.hypot(dx,dy)<7)||(state.up?-dy:dy)>=36))act(g.k);
   return;
  }
  if(mode==='rig'&&g.moved){if((state.stage?dy:-dy)>45)act(state.actions[0]);return}
  if(!g.moved){trigger(g.k);return}
  if(mode==='survey'||mode==='scope')return;
  if(mode==='chart'){
   if(state.required){moveRim(g,p,state);indexRim(state,glass.angle,fire,performance.now());dirty=true}
   else if(linkGlass(g,p,state,fire))dirty=true;
   else if(state.view==='blink'&&Math.abs(dx)>20)trigger('obsPlate:'+Number(dx<0));
   return;
  }
  if(mode==='crown'){
   // Reject abandoned presses. The fork and the pearl rail are draggable.
   const flick=(g.k==='bell'||g.k==='replay')&&Math.abs(dy)<Math.max(22,state.dial.r*.14)&&Math.abs(dx)<state.dial.r*.6;
   if(!flick&&state.stage!=='point'&&Math.hypot(dx,dy)>Math.max(24,state.dial.r*.22))return;
   if(Math.hypot(dx,dy)>=7)g.moved=true;
   crownMotion(state,g,p);
   strikeCrown(state,g.k,fire,cue,performance.now(),g);dirty=true;return;
  }
  if(op==='step'||op==='dial'||state.dials.length===1){
   const index=+i||0,n=state.dials[index].items.length;
   const movement=Math.abs(dy)>Math.abs(dx)?-dy:dx;
   change(index,g.origin+Math.sign(movement)*Math.max(1,Math.round(Math.abs(movement)/(n===5?23:55))));
  }else if(op!=='pan'&&Math.hypot(dx,dy)<85)trigger(g.k);
 });
 function cancel(ev){if(ev?.pointerId!=null&&gesture&&ev.pointerId!==gesture.id)return;if(glass&&gesture&&state?.view==='mount')glass.fitting[gesture.k==='seat'?'seat':'turn']=0;if(glass&&gesture?.epoch===glass.key&&gesture.start!==undefined)glass.angle=gesture.start;gesture=null}
 for(const ev of ['lostpointercapture','pointercancel'])listen(keys,ev,cancel);
 listen(window,'blur',()=>{cancel();silence()});
 listen(window,'resize',cancel);
 listen(root,'keydown',e=>{
  if(e.key==='Escape'&&!guide.hidden){e.preventDefault();e.stopPropagation();guideOpen(false);return}
  if(!guide.hidden)return;
  if(e.key==='?'||e.key==='h')guideOpen(true);
  else if(ledge)return ledge.key(e);
  else if(bench)return bench.key(e);
  else if(state.watch&&e.key==='e'&&!e.repeat){
   const w=state.watch,k='star:'+w.c.id+':'+w.step;
   act(w.ready&&!w.wide&&!w.done&&!w.slip&&keys.querySelector('[data-play="'+k+'"]')?k:state.actions[0]);
  }
  else if(state.pump&&e.key==='e'&&!e.repeat)trigger(keys.contains(document.activeElement)?document.activeElement.dataset.play:state.pump.fit?'fit-cooler':'turbine');
  else if(state.gust&&e.key==='e'&&!e.repeat&&!state.gust.walk)trigger(state.gust.source?(art.lifted?'socket':'crystal'):keys.contains(document.activeElement)?document.activeElement.dataset.play:'rotor');
  else if((state.pump||state.gust||mode==='crown'&&state.stage!=='point')&&e.key.startsWith('Arrow')){
   const parts=Array.from(keys.children),n=parts.indexOf(document.activeElement);
   parts[n<0?0:(n+parts.length+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))%parts.length]?.focus();
  }
  else if(mode==='chart'&&state.view==='mount'&&['ArrowUp','w','ArrowRight','d'].includes(e.key)){
   if(!e.repeat)act(['ArrowUp','w'].includes(e.key)?'seat':'mount');
  }
  else if(mode==='collar'&&['ArrowLeft','a'].includes(e.key)){
   if(!e.repeat&&!state.done)act('detach');
  }
  else if(['ArrowLeft','ArrowRight','a','d'].includes(e.key)){
   const dial=document.activeElement.dataset.play?.match(/^(?:dial|step)\/(\d)/);if(dial)activeDial=+dial[1];
   if(mode!=='windlass'||!e.repeat)turn(['ArrowLeft','a'].includes(e.key)?-1:1);
  }else if(['ArrowUp','ArrowDown'].includes(e.key)){
   const dir=e.key==='ArrowUp'?-1:1;
   if(mode==='release'){
    if(!state.done&&!e.repeat&&state.up===(dir<0))act(state.actions[0]);
   }else if(state.tear&&dir>0&&!e.repeat)trigger(state.tear);
   else if(mode==='windlass'){if(!e.repeat)turn(-dir)}
   else if(mode==='intake'||mode==='gallery')change(0,Number((mode==='intake')===(dir<0)));
   else if(state.dials.length){activeDial=(activeDial+dir+state.dials.length)%state.dials.length;keys.querySelector('[data-play="dial/'+activeDial+'"]')?.focus()}
   else if(mode==='scope')fire('skyPan:'+(dir<0?'up':'down'));
  }else if(e.key==='e'&&!e.repeat&&mode==='crown'){
   if(state.stage==='saved')exit();
   else if(keys.contains(document.activeElement))trigger(document.activeElement.dataset.play);
   else keys.firstElementChild?.focus({preventScroll:true});
  }else if(e.key==='e'&&!e.repeat&&chime)trigger(mode==='ram'?state.tear||'strike':'dial/0');
  else if(e.key==='e'&&!e.repeat)act(state.actions[commandIndex]||'');
  else return;
  e.preventDefault();e.stopPropagation();
 });
 const observer=new MutationObserver(records=>{
  if(records.some(r=>r.addedNodes.length&&r.addedNodes[0].nodeType===1))dirty=true;
 });
 observer.observe(body,{subtree:true,childList:true});
 panel.append(root);panel.dataset.field='play';
 frame(performance.now());el('.back').focus({preventScroll:true});
 const place=(kind==='departure'?departureSites(read().world):read().world.pois).find(p=>p.id===site);
 const vec=(out,offset)=>out.copy(anchor).addScaledVector(x,offset[0]).addScaledVector(normal,offset[1]).addScaledVector(z,offset[2]);
 if(place){
  const basis=tangentBasis(place.normal);
  anchor.fromArray(place.position);normal.fromArray(place.normal);x.fromArray(basis.right);z.fromArray(basis.forward).negate();
  if(kind==='departure')anchor.addScaledVector(normal,-.165);
 }
 return {
  get atGate(){return mode==='winch'||mode==='spring'||mode==='release'&&!!mount},
  get releaseSite(){return mode==='release'?site:null},
  get releasePull(){return requested?1:releasePull()},
  get springPull(){return mode==='spring'?pulled:undefined},
  get gateTurn(){return mode==='winch'?wind:undefined},
  get atMill(){return kind==='investigation'},
  get atReef(){return reef&&site},
  stow(){if(listener)listener.show(false)},
  get listening(){return !!listener?.root.visible},
  get atChime(){return chime&&site},
  get fitting(){return mode==='chart'?glass.fitting:null},
  get atGlass(){return (mode==='chart'||mode==='crown')&&site},
  get collarTurn(){return mode==='collar'?(requested?1:gesture?.turn||0):0},
  get atSurvey(){return mode==='collar'||mode==='level'||mode==='survey'||site==='ridge-nest'},
  get atPump(){return !!state?.pump},
  get atGust(){return !!state?.gust},
  get gustGesture(){return state?.gust&&(releaseAt!==null?openedJet:gesture||(art.recoil?art:null))},
  get wearingJet(){return !!state?.gust&&fitted()},
  view(camera,mill,stations,chimes,comparator,receiver,stand,pump,gust,actor,beach,spring,rigging,sounding,kit,ground,glow){
   if(mode==='release'&&width&&height){
    const shown=!!mount;
    mount=rigging?.frame(site.slice(6),lens,keys.getBoundingClientRect(),innerWidth,innerHeight);
    if(shown!==!!mount)dirty=true;
    if(mount)return lens;
    return;
   }
   if(mode==='spring'&&spring&&width&&height){
    mount=spring.frame(lens,keys.getBoundingClientRect(),innerWidth,innerHeight);
    if(mount)return lens;
   }
   if(mode==='winch'&&beach&&width&&height){
    mount=beach.frame(lens,keys.getBoundingClientRect(),innerWidth,innerHeight);
    return lens;
   }
   if(state?.gust){
    if(!width||!height)return;
    if(fitted()&&actor?.departureWearables?.jet.visible){
     const box=keys.getBoundingClientRect(),W=innerWidth,H=innerHeight;
     actor.root.updateWorldMatrix(true,false);
     lens.position.set(.61,1.58,-2.42).applyMatrix4(actor.root.matrixWorld);
     lens.up.set(0,1,0).transformDirection(actor.root.matrixWorld);
     lens.lookAt(millAxis.set(0,1.17,-.24).applyMatrix4(actor.root.matrixWorld));
     lens.fov=2*Math.atan(H/(4.5*Math.min(box.width/1.92,box.height/2.42)))*180/Math.PI;
     lens.near=.24;lens.far=22;
     lens.setViewOffset(W,H,(W-box.width)*.5-box.left,(H-box.height)*.5-box.top,W,H);
     lens.updateMatrixWorld();return lens;
    }
    const frame=gustView(gust,lens,state,gesture,keys.getBoundingClientRect(),innerWidth,innerHeight);
    if(!frame)state.gust.points=null;
    return frame;
   }
   if(state?.pump){
    mount=pump;
    if(!pump||!width||!height)return;
    return pumpView(pump,lens,state,gesture,keys.getBoundingClientRect(),innerWidth,innerHeight,reduced.matches?0:performance.now());
   }
   if(lens.near>1){lens.near=.05;lens.far=1300;lens.fov=43;lens.clearViewOffset()}

   if(site==='ridge-nest'&&place&&width&&height){
    // Aim across the glide path, clear of both incoming and outgoing wings.
    const box=keys.getBoundingClientRect(),W=innerWidth,H=innerHeight;
    lens.position.copy(anchor).addScaledVector(x,.96).addScaledVector(normal,1.29).addScaledVector(z,-2.63);
    lens.up.copy(normal);
    lens.lookAt(v.copy(anchor).addScaledVector(normal,.98).addScaledVector(z,-.22));
    const fov=360/Math.PI*Math.atan(H/(5.22*Math.min(box.width/2.35,box.height/1.84)));
    const ox=(W-box.width)*.5-box.left,oy=(H-box.height)*.5-box.top;
    if(lens.fov!==fov||lens.view?.fullWidth!==W||lens.view.fullHeight!==H||lens.view.offsetX!==ox||lens.view.offsetY!==oy){
     lens.fov=fov;lens.setViewOffset(W,H,ox,oy,W,H);
    }
    return lens;
   }
   if(sight&&width&&height){
    if(!stand)return;
    if(mode==='collar'&&mount!==stand.eyepiece){mount=stand.eyepiece;dirty=true}
    if(gesture&&mode==='level'){
     const controls=stand.controls;
     if(gesture.level!=null)controls['level-bubble'].position.x=.257*gesture.level;
     if(gesture.pin!=null)controls['transit-lock'].position.x=controls['transit-lock'].userData.rest.x+gesture.pin;
     if(gesture.needle!=null)controls.housing.rotation.z=gesture.needle;
    }
    return sightCamera(lens,place,normal,x,z,v,state,keys.getBoundingClientRect(),innerWidth,innerHeight);
   }
   if(mode==='crown'&&width&&height){
    if(!receiver){mount=null;return}
    const {root:base}=receiver;
    mount=state.dial;
    base.updateWorldMatrix(true,false);
    const box=keys.getBoundingClientRect(),range=3.05;
    setCrown(receiver,state.o,state.angle,state.shift,['plate=reef','plate=ridge','plate=response'].indexOf(gesture?.k));
    receiver.fork.visible=state.stage==='point';
    if(state.stage==='saved')for(const key of receiver.keys.slice(0,2))key.position.y=2.445;
    receiver.bell.rotation.z=state.bellSwing||0;
    if(state.stage==='quiet')receiver.comb.visible=false;
    anchor.copy(receiver.sea.position);anchor.z+=.009;anchor.applyMatrix4(base.matrixWorld);
    lens.up.setFromMatrixColumn(base.matrixWorld,1);
    lens.position.copy(anchor).addScaledVector(z.setFromMatrixColumn(base.matrixWorld,2),range);
    lens.lookAt(anchor);
    const fov=360/Math.PI*Math.atan(innerHeight/(2*range*mount.r));
    const ox=innerWidth*.5-box.left-mount.x,oy=innerHeight*.5-box.top-mount.y;
    if(fov!==lens.fov||lens.view?.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullWidth!==innerWidth||lens.view.fullHeight!==innerHeight){
     lens.fov=fov;lens.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
    }
    return lens;
   }
   if(mode==='chart'&&width&&height){
    if(!comparator){mount=null;return}
    const {root:table,wheel,first,second}=comparator;
    table.updateWorldMatrix(true,false);
    const box=keys.getBoundingClientRect();
    const fitting=state.view==='mount';
    const ppm=fitting?fittingScale(width,height):Math.min(width/2.16,height/2.36,375);
    const range=2.86;
    mount??={};
    mount.x=width*.5;mount.y=height*.5-(fitting ? .105 : .083)*ppm;mount.ppm=ppm;mount.cradle=!!comparator.cradle;
    wheel.rotation.z=-glass.angle*Math.PI/180;
    first.position.z=state.plate===0?.095:.13;second.position.z=state.plate===1?.095:.13;
    anchor.set(0,2.246,fitting ? .659 : .111).applyMatrix4(table.matrixWorld);
    lens.up.setFromMatrixColumn(table.matrixWorld,1);
    lens.position.copy(anchor).addScaledVector(z.setFromMatrixColumn(table.matrixWorld,2),range);
    lens.lookAt(anchor);
    const fov=360/Math.PI*Math.atan(innerHeight/(2*range*ppm));
    const ox=innerWidth*.5-box.left-mount.x,oy=innerHeight*.5-box.top-mount.y;
    if(fov!==lens.fov||lens.view?.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullWidth!==innerWidth||lens.view.fullHeight!==innerHeight){
     lens.fov=fov;lens.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
    }
    return lens;
   }
   if(chime&&width&&height){
    const hardware=chimes?.get(site);
    if(hardware){
     hardware.root.updateWorldMatrix(true,false);
     const box=keys.getBoundingClientRect(),now=performance.now();
     mount=frameRig(hardware,lens,box,width,height);
     mount.mark=null;
     setChime(hardware,read().heights,gesture,state,now,reduced.matches);
     if(mode==='ram'&&hardware.recorder&&ground&&!reduced.matches){
      if(!listener&&kit)listener=feelBrass(kit,hardware.root,ground,glow);
      if(listener){
       const age=(now-state.outAt)/1000;
       listener.show(!!state.waiting&&Math.abs(state.outAt-ram.called)<1500&&age<2.94);
       if(listener.root.visible){
        listener.pose(hardware.gong,age,false);
        listenLens(hardware.root,lens,box,mount);
       }
      }
     }
     return lens;
    }
    mount=null;
   }
   if(reef&&width&&height){
    const hardware=stations?.get(site);
    if(hardware){
     hardware.root.updateWorldMatrix(true,false);
     mount=frameRig(hardware,lens,keys.getBoundingClientRect(),width,height);
     pose(hardware,read().coastal,gesture,reduced.matches?-1:state.listen,track,performance.now(),reduced.matches);
     return lens;
    }
    mount=null;
   }
   if(mill?.visible&&waitingForDoor&&read().investigation.opened){
    // A local cutaway only. The shared gate is already open, including
    // for a companion at the threshold. Restore the real state on exit.
    curtain=mill.getObjectByName('whisperfall-water-door')?.material.uniforms.opening;
    if(curtain)curtain.value=mode==='door'?state.gate:0;
    if(mode==='door'){
     lens.up.setFromMatrixColumn(mill.matrix,1);
     lens.position.set(-.18,1.56,1.55).applyMatrix4(mill.matrix);
     lens.lookAt(v.set(0,1.61,6.85).applyMatrix4(mill.matrix));
     const fov=360/Math.PI*Math.atan(.57/Math.min(.92,camera.aspect));
     if(lens.view?.enabled||lens.fov!==fov||lens.aspect!==camera.aspect){
      lens.fov=fov;lens.aspect=camera.aspect;lens.clearViewOffset();
     }
     return lens;
    }
   }
   if(mill&&(mode==='water'||mode==='sluice')&&width&&height){
    const wheel=mill.getObjectByName(mode==='water'?'inlet-wheel':'outlet-wheel');
    if(wheel&&mill.visible){
     const box=keys.getBoundingClientRect(),d=millLayout(width,height);
     // Frame the pin plane rather than the axle foot. The world mesh moves
     // locally during drag. The shared water state changes only on release.
     fittings=mill.userData.fittings;
     if(gesture?.moved&&millCurrent(mode,gesture,read().investigation))
      wheel.rotation.z=(mode==='sluice'?loadedAngle(gesture.position,state.locked,reduced.matches):gesture.position)*step;
     else if(state.locked&&!reduced.matches){
      const f=(performance.now()-stoppedAt)/285;
      if(f<1)wheel.rotation.z=.032*Math.sin(Math.PI*f);
     }
     fittings?.grasp(wheel,gesture?1:0);
     v.copy(wheel.position);v.z-=.31;v.applyMatrix4(mill.matrix);
     // A long portrait camera arm would pass through the stream bank.
     const distance=2.48;
     const fov=360/Math.PI*Math.atan(1.025*innerHeight/(2*d.r*distance));
     const changed=lens.fov!==fov;
     lens.fov=fov;
     lens.up.setFromMatrixColumn(mill.matrix,1);
     lens.position.copy(v).addScaledVector(millAxis.setFromMatrixColumn(mill.matrix,2),-distance);
     lens.lookAt(v);
     const ox=innerWidth*.5-box.left-d.x,oy=innerHeight*.5-box.top-d.y;
     if(changed||lens.aspect!==camera.aspect||!lens.view||lens.view.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullHeight!==innerHeight)
      lens.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
     return lens;
    }
   }
   if(mode==='rubbing'&&width&&height){
    const route=mill?.visible&&mill.getObjectByName('route');
    page.slate=!!(route?.visible&&route.userData.desk);
    if(page.slate){
     const box=keys.getBoundingClientRect(),layout=sheet(width,height);
     route.userData.desk.show(page,state.lit,gesture,layout);
     v.copy(route.position);v.y+=.075;v.z-=.014;v.applyMatrix4(mill.matrix);
     lens.up.setFromMatrixColumn(mill.matrix,1);
     const distance=2.38;
     lens.position.copy(v).addScaledVector(millAxis.setFromMatrixColumn(mill.matrix,2),-distance);
     lens.lookAt(v);
     const fov=360/Math.PI*Math.atan(.9*innerHeight/layout.width/distance);
     const ox=(innerWidth-width)/2-box.left,oy=(innerHeight-height)/2-box.top;
     if(lens.fov!==fov||lens.aspect!==camera.aspect||!lens.view||lens.view.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullHeight!==innerHeight){
      lens.fov=fov;lens.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
     }
     return lens;
    }
   }
   if(!place||mode==='flight'||read().departure?.crew[id]?.active)return;
   const d=read().departure,u=d.machine;
   const landscape=innerHeight<=545&&innerWidth>innerHeight;
   const at=mode==='lift'?[0,4.7,0]:mode==='wind'?[0,2.65,-3]:mode==='pack'?[1.5,2.4,-3]:mode==='haul'?[u.cargoX,u.float+.65,u.cargoZ]:
    mode==='truss'?[3,2,0]:site==='departure-yard'?[3,2.4,0]:[0,.9,0];
   const span=mode==='lift'?3.7:mode==='haul'?6.5:mode==='pack'?2.4:mode==='dock'||mode==='truss'?6.3:4;
   const close=site.startsWith('mountain-')||site.startsWith('reef-');
   const range=close?2.7:Math.max(span,span*.69/camera.aspect);
   const offset=state.dials.length&&!landscape?-.13*range:0;
   vec(lens.position,[at[0]+range*.16,at[1]+range*(close?.7:.25),at[2]+range]);
   if(mode==='lift'){vec(lens.position,[.18,4.55,landscape?7:4.9]);at[1]=landscape?3.5:4.6}
   if(mode==='rig')vec(lens.position,[1,3.6,5]);
   lens.up.copy(normal);lens.lookAt(vec(v,[at[0],at[1]+offset,at[2]]));
   if(lens.aspect!==camera.aspect||!lens.view||lens.view.offsetX!==(landscape?177:0))
    lens.setViewOffset(1000*camera.aspect,1000,landscape?177:0,0,1000*camera.aspect,1000);return lens;
  },
  dispose(){listener?.dispose();ledge?.dispose();bench?.dispose();crown?.voice?.stop();silence();if(curtain)curtain.value=Number(read()?.investigation?.opened??true);abort.abort();observer.disconnect();cancelAnimationFrame(raf);root.remove();canvas.width=canvas.height=1}
 };
}
