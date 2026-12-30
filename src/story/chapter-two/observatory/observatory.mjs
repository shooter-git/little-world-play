// C2-04 authoritative evidence: same positions, observer frame and times as the sky.
import {archiveCelestialDirection as celestialDirection,archiveCelestialPosition as celestialPosition,archiveBodyVisibility as bodyVisibility,bodyVisibility as liveVisibility,BODY_BY_ID,CONSTELLATIONS,CHART_STARS} from '../../../world/celestial-model.mjs';
import {tangentBasis,dot,sub,length,scale} from '../../../world/world-data.mjs';
import {RETURN_SAMPLES} from '../heights/heights-layout.mjs';
import {surveyBearings,angleDistance} from '../heights/heights.mjs';
export const ARCHIVE_TIMES=[0,900];
export const ARCHIVE_LABELS=ARCHIVE_TIMES.map((time,i)=>`${18+Math.floor(time/900)} Rainmoot · ${i?'second':'first'} plate`);
export const FRAME_IDS=['lantern','wing','gate'];
// Offset of the indexing pin on each asymmetric leaf, measured from the ridge datum.
export const INDEX_ANGLE={lantern:60,wing:270,gate:120};
export const CANDIDATES=['lantern:2','aster','wing:2'];
export const newObservatory=()=>({version:1,safa:false,mount:false,reference:false,compared:[],eira:false,plates:[],filter:0,angle:0,confirmed:false,reported:false});
const unique=(v,allowed)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>allowed.includes(x));
export function validObservatory(o,s){if(o===undefined)return true;if(!o||Object.keys(o).sort().join()!==Object.keys(newObservatory()).sort().join()||o.version!==1)return false;
 for(const k of ['safa','mount','reference','eira','confirmed','reported'])if(typeof o[k]!=='boolean')return false;
 if(!unique(o.compared,FRAME_IDS)||!unique(o.plates,['reef','ridge','response'])||![0,1,2].includes(o.filter)||!Number.isFinite(o.angle)||o.angle<0||o.angle>=360)return false;
 if(o.safa&&!s.heights?.reported||o.mount&&!o.safa||o.reference&&!o.mount||o.compared.length&&!o.reference||o.compared.some(k=>!s.secrets?.constellations.includes(k))||o.eira&&o.compared.length!==3||o.plates.length&&!o.eira||o.filter&&!o.eira||o.angle&&!o.eira||o.confirmed&&(!o.eira||o.plates.length!==3||!s.secrets?.planet)||o.reported&&!o.confirmed)return false;return true;}
const siteCache=new WeakMap();
export function observatorySites(world){if(!siteCache.has(world))siteCache.set(world,world.pois.filter(p=>observatorySite(p.id)));return siteCache.get(world);}
export const observatorySite=id=>['sunstone-secret','northlight-secret'].includes(id);
export const observatoryNpc=(s,id)=>s.heights?.reported&&id==='sunstone-npc'||s.observatory?.compared.length===3&&id==='northlight-npc'||s.observatory?.reported&&id==='ember-npc';
export function plateObserver(world,id='sunstone-secret'){const p=world.pois.find(p=>p.id===id);return p.position.map((v,i)=>v+p.normal[i]*1.8);}
export function observation(world,bodyId,time,site='sunstone-secret'){const observer=plateObserver(world,site),p=world.pois.find(p=>p.id===site),b=tangentBasis(p.normal),direction=celestialDirection(bodyId,time,observer);return {bodyId,time,observer,direction,bearing:(Math.atan2(dot(direction,b.right),dot(direction,b.forward))*180/Math.PI+360)%360,elevation:Math.asin(dot(direction,p.normal))*180/Math.PI,visible:bodyVisibility(bodyId,time,observer).visible,position:celestialPosition(bodyId,time)};}
export function plateView(observer,time,live){
 const a=live?liveVisibility('aster',time,observer):bodyVisibility('aster',time,observer);
 return {bodyId:'aster',centre:a.direction,archived:!live,tracking:false,visible:a.visible,zoom:Math.max(1,a.distance*.28/BODY_BY_ID.aster.radius)};
}
export function frameMotion(world,bodyId,frame){const star=CONSTELLATIONS.find(c=>c.id===frame).stars[2].id,a=observation(world,bodyId,ARCHIVE_TIMES[0]),b=observation(world,bodyId,ARCHIVE_TIMES[1]),anchor=observation(world,star,ARCHIVE_TIMES[0]);return {first:Math.acos(Math.max(-1,Math.min(1,dot(a.direction,anchor.direction))))*180/Math.PI,second:Math.acos(Math.max(-1,Math.min(1,dot(b.direction,anchor.direction))))*180/Math.PI,shift:Math.acos(Math.max(-1,Math.min(1,dot(a.direction,b.direction))))*180/Math.PI};}
export function observatoryHint(s){if(!s.heights?.reported)return null;const o=s.observatory||newObservatory();
 if(!o.safa)return ['The mark on the dial','Show Safa the two responses and Rook’s dial reference.','sunstone-npc'];
 if(!o.mount||!o.reference)return ['A place for the sight','At Starglass Terrace, fit your survey sight and register the ridge bearing.','sunstone-secret'];
 if(o.compared.length<3)return ['What moves between the plates?','Turn the rim until the stars sit in their rings. Switch nights and touch the light that moves. Check the Lantern, Wing and Gate.','sunstone-secret'];
 if(!o.eira)return ['The other end of the angle','Bring the three comparisons to Eira. Her Northlight plate was taken from another part of the world.','northlight-npc'];
 if(!o.confirmed){
  const clue=!o.plates.includes('reef')?'Bring Eira’s two keys to Signal Crown. Look for familiar shapes around the basin.':
   o.filter!==1?'Ripples are carrying glass pearls across the basin.':
   !o.plates.includes('ridge')?'With the water still, the ridge stands out.':
   angleDistance(o.angle,observation(s.world,'aster',900,'northlight-secret').bearing)>6?'The fork responds to a light above the ridge.':
   !o.plates.includes('response')?'Both paper traces from Ember Heights are in your pack. Compare them with the reader.':
   'Watch the lights above the pool and their reflections.';
  return ['An echo in the ice',clue,'northlight-secret'];
 }
 if(!o.reported)return ['A direction to share','Bring the brass-rimmed recording back to Eira at Northlight.','northlight-npc'];
 return ['Another dawn','Chapter Two is complete. Begin Chapter Three in the field journal when you’re ready to build a way to Aster.',null];}
