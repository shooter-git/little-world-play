import {BIOMES} from './world-data.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const FIELD_CATEGORIES={all:'All',plants:'Plants',wildlife:'Wildlife',places:'Places'};
const studies={
 'fernwood-observation':['deer','Fernwood deer','I nearly took the antlers for a sapling. Two new leaves at the tips, and a whole scattering of sunlight down the back.'],
 'clover-observation':['rabbit','Clover rabbit','The ears came up above the grass first. Then the nose. A moment later, just a flash of white tail.'],
 'sunstone-observation':['fox','Sunstone fox','Dark feet against warm sand. I could follow that pale tail long after I lost sight of the fox.'],
 'shell-observation':['turtle','Shell Cove turtle','From above, the amber crescents curve around the rim of the shell. Each marks a separate plate.'],
 'tideglass-observation':['reef-turtle','Reef turtle','At eye level I caught the little gold marks on the cheeks. The foreflippers fold back on the return stroke.'],
 'ember-observation':['mountain-fox','Mountain fox','Up here the wind catches the pale ruff under the chin. The dark stockings almost disappear against the stone.'],
 'northlight-observation':['penguin','Northlight penguin','Two swept feathers on the crown. The feet and the little patch at the throat are nearly the same shade of gold.'],
 'shell-marine-observation':['reef-fish','Reef fish','A turn in the water and the scales flash from green to blue. The fins are so thin I can see right through them.'],
 'tideglass-marine-observation':['shoal','Shoal at the reef','I tried to draw the whole shoal. By the time I had three fish on the page, they had traded places again.'],
 'shell-coast-watch':['shore','Quiet landing beach','A sheltered curl of sand. From the water, the leaning palms show where the beach begins.','places'],
 'tideglass-coast-watch':['reef','Outer reef lookout','The gaps between the coral heads are full of movement. It takes a little while for my eyes to follow it.','places'],
 'reef-ravine-observation':['glassfin','Glassfin shelter','Glassfins exchange places in the lee of the coral as the current changes. A sheltered side ravine loops back toward the listening well.'],
 'ridge-nest':['cliff-swallows','Cliff swallow hollow','Cliff swallows build in the sheltered hollow, leave on rising air and return behind the wind screen.']
};
export function fieldRecords(sim){
 const entries=[];
 for(const id of new Set(sim.observed||[])){
  const p=sim.world.pois.find(p=>p.id===id);
  const region=p&&BIOMES.find(b=>b.id===p.region)?.name;
  if(!region)continue;
  const study=Object.hasOwn(studies,id)?studies[id]:null;
  if(!study&&p.kind!=='specimen'&&p.kind!=='landscape')continue;
  const [key,name,description,category='wildlife']=study||[p.model,p.name,p.description,p.kind==='specimen'?'plants':p.category];
  const base='./assets/field-records/'+key;
  entries.push({id,name,category,region,description,thumbnail:base+'-thumb.webp',art:base+'-study.webp'});
 }
 return entries;
}
function picture(r,large=false){
 const size=large?418:178;
 return `<img src="${large?r.art:r.thumbnail}" width="${size}" height="${size}" alt="${large?esc(r.name)+' · field illustration':''}" loading="${large?'eager':'lazy'}" decoding="async">`;
}
export function fieldRecordsSummary(sim){
 const records=fieldRecords(sim);
 const last=records.at(-1);
 return `<section class="chapter field-record-summary"><h3>Field records</h3>${last?`<button class="field-record-entry" data-records="all"><span class="field-record-preview" aria-hidden="true">${picture(last)}</span><span><strong>Your discoveries</strong><small>${records.length} ${records.length===1?'study':'studies'} · Latest entry<br>${esc(last.name)}</small></span><span aria-hidden="true">↗</span></button>`:'<p>A space for things you notice along the way. Your discoveries will appear here.</p>'}</section>`;
}
const filter=(records,key)=>key==='all'?records:records.filter(r=>r.category===key);
export function fieldRecordsMarkup(sim,category='all'){
 const records=fieldRecords(sim);
 if(!Object.hasOwn(FIELD_CATEGORIES,category)||!filter(records,category).length)category='all';
 const visible=filter(records,category);
 const buttons=Object.entries(FIELD_CATEGORIES).map(([key,name])=>{
  const count=filter(records,key).length;
  return count?`<button data-records="${key}" aria-pressed="${key===category}">${name} <span>${count}</span></button>`:'';
 }).join('');
 const cards=visible.map(r=>`<button class="field-record-card" data-record="${r.id}">${picture(r)}<span class="eyebrow">${esc(r.region)}</span><strong>${esc(r.name)}</strong></button>`).join('');
 return `<div class="field-records"><button class="field-record-back" data-records-journal>← Field journal</button>${records.length?`<nav class="field-record-filters" aria-label="Discovery categories">${buttons}</nav><div class="field-record-grid">${cards}</div>`:'<p>No field records yet. Take a look around and examine something that catches your eye.</p>'}</div>`;
}
export function fieldRecordDetail(sim,id,category='all'){
 const records=fieldRecords(sim),r=records.find(r=>r.id===id);
 if(!r)return null;
 if(category!==r.category)category='all';
 const group=filter(records,category),i=group.indexOf(r),n=group.length;
 const turn=(delta,label,glyph)=>`<button data-step="${label}" data-record="${group[(i+delta+n)%n].id}" aria-label="${label==='next'?'Next':'Previous'} study">${glyph}</button>`;
 const pager=n>1?`<span class="study-turn">${turn(-1,'previous','←')}<span aria-live="polite">${i+1} / ${n}</span>${turn(1,'next','→')}</span>`:'';
 return `<div class="field-records"><nav class="study-index" aria-label="Field studies"><button class="field-record-back" data-records="${category}">← Index</button>${pager}</nav><article class="field-record-detail">${picture(r,true)}<div><span class="eyebrow">${FIELD_CATEGORIES[r.category]} · ${esc(r.region)}</span><h3 aria-live="polite">${esc(r.name)}</h3><p>${esc(r.description)}</p><button class="primary" data-secret="${r.id}">Set waypoint ↗</button></div></article></div>`;
}
