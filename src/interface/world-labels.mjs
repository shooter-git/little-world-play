import {Vector3} from '../../vendor/three.module.min.js';
// Text and destination hit targets retain CSS-pixel resolution at every graphics tier.
export function createWorldLabels(canvas,{onActivate=()=>{},onPlayer=()=>{}}={}){
 const layer=document.createElement('div');layer.className='world-label-layer';layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden';document.body.append(layer);
 const entries=new Map(),sizes=new WeakMap(),signatures=new WeakMap(),point=new Vector3(),axis=new Vector3();let lastWidth=0;
 // Reserve only occupied instruments. Their container spans empty space on touch.
 const instruments=[...document.querySelectorAll('#mini-map-button,#hud .compass,#flight-instrument,#toolbar-toggle,#expedition-toolbar,#hud .identity,#toast')];
 const blocks=[];
 let dirty=true;
 const observer=new ResizeObserver(()=>{dirty=true;});
 for(const node of instruments)observer.observe(node);
 const invalidate=()=>{dirty=true;};
 const visibility=new MutationObserver(invalidate);
 visibility.observe(document.body,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',invalidate);
 function clearOfInstruments(box){
  if(dirty){
   blocks.length=0;
   for(const node of instruments){
    const {width,height,left:l,right:r,top:t,bottom:b}=node.getBoundingClientRect();
    if(width&&height&&getComputedStyle(node).visibility!=='hidden')blocks.push({l,r,t,b});
   }
   dirty=false;
  }
  const anchor=box.b;
  // Two adjacent rows may overlap the same label. Never detach a label
  // from the subject just to make it fit under a tall panel.
  for(let i=0;i<=blocks.length;i++){
   let next=box.t;
   for(const b of blocks)if(box.l<b.r+6&&box.r>b.l-6&&box.t<b.b+6&&box.b>b.t-6)next=Math.max(next,b.b+7);
   if(next===box.t)return true;
   box.b+=next-box.t;box.t=next;
   if(box.b-anchor>108)return false;
  }
  return false;
 }
 return {add(sprite){entries.set(sprite,null);return sprite;},update(scene,camera){
  const rect=canvas.getBoundingClientRect(),occupied=[],visibleEntries=[],resized=rect.width!==lastWidth;lastWidth=rect.width;
  for(const [o,existing]of entries){
   if(!o.parent){existing?.remove();entries.delete(o);continue;}
   let visible=true;for(let a=o;a;a=a.parent)if(!a.visible){visible=false;break;}
   if(visible){
    o.getWorldPosition(point);
    // Nearby site captions should disappear when pulling back to survey a region.
    if(o.userData.worldLabel?.sub==='RESTORATION SITE'&&point.distanceToSquared(camera.position)>38*38)visible=false;
   }
   if(visible){point.project(camera);visible=point.z>=-1&&point.z<=1&&Math.abs(point.x)<.94&&Math.abs(point.y)<.86;}
   if(!visible){if(existing&&!existing.hidden)existing.hidden=true;continue;}
   const x=Math.round(rect.left+(point.x+1)*rect.width/2);
   let y=Math.round(rect.top+(1-point.y)*rect.height/2);
   // Keep the tracked animal label clear of the foreground eyepieces.
   const focus=o.userData.lookout;
   if(focus){
    point.fromArray(focus.position).addScaledVector(axis.fromArray(focus.normal),1.72).project(camera);
    if(point.z>=-1&&point.z<=1&&Math.abs(rect.left+(1+point.x)*rect.width/2-x)<86){
     const cap=Math.round(rect.top+(1-point.y)*rect.height/2)-9;
     if(cap>rect.top+50)y=Math.min(y,cap);
    }
   }
   const data=o.userData.worldLabel,interactive=!!(data.waystoneId||data.playerId);let node=existing;
   if(!node){
    node=document.createElement(interactive?'button':'div');node.className='world-label';
    node.style.cssText='position:absolute;left:0;top:0;max-width:220px;padding:7px 11px;border:1px solid #e1c48366;border-radius:24px;background:linear-gradient(135deg,#143f3deb,#071b22ec);color:#fff7df;text-align:center;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 3px 10px #00161d54,inset 0 0 0 2px #ffda880b;white-space:nowrap';
    if(interactive){node.style.display='block';node.type='button';if(data.waystoneId)node.dataset.waystone=data.waystoneId;node.style.pointerEvents='auto';node.style.minHeight='44px';node.style.touchAction='manipulation';node.addEventListener('click',()=>{if(data.playerId){if(data.compact&&data.trackable)onPlayer(data.playerId);}else onActivate(data.waystoneId);});}
    else node.setAttribute('aria-hidden','true');
    const title=document.createElement('div');title.textContent=data.text;title.style.cssText='overflow:hidden;text-overflow:ellipsis';node.append(title);
    if(data.sub||data.waystoneId){const sub=document.createElement('div');sub.className='world-label-detail';sub.textContent=data.sub||'';sub.style.cssText='font-size:10px;font-weight:500;color:#cde1d8;margin-top:2px;letter-spacing:.04em';node.append(sub);}
    layer.append(node);entries.set(o,node);
   }
   const signature=JSON.stringify([data.text,data.sub,data.symbol,data.color,data.compact,data.trackable,data.unlocked,data.playerId]);
   const changed=signatures.get(node)!==signature;
   if(changed){signatures.set(node,signature);sizes.delete(node);
   if(data.playerId)node.dataset.player=data.playerId;
   if(data.color)node.style.color=data.color;
   const displayText=data.compact?data.symbol:data.text;
   if(node.firstElementChild.textContent!==displayText)node.firstElementChild.textContent=displayText;
   if(data.playerId){node.title=data.text;node.style.padding=data.compact?'3px 6px':'7px 11px';node.style.borderRadius=data.compact?'50%':'8px';node.style.fontSize=data.compact?'18px':'14px';const selectable=!!(data.compact&&data.trackable);node.disabled=!selectable;node.style.pointerEvents=selectable?'auto':'none';node.tabIndex=selectable?0:-1;node.style.minHeight=data.compact?'44px':'0';node.style.minWidth=data.compact?'44px':'0';node.style.opacity='1';node.style.cursor=selectable?'pointer':'default';node.setAttribute('aria-label',selectable?'Set waypoint to '+data.text:data.text);}
   if(data.waystoneId){const detail=data.unlocked?'Travel ↗':'Restore to unlock';node.querySelector('.world-label-detail').textContent=detail;node.disabled=!data.unlocked;node.setAttribute('aria-label',data.text+' · '+detail);node.style.borderColor=data.unlocked?'#e8d39b99':'#c8dfd340';node.style.cursor=data.unlocked?'pointer':'default';}
   }
   if(node.hidden)node.hidden=false;
   if(resized)sizes.delete(node);
   visibleEntries.push({node,x,y,priority:data.priority||0});
  }
  visibleEntries.sort((a,b)=>b.priority-a.priority);
  // Finish content writes first; measure once per changed label, before any
  // position writes. Moving the camera no longer forces layout for each label.
  for(const {node}of visibleEntries)if(!sizes.has(node))sizes.set(node,{w:node.offsetWidth,h:node.offsetHeight});
  for(const {node,x,y}of visibleEntries){const {w,h}=sizes.get(node),box={l:x-w/2,r:x+w/2,t:y-h,b:y};
   if(box.l<rect.left+5||box.r>rect.right-5||!clearOfInstruments(box)||box.b>rect.bottom-5||occupied.some(b=>box.l<b.r+6&&box.r>b.l-6&&box.t<b.b+6&&box.b>b.t-6)){node.hidden=true;continue;}
   occupied.push(box);const transform=`translate(${Math.round(box.l)}px,${Math.round(box.t)}px)`;
   if(node.style.transform!==transform)node.style.transform=transform;
  }
 },dispose(){window.removeEventListener('resize',invalidate);observer.disconnect();visibility.disconnect();layer.remove();entries.clear();}};
}
