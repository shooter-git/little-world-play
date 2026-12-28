export {updateDesktopControls,wingSwitch} from '../../../controls/desktop-controls.mjs';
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
export function showFlightControls(hud,ship){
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
   slots.push({btn,dial,label:label?.textContent,description:[btn.title,btn.getAttribute('aria-label')]});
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
 const local=nav.scope==='local'&&p.mode==='flight',target=outside?'Cabin':local?'Range':nav.target==='Clearance'?'Height':nav.target;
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
