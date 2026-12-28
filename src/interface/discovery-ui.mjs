import {createDiscoveryTracker,createNoticeQueue} from './discovery-notices.mjs';
import {ITEM_ART} from '../art/item-art.mjs';
export function createDiscoveryUI({element,getSim,getId,isReady,isPaused}){
 const tracker=createDiscoveryTracker(),queue=createNoticeQueue();let last=performance.now(),painted='';
 const visibleRect=selector=>{const el=document.querySelector(selector);if(!el||el.hidden||getComputedStyle(el).display==='none')return null;const r=el.getBoundingClientRect();return r.width&&r.height?r:null;};
 function hide(){if(!element.hidden)element.hidden=true;}
 function observe(){const {reset,notices}=tracker.observe(getSim(),getId(),{ready:isReady()&&!document.hidden});if(reset)queue.clear();else queue.push(notices);}
 return {observe,update(){
  const now=performance.now(),elapsed=now-last;last=now;
  observe();
  const paused=!isReady()||document.hidden||isPaused();
  if(paused||!queue.size||element.closest?.('[data-cockpit]')){hide();return;}
  // Share the clear space above the action/context controls; keep top HUD untouched.
  const height=document.documentElement.clientHeight,width=document.documentElement.clientWidth;
  const upper=height<680&&height>width;
  if(upper&&!document.getElementById('toast').hidden){hide();return;}
  const desktop=matchMedia('(min-width:701px) and (not (pointer:coarse))').matches;
  const cardWidth=parseFloat(getComputedStyle(element).width)||Math.min(330,width-32),left=desktop?width-24-cardWidth:(width-cardWidth)/2;
  const crosses=r=>r&&r.left<left+cardWidth&&r.right>left;
  let floor=Math.min(height-24,...['.touch-controls','.desktop-controls','#context'].map(visibleRect).filter(crosses).map(r=>r.top));
  let ceiling=Math.max(0,...['.topbar','.compass','.expedition-instruments','#flight-instrument'].map(visibleRect).filter(crosses).map(r=>r.bottom))+12;
  for(const r of ['#mission','#toast'].map(visibleRect).filter(crosses)){if(r.top<height/2)ceiling=Math.max(ceiling,r.bottom+12);else floor=Math.min(floor,r.top);}
  // A translated or zoomed card may need more than two lines.
  // Defer the queue until it actually fits, including both gutters.
  if(floor-ceiling<60){hide();return;}
  const notice=queue.advance(element.hidden?0:elapsed);
  if(!notice){hide();return;}
  element.style.top=upper?ceiling+'px':'';
  element.style.bottom=upper?'':Math.max(24,height-floor+12)+'px';
  const key=JSON.stringify(notice);if(key!==painted){
   painted=key;element.replaceChildren();const art=document.createElement('span');art.className='discovery-art';art.setAttribute('aria-hidden','true');art.innerHTML=ITEM_ART[notice.itemId]||ITEM_ART.journal;
   const copy=document.createElement('span');copy.className='discovery-copy';const label=document.createElement('span');label.className='discovery-label';label.textContent=notice.label;const title=document.createElement('strong');title.textContent=notice.title+(notice.quantity?' ×'+notice.quantity:'');const detail=document.createElement('span');detail.className='discovery-detail';detail.textContent=notice.detail;copy.append(label,title,detail);element.append(art,copy);element.dataset.notice=notice.key;
  }
  if(element.hidden)element.hidden=false;
  const box=element.getBoundingClientRect();
  if(box.top<ceiling||box.bottom>floor-5)hide();
 },clear(){queue.clear();hide();}};
}
