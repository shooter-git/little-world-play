import {ITEM_ART} from './item-art.mjs';
import {backpackContents,ITEM_CATALOG} from './backpack.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function inventoryItems(sim,id){
 const pack=backpackContents(sim,id),p=sim.players[id]||{};
 return ITEM_CATALOG.map(item=>{
  const state=[...pack.tools,...pack.transports,...pack.supplies,...pack.keepsakes].find(x=>x.id===item.id);
  const owned=item.category==='supply'?!!state?.quantity:item.category==='keepsake'?!!state:!!state?.owned;
  const active=item.id==='sailboard'?!!(p.sail?.active||p.sail?.parked):item.id==='lantern'?!!p.lanternOn:item.id==='camp'?!!p.camp:item.id==='charm'?!!p.diving&&!p.surfacing:!!state?.equipped;
  return {...item,...state,owned,active,parked:item.id==='sailboard'&&!!p.sail?.parked,quantity:state?.quantity||0,icon:`./assets/items/${item.id}.png`};
 }).filter(item=>item.owned);
}
const picture=(item,large=false)=>large?ITEM_ART[item.id].replace('inventory-art','inventory-portrait'):ITEM_ART[item.id];
const status=item=>item.id==='sailboard'?(item.active?(item.parked?'On the water':'In use'):'Packed away'):item.category==='supply'?`${item.quantity} available`:item.active?(item.category==='transport'?'Equipped':'Active'):'Collected';
function quickAction(item){
 if(item.category==='transport')return `<button class="inventory-quick" data-equip="${item.active?'none':item.id}" data-pack-quick data-quick-item="${item.id}" aria-pressed="${item.active}" aria-label="${item.active?'Stow':'Equip'} ${esc(item.name)}"><span>${item.active?'Stow':'Equip'}</span><span class="quick-switch" aria-hidden="true"></span></button>`;
 if(item.category!=='tool')return '';
 const toggle=['lantern','charm','camp','sailboard'].includes(item.id),verb=item.id==='sailboard'?(item.active?'Pack away':'Launch'):item.id==='lantern'?(item.active?'Extinguish':'Light'):item.id==='charm'?(item.active?'Surface':'Dive'):item.id==='camp'?(item.active?'Pack away':'Pitch'):'Use';
 return `<button class="inventory-quick" data-tool="${item.id}" data-pack-quick data-quick-item="${item.id}" ${toggle?`aria-pressed="${item.active}"`:''} aria-label="${verb} ${esc(item.name)}"><span>${item.id==='lantern'?(item.active?'Off':'On'):item.id==='camp'&&item.active?'Pack':verb}</span>${toggle?'<span class="quick-switch" aria-hidden="true"></span>':'<span aria-hidden="true">↗</span>'}</button>`;
}
function tile(item){return `<article class="inventory-cell"><button class="inventory-slot ${item.active?'is-active':''}" data-pack-item="${item.id}" aria-label="Examine ${esc(item.name)} · ${status(item)}">${picture(item)}${item.quantity?`<span class="inventory-badge">×${item.quantity}</span>`:item.active?'<span class="inventory-badge">✓</span>':''}<span class="inventory-name">${esc(item.name)}</span></button>${quickAction(item)}</article>`;}

function detail(item,sim,id){
 const p=sim.players[id]||{};
 let description=item.description,action='';if(item.id==='sailboard'&&sim.chapterOne?.sailStage===2)description='Borrowed from Nori. Secure both channel markers to earn it permanently. '+description;
 if(item.category==='keepsake')description='A keepsake from Rowan’s hidden trail. Pitch your foldaway campsite to display it.';
 if(item.category==='transport')action=`<button data-equip="${item.active?'none':item.id}" aria-pressed="${item.active}">${item.active?'Stow wing':'Equip wing'}</button>`;
 else if(item.owned&&item.category==='tool')action=`<button data-tool="${item.id}" ${['lantern','charm','camp','sailboard'].includes(item.id)?`aria-pressed="${item.active}"`:''}>${item.id==='sailboard'?(item.active?'Pack away':'Launch board'):item.id==='lantern'?(item.active?'Extinguish':'Light lantern'):item.id==='camp'?(item.active?'Pack camp':'Pitch camp'):item.id==='charm'?(item.active?'Rise to surface':p.surfacing?'Resume diving':'Dive'):item.verb}</button>${item.id==='camp'&&p.camp?'<button data-rest="night">Wait for night · shared world</button><button data-rest="morning">Wait for morning · shared world</button>':''}`;
 else if(item.id==='survey-sight')action='<button data-heights-notes>Read the survey notes</button>';
 else if(item.category==='attachment')action='<button data-coast-notes="read">Read the field notes</button>';
 else if(item.category==='supply')action=`<p class="pack-note">${item.quantity?'Used automatically by the activities that need them. Shared with your expedition.':'None left in your pack.'}</p>`;
 return `<button class="inventory-back" data-pack-back>← All items</button><article class="inventory-detail">${picture(item,true)}<div><span class="eyebrow">${status(item)}</span><h3>${esc(item.name)}</h3><p>${esc(description||'')}</p><div class="inventory-actions">${action.replace('<button ','<button class="primary" ')}</div></div></article>`;
}
export function backpackMarkup(sim,id,owner=false,selectedId=null,feedback=''){
 const items=inventoryItems(sim,id),selected=items.find(i=>i.id===selectedId),pack=backpackContents(sim,id);
 return `<div class="inventory-contents"><p id="backpack-feedback" class="pack-feedback" role="alert" aria-atomic="true" ${feedback?'':'hidden'}>${esc(feedback)}</p>${selected?detail(selected,sim,id):`<p class="inventory-hint">Tap an image to examine. Use its switch for quick access.</p>${[['tool','Travelling kit'],['transport','Flight gear'],['supply','Supplies'],['keepsake','Camp keepsakes'],['attachment','Instrument attachments'],['misc','Little things']].map(([category,title])=>{
 const visible=items.filter(i=>i.category===category);
 if(!visible.length)return '';
 return `<section class="inventory-compartment" aria-labelledby="inventory-${category}"><h3 id="inventory-${category}">${title}<span>${visible.length}</span></h3><div class="inventory-grid">${visible.map(tile).join('')}</div></section>`;
 }).join('')}`}${(sim.wingTier||0)>=2&&(!selected||selected.id==='sunspindle')?`<label class="pack-charge">Sunspindle charge <meter id="pack-charge" min="0" max="1" value="${pack.energy}"></meter><span id="pack-charge-label">${Math.round(pack.energy*100)}%</span></label>`:''}<footer class="pack-footer"><button class="pack-return" data-do="resume">Back to exploring <span aria-hidden="true">↗</span></button></footer></div>`;
}

// Only visible inventory state: no position, clock or animation churn.
export function backpackStateKey(sim,id){return JSON.stringify(inventoryItems(sim,id).map(i=>[i.id,i.active,i.parked,i.quantity]));}