export function observatoryAction(s,p,poi,command){const o=s.observatory??=newObservatory(),fail=message=>({ok:false,kind:'observatory',entityId:poi.id,message});if(length(sub(p.position,poi.position))>3.5)return fail('Move beside the instrument or your guide to use it.');if(!s.heights?.reported)return fail('Keep exploring. Rook may recognise the instrument after comparing both resonator responses.');const before=JSON.stringify([o,s.secrets]);let message='',cue='observatory-fit',milestone=false;
 if(poi.id==='ember-npc')message="Rook: So Eira wasn’t exaggerating. Rowan really did point you straight at the sky. You’re not crossing that on canvas cloth. Come on—there’s an old pre-settlement service yard cut into the canyon below the station. Same builders who carved Iona’s reef channels and my resonator. Folks up here haven’t cracked those doors in fifty years. Before we talk about leaving the ground, let’s see if the old gantry can still lift dead weight without snapping.";
 else if(poi.id==='sunstone-npc'){o.safa=true;message="Safa: Water against wind. Wind against stone. And it’s answering live. Keep that altered strip safe—we’ll need it north. Right now there’s one moving piece nobody has checked against those dates yet: the sky. My dome and Eira’s orrery photographed the same quadrant both nights. Fixed stars don’t wander. If you’ve got a calibrated horizon sight that fits my outside cradle, mount it at Starglass, load both plates, and find me what moved.";}
 else if(poi.id==='northlight-npc'){if(o.compared.length!==3)return fail('Bring Safa’s three comparisons first.');o.eira=true;if(o.confirmed){milestone=!o.reported;o.reported=true;cue='another-dawn';message="Eira: Aster. The old surveys named it once, then forgot it was anything more than a bright pebble in the upper dark. Now we have a clean bearing—and a course line that runs clean off the edge of Aven’s maps. Rowan stood right where you’re standing when he finished writing that last page. Told me if anyone carried his pack all the way to the snow, not to let them stop at the shore. I asked him how anyone was supposed to cross empty sky. He just smiled and told me to ask Rook what’s buried under Ember Heights.";}else message="Eira: Two exposures from the exact same minute—mine from the snowline, Safa’s from Sunstone. Every fixed star locks; the moving body shifts cleanly between our frames. That means it isn’t deep space. It’s close enough to have a shore. Signal Crown is where Aven’s old network comes together—water, mountain, and sky feeding into one basin. You’ve walked all three stations yourself. See how the Crown answers what you brought back.";}
 else if(!command)return {ok:true,changed:false,kind:'observatory',entityId:poi.id};
 else if(poi.id==='sunstone-secret'){if(!o.safa)return fail('Show Safa the dial reference first.');const [key,value]=command.split('=');
 if(key==='mount'){o.mount=true;message='The survey sight seats in the brass cradle. The two dated observation plates are kept separate from the live telescope view.';}
 else if(key==='reference'){if(!o.mount)return fail('Fit the survey sight first.');const v=Number(value);if(!Number.isFinite(v)||angleDistance(v,surveyBearings(s.world).mountain)>7)return fail('Match the engraved reference to your recorded mountain bearing. Line up the two ridge marks.');o.reference=true;message='The terrestrial reference is registered. The chart leaves now share the survey frame.';}
 else if(key==='register'){
  const [frame,raw]=String(value).split(','),a=Number(raw);
  if(!o.reference||!FRAME_IDS.includes(frame)||!/^\d{1,3}$/.test(raw)||a>=360||command!=='register='+frame+','+raw)
   return fail('Fit the sight and set its ridge mark first.');
  if(angleDistance(a,INDEX_ANGLE[frame])>8)return fail('The stars are doubled. Turn the brass rim until the two outlines meet.');
  if(!s.secrets.constellations.includes(frame))s.secrets.constellations.push(frame);
  if(s.secrets.traces[p.id]?.id===frame)delete s.secrets.traces[p.id];
  message='The two outlines meet. Switch nights and look for a light that moves.';cue='observatory-record';
 }
 else if(key==='chart'){if(!o.reference)return fail('Register the survey reference first.');const [frame,star]=String(value).split(',');if(!FRAME_IDS.includes(frame)||!['0','1','2','3','4'].includes(star))return fail('Choose a star on this chart leaf.');if(s.secrets.constellations.includes(frame))message='This chart is already in your atlas; keep it and compare the plates.';else {let t=s.secrets.traces[p.id];if(!t||t.id!==frame)t={id:frame,step:0};if(+star!==t.step){s.secrets.traces[p.id]={id:frame,step:0};message='Start with the amber seed, then follow the numbered guide. The dated plate can be studied in daylight.';}else if(++t.step===5){s.secrets.constellations.push(frame);delete s.secrets.traces[p.id];message='Chart recorded in your atlas. Now compare the dated plates against it.';cue='observatory-record';}else{s.secrets.traces[p.id]=t;message='Star recorded. Follow the next numbered mark.';}}}
 else if(key==='compare'){const [frame,body]=String(value).split(',');if(!o.reference||!FRAME_IDS.includes(frame)||!s.secrets.constellations.includes(frame))return fail('Prepare the sight and chart this reference first.');if(!CANDIDATES.includes(body)||frameMotion(s.world,body,frame).shift<1)return fail('That mark holds its place against the stars. Compare the first and second plates and choose the mark that moves.');if(!o.compared.includes(frame))o.compared.push(frame);message=o.compared.length===3?'The same moving neighbour agrees with all three chart frames. Rowan wrote: Record 05 · Slip under the nineteenth plate · “Lantern, Wing, Gate. Not constellations—sighting gates. Three angles, one moving body.” Eira’s Northlight plate will supply the other angle.':'The stars stayed still. Check that light against another shape.';if(o.compared.length===3&&!s.secrets.echoes.includes('sunstone'))s.secrets.echoes.push('sunstone');cue='observatory-record';}
 else return fail('Use a marked chart control.');}
 else if(poi.id==='northlight-secret'){if(!o.eira)return fail('Ask Eira for the Northlight comparison plate first.');
 if(o.confirmed)return {ok:true,changed:false,kind:'observatory',entityId:poi.id,message:'The recording is safely in your pack.'};
 const [key,value]=command.split('=');
 if(key==='plate'){if(!['reef','ridge','response'].includes(value))return fail('Use one of your recorded observations.');if(!o.plates.includes(value))o.plates.push(value);message={reef:'Reef trace seated: its spacing separates the return from the local pulse.',ridge:'Ridge bearing seated: the receiving dial has its terrestrial reference.',response:'Changed response seated: a matching return must preserve this experiment’s changed spacing.'}[value];}
 else if(key==='filter'){if(!['0','1','2'].includes(value))return fail('Choose a comparison track.');o.filter=+value;message=o.filter===1?'The reef marks agree with the separated return track.':'The track still includes the local pulse. Compare its intervals with the unchanged reef record.';}
 else if(key==='aim'){const v=Number(value);if(!value?.trim()||command!=='aim='+value||!Number.isFinite(v)||v<0||v>=360)return fail('Use a bearing on the dial.');o.angle=v;message=angleDistance(v,observation(s.world,'aster',900,'northlight-secret').bearing)<=6?'The arm agrees with Eira’s recorded bearing. Compare the response before confirming.':'The arm points away from Eira’s recorded bearing. The plate beside it preserves the correct direction.';}
 else if(command==='confirm'||key==='answer'){
  // Old clients can still submit the bearing match. The new receiver also
  // checks the last arrival of the changed experiment against the record.
  if(key==='answer'&&command!=='answer='+RETURN_SAMPLES[1].at(-1))return fail('That was the outgoing knock. Watch where the last one comes back.');
  if(o.plates.length!==3)return fail('Seat all three distinct records first.');if(o.filter!==1)return fail('Separate the return using the reef record first.');if(angleDistance(o.angle,observation(s.world,'aster',900,'northlight-secret').bearing)>6)return fail('Align the receiving arm with the Northlight plate before recording the match.');o.confirmed=true;for(const id of ['fernwood','shell','tideglass','clover','ember','sunstone','northlight'])if(!s.secrets.echoes.includes(id))s.secrets.echoes.push(id);s.secrets.planet=true;cue='observatory-record';message='The changed return agrees with the moving ocean world in both stations’ records. Its direction is recorded in your atlas. Rowan wrote: Record 07 · Wax folio · “19 Rainmoot, midnight. If you’re reading this, you followed every mark I left—and you know it isn’t a ghost in the wires. Keep Mira’s lantern lit. From up here, I can see another dawn.” This identifies a direction, not who is answering. Take the recording to Eira.';}
 else return fail('Use a marked receiving control.');}
 return {ok:true,changed:JSON.stringify([o,s.secrets])!==before,kind:'observatory',entityId:poi.id,message,cue,milestone};}
