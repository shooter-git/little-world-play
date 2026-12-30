import {paintChart} from './chartbench.mjs';

// The same walnut ledge first sits in the forming jig, then under the glass.
// Coordinates are in a 1000 × 860 design space. The brass clip is in front
// of both layers of paper. No per-frame renderer or extra WebGL context.
const places={
 cell:[169,492,168,'Resonance Cell','the left socket'],
 cup:[303,514,132,'Listening Cup','the right socket'],
 atlas:[699,480,211,'Star Atlas','the book rest'],
 chart:[829,456,211,'Eira’s chart','the brass clip'],
 cone:[449,536,152,'Rowan’s pinecone','the leather pad'],
 cedar:[564,510,193,'Mira’s cedar','the pad by the pinecone'],
 note:[811,536,209,'Nori’s note','the chart clip']
};
const tokens=Object.keys(places);
const lines={
 cone:'Rowan’s pinecone. Worn smooth in the corner of his pack.',
 note:'“Mark the way back as carefully as the way out.”',
 cedar:'A little green from Fernwood.',
 atlas:'Rowan’s Star Atlas. Every page bears a pencil mark.',
 chart:'The way back to Aven.',
 cup:'The Listening Cup fits over the receiver.',
 cell:'The Resonance Cell. Ready to listen.'
};
const pictures={
 sky:new URL('../../assets/folio/port-concept.webp',import.meta.url),
 twilight:new URL('../../assets/folio/port-shore.webp',import.meta.url),
 sill:new URL('../../assets/folio/port-sill.webp',import.meta.url),
 clip:new URL('../../assets/folio/port-clip.webp',import.meta.url),
 cedar:new URL('../../assets/folio/port-cedar.webp',import.meta.url),
 note:new URL('../../assets/tideline.webp',import.meta.url),
 pocket:new URL('../../assets/folio/tuck.webp',import.meta.url),
 bow:new URL('../../assets/folio/port-bow.webp',import.meta.url),
 cone:new URL('../../assets/items/pinecone.png',import.meta.url),
 cell:new URL('../../assets/items/cell.png',import.meta.url),
 cup:new URL('../../assets/items/listening-cup.png',import.meta.url),
 atlas:new URL('../../assets/items/atlas.png',import.meta.url),
 linen:new URL('../../assets/folio/linen.webp',import.meta.url),
 worlds:new URL('../../assets/folio/worlds.webp',import.meta.url)
};
const kit=tokens.slice(0,5),farewell=tokens.slice(5);
const loose=(items,k)=>!((kit.includes(k)?items.fitted:items.kept)&(1<<(kit.includes(k)?kit:farewell).indexOf(k)));
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const at=(k,rack)=>rack?[...places[k]]:kit.includes(k)?[116+192*kit.indexOf(k),746,170]:[k==='cedar'?248:751,734,k==='cedar'?186:308];
const tile=(parent,name)=>{
 const c=document.createElement('canvas');c.width=1500;c.height=1290;c.setAttribute('aria-hidden','true');c.className=name;parent.append(c);return c;
};
function painting(canvas,phase,redraw){
 const g=canvas.getContext('2d'),images={},home=phase==='home',build=phase==='build';
 const requested=['sill','clip','cone','cup','cell','atlas','linen','worlds',home?'twilight':'sky'];
 if(!build)requested.push('cedar','note');
 if(home)requested.push('bow');
 if(!home&&!build)requested.push('pocket');
 const pending=requested.map(k=>{
  const img=new Image();
  img.onload=()=>{images[k]=img;redraw()};
  img.onerror=()=>{canvas.dataset.failed='';redraw()};
  img.src=pictures[k];
  return img;
 });
 const map=document.createElement('canvas');map.width=map.height=430;
 const ink=map.getContext('2d');let style='';
 function object(k,x,y,w,r=0,shadow=8){
  const img=k==='chart'?map:images[k];
  if(!img)return;
  g.save();g.translate(x,y);g.rotate(r);
  const h=w*img.height/img.width;
  if(shadow){g.shadowBlur=shadow*1.4;g.shadowOffsetY=shadow;g.shadowColor='#120b0bd9'}
  g.drawImage(img,-w/2,-h/2,w,h);
  g.restore();
 }
 function render({items,course,selected,drag,inspect,motion}){
  const stamp=course+'-'+!!images.worlds+!!images.linen;
  if(style!==stamp){
   style=stamp;ink.setTransform(.43,0,0,.43,0,0);
   paintChart(ink,images,null,course||'outer',null);
   if(!course){
    ink.fillStyle='#f0d6a4';ink.fillRect(0,0,1000,1000);
    if(images.linen)ink.drawImage(images.linen,0,0,1000,1000);
    ink.fillStyle='#603924';ink.font='bold 72px Georgia';ink.textAlign='center';ink.fillText('Parallax',500,275);ink.fillText('✧',500,560);ink.font='italic 66px Georgia';ink.fillText('Eira',500,745);
   }
   if(home){
    ink.strokeStyle='#3d3228';ink.lineWidth=13;ink.beginPath();ink.moveTo(726,514);ink.lineTo(899,211);ink.stroke();
    ink.fillStyle='#7e3c19';ink.beginPath();ink.arc(899,211,19,0,Math.PI*2);ink.fill();
   }
  }
  g.setTransform(1.5,0,0,1.5,0,0);g.clearRect(0,0,1000,860);
  object(home?'twilight':'sky',500,333,1000,0,0);
  const wash=g.createLinearGradient(0,578,0,820);
  wash.addColorStop(0,'#130b0800');wash.addColorStop(.38,'#231309');wash.addColorStop(1,'#04121e00');
  g.fillStyle=wash;g.fillRect(0,578,1000,282);
  object('sill',500,553,2040,0,0);
  const group=build?kit:tokens;
  for(const k of group){
   const held=loose(items,k);
   if(held||motion?.k===k)continue;
   const [x,y,w]=at(k,true);
   object(k,x,y,w,k==='cone'?-.82:k==='atlas'?-.12:k==='note'?-.067:0);
  }
  if(home)object('bow',583,594,147,-.16);
  if(!build&&!loose(items,'note')&&motion?.k!=='note')object('clip',828,481,76,0,3);
  else object('clip',817,354,78,0,3);
  if(motion){
   const {k,t,from}=motion,[a,b,w]=places[k],f=1-(1-t)**3;
   const r=k==='cone'?-.82:k==='atlas'?-.12:k==='note'?-.067:0;
   object(k,from[0]+(a-from[0])*f,from[1]+(b-from[1])*f-48*Math.sin(t*Math.PI),
    w+(from[2]-w)*(1-f),r*f+Math.sin(t*Math.PI)*.12,8+14*(1-t));
  }
  if(!build&&!home&&loose(items,'note')){
   // Draw the paper behind the open lip until the pilot takes hold of it.
   if(!drag?.moving||drag.k!=='note'){
    object('note',selected==='note'?777:739,selected==='note'?711:735,306,.032);
   }
   object('pocket',525,733,269,-.035);
  }
  if(inspect&&!drag){
   const k=inspect;
   g.save();
   g.fillStyle='#04152291';g.fillRect(0,0,1000,860);
   object(k,500,401,k==='note'?790:540,0,32);
   g.restore();
  }
  if(selected){
   const [x,y,w]=places[selected];
   g.save();g.strokeStyle='#fff2a2';g.shadowColor='#ffa100';g.shadowBlur=20;g.lineWidth=7;
   g.beginPath();g.arc(x,y,w*.46,0,Math.PI*2);g.stroke();g.restore();
  }
  for(const k of group){
   if(k==='note'||inspect||!loose(items,k)||drag?.moving&&drag.k===k)continue;
   const [x,y,w]=at(k,false);
   object(k,x,y-(k===selected?26:0),w,k==='note'?.08:k==='atlas'?-.05:0);
  }
  if(drag?.moving)object(drag.k,drag.x,drag.y-22,places[drag.k][2],-.05,20);
 }
 return {render,dispose(){for(const i of pending)i.onload=i.onerror=null;canvas.width=canvas.height=map.width=map.height=1;canvas.remove()}};
}
export function porthole(root,phase,commit,reduced,click){
 const build=phase==='build',choices=build?kit:farewell;
 const page=document.createElement('div');page.className='dash-ledge';root.querySelector('.glass').append(page);
 const hint=root.querySelector('.hint'),read=root.querySelector('.read');
 const c=tile(page,'glass-view'),art=painting(c,phase,()=>dirty=true);
 const stop=new AbortController(),on=(o,k,f)=>o.addEventListener(k,f,{signal:stop.signal});
 let items,course,selected='',drag,pending,dirty=true,message='',last='',inspect='',motion;
 function cancel(){
  if(inspect)page.querySelector('[data-part='+inspect+']')?.removeAttribute('hidden');
  drag=null;selected='';inspect='';message='';dirty=true;
 }
 function pick(k){
  if(pending)return;
  dirty=true;
  if(inspect){cancel();return}
  if(!loose(items,k)){inspect=k;message=lines[k];selected='';return}
  message='';selected=k;
 }
 function seat(from){
  if(!selected||pending||!loose(items,selected))return;
  const k=selected;cancel();pending={k,at:performance.now(),from:from||at(k,false)};
  commit(k);
 }
 function target(k,role){
  const b=document.createElement('button');
  b.type='button';b.dataset.part=k;b.dataset.slot=role;
  b.setAttribute('aria-label',role==='to'?'Place at '+places[k][4]:places[k][3]);
  b.onclick=()=>role==='to'?seat():pick(k);
  page.append(b);return b;
 }
 const lower=document.createElement('button');
 lower.type='button';lower.className='lower';lower.setAttribute('aria-label','Put back on the ledge');
 lower.onclick=()=>{
  const previous=inspect;cancel();
  if(previous)page.querySelector('[data-part='+previous+']')?.focus({preventScroll:true});
 };page.append(lower);
 const buttons=tokens.map(k=>[k,target(k,'from'),target(k,'to')]);
 function position(b,[x,y,w]){
  b.style.left=x/10+'%';b.style.top=y/8.6+'%';b.style.width=w*.087+'%';b.style.height=Math.min(160,w*.9)/8.6+'%';
 }
 function point(e){
  const r=page.getBoundingClientRect();
  return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*860/r.height];
 }
 on(page,'pointerdown',e=>{
  if(drag||pending||!e.isPrimary||e.button!==0)return;
  const b=e.target,k=b.dataset.part;
  if(!k||b.dataset.slot!=='from'||!loose(items,k))return;
  const [x,y]=point(e);
  drag={k,x,y,sx:x,sy:y,id:e.pointerId};pick(k);page.setPointerCapture(e.pointerId);
 });
 on(page,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=point(e);
  if(Math.hypot(x-drag.sx,y-drag.sy)>24)drag.moving=true;
  drag.x=x;drag.y=y;dirty=true;
 });
 on(page,'pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=point(e),[a,b,w]=places[drag.k],move=drag.moving;
  drag=null;dirty=true;
  if(move){
   if(Math.hypot(a-x,b-y)<w*.62)seat([x,y-22,w]);
   else message='Aim for the gold ring, or tap it.';
  }
 });
 for(const type of ['pointercancel','lostpointercapture'])on(page,type,e=>{if(drag?.id===e.pointerId)cancel()});
 on(window,'blur',cancel);
 function key(e){
  if(e.repeat||pending||e.altKey||e.metaKey||e.ctrlKey)return;
  if(inspect){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel()}return}
  const free=choices.filter(k=>loose(items,k));
  if(!free.length||e.key==='Enter'&&e.target.closest('.commands,.help'))return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   const i=free.indexOf(selected);
   pick(free[i<0?0:(i+(e.key==='ArrowLeft'?-1:1)+free.length)%free.length]);
   if(selected)page.querySelector('[data-part='+selected+']').focus({preventScroll:true});
  }else if(e.key==='Enter'&&selected)seat();
  else return;
  e.preventDefault();e.stopPropagation();
 }
 function update(state){
  items=state.items;course=state.course;
  if(pending&&!loose(items,pending.k)){
   message=lines[pending.k];
   if(!reduced.matches)motion={k:pending.k,from:pending.from,start:performance.now()};
   click(pending.k);
   pending=null;dirty=true;
  }
  if(motion){
   dirty=true;
   motion.t=(performance.now()-motion.start)/310;
   if(reduced.matches||motion.t>=1)motion=null;
  }
  if(pending&&performance.now()-pending.at>3100){pending=null;message='Still loose. Try the fitting again.';dirty=true}
  if(selected&&!loose(items,selected))cancel();
  const stamp=items.kept+'-'+items.fitted+'-'+course;
  if(!dirty&&last===stamp)return;
  last=stamp;dirty=false;
  const show=inspect&&lower.hidden;
  lower.hidden=!inspect;
  if(show)lower.focus({preventScroll:true});
  const next=choices.find(k=>loose(items,k));
  for(const [k,from,to] of buttons){
   from.hidden=!!inspect||build&&!kit.includes(k);to.hidden=k!==selected;
   if(!from.hidden){
    const pocket=k==='note'&&loose(items,k);
    position(from,pocket?[646,733,570]:at(k,!loose(items,k)));
    if(k==='note')from.style.borderRadius=pocket?'12%':'';
   }
   if(!to.hidden)position(to,at(k,true));
  }
  const what=selected||next;
  set(hint,inspect?places[inspect][3]+' · Tap to put back':what?(selected?'Set ':'Drag ')+places[what][3]+' onto '+places[what][4]+'.':build?'Everything sits snugly.':'A little of home, ready to fly.');
  set(read,c.dataset.failed!==undefined?'Artwork unavailable. Use ? for the fittings.':pending?'Seating…':message||(next?'Drag a piece or tap it, then tap the ring.':'Touch a keepsake to remember.'));
  art.render({items,course,selected,drag,inspect,motion});
 }
 return {update,key,cancel,dispose(){stop.abort();art.dispose();page.remove()}};
}

// Leave the original story controls in place for close, focus and chapter handoff.
export function lastLight(panel,exchange,course){
 const stage=document.createElement('div');stage.className='last-light';
 const c=tile(stage,'glass-view');
 const model={course,items:{kept:3,fitted:31}};
 const art=painting(c,'home',()=>art.render(model));
 art.render(model);
 stage.setAttribute('role','img');
 stage.setAttribute('aria-label','A single light glows across the dark water. A tarnished brass handle lies beside the cedar and pinecone. A fresh bearing crosses the chart.');
 panel.prepend(stage);panel.dataset.cinema='home';
 exchange.removeLight=()=>{art.dispose();stage.remove();delete panel.dataset.cinema};
}
