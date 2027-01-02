import {campTime} from '../backpack/campsite.mjs';
import {skipTurn,skipHint} from '../movement/skip-turn.mjs';
const skip={};
let meetKeeper,rig,awaitingRig=false;
function prepareRig(){
 if(rig||awaitingRig)return;
 awaitingRig=true;
 import('../movement/stepping.mjs').then(m=>rig=m).catch(()=>{awaitingRig=false});
}
let openSight,instrumentContext,openWinch;
import {haulContext} from '../story/chapter-three/workshop/haul-feedback.mjs';
let paintTelemetry,flightLocation,showFlightControls,actionMark,actionTitle,actionText,updateDesktopControls,updateFlightInstrument,wingSwitch,travelMarks;
import {dressPanel,refreshInstrument,rememberInstrumentTap} from '../interface/folio.mjs';
import {trailGuide,idleHeartbeat,inputEdge} from '../interface/trail-guide.mjs';
import {createDeparturePanelUpdates,departurePanelKey} from '../story/chapter-three/departure-panel-updates.mjs';
import {workControls} from '../story/chapter-three/workshop/copperbend.mjs';
import {environment as departureEnvironment} from '../story/chapter-three/flight/departure-flight.mjs';

import {shoreAction,shutterLabel,pilotAxes,pilotGuidance,paintDepartureCompass} from '../flight/flight-dial.mjs';
let departurePanel,paintDepartureReadings;
import {DAWNWELL,FAREWELL,DEPARTURE_STORY} from '../story/chapter-three/departure-story.mjs';
import {highPulses,HELLO,RIDGE,mantleTrial,departureActive} from '../story/chapter-three/departure.mjs';
let observatoryPanel,observatoryEvidence,paintObservationChart;
import {plateObserver,plateView,ARCHIVE_TIMES} from '../story/chapter-two/observatory/observatory.mjs';
let heightsPanel,heightsEvidence;
import {surveyBearings} from '../story/chapter-two/heights/heights.mjs';
let coastalPanel,coastalEvidence,bindCoastalBook,closeBook;
let investigationPanel,routeEvidenceMarkup;
import {CHAPTER_MILESTONES,chapterMilestoneMarkup,earnedCard,shoreCrossing} from '../interface/chapter-milestone.mjs';
let fieldRecordsMarkup,fieldRecordDetail;
import {createAchievementAudio} from '../audio/achievement-audio.mjs';
let journalMarkup;
import {restoreCoastalExplorer} from './simulation.mjs';

let campsiteMarkup,restUI;
let discoveries;
import {BODY_BY_ID,bodyVisibility,celestialDirection} from '../world/celestial-model.mjs';
import {createPerformanceDiagnostics,diagnosticsDevice,diagnosticsMarkup,requestKind} from '../rendering/performance-diagnostics.mjs';
import {playerWaypointId,resolveWaypoint} from '../interface/waypoints.mjs';
let askExplorer;
import {readProfile,rememberProfile,expeditionMetadata} from '../characters/explorer-profile.mjs';
import {installMobileToolbar} from '../controls/mobile-toolbar.mjs';
import {RELEASE_LABEL} from '../../public/release.mjs';
import {viewportReport,displayCheckMarkup} from '../controls/viewport-report.mjs';
import {installViewportSizing} from '../controls/viewport.mjs';
import {campMenuMarkup,menuBack} from '../backpack/camp-menu.mjs';
import {createMiniMap} from '../interface/mini-map.mjs';
import {panScope,centreScope} from '../story/chapter-one/scope-controls.mjs';
import {createBackpackFlow} from '../backpack/backpack-flow.mjs';
import {graphicsSettingsMarkup} from '../rendering/graphics-quality.mjs';
import {ownsTool,STORY} from '../story/secrets.mjs';
import {CONSTELLATIONS,skyAvailable} from '../story/chapter-one/astronomy.mjs';
let telescopeMarkup,starAtlasMarkup;
import {hasPack,equippedTransport,loadoutPreference,rememberLoadout} from '../backpack/backpack.mjs';
let backpackMarkup,inventoryItems,backpackStateKey,unfold;

import {adjustCamera,inputAvailability,fitMapDistance} from '../controls/camera-controls.mjs';
import {sampleEnvironment} from '../world/environment.mjs';
import {createWorldData,BIOMES,biomeAt,WORLD_RADIUS,normalize,sub,dot,cross,scale} from '../world/world-data.mjs';
import {createSimulation,setInput,contextAction,questInfo,getSnapshot,applySnapshot,validateSnapshot,addPlayer} from './simulation.mjs';
import {createRenderer} from '../rendering/journey-renderer.mjs';
import {createInput} from '../controls/input.mjs';
import {createSolo,stepSolo,loadJourney,writeJourney,hasPrevious} from './solo.mjs';
import {downloadWorld} from '../../public/install.mjs';
import {createAudio,plantingCue} from '../audio/audio.mjs';
installViewportSizing();
installMobileToolbar();
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const world=createWorldData(20260909);let sim=createSimulation(world),renderer,network,input,launched=false,ended=false,joining=false,sceneReady=false,bootError=false,panelMode='',activeRegion='fernwood',targetId='fernwood-npc',keeperTarget=null,context=null,toastTimer,raf,lastFrame=0,sendClock=0,snapshotClock=0,saveClock=0,hudClock=0,jumpToSend=false,completedSeen=false;
const camera={yaw:0,pitch:.196,distance:7,follow:false,map:false,mapDistance:WORLD_RADIUS*3.15,mapYaw:0,mapPitch:.25,routeTarget:null,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
const sound=createAudio();camera.knock=sound.knock;const achievementAudio=createAchievementAudio(id=>sound.cue(id));let launchSound=true;let lastSaveError='';
let explorerProfile=null,expedition=expeditionMetadata(null),chat=null;
let diagnosticsTimer=null,diagnosticsProbe=null,diagnosticsObservers=[];
function stopDiagnosticsObservers(){clearInterval(diagnosticsTimer);diagnosticsProbe?.abort();diagnosticsProbe=null;for(const o of diagnosticsObservers)o.disconnect();diagnosticsObservers=[];for(const id of ['toolbar-toggle','menu-btn'])if($(id))delete $(id).dataset.diagnostics;}
const diagnosticsRecovery=document.createElement('button');diagnosticsRecovery.id='diagnostics-recover';diagnosticsRecovery.className='text-button';diagnosticsRecovery.textContent='Performance report';diagnosticsRecovery.hidden=true;$('retry').after(diagnosticsRecovery);diagnosticsRecovery.onclick=()=>performanceCheck();
const diagnostics=createPerformanceDiagnostics({getContext:()=>({activity:sim.players[network?.id]?.mode,connection:network?.connectionState,serverManaged:network?.serverManaged,role:network?.role,peers:network?.peers?.length,hidden:document.hidden,modal:$('panel').open||!!chat?.composing||camera.map,graphics:renderer?.stats(),viewport:{width:innerWidth,height:innerHeight,bufferWidth:$('world').width,bufferHeight:$('world').height}}),getDevice:()=>diagnosticsDevice(),onChange(){diagnosticsRecovery.hidden=!diagnostics.report;if(!diagnostics.active){stopDiagnosticsObservers();if(diagnostics.report)toast('Performance capture ready · Settings → Performance check');}if(panelMode==='performance-check'&&$('panel').open)performanceCheck();}});
function performanceCheck(){let markup=diagnosticsMarkup(diagnostics);if(launched)openPanel('Performance check','performance-check',markup);else{markup=markup.replace('data-do="settings"','data-do="diagnostics-play"').replace('← Settings','← Close report').replace('data-do="diagnostics-start"','disabled data-do="diagnostics-start"');panelMode='performance-check';$('panel-title').textContent='Performance check';$('panel-content').innerHTML=markup;if(!$('panel').open)$('panel').showModal();document.body.classList.add('modal');}if($('diagnostics-report'))$('diagnostics-report').value=JSON.stringify(diagnostics.report,null,2);}

function beginDiagnostics(){if(!diagnostics.start())return;closePanel();const update=()=>{if(!diagnostics.active)return;for(const id of ['toolbar-toggle','menu-btn'])if($(id))$(id).dataset.diagnostics=String(diagnostics.remaining);if($('diagnostics-status'))$('diagnostics-status').textContent='Recording · '+diagnostics.remaining+' seconds remaining';};update();diagnosticsTimer=setInterval(update,1000);
 if(typeof PerformanceObserver!=='undefined')for(const type of ['longtask','resource']){if(!PerformanceObserver.supportedEntryTypes?.includes(type))continue;try{const observer=new PerformanceObserver(list=>{for(const e of list.getEntries()){if(!diagnostics.active)continue;if(type==='longtask')diagnostics.event('long-task',e.duration);else if(requestKind(e.name)==='poll')diagnostics.request({kind:'resource',durationMs:e.duration,wireBytes:e.encodedBodySize>0?e.encodedBodySize:null});}});observer.observe({type,buffered:false});diagnosticsObservers.push(observer);}catch{}}
 toast('Recording performance for 60 seconds. Play normally and reproduce the issue.');}
window.addEventListener('error',e=>diagnostics.event(e.target===window?'error':'resource-failure'),true);
window.addEventListener('unhandledrejection',()=>diagnostics.event('unhandled-rejection'));
$('world').addEventListener('webglcontextrestored',()=>diagnostics.event('context-restored'));
function toast(message){$('toast').textContent=String(message).slice(0,700);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,6500);}
function showClosed(message){camera.reel?.close();discoveries?.clear();diagnostics.stop();ended=true;launched=false;cancelAnimationFrame(raf);chat?.dispose();input?.dispose();sound.dispose();renderer?.dispose();network?.stop();$('hud').hidden=true;$('launch').hidden=true;$('panel').close();$('confirm-dialog').close();$('closed-copy').textContent=message;$('closed').hidden=false;}
function updateBlock(){const access=inputAvailability({launched,panelOpen:!!camera.reel||$('panel').open||!!chat?.composing,confirmOpen:$('confirm-dialog').open,hidden:document.hidden,stale:network?.stale,map:camera.map});camera.obscured=access.blocked;input?.setBlocked(access.blocked,access.allowLook,!!chat?.composing&&sim.players[network?.id]?.mode==='glide');if(access.blocked){pulse?.stop();jumpToSend=false;if(departureActive(sim,network?.id)){const c=sim.departure.crew[network.id];c.viewReady=false;const key=network.id+':false';if(departureHoldSent!==key){departureHoldSent=key;network.action('interact','departure:view:hold');}}}}
function setWorldView(enabled){if(enabled)renderer?.requestAtlas?.();camera.map=enabled;document.body.classList.toggle('map-view',enabled);$('map-tools').hidden=!enabled;$('map-btn').setAttribute('aria-pressed',String(enabled));input?.clear();updateBlock();}
let collectionScroll=0;let fieldRecordCategory='all',fieldRecordSelected=null,fieldJournalScroll=0;let panelBackpackReturn=false;let scopeNight=null;let scopeView=centreScope(CONSTELLATIONS[0],sim.players[network?.id]?.position||[0,0,0],sim.time);
function bodyScope(id){const p=sim.players[network.id],body=BODY_BY_ID[id],sight=bodyVisibility(id,sim.time,p.position);return {mode:'bodies',bodyId:id,id:'lantern',centre:celestialDirection(id,sim.time,p.position),zoom:Math.max(2,Math.min(100,sight.distance/(body.rings?.outer||body.radius)*.12)),tracking:true};}
let observatoryTarget=null,observatoryMessage='',observationView,observatoryMilestoneEpoch=null;
function celebrateObservatory(){if(observatoryMilestoneEpoch===sim.epoch)return;observatoryMilestoneEpoch=sim.epoch;sound.cue('another-dawn');tellStory('Northlight · Another dawn',[["Eira", "Aster. The old surveys named it once, then forgot it was anything more than a bright pebble in the upper dark. Now we have a clean bearing—and a course line that runs clean off the edge of Aven’s maps."], ["Eira", "Rowan stood right where you’re standing when he finished writing that last page. Told me if anyone carried his pack all the way to the snow, not to let them stop at the shore. I asked him how anyone was supposed to cross empty sky."], ["Eira", "He just smiled and told me to ask Rook what’s buried under Ember Heights."]],()=>showChapterMilestone('rowans-trail'));}
function paintScope(){if(panelMode==='telescope'&&scopeView.mode==='bodies'&&renderer&&sim.players[network?.id]){if(scopeView.tracking)scopeView.centre=celestialDirection(scopeView.bodyId,sim.time,sim.players[network.id].position);renderer.renderCelestialLens($('celestial-lens'),scopeView,sim.players[network.id].position,sim.time);if($('scope-status'))$('scope-status').textContent=(scopeView.tracking?'Following this body as time passes.':'Free aim · Centre follows this body again.')+(bodyVisibility(scopeView.bodyId,sim.time,sim.players[network.id].position).visible?'':' The planet blocks the view from here. Try another region or wait for it to rise.');}}
function refreshScope(){if(panelMode==='telescope'&&$('panel').open&&sim.players[network?.id]){scopeNight=sampleEnvironment(biomeAt(sim.players[network.id].normal).id,campTime(sim,network.id),sim.players[network.id].normal).night;const focus=document.activeElement?.dataset||{},scroll=$('panel-content').scrollTop;$('panel-content').innerHTML=telescopeMarkup(sim,network.id,scopeView);$('panel-content').scrollTop=scroll;paintScope();for(const key of ['skyPan','skyZoom','skyPattern','scopeBody','scopeMode'])if(focus[key])$('panel-content').querySelector(`[data-${key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${focus[key]}"]`)?.focus({preventScroll:true});}}
function dismissPanel(){if(panelMode==='field-record'){openFieldRecords(fieldRecordCategory);return;}if(panelMode==='field-records'){returnToFieldJournal();return;}if(journalReturn){journal();return;}if(panelBackpackReturn){panelBackpackReturn=false;openPanel('Your backpack','backpack',backpackMarkup(sim,network.id,network.role==='owner',packSelected,packFeedback,packPocket));$('panel-content').querySelector('[data-pack-back]')?.focus({preventScroll:true});return;}closePanel();}
function closePanel(){
 closeBook?.();closeBook=null;
 if(panelMode==='story'&&exchange){
  const x=exchange;exchange=null;
  if(x.after&&x.epoch===sim.epoch){x.after();return;}
 }
 leaveField();rememberJournal();journalReturn=false;renderer?.releaseCelestialLens();panelBackpackReturn=false;packFlow.cancel();if(panelMode==='telescope'&&network)network.action('interact','tool:stow');if($('panel').open)$('panel').close();panelMode='';document.body.classList.remove('modal');updateBlock();$('world').focus({preventScroll:true});}
