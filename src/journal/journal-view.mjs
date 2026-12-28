import {CHAPTER_MILESTONES,earnedCard} from '../interface/chapter-milestone.mjs';
import {departureJournal} from '../story/chapter-three/departure-view.mjs';
import {HOME_WORLD} from '../world/world-identity.mjs';
import {observatoryJournal} from '../story/chapter-two/observatory/observatory-view.mjs';
import {heightsJournal} from '../story/chapter-two/heights/heights-view.mjs';
import {investigationJournal} from '../story/chapter-two/investigation-view.mjs';
import {coastalJournal} from '../story/chapter-two/coast/coastal-investigation-view.mjs';
import {completedJournalEntry,chapterActivitiesMarkup} from '../story/chapter-one/chapter-one-view.mjs';
import {fieldRecordsSummary} from './field-records.mjs';
import {departureActive} from '../story/chapter-three/departure.mjs';
import {BIOMES,dot,WORLD_RADIUS} from '../world/world-data.mjs';
import {CHAPTER_ONE_ORDER,chapterOneComplete} from '../story/chapter-one/chapter-one.mjs';
import {questInfo} from '../core/simulation.mjs';
import {journalRegions} from './journal-progress.mjs';
import {secretsJournal,nightLeaf} from '../story/secrets-view.mjs';
import {UPGRADES,upgradeStatus} from '../flight/wing-upgrades.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function workshop(sim,mode){const entries=UPGRADES.flatMap(u=>{const s=upgradeStatus(sim,u.tier);if(s.complete)return mode==='completed'?[completedJournalEntry(esc(u.title),`<p>${esc(u.benefit)}</p><button data-keeper="${u.npc}">Visit ${esc(u.keeper)} ↗</button>`,'Built')]:[];if(!s.ready||mode==='completed')return [];return [`<article><h4>A visit to ${esc(u.keeper)}</h4><p>${esc(u.keeper)} mentioned working on your wing. Drop by when you feel like it.</p><button data-keeper="${u.npc}">Visit ${esc(u.keeper)} ↗</button></article>`];});return entries.length?`<section class="journal-workshop"><h4>At the workshop</h4>${entries.join('')}</section>`:'';}
const fold=(title,body,extra='')=>`<details class="journal-folder"><summary><span>${title}</span>${extra?`<small>${extra}</small>`:''}</summary><div class="journal-folder-body">${body}</div></details>`;
function currentTrail(sim,id){
 if(!chapterOneComplete(sim)){const next=CHAPTER_ONE_ORDER.find(id=>sim.quests[id]<4),b=BIOMES.find(b=>b.id===next),q=questInfo(sim,next);return `<section class="chapter journal-current"><span class="eyebrow">Your current trail · Chapter 1</span><h3>${q.stage===0?`A visit to ${esc(b.npc)}`:esc(b.landmark)}</h3><p>${q.stage===0?`When you’re ready, introduce yourself to ${esc(b.npc)} in ${esc(b.name)}.`:esc(q.text)}</p><div class="chapter-actions"><button data-track="${next}">Set waypoint ↗</button></div></section>`;}
 if(sim.observatory?.reported&&sim.departure)return departureJournal(sim,id);
 if(sim.observatory?.reported)return `<section class="chapter journal-current"><span class="eyebrow">Chapter 2 complete</span><h3>Another dawn</h3><p>Your investigation has led to Aster. The next journey begins with a way to reach it.</p><p>Return to your expedition to continue the journey. Your sky records are kept below.</p><div class="chapter-actions"><button data-milestone="rowans-trail">Remember the journey</button><button data-observatory-notes>Read the sky records</button></div></section>`;
 const active=sim.coastal?.reported?!sim.heights?.reported?heightsJournal(sim):observatoryJournal(sim):investigationJournal(sim);
 if(active)return active.replace('chapter investigation-notes','chapter investigation-notes journal-current').replace(/<span class="eyebrow">.*?<\/span>/,'<span class="eyebrow">Your current trail · Chapter 2</span>');
 return `<section class="chapter journal-current"><span class="eyebrow">Your current trail · Chapter 2</span><h3>The trail so far</h3><p>Check your latest record in Past adventures for the next lead.</p></section>`;
}
function keepsake(sim,id){
 if(!earnedCard(sim,id))return '';
 const chapter=CHAPTER_MILESTONES[id];
 return `<button class="journal-keepsake" data-memory="${id}"><img loading="lazy" alt="" width="48" height="48" src="${esc(chapter.seal)}"><span>View chapter card<strong>${esc(chapter.title)}</strong></span></button>`;
}
function pastAdventures(sim){const entries=[],cover=sim.quests.fernwood===4?'<p><i>“Leave room on the facing page.”</i> — Rowan, inside the cover</p>':'',one=cover+chapterActivitiesMarkup(sim,'completed')+workshop(sim,'completed');if(chapterOneComplete(sim)||one)entries.push(fold('Chapter 1 · A pack for the road',`${chapterOneComplete(sim)?'<p>You’ve helped the people of all seven regions. Familiar places are listed in People and places below.</p>':''}${keepsake(sim,'seven-lights')}${one}`,chapterOneComplete(sim)?'Completed':'Memories so far'));
 const two=[];if(sim.investigation?.rubbing)two.push(fold('Whisperfall','<p>You found the route beneath the falls and copied Rowan’s panel. The opened route remains available.</p><div class="panel-actions"><button data-evidence="route">Read the route rubbing</button><button data-secret="fernwood-secret">Revisit the falls ↗</button></div>','Completed'));
 if(sim.coastal?.reported)two.push(fold('Coast and Reef',coastalJournal(sim),'Completed'));
 if(sim.heights?.reported)two.push(fold('Heights and Mountain',heightsJournal(sim),'Completed'));
 if(sim.observatory?.reported)two.push(fold('Observatory and Signal Crown',observatoryJournal(sim),'Completed'));
 const records=secretsJournal(sim,'completed');if(two.length||records)entries.push(fold('Chapter 2 · The world between the paths',keepsake(sim,'rowans-trail')+two.join('')+(records?fold('Collected story records',records):''),sim.observatory?.reported?'Completed':'Recorded so far'));
 if(earnedCard(sim,'another-shore'))entries.push(fold('Chapter 3 · Another shore ahead',keepsake(sim,'another-shore')+'<div class="chapter-actions"><button data-departure="journal">Read the flight journal</button></div>','Completed'));
 return entries.length?`<section class="chapter journal-archive"><h3>Past adventures</h3>${entries.join('')}</section>`:'';
}
function peopleDirectory(sim){const regions=journalRegions(sim);return `<section class="chapter journal-directory"><h3>People and places</h3>${fold('Return to a familiar place',`<div class="journal-places">${regions.map(b=>{const q=questInfo(sim,b.id);return `<article><div class="keeper-card">${q.stage?`<img loading="lazy" alt="" class="resident-portrait" src="./assets/portraits/npc-${b.id}.webp">`:''}<div><h4>${esc(b.npc)} · ${esc(b.name)}</h4><p>${q.stage?esc(b.landmark):'A place to introduce yourself'}${q.stage===4?' · Restored':''}</p></div></div><div class="chapter-actions"><button data-track="${b.id}">Set waypoint ↗</button>${sim.unlocked.includes(b.id+'-shrine')?`<button data-travel="${b.id}-shrine">Travel</button>`:''}</div></article>`;}).join('')}</div>`,`${regions.length} ${regions.length===1?'place':'places'}`)}</section>`;}
function worldMap(sim,player){
 const away=departureActive(sim,player);
 const here=!away&&sim.players?.[player]?.normal;
 const count=CHAPTER_ONE_ORDER.filter(id=>sim.unlocked.includes(id+'-shrine')).length;
 const filter=!away&&count>0&&count<CHAPTER_ONE_ORDER.length;
 const index=filter?`<nav class="atlas-tabs" aria-label="Show destinations"><button data-all-regions aria-pressed="true">All regions</button><button data-open-only aria-pressed="false">Fast travel (${count})</button></nav>`:'';
 const hint=away?'Return to '+HOME_WORLD.name+' in your craft to use waystones.':count===0?'Set a waypoint to follow your compass. Restore a landmark to unlock fast travel.':'';
 const cards=CHAPTER_ONE_ORDER.map(id=>{
  const b=BIOMES.find(b=>b.id===id),q=questInfo(sim,id);
  const open=sim.unlocked.includes(id+'-shrine');
  const site=sim.world.pois.find(p=>p.id===q.targetId);
  const distance=here&&site?Math.round(Math.acos(Math.max(-1,Math.min(1,dot(here,site.normal))))*WORLD_RADIUS):null;
  const task=[
   `Meet ${b.npc}, ${b.role.toLowerCase()}`,
   `Next stop · ${site?.name}`,
   `Restore the ${b.landmark}`,
   `Return to ${b.npc}`,
   'Waystone'
  ][q.stage];
  const track=`<button data-track="${id}" aria-label="Set waypoint for ${esc(site?.name||b.name)}">Set waypoint</button>`;
  const travel=open&&!away?`<button class="primary" data-travel="${id}-shrine" aria-label="Travel to ${esc(b.name)}">Travel</button>`:'';
  return `<article class="chapter${q.stage===4?' complete':''}" aria-label="${esc(b.name)}">
    <img alt="" class="region-vignette" loading="lazy" decoding="async" width="284" height="284" src="./assets/folio/${id}.webp">
    <div class="atlas-copy">
     <h3>${esc(b.name)}</h3>
     ${q.stage&&q.stage!==2?`<small>${esc(b.landmark)}</small>`:''}
     <p>${esc(task)}${distance==null?'':` <span>· ${distance} m</span>`}</p>
    </div>
    <div class="chapter-actions">${track}${travel}</div>
   </article>`;
 });
 return index+(hint?`<p class="atlas-hint">${hint}</p>`:'')+`<div class="journal-list illustrated-regions">${cards.join('')}</div>`;
}
function sideTrails(sim){
 if(!sim.coastal?.nori)return '';
 const explored=new Set(sim.observed||[]);
 function area(region,title,note,start,action){
  const sites=sim.world.pois.filter(p=>p.kind==='landscape'&&p.region===region);
  const count=sites.filter(p=>explored.has(p.id)).length;
  const complete=count&&count===sites.length;
  const state=complete?'All recorded':count+' of '+sites.length+' recorded';
  const icon=region==='ember'?'alpine':'kelp';
  const body=`<p>${note}</p><div class="chapter-actions">${complete?'<button data-records="all">See field records</button>':`<button data-secret="${start}">${action} ↗</button>`}</div>`;
  return `<div class="trail-entry"><img src="./assets/field-records/${icon}-thumb.webp" width="62" height="62" alt="" loading="lazy">${fold(title,body,state)}</div>`;
 }
 const reef=area('tideglass','Outer reef','Follow the shelf beyond the listening well. Take your lantern past the kelp and look for small lights below.','kelp-observation','Find the outer shelf');
 const heights=sim.heights?.jun?area('ember','High country','The path beside the resonator climbs through a garden to a sheltered saddle. Follow the switchbacks or land with your wing.','mountain-garden-observation','Find the mountain path'):'';
 return `<section class="chapter journal-landscapes"><span class="eyebrow">Optional fieldwork</span><h3>Beyond the instruments</h3>${reef}${heights}</section>`;
}
export function journalMarkup(sim,map=false,id){if(map)return worldMap(sim,id);const landscapes=sideTrails(sim);const optional=chapterActivitiesMarkup(sim,'active')+workshop(sim,'active')+secretsJournal(sim,'active');return `${currentTrail(sim,id)}${fieldRecordsSummary(sim)}${sim.secrets?.constellations.length?`<details class="chapter"><summary>Night watch · ${sim.secrets.constellations.length}/3</summary>${nightLeaf(sim)}</details>`:''}${landscapes}${optional?`<section class="chapter journal-optional"><h3>Along the way</h3>${fold('Other things to explore',optional,'Optional')}</section>`:''}${pastAdventures(sim)}${peopleDirectory(sim)}`;}
