import {ITEM_CATALOG} from '../backpack/backpack.mjs';
import {inventoryItems} from '../backpack/backpack-view.mjs';
import {BIOMES} from '../world/world-data.mjs';
import {CONSTELLATIONS} from '../story/chapter-one/astronomy.mjs';
import {upgradeStatus} from '../flight/wing-upgrades.mjs';

// Small immutable ledgers, never positions or transient equip/animation state.
function ledger(sim,id){return {observatory:{...sim.observatory,compared:[...(sim.observatory?.compared||[])]},heights:{...sim.heights},coastal:{...sim.coastal},chapter:{...sim.chapterOne},epoch:sim.epoch,items:new Map(inventoryItems(sim,id).map(i=>[i.id,i.category==='supply'?i.quantity:1])),quests:{...sim.quests},constellations:[...(sim.secrets?.constellations||[])],observed:[...(sim.observed||[])],planet:!!sim.secrets?.planet,completed:!!sim.completed,workshop:upgradeStatus(sim)?.ready?upgradeStatus(sim).tier:0};}
const itemById=new Map(ITEM_CATALOG.map(i=>[i.id,i]));
const nextStep=(b,stage)=>[null,`Help the three work sites in ${b.name}.`,`Restore ${b.landmark}.`,`Return to ${b.npc} to celebrate.`][stage];
export function createDiscoveryTracker(){
 let previous=null,readyBefore=false;
 return {observe(sim,id,{ready=true}={}){
  const next=ledger(sim,id),reset=!previous||!ready||!readyBefore||previous.epoch!==next.epoch;
  readyBefore=ready;
  if(reset){previous=next;return {reset:true,notices:[]};}
  const notices=[];
  for(const [id,quantity]of next.items){const item=itemById.get(id),gain=quantity-(previous.items.get(id)||0);if(gain<=0)continue;
   // The handoff shows the folded wing and pocket keepsake together.
   if(!previous.quests.fernwood&&next.quests.fernwood&&(id==='trailwing'||id==='pinecone'))continue;
   // Returning both keys to the sleeve isn't a second gift from Eira.
   if(item.category==='key'&&previous.observatory.eira&&next.observatory.confirmed)continue;
   notices.push({key:`item:${id}`,kind:'item',itemId:id,title:item.name,quantity:item.category==='supply'?gain:0,label:id==='sailboard'&&next.chapter.sailStage===2?'Borrowed for Nori’s errand':item.category==='supply'?'Supplies gathered':item.category==='transport'?'Flight gear crafted':item.category==='keepsake'?'Keepsake found':'New in your backpack',detail:item.category==='key'?'From Eira · Signal Crown':item.category==='keepsake'?'Rowan’s record is tucked beside it.':item.landmark?`For ${item.landmark}`:id==='trail-provisions'?'Dried apple rings from a trail cache.':'Ready in your backpack.'});
  }
  if(next.observatory.compared.length>previous.observatory.compared.length)notices.push({key:'sky-comparison',kind:'discovery',itemId:'atlas',label:'Sky comparison recorded',title:'A moving mark',detail:'Kept with your sky records in the field journal.'});
  for(const b of BIOMES){const stage=next.quests[b.id]||0;if(stage<=(previous.quests[b.id]||0))continue;
   if(stage===3)notices.push({key:`waystone:${b.id}`,kind:'waystone',title:`${b.name} waystone`,label:'Fast travel unlocked',detail:`Return to ${b.npc} to celebrate.`,itemId:'journal'});
   else if(stage<3)notices.push({key:`objective:${b.id}`,kind:'objective',title:b.landmark,label:'New objective',detail:nextStep(b,stage),itemId:'journal'});
   // Stage four already awards an illustrated tool. No duplicate completion card.
  }
  if(next.workshop&&next.workshop!==previous.workshop)notices.push({key:'workshop',kind:'objective',label:'Crafting unlocked',title:next.workshop===1?'Canopywing':'Sunspindle paramotor',detail:`Visit ${next.workshop===1?'Jun':'Rook'} to build your new flight gear.`,itemId:next.workshop===1?'canopywing':'sunspindle'});
  for(const id of next.constellations)if(!previous.constellations.includes(id)){const pattern=CONSTELLATIONS.find(p=>p.id===id);notices.push({key:`stars:${id}`,kind:'discovery',label:'Constellation charted',title:pattern?.name||'Star pattern',detail:'Recorded in your star atlas.',itemId:'atlas'});}
  for(const id of next.observed)if(!previous.observed.includes(id)){const poi=sim.world.pois.find(p=>p.id===id);notices.push({key:`record:${id}`,kind:'discovery',label:'Field notes added',title:poi?.name||'New observation',detail:'Recorded in your living field journal.',itemId:'journal'});}
  if(next.chapter.sailStage===3&&previous.chapter.sailStage<3)notices.push({key:'board-earned',kind:'item',itemId:'sailboard',label:'Yours to keep',title:'Foldaway sailboard',detail:'The coast is yours to explore.'});
  if(next.chapter.ribbons!==previous.chapter.ribbons)notices.push({key:'wind-ribbon',kind:'objective',itemId:'canopywing',label:'Wind ribbon crossed',title:`${[1,2,4].filter(bit=>next.chapter.ribbons&bit).length}/3 ribbons`,detail:next.chapter.ribbons===7?'Land in the broad flower patch.':'Follow the next ribbon.'});
  if(next.chapter.landed&&!previous.chapter.landed)notices.push({key:'flower-landing',kind:'milestone',itemId:'canopywing',label:'Flight complete',title:'A soft landing',detail:'Jun’s ribbon flight is recorded in your journal.'});
  if(next.completed&&!previous.completed)notices.push({key:'restored',kind:'milestone',label:'Seven lights restored',title:'Chapter 1 complete',detail:'A little home everywhere. Keep exploring at your own pace.',itemId:'journal'});
  if(next.planet&&!previous.planet)notices.push({key:'aster',kind:'milestone',label:'World discovered',title:'Aster',detail:'A new destination in your star atlas.',itemId:'atlas'});
  for(const [key,title]of [['bearing','Ridge bearing'],['challenge','Changing response record']])if(next.heights[key]&&!previous.heights[key])notices.push({key:'heights:'+key,kind:'discovery',itemId:'journal',label:'Evidence recorded',title,detail:'Saved in your survey notes.'});
  for(const [key,title]of [['ledger','Coastal interval record'],['response','Reef response trace']])if(next.coastal[key]&&!previous.coastal[key])notices.push({key:'evidence:'+key,kind:'discovery',itemId:'journal',label:'Evidence recorded',title,detail:'Open the illustrated coast and reef notes in your journal.'});
  previous=next;return {reset:false,notices};
 }};
}

// A bounded, coalescing queue. Paused menus never consume reading time.
export function createNoticeQueue({duration=4200}={}){
 let pending=[],current=null,remaining=0;
 return {push(notices){for(const n of notices){const queued=pending.find(p=>p.key===n.key);if(queued){Object.assign(queued,{...n,quantity:(queued.quantity||0)+(n.quantity||0)});continue;}
   if(current?.key===n.key){current={...n,quantity:(current.quantity||0)+(n.quantity||0)};remaining=duration;continue;}
   if(pending.length>=64){const supply=pending.findIndex(p=>p.quantity>0);pending.splice(supply<0?0:supply,1);}
   pending.push({...n});
  }},advance(elapsed=0,paused=false){if(paused)return null;remaining-=Math.max(0,Math.min(elapsed,250));if(!current||remaining<=0){current=pending.shift()||null;remaining=duration;}return current;},clear(){pending=[];current=null;remaining=0;},get size(){return pending.length+(current?1:0);}};
}
