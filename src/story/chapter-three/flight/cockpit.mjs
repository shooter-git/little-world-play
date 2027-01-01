export {actionTitle,actionMark,actionText,updateDesktopControls,wingSwitch} from '../../../controls/desktop-controls.mjs';
export {updateFlightInstrument} from '../../../flight/flight-hud.mjs';
import {environment} from './departure-flight.mjs';
// Keep the same touch targets and pointer ownership as walking. Exchange only the
// labels and pictograms while a pilot is at the controls or outside the cabin.
const marks={
 'jump-touch':['Thrust','M12 2C7 7 6 12 8 16h8c2-4 1-9-4-14ZM8 11l-4 6 4-1m8-5 4 6-4-1M10 19l2 3 2-3'],
 'run-touch':['Brake','M9 6v12m6-12v12M5 4a11 11 0 0 0 0 16m14 0a11 11 0 0 0 0-16'],
 'glide-touch':['Course','M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0Zm5 4 2-6 6-2-2 6Z'],
 'action-touch':['Instruments','M3 17a10 10 0 0 1 18 0ZM12 17l5-8M6 13l1 1m1-5 1 1m3-3v1']
};
const orbitNames={'little-world':'Aven',aster:'Aster',space:'Interplanetary space'};
const previous=new WeakMap();
export function showFlightControls(hud,ship,collar=''){
 const prior=previous.get(hud);
 if(!ship){
  if(prior){
   for(const {btn,dial,label,description} of prior){
    btn.querySelector('.pilot-icon')?.remove();
    dial.style.display='';
    const caption=btn.querySelector('.button-label');
    if(caption)caption.textContent=label;
    btn.title=description[0];btn.setAttribute('aria-label',description[1]);
   }
   hud.querySelector('#mini-map-button').title='Open world map';
   hud.querySelector('.compass').setAttribute('aria-label','Waypoint and field journal');
   delete hud.dataset.cockpit;
   prior.strip?.remove();
   hud.querySelector('#interact-desktop').firstChild.data='Interact ';
   previous.delete(hud);
  }
  return;
 }
 if(!prior){
  const slots=[];
  for(const [id,[text,path]] of Object.entries(marks)){
   const btn=hud.querySelector('#'+id),dial=btn.querySelector('svg'),label=btn.querySelector('.button-label');
   slots.push({id,btn,dial,label:label?.textContent,description:[btn.title,btn.getAttribute('aria-label')]});
   dial.style.display='none';
   const icon=dial.cloneNode(false),shape=document.createElementNS('http://www.w3.org/2000/svg','path');
   icon.style.display='';icon.classList.add('pilot-icon');shape.setAttribute('d',path);icon.append(shape);
   dial.after(icon);if(label)label.textContent=text;btn.title=text;btn.setAttribute('aria-label',text);
  }
  previous.set(hud,slots);
  const notice=hud.querySelector('#discovery-notice');if(notice)notice.hidden=true;
  hud.querySelector('#interact-desktop').firstChild.data='Panel ';
  hud.querySelector('#mini-map-button').title='Open flight instruments';
  hud.querySelector('.compass').setAttribute('aria-label','Maneuver and flight instruments');
  hud.querySelector('#flight-instrument').hidden=true;
  const charge=hud.querySelector('#flight-charge');if(charge)charge.hidden=true;
  const secondary=hud.querySelector('#secondary-action');if(secondary)secondary.hidden=true;
 }
 const panel=previous.get(hud),walking=ship.mode==='excursion',fold=walking&&ship.qualifiedPack;
 const layout=walking?(fold?ship.packFolded?'Unfold':'Fold':'Walk'):'Pilot';
 if(panel.layout!==layout||panel.collar!==collar){
  panel.layout=layout;panel.collar=collar;
  for(const {btn,id} of panel){
   let [text,path]=marks[id];
   if(id==='glide-touch'&&fold){
    text=layout;
    path=ship.packFolded?'M10 8H3v7m11-7h7v7M3 8l7 8m11-8-7 8':'M3 5l7 7m-7 0h7V5m11 0-7 7m7 0h-7V5M8 18h8';
   }
   if(id==='jump-touch'&&walking)text=ship.packFolded?'Jump':'Boost';
   if(id==='action-touch'&&collar)text=collar;
   const caption=btn.querySelector('.button-label');
   if(caption)caption.textContent=text;
   btn.title=text;btn.setAttribute('aria-label',text);
   btn.querySelector('.pilot-icon path')?.setAttribute('d',path);
  }
  hud.querySelector('#interact-desktop').firstChild.data=(collar||'Panel')+' ';
 }
 if(hud.dataset.cockpit!==ship.mode)hud.dataset.cockpit=ship.mode;
}