function toggleFollowCamera(){if(!launched||camera.map||$('panel').open||$('confirm-dialog').open)return;camera.follow=!camera.follow;if(!camera.follow)camera.yaw=renderer.getOrbitYaw();$('camera-lock').setAttribute('aria-pressed',String(camera.follow));toast(camera.follow?'Camera follows behind you.':'Free-look camera.');}
function travelToWaystone(id){if(!launched||!camera.map||$('panel').open||$('confirm-dialog').open)return;if(!sim.unlocked.includes(id)){toast('Restore this region to awaken its waystone.');return;}input.clear();network.action('travel',id);setWorldView(false);$('world').focus({preventScroll:true});}
function openWorld(){if(!launched||$('confirm-dialog').open)return;const opening=!camera.map;closePanel();if(opening){const n=sim.players[network.id]?.normal||BIOMES[0].normal;camera.mapYaw=Math.atan2(n[0],n[2]);camera.mapPitch=Math.asin(n[1]);const rect=$('world').getBoundingClientRect();camera.mapDistance=fitMapDistance(rect.width,rect.height);}setWorldView(opening);$('world').focus({preventScroll:true});}
function panelIdentity(title,kind){
 const header=$('panel-title').closest('header');
 const guide=BIOMES.find(b=>b.npc===title);
 const subject=guide?'npc-'+guide.id:kind==='menu'?'explorer':'';
 let img=header.querySelector('.resident-portrait');
 $('panel-kicker').textContent=guide?guide.role:subject?explorerProfile.name:'Little World · The Living Wilds';
 if(!subject){img?.remove();return;}
 if(!img){img=new Image();img.alt='';img.className='resident-portrait';header.prepend(img);}
 if(img.dataset.subject!==subject){
  img.dataset.subject=subject;
  img.src='./assets/portraits/'+subject+'.webp';
 }
}
let field,fieldKey='';
let windowShot;
function leaveField(){
 if(windowShot){windowShot.removeLight?.();windowShot=null}
 if(camera.cradle){camera.cradle.closed=true;camera.cradle.shot?.dispose();camera.cradle=null;delete $('panel').dataset.cinema;}
 fieldKey='';field?.dispose();field=null;camera.field=null;
 delete $('panel').dataset.field;
}
function prepareField(kind){
 closeBook?.();closeBook=null;
 if(kind==='story'&&exchange?.title==='Aboard Wayfarer'&&sim.departure?.observations.ridgeLit){
  if(windowShot===exchange)return;
  leaveField();
  const x=windowShot=exchange;
  import('../instruments/porthole.mjs').then(m=>{
   if(windowShot===x&&exchange===x&&x.epoch===sim.epoch)m.lastLight($('panel'),x,sim.departure.course);
  }).catch(()=>{if(windowShot===x)leaveField()});
  return;
 }
 if(kind==='story'&&exchange?.lines===FAREWELL){
  if(camera.cradle===exchange)return;
  leaveField();
  const shot=camera.cradle=exchange;shot.knock=sound.knock;
  Promise.resolve(renderer.stageFarewell(shot)).then(()=>{
   if(camera.cradle===shot){if(shot.shot)$('panel').dataset.cinema='cradle';else leaveField()}
  }).catch(()=>{if(camera.cradle===shot)leaveField()});
  return;
 }
 const site=({sounding:'soundpost',investigation:investigationTarget,coastal:coastalTarget,heights:heightsTarget,observatory:observatoryTarget,departure:departureTarget,telescope:'scope'})[kind];
 const key=site&&site!=='journal'&&site!=='mira-sketch'&&!site.endsWith('-npc')?kind+'/'+site:'';
 if(key===fieldKey&&!camera.cradle)return;
 leaveField();if(!key)return;
 fieldKey=key;$('panel').dataset.field='loading';
 import('../instruments/field-play.mjs').then(async mod=>{
  if(site==='soundpost'){await mod.ready;mod=await import('../story/chapter-two/coast/pier-play.mjs')}
  if(site==='salt-ledger'){await mod.ready;mod=await import('../story/chapter-two/coast/visitor-book.mjs')}
  await mod.ready;
  if(fieldKey!==key||field||!$('panel').open)return;
  field=mod.play({panel:$('panel'),site,kind,read:()=>sim,id:network.id,exit:dismissPanel,cue:(k,make)=>sound.cue(k,make),hear:key=>sound.listenReef(key),surveyView,refreshSurvey:()=>showHeights('ridge-survey'),takeSurvey:k=>network.action('interact',site+':'+k),aimCrown:k=>network.action('interact',site+':'+k),scratch:speed=>sound.charcoal(speed),knock:sound.knock,quiet:()=>camera.reducedMotion,finish:()=>{closePanel();network.action('interact','tideglass-npc')}});
  camera.field=field;
 }).catch(error=>{console.warn('Field instrument unavailable',error);if(fieldKey===key){leaveField();if(site==='soundpost')$('panel-content').querySelector('[data-coastal]')?.removeAttribute('hidden')}});
}
function openPanel(title,kind,html){if(!launched)return;camera.reel?.close();prepareField(kind);if(refreshInstrument($('panel'),kind,title,html))return;rememberJournal();journalReturn=['evidence','coastal-evidence','heights-notes','observatory-notes'].includes(kind)&&(panelMode==='journal'||journalReturn);panelBackpackReturn=['journal','atlas','telescope','field-records','field-record','coastal-evidence','heights-notes','observatory-notes'].includes(kind)&&(panelMode==='backpack'||panelBackpackReturn);chat?.close();packFlow.cancel();if(panelMode==='telescope'&&kind!=='telescope'){renderer?.releaseCelestialLens();network.action('interact','tool:stow');}panelMode=kind;$('panel').dataset.panel=kind;$('panel-close').setAttribute('aria-label',kind==='field-record'?'Back to discoveries':kind==='field-records'||journalReturn?'Back to journal':panelBackpackReturn?'Back to backpack':'Close');$('panel-title').textContent=title;panelIdentity(title,kind);$('panel-content').innerHTML=html;dressPanel($('panel'),kind);
 if(kind==='coastal-evidence')closeBook=bindCoastalBook($('panel'),k=>sound.listenReef(k));
 $('panel-content').scrollTop=0;document.body.classList.add('modal');setWorldView(kind==='map');if(!$('panel').open)$('panel').showModal();input.clear();updateBlock();$('panel-close').focus({preventScroll:true});$('panel-content').scrollTop=0;}
function setFieldNotes(open){$('mission').hidden=!open;document.body.classList.toggle('notes-open',open);$('notes-btn').setAttribute('aria-expanded',String(open));}
function toggleFieldNotes(){setFieldNotes($('mission').hidden);}
setFieldNotes(!matchMedia('(pointer:coarse),(max-width:700px)').matches);
$('notes-close').onclick=()=>{setFieldNotes(false);$('world').focus({preventScroll:true});};
function trackPlayer(id){if(!launched||!camera.map||$('panel').open||$('confirm-dialog').open||!network||id===network.id)return;const target=resolveWaypoint(world,sim,playerWaypointId(id),network.social.identities());if(!target)return;keeperTarget=targetId=target.id;closePanel();setWorldView(false);toast(`Following ${target.name}.`);updateHud();$('world').focus({preventScroll:true});}
function track(region){
 activeRegion=region;
 const q=questInfo(sim,region);
 // Finishing a region advances the guide. A manually chosen waystone still belongs to the player.
 targetId=q.targetId;
 keeperTarget=q.stage===4?targetId:null;
 closePanel();setWorldView(false);toast(`Following ${BIOMES.find(b=>b.id===region).name}: ${q.text}`);
}
const preferenceStorage={getItem(key){try{return window.localStorage.getItem(key);}catch{return null;}},setItem(key,value){window.localStorage.setItem(key,value);}};
const loadoutKey=()=>`little-planet-loadout:${location.pathname}:${network.role}`;let checkedLoadoutEpoch='';
let packSelected=null,packGridScroll=0,packFeedback='',packPocket='all';
function refreshBackpack(){if(packFlow.busy)return;if(panelMode!=='backpack'||!$('panel').open)return;const panel=$('panel-content'),scroll=panel.scrollTop,focused=document.activeElement,focusData=focused?.dataset||{},focusKey=['quickItem','packPocket','packItem','packBack','tool','equip','rest','do'].find(k=>Object.hasOwn(focusData,k));panel.innerHTML=backpackMarkup(sim,network.id,network.role==='owner',packSelected,packFeedback,packPocket);panel.scrollTop=scroll;if(focusKey){const attr='data-'+focusKey.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());(panel.querySelector(`[${attr}="${focusData[focusKey]}"]:not(:disabled)`)||panel.querySelector('[data-pack-back]')||$('panel-close')).focus({preventScroll:true});}}
function showPackFeedback(message){if(panelMode==='backpack'&&$('panel').open){packFeedback=message;refreshBackpack();}else toast(message);}
function selectPackItem(itemId){const panel=$('panel-content');if(itemId){packGridScroll=panel.scrollTop;packSelected=itemId;refreshBackpack();panel.scrollTop=0;panel.querySelector('[data-pack-back]')?.focus({preventScroll:true});}else{const previous=packSelected;packSelected=null;refreshBackpack();panel.scrollTop=packGridScroll;panel.querySelector(`[data-pack-item="${previous}"]`)?.focus({preventScroll:true});}}
async function animatePackItem(id,kind){
 const root=$('panel-content'),art=root.querySelector(`[data-pack-item="${id}"] .inventory-art`)||(id==='none'?root.querySelector('.inventory-slot.is-active .inventory-art'):null)||root.querySelector('.inventory-portrait');
 if(!art?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const frames=kind==='inspect'?[{transform:'scale(1)',opacity:1},{transform:'translateY(-5px) scale(1.12)',opacity:1},{transform:'scale(1.04)',opacity:.8}]:[{transform:'scale(1)',filter:'brightness(1)',opacity:1},{transform:'translateY(-10px) scale(1.18)',filter:'brightness(1.35)',opacity:1},{transform:'translateY(-18px) scale(.92)',filter:'brightness(1.1)',opacity:.45}];
 await art.animate(frames,{duration:kind==='inspect'?180:320,easing:'ease-in-out'}).finished.catch(()=>{});
}
const packFlow=createBackpackFlow({
 animate:animatePackItem,
 owned:id=>inventoryItems(sim,network.id).some(item=>item.id===id||id==='none'&&item.category==='transport'&&item.active),
 busy:value=>{if(value){packFeedback='';const notice=$('backpack-feedback');if(notice){notice.textContent='';notice.hidden=true;}}$('panel-content').classList.toggle('pack-busy',value);$('panel-content').setAttribute('aria-busy',String(value));},
 feedback:showPackFeedback,
 close:()=>{if(panelMode==='backpack')closePanel();},
 dispatch(id,kind){if(kind==='inspect'){selectPackItem(id);return;}if(kind==='equip'){network.action('equip',id);return;}if(id==='journal'){journal();return;}if(id==='atlas'){atlas();return;}if(id==='cell'){targetId='ember-secret';keeperTarget=targetId;closePanel();toast('Following the Deep Resonator.');return;}if(id==='telescope')return watchSky();const sail=sim.players[network.id]?.sail;network.action('interact',id==='sailboard'&&(sail?.active||sail?.parked)?'tool:sailboard-pack':'tool:'+id);}
});
function choosePackItem(id){const item=inventoryItems(sim,network.id).find(item=>item.id===id);if(!item)return;void packFlow.start(id,'inspect');}
function backpack(){if(!launched||$('confirm-dialog').open)return;if(!hasPack(sim))return toast('Meet Mira in Fernwood to receive the pack.');if(panelMode==='backpack'&&$('panel').open){closePanel();return;}packSelected=null;packGridScroll=0;packFeedback='';packPocket='all';openPanel('Your backpack','backpack',backpackMarkup(sim,network.id,network.role==='owner'));}
function atlas(){openPanel('Your star atlas','atlas',starAtlasMarkup(sim));}
let journalReturn=false,journalView={epoch:null,scroll:0,open:[]};
function journalDetails(){return [...$('panel-content').querySelectorAll('details')];}
function journalKey(d){return d.querySelector('summary')?.textContent.trim()||'';}
function rememberJournal(){if(panelMode!=='journal'||!$('panel').open)return;journalView={epoch:sim.epoch,scroll:$('panel-content').scrollTop,open:journalDetails().filter(d=>d.open).map(journalKey)};}
function appendCompanions(){
 const players=network.social.identities().filter(peer=>peer.id!==network.id&&sim.players[peer.id]);
 if(!players.length&&!keeperTarget)return;
 const section=document.createElement('section');section.className='chapter companions';
 const heading=document.createElement('h3');heading.textContent=players.length?'Travelling together':'Your waypoint';section.append(heading);
 const actions=document.createElement('div');actions.className='chapter-actions';section.append(actions);
 const choice=(text,select)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{select();closePanel();updateHud();};actions.append(b);};
 for(const peer of players)choice('Follow '+peer.label,()=>{keeperTarget=playerWaypointId(peer.id);});
 if(keeperTarget)choice('Resume the chapter trail',()=>{keeperTarget=null;});
 $('panel-content').querySelector('.journal-current')?.after(section);
}
function journal(map=false){
 if(!map&&!hasPack(sim))return toast('Mira has the field journal. Look for her by the cedar shoots.');
 const backToCard=panelMode==='milestone'&&journalReturn?$('panel-content').querySelector('.chapter-milestone')?.dataset.memory:null;
 openPanel(map?'Regions & travel':'The field journal',map?'map':'journal',journalMarkup(sim,map,network.id));if(!map){
 const trail=$('panel-content').querySelector('.journal-current');
 if(trail)trail.dataset.chapter=trailGuide(sim,network.id,activeRegion).chapter;
 appendCompanions();
}if(!map&&journalView.epoch===sim.epoch){for(const d of journalDetails())d.open=journalView.open.includes(journalKey(d));$('panel-content').scrollTop=journalView.scroll;
 if(backToCard)$('panel-content').querySelector(`[data-memory="${backToCard}"]`)?.focus({preventScroll:true});
}}
function openFieldRecords(category='all'){const returning=panelMode==='field-record'&&category===fieldRecordCategory&&fieldRecordSelected;if(panelMode==='journal')fieldJournalScroll=$('panel-content').scrollTop;fieldRecordCategory=category;fieldRecordSelected=null;openPanel('Your discoveries','field-records',fieldRecordsMarkup(sim,category));if(returning){
 const body=$('panel-content');
 body.scrollTop=collectionScroll;
 const card=[...body.querySelectorAll('[data-record]')].find(b=>b.dataset.record===returning);
 if(card){
  card.focus({preventScroll:true});
  const r=card.getBoundingClientRect(),frame=body.getBoundingClientRect();
  if(r.top<frame.top||r.bottom>frame.bottom)card.scrollIntoView({block:'nearest'});
 }
}}
function openFieldRecord(id,step){
 const markup=fieldRecordDetail(sim,id,fieldRecordCategory);
 if(!markup)return;
 fieldRecordSelected=id;
 const body=$('panel-content');
 if(panelMode==='field-record'){
  body.innerHTML=markup;
  body.scrollTop=0;
  body.querySelector(step==='previous'?'[data-step="previous"]':'[data-step="next"]')?.focus({preventScroll:true});
  return;
 }
 collectionScroll=body.scrollTop;
 openPanel('Field notes','field-record',markup);
}
function returnToFieldJournal(){journal();$('panel-content').scrollTop=fieldJournalScroll;$('panel-content').querySelector('[data-records]')?.focus({preventScroll:true});}
function refreshFieldRecords(){if(!['field-record','field-records'].includes(panelMode)||!$('panel').open)return;const content=$('panel-content'),scroll=content.scrollTop,focused=document.activeElement?.dataset||{};const detail=panelMode==='field-record'&&fieldRecordDetail(sim,fieldRecordSelected,fieldRecordCategory);if(panelMode==='field-record'&&!detail){openFieldRecords(fieldRecordCategory);return;}content.innerHTML=detail||fieldRecordsMarkup(sim,fieldRecordCategory);content.scrollTop=scroll;for(const key of ['step','record','records']){
 if(!focused[key])continue;
 content.querySelector(`[data-${key}="${CSS.escape(focused[key])}"]`)?.focus({preventScroll:true});
 break;
}}


















