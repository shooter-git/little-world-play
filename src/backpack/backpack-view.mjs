import {campHorizon} from './campsite-ui.mjs';
import {campNearby} from './campsite.mjs';
import {SECRET_TEXT} from '../story/secrets.mjs';
import {ITEM_ART} from '../art/item-art.mjs';
import {backpackContents,ITEM_CATALOG} from './backpack.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function inventoryItems(sim,id){
 const pack=backpackContents(sim,id),p=sim.players[id]||{};
 return ITEM_CATALOG.map(item=>{
  const state=[...pack.keys,...pack.records,...pack.tools,...pack.transports,...pack.supplies,...pack.keepsakes].find(x=>x.id===item.id);
  const owned=item.category==='supply'?!!state?.quantity:item.category==='keepsake'?!!state:!!state?.owned;
  const active=item.id==='sailboard'?!!(p.sail?.active||p.sail?.parked):item.id==='lantern'?!!p.lanternOn:item.id==='camp'?!!p.camp:item.id==='charm'?!!p.diving&&!p.surfacing:!!state?.equipped;
  return {...item,...state,owned,active,parked:item.id==='sailboard'&&!!p.sail?.parked,quantity:state?.quantity||0,icon:`./assets/items/${item.id}.png`};
 }).filter(item=>item.owned);
}
const picture=(item,large=false)=>large?ITEM_ART[item.id].replace('inventory-art','inventory-portrait'):ITEM_ART[item.id];
const status=item=>item.category==='record'?'Expedition papers':item.category==='key'?'From Eira · Northlight':item.id==='sailboard'?(item.active?(item.parked?'On the water':'In use'):'Packed away'):item.category==='supply'?(item.region?`Expedition · ${item.quantity} of 3 gathered`:`${item.quantity} in the pack`):item.active?(item.category==='transport'?'Equipped':'Active'):'Collected';
function quickAction(item){
 if(item.category==='transport')return `<button class="inventory-quick" data-equip="${item.active?'none':item.id}" data-pack-quick data-quick-item="${item.id}" aria-pressed="${item.active}" aria-label="${item.active?'Stow':'Equip'} ${esc(item.name)}"><span>${item.active?'Stow':'Equip'}</span><span class="quick-switch" aria-hidden="true"></span></button>`;
 if(item.category!=='tool')return '';
 const toggle=['lantern','charm','camp','sailboard'].includes(item.id),verb=item.id==='sailboard'?(item.active?'Pack away':'Launch'):item.id==='lantern'?(item.active?'Extinguish':'Light'):item.id==='charm'?(item.active?'Surface':'Dive'):item.id==='camp'?(item.active?'Pack away':'Pitch'):item.id==='journal'?'Read':'Use';
 return `<button class="inventory-quick" data-tool="${item.id}" data-pack-quick data-quick-item="${item.id}" ${toggle?`aria-pressed="${item.active}"`:''} aria-label="${verb} ${esc(item.name)}"><span>${item.id==='lantern'&&item.active?'Put out':(item.id==='camp'||item.id==='sailboard')&&item.active?'Pack':verb}</span>${toggle?'<span class="quick-switch" aria-hidden="true"></span>':'<span aria-hidden="true">↗</span>'}</button>`;
}
function tile(item){return `<article class="inventory-cell"><button class="inventory-slot ${item.quantity?'has-count ':''}${item.active?'is-active':''}" data-pack-item="${item.id}" aria-label="Examine ${esc(item.name)} · ${status(item)}">${picture(item)}${item.quantity?`<span class="supply-count" aria-hidden="true">${item.region?`${item.quantity} / 3`:`×${item.quantity}`}</span>`:item.active?'<span class="inventory-badge">✓</span>':''}<span class="inventory-name">${esc(item.name)}</span></button>${quickAction(item)}</article>`;}
const foldedArt={
 trailwing:'./assets/items/trailwing-folded.webp',
 canopywing:'./assets/items/canopywing-folded.webp',
 sunspindle:'./assets/items/sunspindle-folded.webp'
};
function equipmentPortrait(item){
 if(item.id==='camp')return `<div class="inventory-portrait flight-study"><figure><img src="./assets/items/camp-folded.webp" width="416" height="416" alt="Jun’s rolled shelter" draggable="false"><figcaption>Rolled up</figcaption></figure><figure>${picture(item)}<figcaption>At camp</figcaption></figure></div>`;
 const folded=foldedArt[item.id];
 if(!folded)return picture(item,true);
 const replay=item.id==='trailwing'?'<button type="button" data-unfold>▶ Watch it open</button>':'';
 return `<div class="inventory-portrait flight-study">
  <figure><img src="${folded}" width="416" height="416" alt="${esc(item.name)} strapped to the pack" draggable="false"><figcaption>${item.active?'On your pack':'Folded'}</figcaption></figure>
  <figure>${picture(item)}<figcaption>In flight</figcaption></figure>${replay}
 </div>`;
}
function detail(item,sim,id,back){
 const p=sim.players[id]||{};
 let description=item.description,action='';if(item.id==='sailboard'&&sim.chapterOne?.sailStage===2)description='Borrowed from Nori. Secure both channel markers to earn it permanently. '+description;
 if(item.id==='journal')description='Rowan drew a cedar sprig on the first page. I’ll keep my trail notes and discoveries here.';
 if(item.id==='pinecone'&&sim.quests?.fernwood){
  const d=sim.departure;
  description='I found this dry pinecone in the corner pocket of Rowan’s pack.'+(d?.flags?.includes('course')?(d.flags.includes('complete')&&d.observations?.ridgeLit?' Beside it on Wayfarer’s dash are Mira’s cedar sprig and the brass handle from her lamp.':d.crew?.[id]?.keepsakes&1?' Mira’s fresh cedar sprig rests beside it on the dash.':' I’m carrying Mira’s fresh cedar sprig, too.'):'');
 }
 if(item.category==='transport'&&item.active){
  const folded=['The teal silk is the folded wing. Red twine holds the cracked left spar together.',
   'The gold folds are the tips of the canopy.',
   'The blue housings hold the folded blades.'][item.tier];
  description=folded+' The blue roll on top is Rowan’s camp blanket.'+
   (item.id==='trailwing'&&!sim.wingTier?'':' '+description);
 }
 if(item.id==='trailwing'&&sim.quests?.fernwood&&!sim.wingTier)description+=(item.active?'':' The left spar is damaged.')+' Ask Jun before a high drop.';
 if(item.id==='cell')description='The brass is warm against my palm. The green crystal inside powers the old signal stations.';
 if(item.category==='key'&&!sim.observatory?.confirmed){
  action='<button data-secret="northlight-secret">Mark Signal Crown ↗</button>';
 }
 if(item.category==='record'){
  const o=sim.observatory;
  const entry=item.id==='trace-original'?'0 · 2 · 5 · 8':item.id==='trace-altered'?'0 · 3 · 5 · 9':'';
  if(entry)action='<p class="supply-target">Knocks on the strip · '+entry+'</p>';
  if(item.id==='crown-recording'&&!o.reported)action='<button data-secret="northlight-npc">Find Eira ↗</button>';
 }
 if(item.category==='keepsake'){
  // The keepsake and the journal share the same earned record. Opening
  // the pack cannot reveal a record the expedition hasn't discovered.
  const site=sim.world.pois.find(q=>q.id===item.region+'-secret');
  const [number,...parts]=SECRET_TEXT[item.region].split(' · ');
  const words=parts.pop(),place=parts.join(' · ');
  description=site.name+' · '+place;
  action=`<blockquote class="pack-memory"><cite>Rowan · ${esc(number)}</cite>${esc(words)}</blockquote>
   <p class="pack-note">${p.camp?'On display beside your tent.':'Pitch camp to display it beside your tent.'}</p>
   <button data-secret="${site.id}">Return to this place ↗</button>`;
 }
 if(item.category==='transport')action=`<button data-equip="${item.active?'none':item.id}" aria-pressed="${item.active}">${item.active?'Stow wing':'Equip wing'}</button>`;
 else if(item.owned&&item.category==='tool')action=`<button data-tool="${item.id}" ${['lantern','charm','camp','sailboard'].includes(item.id)?`aria-pressed="${item.active}"`:''}>${item.id==='sailboard'?(item.active?'Pack away':'Launch board'):item.id==='lantern'?(item.active?'Extinguish':'Light lantern'):item.id==='camp'?(item.active?'Pack camp':'Pitch camp'):item.id==='charm'?(item.active?'Rise to surface':p.surfacing?'Resume diving':'Dive'):item.verb}</button>${item.id==='camp'&&campNearby(sim,id,id)?campHorizon(id):''}`;
 else if(item.id==='survey-sight')action='<button data-heights-notes>Read the survey notes</button>';
 else if(item.category==='attachment')action='<button data-coast-notes="read">Read the field notes</button>';
 else if(item.category==='supply'){
  if(!item.region)action='<p class="pack-note">Keep these in the pack. There’s no need to feed the animals.</p>';
  else{
   const ready=sim.quests[item.region]===2;
   const next=sim.world.resources.find(site=>site.region===item.region&&!sim.workProgress[site.id].complete);
   const target=ready?item.landmark:next?.name;
   action=`<p class="supply-target">${ready?'Ready for':'Next stop'} · ${esc(target||item.landmark)}</p>`;
   if(target&&(ready||sim.quests[item.region]===1))action+=`<button data-track="${item.region}">Set waypoint ↗</button>`;
  }
 }
 return `<button class="inventory-back" data-pack-back>← ${back}</button><article class="inventory-detail">${equipmentPortrait(item)}<div><span class="eyebrow">${status(item)}</span><h3>${esc(item.name)}</h3><p>${esc(description||'')}</p><div class="inventory-actions">${action.replace('<button ','<button class="primary" ')}</div></div></article>`;
}
const pockets=[
 ['kit','Kit',[['key','Signal Crown'],['record','Expedition papers'],['tool','Travelling kit'],['attachment','Instrument attachments']]],
 ['flight','Flight',[['transport','Flight gear']]],
 ['finds','Finds',[['supply','Supplies'],['keepsake','Camp keepsakes'],['misc','Little things']]]
];
function charge(energy){
 return `<label class="pack-charge">Sunspindle charge <meter id="pack-charge" min="0" max="1" value="${energy}"></meter><span id="pack-charge-label">${Math.round(energy*100)}%</span></label>`;
}
export function backpackMarkup(sim,id,owner=false,selectedId=null,feedback='',pocket='all'){
 const items=inventoryItems(sim,id),selected=items.find(i=>i.id===selectedId);
 const available=pockets.filter(([, ,groups])=>groups.some(([category])=>items.some(i=>i.category===category)));
 const indexed=items.length>4&&available.length>1;
 const current=indexed&&available.find(([key])=>key===pocket);
 const active=current?current[0]:'all';
 const flight=items.some(i=>i.id==='sunspindle')?charge(backpackContents(sim,id).energy):'';
 const alert=`<p id="backpack-feedback" class="pack-feedback" role="alert" aria-atomic="true" ${feedback?'':'hidden'}>${esc(feedback)}</p>`;
 const footer='<footer class="pack-footer"><button class="pack-return" data-do="resume">Back to exploring <span aria-hidden="true">↗</span></button></footer>';
 if(selected)return `<div class="inventory-contents">${alert}${detail(selected,sim,id,current?current[1]:'All items')}${selected.id==='sunspindle'?flight:''}${footer}</div>`;
 const index=indexed?`<nav class="pack-index" aria-label="Backpack pockets">${[['all','All'],...available].map(([key,title])=>
  `<button data-pack-pocket="${key}" aria-pressed="${active===key}">${title}</button>`).join('')}</nav>`:'';
 const compact=items.length<=4;
 const groups=(current?[current]:available).flatMap(([, ,sections])=>sections);
 // Keep the wings directly below the tools in the combined view.
 const order=['key','record','tool','transport','supply','keepsake','attachment','misc'];
 groups.sort(([a],[b])=>order.indexOf(a)-order.indexOf(b));
 const sections=compact?`<section class="inventory-compartment first-kit" aria-label="Your items"><div class="inventory-grid">${items.map(firstSlot).join('')}</div>${flight}</section>`:
  groups.map(([category,title])=>{
   const visible=items.filter(i=>i.category===category);
   if(!visible.length)return '';
   return `<section class="inventory-compartment" aria-labelledby="inventory-${category}"><h3 id="inventory-${category}">${title}<span>${visible.length}</span></h3><div class="inventory-grid">${visible.map(tile).join('')}</div>${category==='transport'?flight:''}</section>`;
  }).join('');
 return `<div class="inventory-contents">${index}${alert}${sections}${footer}</div>`;
}