export function flightLocation(ship){return orbitNames[ship.world]||'Wayfarer';}
export function flightReadout(ship,nav){
 const near=nav.target+' '+Math.round(nav.range)+' m',speed=Math.round(nav.speed)+' m/s';
 if(ship.mode==='excursion'){
  const fuel=ship.packFolded?'Pack folded':'Pack '+Math.round(ship.pack)+'%';
  return speed+' · '+near+' · Air '+Math.round(ship.air)+'% · '+fuel;
 }
 if(nav.scope==='local'&&ship.mode==='flight'){
  const height=Math.max(0,Math.floor(environment(ship.position).clearance));
  return speed+' · Clearance '+height+' m · Range '+Math.round(nav.range)+' m · Drive '+Math.round(ship.reserve)+'% · Heat '+Math.round(ship.heat)+'°';
 }
 if(ship.mode==='pod')return speed+' · Sealed recovery';
 return speed+' · '+near+' · Drive '+Math.round(ship.reserve)+'% · Heat '+Math.round(ship.heat)+'°';
}

// Keep the graduations and columns fixed through a burn. Only update a
// reading when its displayed precision changes.
function instrument(strip,name,unit,limit){
 const slot=document.createElement('div'),label=document.createElement('small'),value=document.createElement('b'),suffix=document.createElement('em');
 label.textContent=name;suffix.textContent=unit;
 slot.append(label,value,suffix);strip.append(slot);
 if(limit)slot.className='gauge';
 let last,warning;
 return (n,alert=false)=>{
  if(n!==last){
   value.textContent=n;last=n;
   if(limit)slot.style.setProperty('--fill',Math.min(100,100*n/limit)+'%');
  }
  if(alert!==warning){slot.classList.toggle('warning',alert);warning=alert;}
 };
}
const percent=n=>n>0?Math.max(1,Math.round(n)):0;
export function paintTelemetry(hud,p,nav){
 const panel=previous.get(hud),outside=p.mode==='excursion',pod=p.mode==='pod';
 const local=nav.scope==='local'&&p.mode==='flight',target=outside?(nav.target==='Frame'?'Frame':'Cabin'):local?'Range':nav.target==='Clearance'?'Height':nav.target;
 if(panel.target!==target||panel.mode!==p.mode||panel.local!==local||panel.folded!==p.packFolded){
  panel.target=target;panel.mode=p.mode;panel.local=local;panel.folded=p.packFolded;
  const strip=panel.strip??=document.createElement('div');
  strip.id='flight-strip';strip.replaceChildren();
  panel.speed=instrument(strip,'Speed','m/s');
  if(local)panel.height=instrument(strip,'Height','m');
  if(!pod){
   panel.range=instrument(strip,target,'m');
   panel.supply=instrument(strip,outside?'Air':'Drive','%',100);
   panel.secondary=instrument(strip,outside?(p.packFolded?'Folded':'Pack'):'Heat',outside?'%':'°',outside?100:85);
  }else panel.height=instrument(strip,'Height','m');
  hud.querySelector('#context-title').after(strip);
 }
 panel.speed(Math.round(nav.speed));
 if(local||pod)panel.height(Math.max(0,Math.floor(environment(p.position).clearance)));
 if(!pod){
  panel.range(Math.round(nav.range));
  panel.supply(percent(outside?p.air:p.reserve),outside?p.air<=30:p.reserve<=15);
  panel.secondary(outside?percent(p.pack):Math.floor(p.heat),outside?p.pack<=10:p.heat>=85);
 }
}

// Replace the engraving, never the button, meter or accessible name.
// The pilot layer borrows these same controls and restores them intact.
const routes={
 flight:'M2 7l8-3 1 6-3 4-6-7Zm20 0-8-3-1 6 3 4 6-7ZM8 14l4 6 4-6M12 10v10',
 dive:'M12 3v13m-5-5 5 5 5-5M3 20q2-2 4.5 0t4.5 0 4.5 0 4.5 0',
 sail:'M3 19q2-2 4.5 0t4.5 0 4.5 0 4.5 0M4 15l5-5 4 2 6-1M7 8l5-4 5 4M16 14l4 1M20 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 stowed:'M5 9q0-5 7-5t7 5v11H5ZM9 4V2h6v2M5 10h14m-7-2v5M9 17h6'
};
const hand='M7 13V6a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 4-2 7-6 7s-5-2-7-5l-3-5q-1-3 2-2Z';
const talk='M3 11C3 1 21 1 21 11c0 5-5 8-10 7l-6 3 1-5Q3 14 3 11ZM8 11h.1m3.9 0h.1m3.9 0h.1';
function engrave(button,mode,path){
 if(button.dataset.controlMode===mode)return;
 button.querySelector('svg path').setAttribute('d',path);
 button.dataset.controlMode=mode;
}
export function travelMarks(wing,jump,action,player,water,talking){
 const sailing=player.sail?.active;
 const key=sailing?'sail':water?'dive':player.equippedTransport==='none'?'stowed':'flight';
 engrave(wing,key,routes[key]);
 engrave(jump,water&&!sailing?'rise':'jump',water&&!sailing?
  'M12 16V3M7 8l5-5 5 5M3 20q2-2 4.5 0t4.5 0 4.5 0 4.5 0':
  'M12 16V3M6.5 8.5 12 3l5.5 5.5M4 17v3h16v-3');
 engrave(action,talking?'talk':'use',talking?talk:hand);
}
