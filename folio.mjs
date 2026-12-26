// Folio chrome is independent of network state and never drives progression.
const labels={
 journal:'The explorer’s log',map:'Atlas of Aven',backpack:'Equipment & supplies',
 'field-records':'Natural history','field-record':'Field study',settings:'Preferences',
 'performance-check':'Diagnostics','display-check':'Diagnostics',invite:'Up to four explorers',
 'invite-qr':'Expedition invitation',campsite:'Rest & recover',help:'Field manual',
 coastal:'Coast & reef',heights:'Heights & mountain',observatory:'Observatory & signal',
 investigation:'Whisperfall',departure:'Wayfarer  ·  Flight log',atlas:'Star chart',
 evidence:'Whisperfall','heights-notes':'Survey archive','observatory-notes':'Sky archive',
 'coastal-evidence':'Coastal archive',telescope:'Observation deck'
};
const art={
 backpack:'./assets/folio/backpack.webp',journal:'./assets/items/journal.png',
 map:'./assets/folio/compass.webp',coastal:'./assets/items/listening-cup.png',
 heights:'./assets/items/survey-sight.png',observatory:'./assets/items/telescope.png',
 campsite:'./assets/items/camp.png',departure:'./assets/folio/wayfarer.webp',
 'field-records':'./assets/field-records/grotto-fern-thumb.webp',settings:'./assets/folio/compass.webp',
 help:'./assets/items/journal.png',invite:'./assets/items/lantern.png'
};
const links=[
 ['.journal-current','Trail','Current trail'],
 ['.field-record-summary','Studies','Field records'],
 ['.journal-archive','Stories','Past adventures'],
 ['.journal-directory','People','People and places']
];
function journalIndex(header,body){
 const nav=document.createElement('nav');
 nav.className='folio-index';
 nav.setAttribute('aria-label','Jump to journal section');
 for(const [selector,label,name] of links){
  const target=body.querySelector(selector);
  if(!target)continue;
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.setAttribute('aria-label',name);
  b.onclick=()=>{
   const folder=target.querySelector('.journal-directory details');
   if(folder)folder.open=true;
   body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-16;
   const title=target.querySelector('h3')||target;
   title.tabIndex=-1;
   title.focus({preventScroll:true});
  };
  nav.append(b);
 }
 if(nav.children.length>1)header.after(nav);
}

export function dressPanel(panel,kind){
 const header=panel.querySelector('.panel-shell > header'),body=panel.querySelector('#panel-content');
 panel.querySelector('.folio-index')?.remove();
 const resident=header.querySelector('.resident-portrait');
 const icon=!resident&&art[kind];
 const prior=header.querySelector('.folio-emblem');
 if(!resident&&labels[kind])header.querySelector('#panel-kicker').textContent=labels[kind];
 if(icon){
  const img=prior||new Image();
  img.alt='';img.className='folio-emblem';
  if(img.getAttribute('src')!==icon)img.src=icon;
  if(!prior)header.prepend(img);
 }else prior?.remove();
 if(kind==='journal')journalIndex(header,body);
 if(kind==='map'){
  const filters=body.querySelector('.atlas-tabs');
  if(filters)filters.onclick=e=>{
   const selected=e.target.closest('button');
   if(!selected)return;
   const openOnly=selected.hasAttribute('data-open-only');
   for(const tab of filters.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab===selected));
   for(const card of body.querySelectorAll('.illustrated-regions article'))card.hidden=openOnly&&!card.querySelector('[data-travel]');
   body.scrollTop=0;
  };
 }
 if(kind==='settings'){
  for(const input of body.querySelectorAll('input[type=range]')){
   const label=input.closest('label')?.querySelector('span');
   if(!label)continue;
   const value=document.createElement('strong');
   value.className='setting-value';
   value.setAttribute('aria-hidden','true');
   label.append(value);
   const show=()=>{
    value.textContent=input.dataset.volume?Math.round(Number(input.value)*100)+'%':input.value;
    input.setAttribute('aria-valuetext',value.textContent);
   };
   input.addEventListener('input',show);show();
  }
 }
}

// A survey turn or a second experiment can refresh the same panel many times.
// Hold the active control under the player's finger and retain unfolded notes.
const instruments=['heights','observatory','coastal','investigation'];
const action=b=>b&&Object.entries(b.dataset).find(([k])=>/^(survey|obs|silt|coast|heights|investigation)/.test(k))?.join('=');
const pressed=new WeakMap();
export function rememberInstrumentTap(panel,button){
 if(action(button))pressed.set(panel,button);
}
export function refreshInstrument(panel,kind,title,html){
 if(!instruments.includes(kind)||!panel.open||panel.dataset.panel!==kind||panel.querySelector('#panel-title').textContent!==title)return false;
 const body=panel.querySelector('#panel-content');
 const scroll=body.scrollTop;
 const active=pressed.get(panel)||document.activeElement;
 pressed.delete(panel);
 const key=body.contains(active)&&action(active),y=key&&active.getBoundingClientRect().top;
 const open=new Set([...body.querySelectorAll('details[open]>summary')].map(el=>el.textContent));
 body.innerHTML=html;
 for(const summary of body.querySelectorAll('details>summary'))if(open.has(summary.textContent))summary.parentElement.open=true;
 const next=key&&[...body.querySelectorAll('button')].find(b=>action(b)===key);
 if(next&&!next.disabled)next.focus({preventScroll:true});
 else panel.querySelector('#panel-close').focus({preventScroll:true});
 if(next&&next.offsetHeight&&y>=body.getBoundingClientRect().top){
  body.scrollTop+=next.getBoundingClientRect().top-y;
 }else body.scrollTop=scroll;
 return true;
}