// Until the other pockets open, show the two shapes of the same glider.
function firstSlot(item){
 if(item.id!=='trailwing')return tile(item);
 const where=item.active?'On your pack':'Stowed';
 return `<article class="inventory-cell first-wing">
  <button class="inventory-slot" data-pack-item="trailwing" aria-label="Examine ${esc(item.name)} · ${where}">
   <span class="wing-pair" aria-hidden="true">
    ${item.active?`<img class="inventory-art" src="${foldedArt.trailwing}" width="416" height="416" alt="" draggable="false">
    <span>→</span>`:''}${picture(item)}
   </span>
   <span class="inventory-name">${esc(item.name)}</span>
   <span class="wing-state">${item.active?'Folded on both sides of your pack':'Packed away'}</span>
  </button>
  ${quickAction(item)}
 </article>`;
}

// Only visible inventory state: no position, clock or animation churn.
export function backpackStateKey(sim,id){return JSON.stringify([campNearby(sim,id,id),sim.quests?.fernwood,sim.departure?.flags?.length,sim.departure?.crew?.[id]?.keepsakes,sim.departure?.observations?.ridgeLit,inventoryItems(sim,id).map(i=>[i.id,i.active,i.parked,i.quantity])]);}

// Replay a short rig study only on request. No changes to the equipped wing.
export async function unfold(button,label=button){
 const box=label===button?button.parentElement:button,prior=box.querySelector('.wing-film');
 function reset(){label.textContent='▶ Watch it open'}
 if(prior){prior.getAnimations({subtree:true}).forEach(a=>a.cancel());prior.remove();reset();return}
 const art=new Image(),strip=document.createElement('span'),film=document.createElement('span');
 strip.className='wing-film';
 strip.setAttribute('aria-hidden','true');
 strip.append(film);box.append(strip);
 label.textContent='Close preview';
 art.src='./assets/items/unfold.webp';
 try{await art.decode()}catch{
  if(strip.isConnected){strip.remove();label.textContent='Retry preview'}
  return;
 }
 if(!strip.isConnected)return;
 film.style.backgroundImage='url('+art.src+')';
 const frames=Array.from({length:16},(_,i)=>({backgroundPosition:`${i%4*100/3}% ${(i>>2)*100/3}%`,easing:'steps(1,end)'}));
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!film.animate){
  film.style.backgroundPosition=frames[4].backgroundPosition;
  return;
 }
 const a=film.animate(frames,{duration:1800,delay:200,endDelay:700,fill:'both'});
 try{await a.finished}catch{}
 if(strip.isConnected){strip.remove();reset()}
}
