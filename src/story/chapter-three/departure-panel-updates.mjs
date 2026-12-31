import {atHollow} from './departure.mjs';
// Track presentation state independently of continuously changing flight telemetry.
export function departurePanelKey(sim,id){
  const d=sim.departure,c=d?.crew[id],f=d?.flight.players[id],w=d?.workshop;
  return JSON.stringify([d?.flags,d?.begun,d?.records,d?.observations?.bail,d?.observations?.firstFlash,d?.observations?.signalAge!=null,d?.observations?.ridgeLit,d?.observations?.asterField,d?.observations?.crownMounted,d?.observations?.drawing,d?.observations?.rack,d?.observations?.drive,c?.keepsakes,atHollow(f),f?.records?.length,d?.bench,d?.pad,!d?.flags.includes('yard')&&Object.values(d?.crew||{}).some(c=>c.working==='lift'),d?.arrangement,d?.route,d?.course,w?.formed,w?.hoisted,w?.rolled,w?.jaw,w?.bends.map(Math.round),c?.active,c?.working,(!d?.flags.includes('frame')||d?.flags.includes('coast')&&!d.flags.includes('pack-rig'))&&Object.keys(d.crew).some(k=>k!==id&&d.crew[k].working),c?.assist,c?.reference,c?.changed,c?.flightTest,c?.stationRecords,f?.mode,f?.world,f?.stage,f?.packFolded]);
}

// Keep controls alive across receipts/snapshots; never move them under a held tap.
const identity=node=>node.nodeType===1
  ? [node.tagName,...['data-departure','data-do','data-secret','data-milestone','data-leaf'].map(a=>node.getAttribute(a)||'')].join(':')
  : String(node.nodeType);
function reconcile(parent,next){
  let cursor=parent.firstChild;
  for(const incoming of [...next.childNodes]){
    let node=cursor;
    if(!node||identity(node)!==identity(incoming)){
      node=[...parent.childNodes].slice(cursor?[...parent.childNodes].indexOf(cursor):parent.childNodes.length).find(n=>identity(n)===identity(incoming));
      if(node)parent.insertBefore(node,cursor);
      else{node=incoming.cloneNode(true);parent.insertBefore(node,cursor);cursor=node.nextSibling;continue;}
    }
    if(node.nodeType===1){
      for(const attr of [...node.attributes])if(!incoming.hasAttribute(attr.name)){
        // Open state belongs to the reader. An arriving co-op observation
        // must not collapse or reassign a leaf already being read.
        if(attr.name==='open'&&node.hasAttribute('data-leaf'))continue;
        node.removeAttribute(attr.name);
      }
      for(const attr of [...incoming.attributes])if(node.getAttribute(attr.name)!==attr.value)node.setAttribute(attr.name,attr.value);
      reconcile(node,incoming);
    }else if(node.nodeValue!==incoming.nodeValue)node.nodeValue=incoming.nodeValue;
    cursor=node.nextSibling;
  }
  while(cursor){const next=cursor.nextSibling;cursor.remove();cursor=next;}
}
export function createDeparturePanelUpdates(root,isCurrent){
  const held=new Set(),view=root.ownerDocument.defaultView;let pending=null,timer=null;
  function flush(){
    if(held.size||!pending)return;
    const update=pending;pending=null;if(!isCurrent())return;
    const template=root.ownerDocument.createElement('template');template.innerHTML=update.html;
    const reader=root.querySelector('details[data-leaf][open]:focus-within')||
      [...root.querySelectorAll('details[data-leaf][open]')].find(n=>n.getBoundingClientRect().bottom>root.getBoundingClientRect().top);
    const top=reader?.getBoundingClientRect().top;
    reconcile(root,template.content);update.applied?.();
    if(reader?.isConnected)root.scrollTop+=reader.getBoundingClientRect().top-top;
  }
  function down(e){if(isCurrent()){clearTimeout(timer);held.add(e.pointerId);}}
  // Allow pointerup to dispatch its click before reconciling queued markup.
  function end(e){held.delete(e.pointerId);clearTimeout(timer);timer=setTimeout(flush,0);}
  function cancel(){held.clear();clearTimeout(timer);timer=setTimeout(flush,0);}
  // Opening a page at the foot of the scroll area should reveal its
  // contents. Keep the title visible when the page is taller than the panel.
  function reveal(event){
    const leaf=event.target;
    if(!isCurrent()||!leaf.open||!leaf.hasAttribute('data-leaf'))return;
    const page=leaf.getBoundingClientRect(),port=root.getBoundingClientRect();
    if(page.bottom>port.bottom-10||page.top<port.top)root.scrollTop+=page.top-port.top-10;
  }
  root.addEventListener('toggle',reveal,true);
  root.addEventListener('pointerdown',down,true);
  view.addEventListener('pointerup',end,true);view.addEventListener('pointercancel',end,true);view.addEventListener('blur',cancel);
  return {update(html,applied){pending={html,applied};flush();},reset(){pending=null;held.clear();clearTimeout(timer);},dispose(){pending=null;held.clear();clearTimeout(timer);root.removeEventListener('toggle',reveal,true);root.removeEventListener('pointerdown',down,true);view.removeEventListener('pointerup',end,true);view.removeEventListener('pointercancel',end,true);view.removeEventListener('blur',cancel);}};
}
