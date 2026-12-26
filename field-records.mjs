import {BIOMES} from './world-data.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const FIELD_CATEGORIES={all:'All discoveries',plants:'Plants',wildlife:'Wildlife',places:'Places'};
export function fieldRecords(sim){return [...new Set(sim.observed||[])].flatMap(id=>{
 const p=sim.world.pois.find(p=>p.id===id),b=p&&BIOMES.find(b=>b.id===p.region);
 if(p?.kind==='landscape')return [{id,name:p.name,category:p.category,region:b.name,description:p.description,thumbnail:'./assets/field-records/living-'+p.model+'-thumb-v1.webp',art:'./assets/field-records/living-'+p.model+(['kelp','lanternfish','petrel','ray','jelly','anemone','alpine'].includes(p.model)?'-sketch-v1.webp':'-thumb-v1.webp')}];
 if(p?.id==='ridge-nest')return [{id,name:'Cliff swallow hollow',category:'wildlife',region:b.name,description:'Cliff swallows build in the sheltered hollow, leave on rising air and return behind the wind screen.',art:'./assets/field-records/cliff-swallows.png'}];
 if(p?.id==='reef-ravine-observation')return [{id,name:'Glassfin shelter',category:'wildlife',region:b.name,description:'Glassfins exchange places in the lee of the coral as the current changes. A sheltered side ravine loops back toward the listening well.',art:'./assets/field-records/glassfin.png'}];
 if(!p||!b||!['specimen','observation','coast-watch'].includes(p.kind))return [];
 const category=p.kind==='specimen'?'plants':p.kind==='coast-watch'?'places':'wildlife';
 const art=category==='plants'?p.model:category==='places'?(p.region==='shell'?'shore':'reef'):p.waterFeature?'reef-fish':b.animal;
 const description=category==='wildlife'?(p.waterFeature?'Reef fish observed beneath the water. A place to pause and watch the life below.':`${b.animal[0].toUpperCase()+b.animal.slice(1)} observed in ${b.name}. Approach gently and give the wildlife room to move.`):category==='places'?(p.region==='shell'?'A sheltered beach, a curve of sand and another stretch of coast to explore.':'The clear water reveals fish moving between reef colonies.'):p.description;
 return [{id,name:p.name,category,region:b.name,description,art:`./assets/field-records/${art}.png`}];
 });}
const picture=(r,large=false)=>`<img src="${large?r.art:(r.thumbnail||r.art)}" width="384" height="384" alt="${esc(r.name)} · field illustration" loading="${large?'eager':'lazy'}" decoding="async">`;
export function fieldRecordsSummary(sim){const records=fieldRecords(sim);return `<section class="chapter field-record-summary"><h3>Field records</h3>${records.length?`<button class="field-record-entry" data-records="all"><span class="field-record-preview" aria-hidden="true">${records.slice(-3).map(r=>picture(r)).join('')}</span><span><strong>Your discoveries</strong><small>${records.length} ${records.length===1?'record':'records'} collected · Browse the illustrated journal</small></span><span aria-hidden="true">↗</span></button>`:'<p>A space for things you notice along the way. Your discoveries will appear here.</p>'}</section>`;}
export function fieldRecordsMarkup(sim,category='all'){
 const records=fieldRecords(sim);if(!Object.hasOwn(FIELD_CATEGORIES,category)||category!=='all'&&!records.some(r=>r.category===category))category='all';
 const visible=records.filter(r=>category==='all'||r.category===category);
 return `<div class="field-records"><button class="field-record-back" data-records-journal>← Field journal</button><p class="inventory-hint">${records.length} ${records.length===1?'entry':'entries'} · Open a study to read your notes.</p>${records.length?`<nav class="field-record-filters" aria-label="Discovery categories">${Object.entries(FIELD_CATEGORIES).filter(([key])=>key==='all'||records.some(r=>r.category===key)).map(([key,name])=>`<button data-records="${key}" aria-pressed="${key===category}">${name}</button>`).join('')}</nav><div class="field-record-grid">${visible.map(r=>`<button class="field-record-card" data-record="${r.id}">${picture(r)}<span class="eyebrow">${esc(r.region)}</span><strong>${esc(r.name)}</strong></button>`).join('')}</div>`:'<p>No field records yet. Take a look around and examine something that catches your eye.</p>'}</div>`;
}
export function fieldRecordDetail(sim,id,category='all'){
 const r=fieldRecords(sim).find(r=>r.id===id);if(!r)return null;
 return `<div class="field-records"><button class="field-record-back" data-records="${Object.hasOwn(FIELD_CATEGORIES,category)?category:'all'}">← Discoveries</button><article class="field-record-detail">${picture(r,true)}<div><span class="eyebrow">${FIELD_CATEGORIES[r.category]} · ${esc(r.region)}</span><h3>${esc(r.name)}</h3><p>${esc(r.description)}</p><p class="field-record-caption">Recorded in your expedition’s journal.</p><button class="primary" data-secret="${r.id}">Revisit this place ↗</button></div></article></div>`;
}
