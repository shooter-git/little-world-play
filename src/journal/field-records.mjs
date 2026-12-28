import {BIOMES} from '../world/world-data.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const FIELD_CATEGORIES={all:'All',plants:'Plants',wildlife:'Wildlife',places:'Places'};
const studies={
 "fernwood-observation":["deer", "Fernwood Deer", "I nearly mistook the antlers for a birch shoot. Two new leaves caught on the tines, and a whole spill of sunlight down its spine. It watched me long enough to decide I wasn’t worth running from.", "wildlife"],
 "clover-observation":["rabbit", "Clover Rabbit", "Two tall ears came up above the clover first, twitching independently. Then a damp nose. One shift of my boot heel and all I had left to draw was a flash of white tail.", "wildlife"],
 "sunstone-observation":["fox", "Sunstone Fox", "Dark soot-colored paws against bright sandstone. Even after the coat vanished into the scrub, I could still track that pale brush bobbing along the dry ridge.", "wildlife"],
 "shell-observation":["turtle", "Shell Cove Turtle", "Seen straight down from the jetty, amber crescents curve cleanly along the shell’s rim—every scute outlined like stained glass laid in lead.", "wildlife"],
 "tideglass-observation":["reef-turtle", "Reef Turtle", "Underwater at eye level, I caught tiny flecks of gold along its cheeks I completely missed from the pier. On the recovery stroke it folds both foreflippers neatly back against its sides like a glider tucking wings.", "wildlife"],
 "ember-observation":["mountain-fox", "Mountain Fox", "Up on the basalt rim, cold gusts whip the pale ruff under its chin. Its dark legs practically disappear against volcanic stone—only the bright eyes give it away.", "wildlife"],
 "northlight-observation":["penguin", "Northlight Penguin", "Two swept crest feathers slicked back against the snowwind. Both feet and the crescent patch at its throat are nearly the exact warm gold of Eira’s brass lenses.", "wildlife"],
 "shell-marine-observation":["reef-fish", "Reef Fish", "One quick turn in the sun and its scales snap from sea-green to electric blue. The tail fin is stretched so thin I could read the sand grains right through it.", "wildlife"],
 "tideglass-marine-observation":["shoal", "Shoal at the Reef", "I tried to sketch the whole shoal at once. By the time I had three fish roughed onto the page, every single one of them had traded places again.", "wildlife"],
 "fernwood-flora-observation":[null, "Lantern Fern", "Curled fiddleheads tucked right inside Whisperfall’s spray. Every frond traps beads of cold mist until the tips sag and drip back onto the moss.", null],
 "shell-flora-observation":[null, "Saltglass Bloom", "Tough white petals growing straight out of salt-crusted gravel where nothing else bothers. I sat beside a patch till dusk and watched every head swivel slowly toward the fading western light.", null],
 "tideglass-flora-observation":[null, "Mooncap Colony", "Pale blue caps clustered beneath a damp overhang. I timed their faint pulse against my own wrist—slower than a heartbeat, completely unhurried.", null],
 "shell-coast-watch":["shore", "Quiet Landing Beach", "A sheltered crescent of pale sand tucked behind the headland. Coming back across dark water on the sailboard, those leaning palms were the first solid shapes I could pick out before the surf.", "places"],
 "tideglass-coast-watch":["reef", "Outer Reef Lookout", "At first glance the night reef looks empty. Hold still for thirty seconds and every crack between the coral heads wakes up. It takes patience for your eyes to catch the traffic.", "places"],
 "reef-ravine-observation":["glassfin", "Glassfin Shelter", "In the calm pocket behind the coral fold, glassfins trade ranks whenever the surge shifts—front row peeling back while the rear row steps into the current. A quiet side ravine loops straight back toward the listening well.", "wildlife"],
 "ridge-nest":["cliff-swallows", "Cliff Swallow Hollow", "Tucked inside a weathered stone niche right behind Jun’s windscreen, a pair of swallows launch straight into the rising thermal and drop cleanly back into the calm pocket without beating a wing.", "wildlife"],
 "kelp-observation":[null, "The Kelp Passage", "Tall kelp stalks bend together like wind in tall wheat. I drifted through the open arches between their holdfasts and found dozens of tiny fry resting peacefully behind every thick stem.", null],
 "anemone-observation":[null, "Tide Anemones", "Reach too close and the whole violet cluster snaps tight into smooth stone knuckles. Pull back half a yard and wait—one by one, the tentacles unfurl again. A whole garden with strict ideas about personal space.", null],
 "ray-observation":[null, "Sandwing Feeding Ground", "Broad pale rays skimming inches off the sand, banking cleanly whenever they turn. They gave me wide berth while I kicked past, then drifted straight back to the exact same patch the moment I hung still.", null],
 "lanternfish-observation":[null, "The Lanternfish Vault", "With my shutter wide open, the cavern looked empty—just nervous pinpricks hugging the far wall. The instant I dimmed the flame to an ember, dozens of glowing bellies drifted close until I was floating inside a pocket of stars.", null],
 "jelly-observation":[null, "Moonbell Chimney", "Past the rear mouth of the vault, translucent moonbells pulse up through a narrow column of warm rising water. I let go and rode the gentle updraft halfway to the sun before kicking sideways back into still water.", null],
 "lamp-rest-observation":[null, "A Lamp Rest in the Dark", "A worn iron lamp-hook, a strap mended with a double-hitch knot, and three shallow strokes scored into the rock. That same mended knot appears in the corner of Rowan’s coast sketch. They hung Mira’s lamp on this wall and sat in the dark long enough to watch the vault breathe.", null],
 "mountain-garden-observation":[null, "The Sheltered Alpine Garden", "Three paces apart, two different worlds. On the exposed basalt lip, grass lies beaten flat by the gale; tucked behind a knee-high ring of stones, tiny violet stems stand completely motionless.", null],
 "mountain-echo-observation":[null, "The Answering Ledge", "One soft whistle across the cleft comes back sharp from the opposite cliff—followed a heartbeat later by a quieter answer from a wall I can’t even see. Up here, the mountain never replies from just one place.", null],
 "mountain-birds-observation":[null, "Cloudpetrel Saddle", "Pale mountain birds riding warm air straight up the dark rock face, wheeling effortlessly back onto the sheltered saddle. I stood still against the stone and watched three generations of wind- riders land ten feet from my boots.", null],
 "mountain-rest-observation":[null, "The Traveller’s Shelter", "A low dry-stone windbreak, a driven lamp peg, and a patched blue strip of cloth bound with the exact double-hitch knot from the coast. From this crouch, all of Aven’s old instruments sit spread out far below like pins on a map.", null],
 "mountain-summit-observation":[null, "The Long View", "From this height, sea, orchard ridge, and basalt fall into a single map. Rowan’s route stops looking frantic up here. Every camp they built was chosen for one reason: a sheltered place to sit still and watch the horizon.", null]
};
export function fieldRecords(sim){
 const entries=[];
 for(const id of new Set(sim.observed||[])){
  const p=sim.world.pois.find(p=>p.id===id);
  const region=p&&BIOMES.find(b=>b.id===p.region)?.name;
  if(!region)continue;
  const study=Object.hasOwn(studies,id)?studies[id]:null;
  if(!study&&p.kind!=='specimen'&&p.kind!=='landscape')continue;
  const [model,title,description,group]=study||[p.model,p.name,p.description];
  const name=p.name?.toLowerCase()===title.toLowerCase()?p.name:title==='Glassfin Shelter'?'Glassfin shelter':title;
  const key=model||p.model,category=group||(p.kind==='specimen'?'plants':p.category);
  const base='./assets/field-records/'+key;
  entries.push({id,name,category,region,description,thumbnail:base+'-thumb.webp',art:base+'-study.webp'});
 }
 return entries;
}
function picture(r,large=false){
 const size=large?418:178;
 return `<img src="${large?r.art:r.thumbnail}" width="${size}" height="${size}" alt="${large?esc(r.name)+(r.id==='shell-flora-observation'?' · salt-tolerant flower':' · field illustration'):''}" loading="${large?'eager':'lazy'}" decoding="async">`;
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
 const index=Object.keys(studies).indexOf(id);
 const section=['The First Sightings','From Shore to Summit','Gold and Green','Specimens','Along the Coast','Wind and Reef','Below the Shelf','Stone and Shelter','Above the Instruments'][Math.floor(index/3)];
 const label=section?`Study ${String(index+1).padStart(2,'0')} · ${section}`:FIELD_CATEGORIES[r.category];
 const turn=(delta,label,glyph)=>`<button data-step="${label}" data-record="${group[(i+delta+n)%n].id}" aria-label="${label==='next'?'Next':'Previous'} study">${glyph}</button>`;
 const pager=n>1?`<span class="study-turn">${turn(-1,'previous','←')}<span aria-live="polite">${i+1} / ${n}</span>${turn(1,'next','→')}</span>`:'';
 return `<div class="field-records"><nav class="study-index" aria-label="Field studies"><button class="field-record-back" data-records="${category}">← Index</button>${pager}</nav><article class="field-record-detail">${picture(r,true)}<div><span class="eyebrow">${label} · ${esc(r.region)}</span><h3 aria-live="polite">${esc(r.name)}</h3><p>${esc(r.description)}</p><button class="primary" data-secret="${r.id}">Set waypoint ↗</button></div></article></div>`;
}