function menu(force=false){if($('confirm-dialog').open)return;if($('panel').open&&!force){dismissPanel();return;}if(camera.map){setWorldView(false);if(!force)return;}openPanel('Your expedition','menu',campMenuMarkup({packed:hasPack(sim),previous:hasPrevious(),notesOpen:!$('mission').hidden,count:network.peers.length}));if(lastSaveError)$('menu-feedback').textContent=lastSaveError;}
function settings(){openPanel('Make yourself at home','settings',`${menuBack()}<section class="social-settings"><p>Your explorer: <strong>${esc(explorerProfile.name)}</strong></p><button data-do="rename-explorer">Change explorer name</button>${network.role==='owner'?`<p>Expedition: <strong>${esc(expedition.name)}</strong></p><button data-do="rename-expedition">Rename expedition</button>`:''}</section><div class="settings-columns"><section class="settings"><h3>Soundscape</h3><label class="setting"><span>Sound</span><input id="sound-toggle" type="checkbox" ${sound.muted?'':'checked'}></label>${['music','ambience','effects'].map(k=>`<label class="setting"><span>${k[0].toUpperCase()+k.slice(1)}</span><input data-volume="${k}" type="range" min="0" max="1" step=".05" value="${sound.getLevel(k)}"></label>`).join('')}</section><section class="settings"><h3>World & camera</h3>${graphicsSettingsMarkup(renderer.getQuality())}<label class="setting"><span>Gentle camera</span><input id="motion-toggle" type="checkbox" ${camera.reducedMotion?'checked':''}></label><label class="setting"><span>Camera distance</span><input id="camera-distance" type="range" min="5" max="32" step="1" value="${camera.distance}"></label></section></div><p class="settings-caption">Changes apply to this device.<span class="settings-version" data-game-version>${esc(RELEASE_LABEL)}</span></p><div class="settings-diagnostics" aria-label="Diagnostics"><button class="text-button" data-do="display-check">Display check</button><button class="text-button" data-do="performance-check">Performance check</button></div>`);paintSettings();}
function paintSettings(){for(const e of $('panel-content').querySelectorAll('input[type=range]')){const fraction=(Number(e.value)-Number(e.min))/(Number(e.max)-Number(e.min));e.style.setProperty('--fill',`${fraction*100}%`);}}
async function help(){
 const from=panelMode;
 try{
  const {guide}=await import('../journal/field-guide.mjs');
  if(launched&&panelMode===from&&!camera.reel&&!$('confirm-dialog').open)openPanel('Explorer’s guide','help',guide);
 }catch{toast('The guide couldn’t load. Open the guide again to retry.')}
}
async function confirmChoice(title,copy,label){const d=$('confirm-dialog');$('confirm-title').textContent=title;$('confirm-copy').textContent=copy;$('confirm-ok').textContent=label;d.returnValue='';d.showModal();updateBlock();$('confirm-cancel').focus({preventScroll:true});return new Promise(resolve=>{d.addEventListener('close',()=>{updateBlock();resolve(d.returnValue==='yes');},{once:true});});}
$('confirm-cancel').onclick=()=>$('confirm-dialog').close('no');$('confirm-ok').onclick=()=>$('confirm-dialog').close('yes');
$('panel-close').onclick=dismissPanel;$('panel').addEventListener('cancel',e=>{e.preventDefault();dismissPanel();});
$('panel').addEventListener('close',()=>{document.body.classList.remove('modal');updateBlock();});
$('notes-btn').onclick=toggleFieldNotes;$('map-fit').onclick=()=>{const r=$('world').getBoundingClientRect();camera.mapDistance=fitMapDistance(r.width,r.height);};$('backpack-btn').onclick=backpack;$('journal-btn').onclick=()=>journal();$('map-btn').onclick=openWorld;$('map-return').onclick=()=>setWorldView(false);$('map-regions').onclick=()=>journal(true);$('map-minus').onclick=()=>adjustCamera(camera,0,0,3);$('map-plus').onclick=()=>adjustCamera(camera,0,0,-3);$('menu-btn').onclick=()=>menu();$('track-btn').onclick=()=>{keeperTarget=null;updateHud();if(!targetId)journal();else toast('Following your chapter trail.');};
function watchSky(){
 const p=sim.players[network.id],trace=sim.secrets?.traces[network.id];
 scopeView=centreScope(CONSTELLATIONS.find(c=>c.id===trace?.id)||CONSTELLATIONS[0],p.position,sim.time);
 openPanel('Safa’s telescope','telescope',telescopeMarkup(sim,network.id,scopeView));
 if(skyAvailable(sim,p))network.action('interact','tool:telescope');
}
function openCampsite(owner){
 if(camera.reel)return;
 if(camera.kindling?.ready(owner)){
  camera.reel=camera.kindling.open(sim.epoch,network.id,owner,
   action=>network.action('interact',action),
   ()=>{camera.reel=null;updateBlock();$('world').focus({preventScroll:true})},
   skyAvailable(sim,sim.players[network.id])?watchSky:null);
  updateBlock();
 }else openPanel('At the campsite','campsite',campsiteMarkup(sim,network.id,owner));
}
let departureTarget='departure-yard',departureMessage='',departureHoldSent=null,departurePanelUpdates;
function departurePresentationKey(){return departurePanelKey(sim,network?.id);}
function showDeparture(target=departureTarget,message=departureMessage){
 if(renderer?.error)renderer.retry();const keep=panelMode==='departure'&&$('panel').open&&departureTarget===target;
 departureTarget=target;departureMessage=message;
 const title=target==='journal'?'The flight journal':departureActive(sim,network.id)?(sim.departure.flight.players[network.id]?.mode==='excursion'?(sim.departure.flight.players[network.id]?.world==='aster'?'Aster · another shore':'The Trailjet trial'):'Wayfarer'):world.pois.find(p=>p.id===target)?.name||'Wayfarer';
 const html=departurePanel(sim,network.id,target,message),key=departurePresentationKey();
 departurePanelUpdates??=createDeparturePanelUpdates($('panel-content'),()=>panelMode==='departure'&&$('panel').open);
 if(keep)departurePanelUpdates.update(html,()=>{$('panel-title').textContent=title;$('panel-content').dataset.departureKey=key;});
 else{departurePanelUpdates.reset();openPanel(title,'departure',html);$('panel-content').dataset.departureKey=key;}
}
const workshop=workControls($('hud'),{
 clear(){input.clear();jumpToSend=false},
 cue:key=>sound.cue(key),
 seat:()=>network.action('interact','departure:rib'),
 desk(done){if(!network.stale&&!$('panel').open&&!$('confirm-dialog').open)showDeparture('departure-yard',done===true&&sim.departure.workshop.rolled?'The wheels settle between the brass rails. Wayfarer is ready to board.':'')}
});
function nearby(){
 if(!rig&&!awaitingRig&&sim.quests.shell>=3)prepareRig();
 const a=instrumentContext(haulContext(sim,network.id,contextAction(sim,network.id)));
 if(a?.id==='tideglass-npc'&&sim.coastal?.account&&!sim.coastal.iona)
  return {...a,label:'Join Iona at the sounding post',description:'Try the harbour rhythm with your Resonance Cell.'};
 if(a?.id==='reef-ravine-observation'){
  const school=renderer?.schoolStatus();
  if(school==='failed')return {...a,school,label:'Reload sea life',description:'The reef wildlife could not load. Try again.'};
  if(school!=='ready')return null;
  const p=sim.players[network.id],recorded=sim.observed.includes(a.id);
  const label=a.distance>3.4?'Watch the glassfins':recorded?'Glassfin shelter':'Record the glassfins';
  const description=a.distance>3.4?'Swim closer to the shoal.':!p.lanternOn?'Their scales catch the lantern light.':
   Math.hypot(...p.velocity)>.42?'Let yourself drift. They’ll come closer.':'Watch the front row as the current turns.';
  return {...a,label,description};
 }
 if(a?.id==='salt-channel'){
  const p=sim.players[network.id],c=sim.coastal;
  const [label,description]=!c.float?['The tide flap is shut','Free the float in the second cove.']
   :!p.diving||Math.hypot(...p.position)>WORLD_RADIUS-.6?['Dive beneath the surface','Use the diving charm to reach the sheltered current.']
   :!p.lanternOn?['Light your tide lantern','Watch where the ribbon leads.']
   :a.distance>3.4?['Follow the ribbon','Swim closer to the three landing stones.']
   :c.passage?['Read the landing marks again','The current runs beneath the old road.']
   :['Read the landing marks','Compare the stones with the rubbing.'];
  return {...a,label,description};
 }
 return rig?rig.shoreline(sim,network.id,a):a;
}
function doInteraction(secondary=false){if(camera.reel||!launched||camera.map||network.stale||$('panel').open||$('confirm-dialog').open)return;
 if(workshop.act())return;
 if(departureActive(sim,network.id)){
  const d=sim.departure,k=shoreAction(d,d.flight.players[network.id]);
  if(!secondary&&mantleTrial(d,d.flight.players[network.id]))network.action('interact','departure:flight:intake');
  else if(k&&!secondary)network.action('interact','departure:'+k);else showDeparture();
  return;
 }
 context=nearby();if(!context){toast('Move closer to a keeper, work site, or landmark.');return;}if(context.kind==='departure'){showDeparture(context.id,'');return;}const target=secondary?context.secondary?.id:context.id;if(!target)return;
 if(target==='tideglass-npc'&&sim.coastal?.account&&!sim.coastal.iona){
  if(context.distance>3.4)return toast('Move closer to Iona’s bench.');
  openPanel('The sounding post','sounding','<p>Fit the Resonance Cell at the pier. If the workbench fails to load, return to Iona.</p><button hidden data-coastal="tideglass-npc">Return to Iona</button>');
  return;
 }
 if(target==='reef-ravine-observation'){
  if(context.school==='failed'){renderer.retrySchool();return;}
  if(context.distance>3.4)return toast(context.description);
  network.action('interact','reef-ravine-observation:observe');return;
 }
 if(target==='salt-channel'){
  if(context.distance>3.4)return toast(context.description);
  network.action('interact','salt-channel:follow');return;
 }
 if(target==='fernwood-npc'&&!hasPack(sim)){
  const guide=world.pois.find(p=>p.id===target);
  input.clear();chat?.close();
  camera.reel=meetKeeper({guide,sim,message:STORY.fernwood[0],cue:(k,make)=>sound.cue(k,make),
   takePack:()=>network.action('interact','fernwood-npc:pack'),
   leave(){camera.reel=null;updateBlock();updateHud();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 const cargo=target.startsWith('shell-resource')&&sim.quests.shell===1;
 const stage=cargo?camera.salt:camera.terraces;
 if((cargo||target.startsWith('clover-resource')&&sim.quests.clover===1)&&!sim.workProgress[target].complete&&stage!==false){
  if(!stage)return toast(cargo?'The cargo is loading. Try again in a moment.':'The terrace is loading. Try again in a moment.');
  input.clear();
  camera.reel=stage.open(target,{epoch:sim.epoch,knock:sound.knock,send:step=>network.action('interact',target+':'+step),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}},sim.workProgress[target].phase);
  updateBlock();return;
 }
 if(target==='northlight-landmark'&&sim.quests.northlight===2&&sim.inventory['Star ice']>=3&&camera.fleche!==false){
  if(!camera.fleche)return toast('Preparing the orrery…');
  input.clear();
  camera.reel=camera.fleche.open({epoch:sim.epoch,knock:sound.knock,awake:()=>sim.quests.northlight>=3,quiet:()=>camera.reducedMotion,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='ember-landmark'&&sim.quests.ember===2&&sim.inventory['Warm crystals']>=3&&camera.barometer!==false){
  if(!camera.barometer)return toast('Preparing the weather dial…');
  input.clear();
  camera.reel=camera.barometer.open({epoch:sim.epoch,knock:sound.knock,awake:()=>sim.quests.ember>=3,quiet:()=>camera.reducedMotion,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='sunstone-landmark'&&sim.quests.sunstone===2&&sim.inventory['Prism shards']>=3&&camera.sunkey!==false){
  if(!camera.sunkey)return toast('Preparing the prism ring…');
  input.clear();
  camera.reel=camera.sunkey.open({epoch:sim.epoch,knock:sound.knock,awake:()=>sim.quests.sunstone>=3,quiet:()=>camera.reducedMotion,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='tideglass-landmark'&&sim.quests.tideglass===2&&sim.inventory['Sea glass']>=3&&camera.opal!==false){
  if(!camera.opal)return toast('Preparing the beacon…');
  input.clear();
  camera.reel=camera.opal.open({epoch:sim.epoch,knock:sound.knock,awake:()=>sim.quests.tideglass>=3,quiet:()=>camera.reducedMotion,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='shell-landmark'&&sim.quests.shell===2&&sim.inventory['Pearl shells']>=3&&camera.wick!==false){
  if(!camera.wick)return toast('Preparing the lighthouse hoist…');
  input.clear();
  camera.reel=camera.wick.open({epoch:sim.epoch,knock:sound.knock,awake:()=>sim.quests.shell>=3,quiet:()=>camera.reducedMotion,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='clover-landmark'&&sim.quests.clover===2&&sim.inventory.Sungrain>=3&&camera.hopper!==false){
  if(!camera.hopper)return toast('The mill is loading. Try again in a moment.');
  input.clear();
  camera.reel=camera.hopper.open({epoch:sim.epoch,awake:()=>sim.quests.clover>=3,knock:sound.knock,
   send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='fernwood-landmark'&&sim.quests.fernwood===2&&sim.inventory['Dew seeds']>=3&&camera.basin){
  input.clear();
  camera.reel=camera.basin.open({epoch:sim.epoch,cue:k=>sound.cue(k),send:()=>network.action('interact',target),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
  updateBlock();return;
 }
 if(target==='shell-board-workbench'&&sim.quests.shell===4&&sim.chapterOne.sailStage<2){
  if(!rig){prepareRig();return toast('Preparing the sailboard…')}
  input.clear();chat?.close();
  camera.reel=rig.stepMast({epoch:sim.epoch,quiet:camera.reducedMotion,stage:()=>sim.chapterOne.sailStage,knock:sound.knock,
   send:step=>network.action('interact',target+':'+step),
   leave(){
    const advice=camera.reel?.advice;
    camera.reel=null;updateBlock();$('world').focus({preventScroll:true});
    if(sim.chapterOne.sailStage===2){
     if(!keeperTarget||keeperTarget===target)keeperTarget=sim.chapterOne.markers&1?'shell-channel-2':'shell-channel-1';
     toast(advice||'Follow the pier into the water. Use the hand control to launch.');
    }
   }});
  updateBlock();return;
 }
 if(context.instrument||context.kind==='resource'&&target.startsWith('tideglass-resource')&&sim.quests.tideglass===1&&!sim.workProgress[target].complete){
  const epoch=sim.epoch,site=world.pois.find(p=>p.id===target),work=sim.workProgress[target];
  const open=context.instrument?openSight:openWinch;
  camera.reel=open({
   id:target,name:site.name,site,phase:work.phase,setting:work.setting,gathered:()=>sim.quests.tideglass>=2,
   knock:sound.knock,cue:name=>sound.cue(name),send:step=>network.action('interact',target+':'+step),
   leave:()=>{camera.reel=null;updateBlock();}
  });
  camera.reel.epoch=epoch;
  updateBlock();return;
 }
 network.action('interact',target);if(context.kind==='shrine'&&sim.unlocked.includes(context.id))openWorld();}
$('interact-desktop').onclick=e=>{
 // Native keyboard and assistive clicks. Pointers commit on release below.
 if(!e.detail&&!e.pointerType)doInteraction();
};
const actionPrompt=$('interact-desktop');
let promptPointer=null;
actionPrompt.onpointerdown=e=>{
 if(e.button!==0||promptPointer)return;
 e.preventDefault();
 promptPointer={id:e.pointerId,site:departureActive(sim,network.id)?'cockpit':context?.id,x:e.clientX,y:e.clientY};
 try{actionPrompt.setPointerCapture(e.pointerId)}catch{}
};
const cancelPrompt=e=>{
 if(!e||e.pointerId===promptPointer?.id)promptPointer=null;
};
actionPrompt.onpointercancel=actionPrompt.onlostpointercapture=cancelPrompt;
window.addEventListener('blur',()=>cancelPrompt());
actionPrompt.onpointerup=e=>{
 const press=promptPointer;
 if(!press||press.id!==e.pointerId)return;
 promptPointer=null;
 const hit=document.elementFromPoint(e.clientX,e.clientY);
 if(!hit||!actionPrompt.contains(hit)||Math.hypot(e.clientX-press.x,e.clientY-press.y)>16)return;
 const site=departureActive(sim,network.id)?'cockpit':nearby()?.id;
 if(site&&site===press.site)doInteraction();
};
$('panel-content').addEventListener('click',async e=>{
 const button=e.target.closest('button');if(!button)return;
 rememberInstrumentTap($('panel'),button);
 if(button.dataset.do==='hold-lift'){
  const d=sim.departure;
  if(d.crew[network.id]?.working==='float')network.action('interact','departure:set:return='+d.bench.intake);
  return;
 }
 if(button.dataset.departure){
   if(button.closest('.copper-desk')&&button.getAttribute('aria-pressed')==='true')return;
   if(button.closest('[data-lift-feedback]')){
    const d=sim.departure,[op,key,n]=button.dataset.departure.split(/[:=]/);
    if((op==='pad'&&key===d.pad)||(op==='set'&&d.bench[key]===Number(n))||
       (op==='work'&&Object.values(d.crew).some(c=>c.working==='lift')))return;
   }
   if(button.dataset.departure==='journal'){showDeparture('journal','');return;}network.action('interact','departure:'+button.dataset.departure);return;}
 if(panelMode==='backpack'&&packFlow.busy)return;
 if(button.hasAttribute('data-unfold'))return unfold(button);
 if(button.dataset.packPocket){
  packPocket=button.dataset.packPocket;packGridScroll=0;packFeedback='';
  refreshBackpack();$('panel-content').scrollTop=0;return;
 }
 if(button.dataset.packItem){choosePackItem(button.dataset.packItem);return;}if(button.hasAttribute('data-pack-back')){selectPackItem(null);return;}
 if(button.dataset.memory&&earnedCard(sim,button.dataset.memory)){showChapterMilestone(button.dataset.memory,true);return;}
 if(button.dataset.milestone==='rowans-trail'&&sim.observatory?.reported){showChapterMilestone('rowans-trail');return;}
 if(button.dataset.observatory){network.action('interact',button.dataset.observatory);return;}if(button.hasAttribute('data-observatory-notes')){openPanel('Sky records','observatory-notes',observatoryEvidence(sim));return;}if(button.dataset.obsFrame){observationView.frame=button.dataset.obsFrame;showObservatory(observatoryTarget);return;}if(button.dataset.obsPlate){observationView.plate=+button.dataset.obsPlate;showObservatory(observatoryTarget);return;}if(button.hasAttribute('data-obs-contrast')){observationView.contrast=!observationView.contrast;showObservatory(observatoryTarget);return;}if(button.dataset.obsLens){const live=button.dataset.obsLens==='live',time=live?sim.time:ARCHIVE_TIMES[observationView.plate],observer=live?sim.players[network.id].position:plateObserver(world),view=plateView(observer,time,live);renderer.renderCelestialLens($('observation-lens'),view,observer,time);$('observation-lens-status').textContent=(live?'Live sky · expedition time '+Math.floor(time)+' s':'Archived plate · '+(observationView.plate?'19':'18')+' Rainmoot')+(view.visible?' · Ocean world within view.':' · The planet blocks this direction. Use the archived view to continue the comparison.');return;}
 if(button.dataset.heights){network.action('interact',button.dataset.heights);return;}if(button.hasAttribute('data-heights-notes')){openPanel('Survey and response notes','heights-notes',heightsEvidence(sim));return;}if(button.dataset.surveyReference){surveyView.reference=button.dataset.surveyReference;showHeights('ridge-survey');return;}if(button.dataset.surveyTurn){surveyView.angle=(surveyView.angle+Number(button.dataset.surveyTurn)+360)%360;showHeights('ridge-survey');return;}if(button.hasAttribute('data-survey-assist')){surveyView.angle=surveyBearings(world)[surveyView.reference];showHeights('ridge-survey');return;}
 if(button.dataset.coastal){network.action('interact',button.dataset.coastal);return;}if(button.dataset.coastNotes){openPanel('Coast and reef notes','coastal-evidence',coastalEvidence(sim));return;}if(button.dataset.coastListen){if(!closeBook)sound.cue(button.dataset.coastListen);return;}if(button.dataset.silt){const reduced=button.dataset.silt==='reduce';try{localStorage.setItem('little-world.silt',reduced?'reduced':'normal');}catch{}showCoastal(coastalTarget, reduced?'Silt visibility reduced on this device.':'Normal silt visibility restored.');return;}
 if(button.dataset.investigation){network.action('interact',button.dataset.investigation);return;}if(button.dataset.evidence&&sim.investigation?.sketch){openPanel('The route notes','evidence',routeEvidenceMarkup(sim));return;}if(button.hasAttribute('data-evidence-back')){journal();return;}
 if(button.hasAttribute('data-records-journal')){returnToFieldJournal();return;}if(button.hasAttribute('data-records')){openFieldRecords(button.dataset.records);return;}if(button.dataset.record){openFieldRecord(button.dataset.record,button.dataset.step);return;}if(button.hasAttribute('data-pack-return')){dismissPanel();return;}if(button.dataset.scopeMode){if(button.dataset.scopeMode==='patterns')renderer?.releaseCelestialLens();scopeView=button.dataset.scopeMode==='bodies'?bodyScope('pale-moon'):centreScope(CONSTELLATIONS[0],sim.players[network.id].position,sim.time);refreshScope();return;}if(button.dataset.scopeBody){scopeView=bodyScope(button.dataset.scopeBody);refreshScope();return;}if(button.hasAttribute('data-scope-centre')){scopeView=scopeView.mode==='bodies'?bodyScope(scopeView.bodyId):centreScope(CONSTELLATIONS.find(c=>c.id===scopeView.id),sim.players[network.id].position,sim.time);refreshScope();return;}if(button.hasAttribute('data-locate-planet')){scopeView=bodyScope('aster');refreshScope();return;}if(button.hasAttribute('data-planet')){scopeView=bodyScope('aster');refreshScope();return;}
 if(button.dataset.star){network.action('interact','sky:'+button.dataset.star);return;}
 if(button.dataset.skyPattern){const c=CONSTELLATIONS.find(c=>c.id===button.dataset.skyPattern);scopeView=centreScope(c,sim.players[network.id].position,sim.time);refreshScope();return;}
 if(button.dataset.skyPan){const offset={left:[-14,0],right:[14,0],up:[0,14],down:[0,-14]}[button.dataset.skyPan];scopeView=panScope(scopeView,...offset);scopeView.tracking=false;refreshScope();return;}
 if(button.dataset.skyZoom){scopeView.zoom=Math.max(.5,Math.min(scopeView.mode==='bodies'?100:3,scopeView.zoom*(button.dataset.skyZoom==='in'?1.25:.8)));refreshScope();return;}
 if(button.hasAttribute('data-watch'))return watchSky();
 if(button.dataset.tool){const tool=button.dataset.tool;if(panelMode==='backpack'){void packFlow.start(tool,'tool',!['journal','atlas','cell'].includes(tool),{keepOpen:button.hasAttribute('data-pack-quick')});return;}if(tool==='journal'){
  const sky=panelMode==='telescope';
  journal();
  const leaf=sky&&$('panel-content').querySelector('.watch-leaf');
  if(leaf){
   const section=leaf.closest('details');section.open=true;
   section.querySelector('summary').focus({preventScroll:true});
   leaf.scrollIntoView({block:'center'});
  }
  return;
 }if(tool==='atlas'){atlas();return;}if(tool==='cell'){targetId='ember-secret';keeperTarget=targetId;closePanel();toast('Following the Deep Resonator.');return;}network.action('interact','tool:'+tool);return;}
 if(button.dataset.rest){network.action('interact','camp:'+button.dataset.rest+':'+(button.dataset.campOwner||network.id));closePanel();return;}
 if(button.hasAttribute('data-camp-leave')){closePanel();return;}
 if(button.dataset.campPack){network.action('interact','camp:pack:'+button.dataset.campPack);return;}
 if(button.dataset.secret){targetId=button.dataset.secret;keeperTarget=targetId===trailGuide(sim,network.id,activeRegion).targetId?null:targetId;activeRegion=world.pois.find(p=>p.id===targetId)?.region||activeRegion;closePanel();setWorldView(false);toast('Waypoint set.');return;}
 if(button.dataset.equip){void packFlow.start(button.dataset.equip,'equip',true,{keepOpen:button.hasAttribute('data-pack-quick')});return;}
 if(button.dataset.keeper){keeperTarget=button.dataset.keeper;targetId=keeperTarget;activeRegion=world.pois.find(p=>p.id===targetId)?.region||activeRegion;closePanel();setWorldView(false);toast('Following the skykeeper.');return;}if(button.dataset.track){track(button.dataset.track);return;}
 if(button.dataset.travel){input.clear();network.action('travel',button.dataset.travel);closePanel();setWorldView(false);return;}




 const action=button.dataset.do;
 if(action==='story-next'){nextStoryLine();return;}
 if(action==='watch-farewell'&&sim.departure?.flags.includes('course')){tellStory('At the launch cradle',FAREWELL,()=>showDeparture('journal'));return;}
 if(action==='performance-check'){performanceCheck();return;}
 if(action==='diagnostics-start'){beginDiagnostics();return;}
 if(action==='diagnostics-stop'){diagnostics.stop();return;}
 if(action==='diagnostics-play'){closePanel();return;}
 if(action==='diagnostics-clear'){diagnostics.clear();performanceCheck();return;}
 if(action==='diagnostics-copy'){try{await navigator.clipboard.writeText($('diagnostics-report').value);$('diagnostics-status').textContent='Copied. Paste the report into our conversation.';}catch{$('diagnostics-report').focus();$('diagnostics-report').select();$('diagnostics-status').textContent='Select and copy the report above.';}return;}
 if(action==='diagnostics-download'){if(!diagnostics.report)return;const blob=new Blob([JSON.stringify(diagnostics.report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='little-world-performance-'+diagnostics.report.capture.startedAt.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(action==='display-check'){const report=viewportReport();openPanel('Display check','display-check',displayCheckMarkup());$('display-report').value=JSON.stringify(report,null,2);return;}
 if(action==='copy-display'){try{await navigator.clipboard.writeText($('display-report').value);$('display-feedback').textContent='Copied. Paste the report into our conversation.';}catch{$('display-report').focus();$('display-report').select();$('display-feedback').textContent='Select and copy the report above.';}return;}

 if(action==='rename-explorer'||action==='rename-expedition'){const result=await askExplorer({name:explorerProfile.name,title:expedition.name,expedition:action==='rename-expedition'});if(result){explorerProfile=rememberProfile(preferenceStorage,result.name);if(network.role==='owner'){expedition.explorer=result.name;if(action==='rename-expedition')expedition.name=result.title||expedition.name;}await network.social.rename(result.name).catch(()=>{});void saveState().catch(()=>{});settings();}return;}
 if(action==='menu'){menu(true);return;}if(action==='settings'){settings();return;}
 if(action==='journal'){journal();return;}if(action==='regions'){journal(true);return;}
 if(action==='backpack')backpack();if(action==='notes'){closePanel();toggleFieldNotes();}
 if(action==='resume')closePanel();if(action==='help')help();
 if(action==='home'){network.action('home','camp');closePanel();}
 if(action==='offline'){
  button.disabled=true;
  const note=$('menu-feedback');
  const update=text=>{note.textContent=text;button.querySelector('span').textContent=text;};
  try{await downloadWorld(update);}
  catch{update('Download interrupted · retry');button.disabled=false;}
  return;
 }
 if(['keep','leave','reset','previous'].includes(action)){
  const note=$('menu-feedback');
  button.disabled=true;
  try{
   if(action==='reset'&&!await confirmChoice('Start another expedition?','The current expedition becomes your backup. This replaces any earlier backup.','Start again'))return;
   if(action==='previous'&&!await confirmChoice('Switch expeditions?','Your current expedition becomes the backup.','Switch'))return;
   await saveState();
   if(action==='keep'){note.textContent='Saved on this device.';return;}
   if(action==='reset')writeJourney(null,false,true);
   if(action==='previous')writeJourney(savedPayload(),true);
   launched=false;
   location.reload();
  }catch(error){note.textContent=error.message;}
  finally{button.disabled=false;}
  return;
 }














});
$('panel-content').addEventListener('input',e=>{paintSettings();if(e.target.dataset.volume)sound.setLevel(e.target.dataset.volume,Number(e.target.value));if(e.target.id==='camera-distance')camera.distance=Number(e.target.value);});
$('panel-content').addEventListener('change',e=>{if(e.target.id==='graphics-quality'){renderer.setQuality(e.target.value);$('graphics-quality-note').textContent=renderer.getQuality().mode==='auto'?`Automatic · ${renderer.getQuality().label}. Adjusts detail to keep play smooth.`:'Applies to this device only.';}if(e.target.id==='sound-toggle'){sound.mute(!e.target.checked);if(e.target.checked){void sound.unlock().then(()=>sound.load());}}if(e.target.id==='motion-toggle')camera.reducedMotion=e.target.checked;});
function showObservatory(id,message){if(message!==undefined)observatoryMessage=message;else if(id!==observatoryTarget)observatoryMessage='';observatoryTarget=id;openPanel(world.pois.find(p=>p.id===id)?.name||'Beyond the weather','observatory',observatoryPanel(sim,id,observatoryMessage,{...observationView,playerId:network.id}));paintObservationChart($('observation-chart'),sim,observationView);}
let heightsTarget=null,heightsMessage='',surveyView={angle:170,reference:'ridge'};
function showHeights(id,message){if(message!==undefined)heightsMessage=message;else if(id!==heightsTarget)heightsMessage='';if(id==='ridge-survey'&&sim.heights?.sight){
  const h=sim.heights,key=surveyView.reference;
  if((id!==heightsTarget||message!==undefined)&&h[key]&&!h.bearing)surveyView.reference=key==='ridge'?'notch':'ridge';
 }
 heightsTarget=id;openPanel(world.pois.find(p=>p.id===id)?.name||'Above the paths','heights',heightsPanel(sim,id,heightsMessage,surveyView));}
let coastalTarget=null,coastalMessage='';
function showCoastal(id,message){if(message!==undefined)coastalMessage=message;else if(id!==coastalTarget)coastalMessage='';coastalTarget=id;openPanel(world.pois.find(p=>p.id===id)?.name||'Along the coast','coastal',coastalPanel(sim,id,coastalMessage));}
let investigationTarget=null,investigationMessage='';
function showInvestigation(id,message){if(message!==undefined)investigationMessage=message;else if(id!==investigationTarget)investigationMessage='';investigationTarget=id;const poi=world.pois.find(p=>p.id===id);openPanel(poi?.name||'Mira’s sketch','investigation',investigationPanel(sim,id,investigationMessage));}
// Story beats are local presentation. Never advance a world or write flags from a dialogue.
let exchange=null;
function tellStory(title,lines,after=null){
 exchange={title,lines,after,epoch:sim.epoch,i:0};
 nextStoryLine();
}
function nextStoryLine(){
 const x=exchange;
 if(!x||x.epoch!==sim.epoch)return;
 if(x.i>=x.lines.length){
  exchange=null;closePanel();x.after?.();return;
 }
 const [speaker,line]=x.lines[x.i++];
 openPanel(x.title,'story',`<p class="eyebrow">${esc(speaker)} <small>${x.i} / ${x.lines.length}</small></p>
  <div class="resident-speech" aria-live="polite"><p>${esc(line)}</p></div>${x.lines===FAREWELL&&speaker==='Nori'?'<p>In ink across Nori’s tide card — “Mark the way back as carefully as the way out.”</p>':''}
  <button class="primary" data-do="story-next">${x.i<x.lines.length?'Continue':x.lines===FAREWELL?(x.after?'Back to flight notes':'Back to the yard'):x.after?'Close the chapter':'Back to exploring'}</button>`);
 $('panel-content').scrollTop=0;
 $('panel-content').querySelector('[data-do=story-next]')?.focus({preventScroll:true});
}
let lastTape=-1,lastRidge=-1;
function soundSignal(d,id){
 const c=d.crew[id],t=c?.callSeconds??-1,r=d.observations.signalAge??-1;
 if(t>=0&&t!==lastTape&&highPulses.some(x=>x>lastTape&&x<=t&&t-x<.2))sound.cue(t>=HELLO[0]?'reef-vane':'departure-reference');
 if(r>=0&&r!==lastRidge&&RIDGE.some(x=>x>lastRidge&&x<=r&&r-x<.2))sound.cue('reef-vane');
 lastTape=t;lastRidge=r;
}
function onResult(result){
 if(result?.kind==='handoff'){
  if(!result.ok){camera.reel?.close();toast(result.message);return;}
  if(result.changed){saveClock=0;void saveState().catch(error=>toast(error.message));}
  return;
 }

 // A newly confirmed record should survive a reload before the next simulation tick.
 if(result?.ok&&(result.milestone||result.changed&&(result.evidence||result.kind==='coastal'&&(result.entityId?.endsWith('-npc')||result.entityId==='salt-channel'||result.entityId==='reef-ravine-observation')))){
  saveClock=0;
  void saveState().catch(error=>toast(error.message));
 }
 if(result?.kind==='departure'){if(result.silent||panelMode==='story'&&result.ok)return;if(result.milestone==='rowans-trail'){
 // Older hosts echo the previous milestone when the player starts Chapter Three.
 if(sim.departure?.begun){journal();$('panel-content').scrollTop=0;}
 else{closePanel();toast(result.message);}
 return;
}if(result.milestone){showChapterMilestone(result.milestone);return;}if(result.resume){const haul=departureTarget==='departure-tidal'&&haulContext(sim,network.id,null);closePanel();if(haul||departureTarget!=='departure-yard')toast(haul?.description||result.message);return;}if(result.cue)sound.cue(result.cue);if(camera.workbench==='form'&&result.ok&&!panelMode)return;if(panelMode==='departure')showDeparture(departureTarget,result.message);else if(result.message)toast(result.message);return;}if(result?.kind==='landscape'){if(result.ok){refreshFieldRecords();discoveries.observe();if(result.entityId==='mountain-echo-observation')sound.cue('mountain-echo-call');else if(result.changed)sound.cue('coast-record');}if(result.message)toast(result.message);return;}if(result?.kind==='observatory'){if(result.ok){if(result.changed){discoveries.observe();refreshBackpack();if(!result.milestone)sound.cue(result.cue||'observatory-fit');}if(result.milestone){celebrateObservatory();return;}showObservatory(result.entityId,result.message);}else if(panelMode==='observatory')showObservatory(observatoryTarget,result.message);else if(result.message)toast(result.message);return;}if(result?.kind==='heights'){if(result.ok){if(result.changed){refreshFieldRecords();discoveries.observe();refreshBackpack();sound.cue(result.cue||'heights-mechanism');}showHeights(result.entityId,result.message);}else if(panelMode==='heights')showHeights(heightsTarget,result.message);else if(result.message)toast(result.message);return;}if(result?.kind==='coastal'){if(result.ok){if(result.changed){refreshFieldRecords();discoveries.observe();if(result.cue!=='reef-response'||!field||coastalTarget!=='reef-well')sound.cue(result.cue||'coast-mechanism');refreshBackpack();}
 if(result.entityId==='reef-ravine-observation'){
  toast(result.changed?'Glassfin shelter added to your field records.':'The glassfins take turns facing the current.');
  return;
 }
 if(result.entityId==='salt-channel'){
  toast(sim.coastal.ledger?'The three stones match the rubbing.':'The three stones match the rubbing. Continue to the far shelter.');
  return;
 }
 if((result.entityId==='shell-npc'||result.entityId==='tideglass-npc'||result.entityId==='clover-npc')&&meetKeeper&&!camera.map&&!camera.reel&&!$('panel').open&&!$('confirm-dialog').open){
  const guide=world.pois.find(p=>p.id===result.entityId);
  input.clear();chat?.close();
  camera.reel=meetKeeper({guide,sim,message:result.message,coast:true,revisit:!result.changed,cue:(k,make)=>sound.cue(k,make),
   notes(){openPanel('Coast and reef notes','coastal-evidence',coastalEvidence(sim))},
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true})}});
  updateBlock();return;
 }
 showCoastal(result.entityId,result.message);}else if(panelMode==='coastal')showCoastal(coastalTarget,result.message);else if(result.message)toast(result.message);return;}if(result?.ok&&result.changed)refreshFieldRecords();restUI.result(result);if(result?.ok&&result.kind==='campsite')openCampsite(result.entityId);if(result?.ok&&result.kind==='tool'&&result.entityId==='camp'&&panelMode==='campsite')closePanel();if(launched&&network?.role==='owner'&&!network.serverManaged)discoveries.observe();const keepPackOpen=packFlow.keepOpen,packResult=packFlow.result(result);if(result?.kind==='equip'){if(result.ok){rememberLoadout(preferenceStorage,loadoutKey(),sim,result.entityId);if(network.role==='owner')void saveState().catch(()=>{});}refreshBackpack();}if(result?.ok&&['npc','upgrade'].includes(result.kind)){keeperTarget=null;const guide=world.pois.find(p=>p.id===result.entityId);if(guide)activeRegion=guide.region;}if(result?.kind==='investigation'&&result.ok){if(result.evidence==='route-sketch')targetId='fernwood-secret';
 const overlay=result.evidence==='route-rubbing';
 if(result.entityId==='mira-sketch'&&(overlay||result.changed)&&meetKeeper&&!camera.map&&!camera.reel&&!$('panel').open&&!$('confirm-dialog').open){
  const guide=world.pois.find(p=>p.id==='fernwood-npc');
  input.clear();chat?.close();
  camera.reel=meetKeeper({guide,sim,message:result.message,slip:true,overlay,cue:(k,make)=>sound.cue(k,make),
   leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true})}});
  updateBlock();return;
 }
showInvestigation(result.entityId,result.message||'');if(result.changed)sound.cue(result.cue||'whisper-paddle');return;}if(!result?.ok&&panelMode==='investigation'&&result?.message){showInvestigation(investigationTarget,result.message);return;}if(result?.ok&&result.kind==='upgrade')refreshBackpack();if(result?.message){if(result.kind==='activity'&&result.ok){
 if(result.cue)sound.cue(result.cue);
 if(result.entityId==='clover-flight-trail'&&camera.letters&&!camera.reel&&!camera.map&&!$('panel').open&&sim.quests.clover===4){
  input.clear();chat?.close();
  camera.reel=camera.letters.open(sim.epoch,()=>{camera.reel=null;updateBlock();$('world').focus({preventScroll:true})});
  updateBlock();return;
 }
 if(camera.reel?.bench&&result.entityId==='shell-board-workbench'){
  if(result.cue==='board-launch')camera.reel.advice=result.message;
  return;
 }
 if(result.changed&&result.entityId?.startsWith('shell-channel-')&&(!keeperTarget||keeperTarget.startsWith('shell-channel-'))){
  keeperTarget=result.cue==='restore'?(sim.quests.tideglass===0?'shell-npc':null):result.entityId.endsWith('1')?'shell-channel-2':'shell-channel-1';
 }
 toast(result.message);return;
 }
 const fitting=result.ok&&result.changed&&result.kind==='upgrade'&&result.entityId==='ember-npc:upgrade';
 if(result.ok&&(result.kind==='npc'||fitting)){
 if(result.completed&&(panelMode==='story'||camera.reel?.finale))return;
 if(!result.completed||completedSeen){
 const guide=world.pois.find(p=>p.id===(fitting?'ember-npc':result.entityId));if(guide?.kind==='npc'&&!camera.reel&&!$('panel').open&&!camera.map){
 input.clear();chat?.close();
 camera.reel=meetKeeper({guide,sim,fitting,message:result.message,heardMill:camera.hopper?.heard?.(sim.epoch),cue:(k,make)=>sound.cue(k,make),leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
 updateBlock();
}else openPanel(guide?.name||'Along the coast','conversation',`<div class="resident-speech"><p>${esc(result.message)}</p></div><button class="primary" data-do="resume">Keep exploring</button>`);
 }
}else if(!result.ok&&panelMode==='backpack'&&$('panel').open){if(!packResult)showPackFeedback(result.message);}else toast(result.message);}if(result?.ok&&result.kind==='tool'){if(result.entityId==='telescope'){if(panelMode==='telescope')refreshScope();else network.action('interact','tool:stow');}else if(result.entityId==='charm'&&!keepPackOpen)closePanel();else refreshBackpack();}if(result?.kind==='stars')refreshScope();if(!achievementAudio.result(result,sim)&&result?.ok&&result.changed)sound.cue(result.cue||plantingCue(result)||(result.kind==='secret'?'echo':'discover'));targetId=keeperTarget||trailGuide(sim,network?.id,activeRegion).targetId;if(result?.completed&&!completedSeen)celebrate(result);if(result?.ok&&result.changed&&result.kind==='secret'&&sim.secrets?.planet&&!sim.investigation)revealPlanet();}
const crossedShore=shoreCrossing();
function checkShore(){
 if(!launched||!crossedShore(sim))return;
 sound.cue('lamp-inland');
 if(sim.departure.observations.ridgeLit)tellStory('Aboard Wayfarer',[
  ['The chart clip','The Mantle and Trailjet hum on their cradles. Beside Nori’s return curve, a fresh charcoal line runs inland.'],
  ['Explorer’s journal',DEPARTURE_STORY[6].dialogue.text]
 ],()=>showChapterMilestone('another-shore'));
 else showChapterMilestone('another-shore');
}
function showChapterMilestone(id,replay=false){const base=CHAPTER_MILESTONES[id];
 const chapter=id==='another-shore'&&!sim.departure?.observations?.ridgeLit?
  {...base,message:'You reached Aster and returned to Wayfarer. The lamp seat above the tide is still there to explore.'}:base;
 openPanel(chapter.title,'milestone',chapterMilestoneMarkup(chapter,camera.reducedMotion,replay));if(replay){$('panel-content').querySelector('.chapter-milestone').dataset.memory=id;journalReturn=true;$('panel-close').setAttribute('aria-label','Back to journal');}$('milestone-continue')?.focus({preventScroll:true});}
function revealPlanet(){sound.cue('constellation');showChapterMilestone('rowans-trail');}
let dissolveUntil=0;
function celebrate(result){
 completedSeen=true;sound.cue('complete');
 if(launched&&meetKeeper&&network&&!network.stale&&!camera.map&&!camera.reel&&!$('panel').open&&!$('confirm-dialog').open&&
    result?.entityId==='northlight-npc'){
  const guide=world.pois.find(p=>p.id==='northlight-npc'),epoch=sim.epoch;
  input.clear();chat?.close();
  camera.reel=meetKeeper({guide,sim,finale:true,cue:(k,make)=>sound.cue(k,make),leave(accepted){
   camera.reel=null;updateBlock();
   if(accepted&&launched&&sim.epoch===epoch&&!$('panel').open&&!$('confirm-dialog').open){
    // Keep the last rendered page behind the fading card. The session still ticks.
    if(!camera.reducedMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)dissolveUntil=performance.now()+650;
    showChapterMilestone('seven-lights');
   }
  }});
  updateBlock();return;
 }
 tellStory('Northlight Orrery',[["Eira", "Your journal remembers where you’ve stood. Rowan’s atlas maps how those places talk to each other."], ["Eira", "Everyone down the mountain thinks Rowan just wandered off on a long survey. He didn’t. The night Rowan left these pages, he stood right where you’re standing, looked past the aurora, and didn’t come back down for breakfast."], ["Eira", "Go back to Mira when morning breaks. She’s been pretending she isn’t worried for a week. Now that all seven stones are awake, Fernwood isn’t far."]],()=>showChapterMilestone('seven-lights'));
}
function savedPayload(){
 const state=getSnapshot(sim);
 // Don't trap the explorer at a telescope or hold controls between sessions.
 state.players.solo.scoping=false;
 if(!validateSnapshot(state,world))throw Error('Could not verify this save. Your last good save is intact.');
 return {game:'little-world-play',version:1,expedition:{...expedition,explorer:explorerProfile.name},state};
}
async function saveState(){
 if(!launched)return;
 const status=$('save-status');
 try{
  writeJourney(savedPayload());
  lastSaveError='';status.textContent='Saved';status.dataset.alert='false';
 }catch(error){
  lastSaveError=error.message;status.textContent='Save interrupted';status.dataset.alert='true';throw error;
 }
}
function restore(){
 const saved=loadJourney();
 if(saved===null)return;
 if(saved?.game!=='little-world-play'||saved.version!==1||!saved.state?.players?.solo||!applySnapshot(sim,saved.state))
  throw Error('This expedition could not be restored. Your save is intact.');
 expedition=expeditionMetadata(saved);
 completedSeen=sim.completed;
}
async function launch(withSound){if(!sceneReady||joining||launched)return;joining=true;bootError=false;
 // The journal, instruments and HUD are not on the title screen. Start
 // fetching their styles alongside the instruments, once per document.
 for(const id of ['menu-styles','expedition-styles']){
  const styles=$(id);
  if(styles)styles.replaceWith(styles.content);
 }
if(withSound){sound.mute(false);void sound.unlock().then(()=>sound.load());}else sound.mute(true);$('play').disabled=$('silent-play').disabled=true;$('boot-status').textContent='Opening Aven…';
 try{
  const [sights,winch,keepers,cockpit,{createDiscoveryUI},pack,camp,...panels]=await Promise.all([import('../instruments/iris-play.mjs'),import('../instruments/reef-winch.mjs'),import('../story/cove-talk.mjs'),import('../story/chapter-three/flight/cockpit.mjs'),
   import('../interface/discovery-ui.mjs'),import('../backpack/backpack-view.mjs'),import('../backpack/campsite-ui.mjs'),
   import('../story/chapter-three/departure-view.mjs'),
   import('../story/chapter-two/observatory/observatory-view.mjs'),
   import('../story/chapter-two/heights/heights-view.mjs'),
   import('../story/chapter-two/coast/coastal-investigation-view.mjs'),
   import('../story/chapter-two/investigation-view.mjs'),
   import('../journal/field-records.mjs'),
   import('../journal/journal-view.mjs'),
   import('../interface/social-ui.mjs'),
   import('../story/secrets-view.mjs')]);
  ({backpackMarkup,inventoryItems,backpackStateKey,unfold}=pack);
  campsiteMarkup=camp.campsiteMarkup;
  restUI??=camp.createRestUI({getSim:()=>sim,getNetwork:()=>network,isReady:()=>launched&&!network?.stale,isObscured:()=>!!$('panel').open||!!$('confirm-dialog').open||!!chat?.open});
  discoveries=createDiscoveryUI({element:$('discovery-notice'),getSim:()=>sim,getId:()=>network?.id,isReady:()=>launched&&!network?.stale&&!!sim.players[network?.id],isPaused:()=>$('panel').open||$('confirm-dialog').open||camera.map||!!document.querySelector('.expedition-chat.is-open')});
  // Join with the views ready before a restored expedition can dispatch its first interaction.
  let defaultObservationView;
  ([
   {departurePanel,paintDepartureReadings},
   {observatoryPanel,observatoryEvidence,defaultObservationView,paintObservationChart},
   {heightsPanel,heightsEvidence},
   {coastalPanel,coastalEvidence,bindCoastalBook},
   {investigationPanel,routeEvidenceMarkup},
   {fieldRecordsMarkup,fieldRecordDetail},
   {journalMarkup},
   {askExplorer},
   {telescopeMarkup,starAtlasMarkup}
  ]=panels);
  observationView=defaultObservationView();
  ({openSight,instrumentContext}=sights);
  ({paintTelemetry,flightLocation,showFlightControls,actionMark,actionTitle,actionText,updateDesktopControls,updateFlightInstrument,wingSwitch,travelMarks}=cockpit);
  openWinch=winch.openWinch;meetKeeper=keepers.meetKeeper;
  restore();
  flightScenes(sim.departure.flags,true);
  explorerProfile=expedition.explorer?{name:expedition.explorer}:readProfile(preferenceStorage);
  if(!explorerProfile){
   const chosen=await askExplorer({joining:'solo'});
   if(!sceneReady)return;
   if(!chosen){$('boot-status').textContent='';$('play').disabled=$('silent-play').disabled=false;return;}
   explorerProfile=rememberProfile(preferenceStorage,chosen.name);
  }
  expedition.explorer=explorerProfile.name;
  network=createSolo(()=>sim,explorerProfile.name,onResult);
  targetId=trailGuide(sim,network.id,activeRegion).targetId;
  departureHoldSent=null;



  crossedShore(sim,true);launched=true;void saveState().catch(e=>toast(e.message));$('launch').hidden=true;$('hud').hidden=false;discoveries.observe();input.clear();updateBlock();$('world').focus();updateHud();if(network.role==='owner'&&!sim.completed&&!sim.quests.fernwood)toast('Mira is waiting near camp. Follow the marker when you’re ready, or take a look around.');
 }catch(error){chat?.dispose();chat=null;await network?.stop();if(!sceneReady)return;$('boot-status').textContent=error.message||'Could not start. Try again.';$('play').disabled=$('silent-play').disabled=false;}finally{joining=false;}
}
$('play').onclick=()=>launch(launchSound);$('silent-play').onclick=()=>{launchSound=!launchSound;$('silent-play').setAttribute('aria-pressed',String(!launchSound));$('silent-play').setAttribute('aria-label',launchSound?'Mute sound':'Enable sound');$('silent-play').title=launchSound?'Mute sound':'Enable sound';};$('retry').onclick=()=>location.reload();



$('controls-help').onclick=help;
const desktopControlsObserver=new ResizeObserver(()=>document.documentElement.style.setProperty('--desktop-controls-height',$('desktop-controls').offsetHeight+'px'));desktopControlsObserver.observe($('desktop-controls'));
const miniMap=createMiniMap($('mini-map'));$('mini-map-button').onclick=()=>departureActive(sim,network?.id)?showDeparture():openWorld();
function setHudText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
function setHudAttribute(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value);}
// Announce crossings only once inside a region. Suppress boundary flutter
// and avoid covering instruments, maps or dialogue.
const arrival=document.createElement('div');
arrival.className='region-arrival';
arrival.setAttribute('aria-hidden','true');
$('hud').append(arrival);
let lastArrival='',arrivalAt=-Infinity;
function announceRegion(b,p){
 const now=performance.now();
 if(camera.map||camera.reducedMotion||$('panel').open||departureActive(sim,network.id)||p.mode==='dive'){
  if(!arrival.hidden)arrival.hidden=true;
  return;
 }
 if(b.id===lastArrival||now-arrivalAt<12000||dot(p.normal,b.normal)<.93)return;
 lastArrival=b.id;arrivalAt=now;
 arrival.textContent=b.name;arrival.hidden=false;
 arrival.animate?.([{opacity:0,transform:'translateY(6px)'},{opacity:1,offset:.19,transform:'none'},{opacity:1,offset:.72},{opacity:0}],{duration:3400});
}
let burnTask,burnMeter,pulse;
function burnAction(action){
 if(!launched||network.stale||$('panel').open||!departureActive(sim,network.id))return;
 input.clear();jumpToSend=false;pulse?.stop();
 if(action==='pulse'){
  const f=sim.departure.flight.players[network.id];
  if(!input.blocked&&f.mode==='armed')pulse.start(f.heading,network.serverManaged||network.role==='guest'?v=>network.input(v):null);
  return;
 }
 network.action('interact','departure:'+action);
}
// Solo has no incoming snapshots. Observe both simulation and input changes,
// seeding the story from the save so a reload never repeats a scene.
let heardTape=false,saidFarewell=false;
function flightScenes(flags,restoring=false){
 const upper=flags.includes('upper'),course=flags.includes('course');
 if(!restoring){
  if(upper&&!heardTape)tellStory('Dawnwell · The upper-air tape',DAWNWELL);
  if(course&&!saidFarewell)tellStory('At the launch cradle',FAREWELL);
 }
 heardTape=upper;
 saidFarewell=course;
}
let glass,loadingGlass=0,glassRetry=0;
function pilotWindow(craft){
 const c=sim.departure.crew[network.id];
 if(c?.flightTest!==4||!c.active||craft.world!=='little-world'||c.stationRecords?.length===2)return;
 if(!glass&&performance.now()>loadingGlass){
  loadingGlass=Infinity;
  let timeout;
  const ready=import('../story/chapter-three/flight/limb.mjs').then(async m=>({open:m.openOptics,images:await m.prepareWindow()}));
  const limit=new Promise((_,reject)=>{timeout=setTimeout(reject,15000);});
  Promise.race([ready,limit]).then(result=>{glass=result;}).catch(()=>{
   loadingGlass=performance.now()+8000;
  }).finally(()=>clearTimeout(timeout));
 }
 if(!c.windowStep||camera.reel||camera.map||network.stale||$('panel').open||$('confirm-dialog').open||document.hidden)return;
 const id=network.id,trip=craft.trip;
 const send=(step,value)=>network.action('interact','departure:optics:'+trip+','+step+','+value);
 if(!glass){
  if(Number.isFinite(loadingGlass)&&performance.now()>glassRetry){glassRetry=performance.now()+2000;send(c.windowStep,'back');toast('The telescope could not load. Brake and coast to retry.');}
  return;
 }
 camera.reel=glass.open({epoch:sim.epoch,images:glass.images,send,cue:k=>sound.cue(k),
  read:()=>network.id===id&&sim.departure.flight.players[id]?.trip===trip&&sim.departure.crew[id]?.windowStep,
  leave(){camera.reel=null;updateBlock();$('world').focus({preventScroll:true});}});
 updateBlock();
}
function updateHud(){
 flightScenes(sim.departure.flags);
 if(network?.role==='owner'&&!network.serverManaged)checkShore();
 if(panelMode==='departure'){if($('panel-content').dataset.departureKey!==departurePresentationKey())showDeparture();paintDepartureReadings($('panel-content'),sim,network.id);}const p=sim.players[network.id];if(!p)return;
 const craft=departureActive(sim,network.id)&&sim.departure.flight.players[network.id];
 const trimButton=$('run-touch'),trimMode=craft?'':p.mode==='sail'?'Trim':p.mode==='glide'?'Flare':'';
 const hidePace=!craft&&!trimMode;
 setHudAttribute($('joystick'),'aria-label',craft?'Steer':trimMode==='Trim'?'Carve and trim':trimMode?'Up for lift, down to dive, sideways to bank':'Move · push to the rim to go faster');
 if(trimButton.hidden!==hidePace)trimButton.hidden=hidePace;
 if((trimButton.dataset.travel||'')!==trimMode){
  trimButton.dataset.travel=trimMode;
  trimButton.querySelector('.button-label').textContent=trimMode||'Run';
 }
 const jumpControl=$('jump-touch');
 const wingAction=wingSwitch(jumpControl,p,craft);
 const collar=craft&&mantleTrial(sim.departure,craft)?(sim.departure.crew[network.id].sealed?'Open intake':'Close intake'):'';
 showFlightControls($('hud'),craft,collar);
 if(craft&&!burnTask)burnTask=import('../story/chapter-three/workshop/firstfire.mjs').then(m=>{pulse=m.pulseDrive();burnMeter=m.firstInstrument($('hud'),burnAction,sound)}).catch(()=>{burnTask=null});
 burnMeter?.(craft?sim.departure:null,network.id);
 const packed=hasPack(sim);
 const hideWing=!craft&&!packed&&!p.sail?.active&&!(ownsTool(sim,'charm')&&['swim','dive'].includes(p.mode));
 if($('glide-touch').hidden!==hideWing)$('glide-touch').hidden=hideWing;
 if($('backpack-btn').hidden===packed){
  $('backpack-btn').hidden=$('journal-btn').hidden=!packed;
  for(const key of document.querySelectorAll('[data-pack-shortcut]'))key.hidden=!packed;
 }
 updateDesktopControls($('desktop-controls'),p,{craft,collar,hasWing:packed,charm:ownsTool(sim,'charm'),wingActive:$('glide-touch').getAttribute('aria-pressed')==='true'});
 if(craft){
  camera.promptSite=null;
  if(actionPrompt.hasAttribute('aria-label')){
   actionPrompt.removeAttribute('aria-label');
   actionPrompt.removeAttribute('aria-describedby');
  }
  pilotWindow(craft);
  sound.departure(sim,network.id);soundSignal(sim.departure,network.id);
  const nav=pilotGuidance(sim.departure,network.id,sim.world),place=flightLocation(craft);
  if($('context').hidden)$('context').hidden=false;
  setHudText('region-name',place);
  const shutter=shoreAction(sim.departure,craft);
  setHudText('context-title',renderer.ready?(shutter?shutterLabel(shutter):nav.title):'Preparing your flight view…');
  paintTelemetry($('hud'),craft,nav);
  setHudText('mission-title',nav.title);setHudText('mission-text',nav.maneuver);
  setHudText('restored-count','Chapter 3');
  if(!$('mission-progress').hidden)$('mission-progress').hidden=true;
  if($('party-count'))setHudText('party-count',network.peers.length+'/4');
  setHudText('weather-status',place);setHudText('movement-mode',craft.mode==='excursion'?'Trailjet':'Wayfarer');
  setHudText('bearing','✦');
  if($('bearing').dataset.rotation){delete $('bearing').dataset.rotation;$('bearing').style.transform='';}
  const dial=paintDepartureCompass($('mini-map'),craft,nav,renderer.getForward(departureEnvironment(craft.position).up,true));
  setHudText('waypoint-text',nav.maneuver+(dial.hint?' · '+dial.hint:''));
  setHudText('day-phase',craft.world==='space'?'Space':place);
  setHudAttribute($('mini-map-button'),'aria-label','Open flight instruments · '+dial.label);
  setHudAttribute($('jump-touch'),'aria-label',craft.mode==='excursion'?'Jump or hold for Trailjet thrust':'Hold for drive thrust');
  return;
 }
 const inWater=['swim','dive'].includes(p.mode),runLabel=trimMode==='Trim'?'Hold to build speed while steering':trimMode?'Hold to flare while steering':inWater?'Swim faster':'Run';if($('run-touch').title!==runLabel){$('run-touch').title=runLabel;setHudAttribute($('run-touch'),'aria-label',runLabel);trimButton.querySelector('.button-label').textContent=trimMode||runLabel;}updateFlightInstrument($('flight-instrument'),p,sim.time,sim,renderer,sound,!camera.reel&&!camera.map&&!$('panel').open,camera.reducedMotion);const b=biomeAt(p.normal),q=trailGuide(sim,network.id,activeRegion);targetId=keeperTarget||q.targetId;setHudText('region-name',b.name);announceRegion(b,p);const weather=sampleEnvironment(b.id,campTime(sim,p.id),p.normal);if(!departureActive(sim,network.id))miniMap.update(sim,p,targetId,network.social.identities());setHudText('day-phase',weather.timeOfDay);setHudAttribute($('mini-map-button'),'aria-label',`Open world map · ${b.name} · ${weather.timeOfDay}`);if(panelMode==='telescope'&&scopeNight!==weather.night)refreshScope();paintScope();setHudText('weather-status',`${weather.label} · ${weather.timeOfDay}`);setHudText('restored-count',q.chapter===1?`${sim.restored.length} / 7 restored`:`Chapter ${q.chapter}`);setHudText('mission-title',q.title);setHudText('mission-text',q.text);if($('mission-progress').hidden!==(q.progress==null))$('mission-progress').hidden=q.progress==null;const progress=`${(q.progress||0)*100}%`;if($('mission-progress').style.width!==progress)$('mission-progress').style.width=progress;if($('party-count'))setHudText('party-count',`${network.peers.length}/4`);setHudText('movement-mode',{walk:'On foot',run:'On the trail',jump:'Airborne',swim:'Swimming',dive:`Diving · ${Math.max(0,Math.round(WORLD_RADIUS-Math.hypot(...p.position)))} m deep`,sail:'Sailing the coast',glide:`Gliding · level ${sim.gliderLevel}`}[p.mode]);
 const wingButton=$('glide-touch'),wingActive=wingButton.getAttribute('aria-pressed')==='true';
 const gear=equippedTransport(sim,network.id),underwaterControl=inWater&&ownsTool(sim,'charm');
 // Preserve the meter, button focus and active pointer across medium changes.
 // Sail takes priority over diving while the board is in use.
 const descent=underwaterControl&&!p.sail?.active;
 const actionButton=$('action-touch');
 context=camera.workbench?null:nearby();camera.promptSite=context?.entityId||context?.id;
 travelMarks(wingButton,jumpControl,actionButton,p,descent,context?.kind==='npc');
 const title=p.sail?.active?'Leave sailboard and swim':descent?(p.surfacing?'Tap to cancel auto-rise or hold to descend':p.diving?'Tap to surface or hold to descend':'Dive or hold to descend'):
  p.equippedTransport==='none'?'Choose flight gear':wingActive?'Fold wing':gear.name;
 setHudAttribute(wingButton,'title',title);
 setHudAttribute(wingButton,'aria-label',title===gear.name?'Fly with '+title:title);
 setHudAttribute(jumpControl,'aria-label',wingAction||(p.sail?.active?'Hop over a wave':underwaterControl?'Hold to rise to the surface':'Jump'));
 const fuel=$('flight-charge'),energy=p.flight?.energy??1;
 if(fuel){
  const hidden=p.mode!=='glide'||gear.tier!==2;
  if(fuel.hidden!==hidden)fuel.hidden=hidden;
  if(fuel.value!==energy)fuel.value=energy;
  setHudAttribute(fuel,'aria-label',`Motor charge ${Math.round(energy*100)} percent`);
 }
 const packCharge=$('pack-charge');if(packCharge){if(packCharge.value!==energy)packCharge.value=energy;setHudText('pack-charge-label',`${Math.round((p.flight?.energy??1)*100)}%`);}
 if(camera.workbench){$('context').hidden=true;return;}
 $('mini-map').style.visibility='';
 if($('context').hidden!==!context)$('context').hidden=!context;
 if(context){
  setHudAttribute($('context'),'data-mark',actionMark(context));
  const title=actionTitle(context.label);
  setHudAttribute(actionPrompt,'aria-label',title);
  setHudAttribute(actionPrompt,'aria-describedby','context-detail');
  setHudText('context-title',title);setHudText('context-detail',context.id==='tool:sailboard'&&p.sail?.active&&sim.chapterOne.sailStage===3?skipHint(skip):context.kind==='departure'&&context.id!=='departure-tidal'&&context.id!=='departure-ridge'&&context.id===q.targetId?q.title:actionText(context));setHudAttribute($('action-touch'),'aria-label',context.kind==='npc'?'Talk':'Use');setHudAttribute($('action-touch'),'title',context.kind==='npc'?'Talk':'Use');let second=$('secondary-action');if(context.secondary){if(!second){second=document.createElement('button');second.id='secondary-action';second.className='secondary-action';input.bindActionButton(second,()=>doInteraction(true));$('context').append(second);}if(second.textContent!==context.secondary.label)second.textContent=context.secondary.label;if(second.hidden)second.hidden=false;}else if(second&&!second.hidden)second.hidden=true;}else {setHudAttribute($('action-touch'),'aria-label','Use');setHudAttribute($('action-touch'),'title','Use');}
 let target=resolveWaypoint(world,sim,targetId,network.social.identities());if(!target&&targetId?.startsWith('player:')){keeperTarget=null;targetId=q.targetId;target=resolveWaypoint(world,sim,targetId);toast('That explorer has left. Following your chapter again.');}camera.routeTarget=target||null;if(!target){setHudText('bearing','✦');delete $('bearing').dataset.rotation;$('bearing').style.transform='';setHudText('waypoint-text',q.title);}if(target){const distance=Math.acos(Math.max(-1,Math.min(1,dot(p.normal,target.normal))))*WORLD_RADIUS;setHudText('waypoint-text',`${target.kind==='board-work'?'Sailboard workbench':target.name} · ${Math.round(distance)} m`);const forward=renderer.getForward(p.normal),toward=normalize(sub(target.normal,scale(p.normal,dot(target.normal,p.normal)))),right=cross(forward,p.normal),angle=Math.atan2(dot(toward,right),dot(toward,forward));setHudText('bearing','↑');const rotation=`rotate(${angle.toFixed(4)}rad)`;if($('bearing').dataset.rotation!==rotation){$('bearing').dataset.rotation=rotation;$('bearing').style.transform=rotation;}}
 sound.update(p,b.id,sim.time,sim,!!renderer,!!camera.reel?.tent,weather);restUI.update();discoveries.update();
}
const compass=document.querySelector('.compass');
compass.setAttribute('role','button');compass.tabIndex=0;
compass.setAttribute('aria-label','Waypoint and field journal');
compass.onclick=()=>{if(!launched||$('panel').open||network.stale)return;if(departureActive(sim,network.id)){showDeparture();return;}journal();$('panel-content').scrollTop=0;};
compass.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();if(!event.repeat)compass.click();}};
let lastSent=null,backdropDt=0;
// Only pace the blurred scenery behind reading panels. Input, saves and peers keep ticking.
function worldStep(dt){
 const p=sim.players[network.id];
 if($('panel').open&&(panelMode==='menu'||panelMode==='journal'||panelMode==='backpack')&&
    p?.grounded&&p.mode==='walk'&&!camera.map&&!camera.reel&&renderer.ready&&!departureActive(sim,network.id)){
  backdropDt+=dt;
  if(backdropDt<.06)return 0;
  dt=backdropDt;
 }
 backdropDt=0;
 return dt;
}
function frame(now){if(ended)return;const diagnosticStart=diagnostics.active?performance.now():0;try{const rawDt=(now-lastFrame)/1000;renderer?.sampleQuality(rawDt,{active:launched&&!document.hidden&&!$('panel').open&&!$('confirm-dialog').open&&!network?.stale});const dt=Math.min(rawDt||.016,.1);lastFrame=now;
 if(launched){const p=sim.players[network.id];if(p){if(checkedLoadoutEpoch!==sim.epoch&&p.grounded&&(!p.flight||p.flight.phase==='idle')){checkedLoadoutEpoch=sim.epoch;const remembered=loadoutPreference(preferenceStorage,loadoutKey(),sim);if(remembered&&remembered!==p.equippedTransport)network.action('equip',remembered);}if(p.flight?.cooldown>0&&input.finishGlide()){if(p.flight.reason==='clearance')toast('Find open ground for takeoff.');else if(p.flight.reason==='water')toast('Reach dry ground to take off.');}if(departureActive(sim,network.id)){const ready=renderer.ready&&!input.blocked&&!document.hidden&&!network.stale;if(!ready)sim.departure.crew[network.id].viewReady=false;const key=network.id+':'+ready;if(departureHoldSent!==key){departureHoldSent=key;network.action('interact','departure:view:'+(ready?'ready':'hold'));}}else departureHoldSent=null;const ship=departureActive(sim,network.id)?sim.departure.flight.players[network.id]:null,controlNormal=ship?departureEnvironment(ship.position).up:p.normal;camera.workbench=workshop.update(sim.departure,network.id);const value=pilotAxes(input.sample(controlNormal,renderer.getForward(controlNormal,true),ship?null:p,!!camera.workbench,ship?.mode==='excursion'),ship);workshop.drive(value,input.blocked);pulse?.apply(value,dt,ship,input.blocked||!renderer.ready||network.stale);if(!renderer.ready){value.moveX=value.moveY=value.vertical=0;value.jump=value.sprint=false;}network.input(value);
 if(skip.epoch!==sim.epoch){skip.owner=null;skip.epoch=sim.epoch;}
 if(skipTurn(skip,!network.stale&&!input.blocked&&sim.chapterOne?.sailStage===3&&p?.sail?.active?p:null,now*.001))sound.cue('reef-vane');
 stepSolo(sim,dt,sound);}
 saveClock+=dt;if(saveClock>7){saveClock=0;void saveState().catch(()=>{});}hudClock+=dt;if(hudClock>.1){hudClock=0;updateHud();}}
 if(diagnostics.active)diagnostics.phase('simulationAndHud',performance.now()-diagnosticStart);
 if(camera.reel&&!document.hidden){
  const {id,epoch}=camera.reel;
  const valid=launched&&network&&!network.stale&&sim.epoch===epoch&&!$('panel').open&&!$('confirm-dialog').open&&!camera.map;
  camera.reel.tick(dt,sim.workProgress[id]?.phase,valid);
 }
 let paintDt;
 if(renderer&&launched&&!document.hidden&&!camera.reel?.optics&&(paintDt=worldStep(dt))&&!(now<dissolveUntil&&panelMode==='milestone'&&$('panel').open)&&!(field&&panelMode==='telescope'&&$('panel').open)){camera.performanceCapture=diagnostics.active?diagnostics:null;const localId=network?.id||'preview';camera.identities=network?.social.identities()||[];renderer.update(sim,localId,paintDt,camera);}if(diagnostics.active)diagnostics.frame(rawDt*1000,performance.now()-diagnosticStart,launched&&!document.hidden&&!$('panel').open&&!$('confirm-dialog').open&&!chat?.composing&&!camera.map&&!network?.stale);raf=requestAnimationFrame(frame);
}catch(error){void saveState().catch(()=>{});launched=false;sceneReady=false;camera.reel?.close();input.setBlocked(true);sound.duck(true);$('hud').hidden=true;$('launch').hidden=false;$('play').disabled=$('silent-play').disabled=true;$('boot-status').textContent='The graphics session was interrupted. Reload to recover your expedition.';$('retry').hidden=false;diagnostics.event('render-error');diagnostics.stop();console.error('Living Wilds rendering interrupted',error);}
}
input=createInput({target:window,canvas:$('world'),joystick:$('joystick'),jumpButton:$('jump-touch'),actionButton:$('action-touch'),glideButton:$('glide-touch'),runButton:$('run-touch'),cameraButton:$('camera-lock'),onCameraToggle:toggleFollowCamera,onGlideChange(ready){if(departureActive(sim,network?.id)){if(ready){
 const craft=sim.departure.flight.players[network.id];
 input?.finishGlide();
 if(craft?.mode==='excursion'&&craft.qualifiedPack)network.action('interact','departure:flight:fold-pack');
 else showDeparture();
}return;}const p=sim.players[network?.id];if(p?.sail?.active){if(!ready)return;input?.finishGlide();network.action('interact','tool:sailboard');return;}if(ready&&p&&['swim','dive'].includes(p.mode)&&ownsTool(sim,'charm')){network.action('interact','tool:charm');input?.finishGlide();return;}if(ready&&!hasPack(sim)){input?.finishGlide();return;}if(ready&&p?.equippedTransport==='none'){input?.finishGlide();backpack();toast('Equip a wing to take off.');return;}$('glide-touch').title=ready?'Fold glider':'Run, jump and glide';$('glide-touch').setAttribute('aria-label',ready?'Fold glider':`Run, jump and launch the ${equippedTransport(sim,network?.id).name}`);if(ready)toast('↑ Lift · ↓ Dive · Steer sideways to bank.');},onAction:()=>doInteraction(),onMenu:()=>{if(chat?.open){chat.close();return;}if(launched)menu();},onJournal:()=>journal(),onBackpack:backpack,onMap:openWorld,onLook(dx,dy,dz){const changed=!camera.map&&!camera.follow&&dx!==0;adjustCamera(camera,dx,dy,dz);return changed;}});
let scopeDrag=null;const scopePanel=$('panel-content');scopePanel.addEventListener('pointerdown',e=>{if(panelMode==='telescope'&&e.target.closest('.sky-field')&&!e.target.closest('button')){scopeDrag={id:e.pointerId,x:e.clientX,y:e.clientY};scopePanel.setPointerCapture?.(e.pointerId);}});scopePanel.addEventListener('pointermove',e=>{if(scopeDrag?.id!==e.pointerId)return;scopeView=panScope(scopeView,(scopeDrag.x-e.clientX)*.5,(e.clientY-scopeDrag.y)*.5);scopeView.tracking=false;scopeDrag.x=e.clientX;scopeDrag.y=e.clientY;refreshScope();});scopePanel.addEventListener('pointerup',()=>scopeDrag=null);scopePanel.addEventListener('pointercancel',()=>scopeDrag=null);
window.addEventListener('resize',()=>{renderer?.resize();renderer?.resetQuality();});
// CSS viewport units can settle after standalone launch, rotation or resume.
// Observe the displayed canvas so its drawing buffer and camera follow too.
const viewportObserver=new ResizeObserver(()=>{backdropDt=.08;renderer?.resize()});viewportObserver.observe($('world'));
window.addEventListener('pageshow',()=>renderer?.resize());
document.addEventListener('visibilitychange',()=>{diagnostics.event(document.hidden?'hidden':'visible');input.clear();sound.duck(document.hidden);updateBlock();if(!document.hidden&&launched){network.sync();lastFrame=performance.now();}else if(launched)void saveState().catch(()=>{});});
$('world').addEventListener('webglcontextlost',e=>{diagnostics.event('context-lost');diagnostics.stop('context-lost');e.preventDefault();clearTimeout(bootTimer);bootError=true;
 $('arrival-progress').hidden=true;
 camera.reel?.close();input.setBlocked(true);void saveState().catch(()=>{});launched=false;sceneReady=false;
 document.querySelector('dialog.explorer-dialog[open]')?.close();
 if($('panel').open)$('panel').close();
 $('hud').hidden=true;$('launch').hidden=false;$('play').disabled=$('silent-play').disabled=true;$('boot-status').textContent='The graphics session was interrupted. Reload to recover your saved expedition.';$('retry').hidden=false;cancelAnimationFrame(raf);});
window.addEventListener('pageshow',()=>{if(launched){input.clear();void network.sync();lastFrame=performance.now();}});
window.addEventListener('pagehide',()=>{diagnostics.stop('pagehide');input.clear();void saveState().catch(()=>{});});
const bootTimer=setTimeout(()=>{if(!sceneReady){bootError=true;$('arrival-progress').hidden=true;$('boot-status').textContent='This world is taking longer to load. You can wait, or retry.';$('retry').hidden=false;}},90000);
try{renderer=await createRenderer($('world'),world,{qualityStorage:preferenceStorage,onJourneyReady(ready,error){departureHoldSent=null;if(error)toast('The flight view could not load. Your craft is held safely; reopen its controls to retry.');input?.clear();},onTravel:travelToWaystone,onPlayerWaypoint:trackPlayer,onStep:(region,side,speed,wet,slab)=>{if(launched&&!network?.stale)sound.step(region,side,speed,wet,slab);},onStroke:(p,t,speed)=>{if(launched&&!network?.stale)sound.stroke(p,t,speed);},onLandingRoll:strength=>{if(launched)sound.landingRoll(strength);},onProgress(done,total){
 if(bootError)return;
 const meter=$('arrival-progress');
 meter.max=total;meter.value=done;
 if(!done)$('boot-status').textContent='Loading Aven…';
 if(done===total-1)$('boot-status').textContent='Preparing the first view…';
}});renderer.resize();const previewSim=createSimulation(world);addPlayer(previewSim,'preview');renderer.update(previewSim,'preview',.016,camera);if($('world').getContext('webgl2')?.isContextLost())throw Error('Graphics interrupted.');
 sceneReady=true;clearTimeout(bootTimer);$('arrival-progress').hidden=true;$('retry').hidden=true;$('play').disabled=$('silent-play').disabled=false;$('boot-status').textContent='';raf=requestAnimationFrame(frame);}catch(error){clearTimeout(bootTimer);$('arrival-progress').hidden=true;bootError=true;$('boot-status').textContent=`The world couldn’t load. ${error.message||'Please try again.'}`;$('retry').hidden=false;}
