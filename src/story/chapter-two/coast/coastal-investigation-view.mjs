import {coastalHint,newCoastalInvestigation,vanePulse} from './coastal-investigation.mjs';
import {HARBOR_PULSE,RESPONSE_PULSE,ROUTE_DATE,VANE_TARGETS} from './coastal-investigation-layout.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image=(name,alt,w=1024,h=683)=>`<img class="route-sketch" src="./assets/${name}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`;
export function pulseMarkup(values,label){return `<figure class="coast-pulse"><figcaption>${esc(label)}</figcaption><div class="pulse-track" role="img" aria-label="Beats at ${values.join(', ')}. Gaps: ${values.slice(1).map((v,i)=>v-values[i]).join(', ')}.">${Array.from({length:9},(_,i)=>`<span class="pulse-tick ${values.includes(i)?'hit':''}"><b aria-hidden="true">${values.includes(i)?'│':'·'}</b><small>${i}</small></span>`).join('')}</div><p>Gaps: ${values.slice(1).map((v,i)=>v-values[i]).join(' · ')} beats</p></figure>`;}
export function coastalJournal(sim){
 const h=coastalHint(sim);if(!h)return '';const c=sim.coastal||newCoastalInvestigation();
 if(!c.reported)return `<section class="chapter investigation-notes"><span class="eyebrow">A route worth following</span><h3>${h[0]}</h3><p>${h[1]}</p><div class="chapter-actions"><button data-secret="${h[2]}">Set waypoint ↗</button><button data-coast-notes="read">Open illustrated notes</button></div></section>`;
 return `<section class="chapter investigation-notes"><span class="eyebrow">Coast and Reef · Complete</span><h3>The coast in your notes</h3><p>Iona has heard the well’s response. The crossing and reef investigation are complete; there’s nothing more you need to do here.</p><div class="chapter-actions"><button data-coast-notes="read">Open illustrated notes</button></div><details><summary>Revisit the instruments · Optional</summary><div class="panel-detail-body"><p>Your settings and recorded response are kept. Returning to an instrument is a revisit, not another task.</p><div class="panel-actions"><button data-secret="salt-ledger">Far shelter ↗</button><button data-secret="reef-vane-a">Reef vanes ↗</button><button data-secret="reef-well">Sunlit listening well ↗</button></div></div></details></section>`;
}
const specimen={route:'lantern',coast:'current-ribbon',reef:'listening-cup'};
const plate={
 coast:['saltbound-field-notes','The winch house with its chain weight and wheel, beside the writing desk at the far shelter.'],
 reef:['reef-field-notes','Brass spout and scallop wheel on the left. The listening well and its shell cup on the right.'],
 route:['whisperfall-route-rubbing','A pale river bends around three landing stones on dark charcoal.',960,640]
};
function leaf(key,tab,place,title,body){
 return {key,tab,html:`<section class="coast-leaf" data-page="${key}" id="leaf-${key}" aria-labelledby="title-${key}">
  <div class="leaf-heading"><div><div class="leaf-caption">${place}</div><h3 id="title-${key}">${title}</h3></div>
   ${specimen[key]?`<img loading="lazy" width="57" height="57" alt="" src="./assets/items/${specimen[key]}.png">`:''}
  </div>${body}
 </section>`};
}
function study(key,body){
 return `<div class="leaf-study">${image(...plate[key])}<div class="leaf-copy">${body}</div></div>`;
}
function impression(n,text){
 return `<blockquote><b>Record ${n} · Rowan</b>“${text}”</blockquote>`;
}
function track(label,id,beats){
 const gaps=beats.slice(1).map((n,i)=>n-beats[i]).join(' · ');
 return `<figure class="coast-strip">
  <figcaption>${label}<small>Gaps: ${gaps}</small></figcaption>
  <div class="ink-track" role="img" aria-label="${label}. Beats at ${beats.join(', ')}.">
   ${Array.from({length:9},(_,i)=>`<i aria-hidden="true" class="${beats.includes(i)?'knock':''}">${i}</i>`).join('')}
  </div>
  <button type="button" aria-pressed="false" data-coast-listen="${id}">Play ${label.toLowerCase()}</button>
 </figure>`;
}
export function coastalEvidence(sim){
 const c=sim.coastal||newCoastalInvestigation();
 const ridge=c.ridgeAccount||sim.heights?.bearing;
 const leaves=[leaf('route','Route','Whisperfall · '+ROUTE_DATE,'Rowan’s route',study('route',
  `<p>Mira lent Rowan a brass lantern at <strong>08:00</strong>. The rubbing shows three landing stones and a sheltered inlet beyond the crossing.</p>`))];
 if(c.nori){
  const margin=`<dl class="tide-margin">
   <dt>08:00</dt><dd>Fernwood · Mira’s lantern</dd>
   ${ridge?`<dt>09:05</dt><dd>${c.ridgeAccount?'High ridge · Jun’s sighting':'High ridge · Rowan’s record 02'}</dd>`:''}
   <dt>09:40</dt><dd>Rowan signs the far ledger</dd>
   <dt>10:20</dt><dd>Causeway clears</dd>
  </dl>`;
  leaves.push(leaf('coast','Coast','Shell Cove · '+ROUTE_DATE,'Nori’s tide ledger',study('coast',margin+
   `<p>Forty minutes early. Nori’s boats were all still tied up.</p>`)+
   `<p class="field-pencil">The red ribbon on my Tide Lantern catches the current below the waves.</p>`+
   (!ridge&&!c.reported?`<details><summary>Ask about the journey</summary><div class="panel-detail-body"><div class="panel-actions"><button data-secret="clover-npc">Visit Jun ↗</button></div></div></details>`:'')));
 }
 if(c.ledger)leaves.push(leaf('landing','Log','Far landing · '+ROUTE_DATE,'The far shelter',
  `<p class="ledger-line"><strong>09:40</strong> Rowan</p><p class="field-pencil">Crossed via lower siphon channel. Harbour bell sounding through the foundation: two beats, three beats, two beats. Check resonance below Tideglass reef.</p>
  ${c.account?'<p>The road was still under water. Rowan went beneath it.</p>':''}
  ${impression('03','The tide marks reset every night. Something beneath this coast doesn’t. It’s keeping strict time.')}
  ${track('Harbour bell','harbour-pulse',HARBOR_PULSE)}`));
 if(c.iona)leaves.push(leaf('reef','Reef','Tideglass · Listening cup','Iona’s listening shelf',study('reef',
  `<p>The brass spout throws a jet against the shell wheel. In the garden, the current bends the jet.</p>
   <p>My listening cup fits against the plate at the well.</p>`)+
  `<p class="field-pencil">Keep the flow clear of the coral. Hold still near the rail and the silt settles.</p>`));
 if(c.response)leaves.push(leaf('sound','Echo','Tideglass · Two recordings','The well’s response',
  `<div class="paired-sounding">${track('Harbour bell','harbour-pulse',HARBOR_PULSE)}${track('Listening well','reef-response',RESPONSE_PULSE)}</div>
   ${impression('04','The reef isn’t echoing the harbour bell, and it isn’t calling for help. It’s answering—one beat off.')}
   <p>The shell inlay links the well to a cliff beacon and a mountain station.</p>`));
 return `<nav class="coast-index" aria-label="Coastal notes">${leaves.map(({key,tab},i)=>
  `<button type="button" data-leaf="${key}" aria-controls="leaf-${key}" ${i===leaves.length-1?'aria-current="page"':''}>${tab}</button>`).join('')}</nav>
  <div class="coast-book">${leaves.map(l=>l.html).join('')}
  </div><button class="panel-back" data-evidence-back>← Field journal</button>`;
}

// Local playback only. Turning a leaf or closing the journal cancels pending audio.
export function bindCoastalBook(panel,hear){
 const body=panel.querySelector('#panel-content'),nav=body.querySelector('.coast-index');
 if(!nav)return;
 const leaves=body.querySelectorAll('[data-page]');
 let audio,button,label,frame=0;
 function stop(){
  cancelAnimationFrame(frame);
  audio?.stop();
  audio=null;
  if(button){
   button.setAttribute('aria-pressed','false');
   button.textContent=label;
  }
  button=null;
  body.querySelector('.sounding')?.classList.remove('sounding');
  body.querySelectorAll('.strike').forEach(n=>n.classList.remove('strike'));
 }
 function turn(to){
  stop();
  for(const b of nav.children)b.removeAttribute('aria-current');
  to.setAttribute('aria-current','page');
  for(const page of leaves)page.hidden=page.dataset.page!==to.dataset.leaf;
  body.scrollTop=0;
 }
 function play(next){
  const same=button===next;
  stop();
  if(same)return;
  const strip=next.closest('.coast-strip'),ticks=strip.querySelector('.ink-track').children;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  button=next;label=next.textContent;button.setAttribute('aria-pressed','true');button.textContent=label.replace('Play','Stop');
  strip.classList.add('sounding');
  audio=hear(next.dataset.coastListen);
  let start=performance.now(),last=-1;
  function pulse(now){
   // Match the in-world well. Give the first decode time to arrive. When
   // muted or offline the same four marks remain playable without sound.
   const elapsed=audio?.elapsed();
   if(audio&&elapsed===undefined&&now-start>900){audio.stop();audio=null;start=now}
   const ms=elapsed??(audio?0:now-start);
   if(ms>=3000){stop();return}
   const i=Math.floor((ms-120)/300);
   if(i!==last){
    if(!quiet)ticks[last]?.classList.remove('strike');
    if(ticks[i]?.classList.contains('knock'))ticks[i].classList.add('strike');
    last=i;
   }
   frame=requestAnimationFrame(pulse);
  }
  frame=requestAnimationFrame(pulse);
 }
 turn(nav.querySelector('[aria-current]'));
 function click(e){
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.leaf)turn(b);
  else if(b.dataset.coastListen)play(b);
 }
 body.addEventListener('click',click);
 return ()=>{stop();body.removeEventListener('click',click)};
}
export function coastalPanel(sim,id,message=''){const c=sim.coastal||newCoastalInvestigation(),b=(command,label,selected)=>`<button data-coastal="${id}:${command}" ${selected===undefined?'':`aria-pressed="${selected}"`}>${label}</button>`;let content='';
 if(id.endsWith('-npc'))content=`${id==='shell-npc'?image(...plate.coast):id==='tideglass-npc'?image(...plate.reef) :''}<button data-coast-notes="read">Compare the field notes</button>`;
 else if(id==='salt-winch')content=`<p>Wind the handle clockwise. Two turns take up the slack in the chains. The third lifts the grate. Tap once to let the winch finish turning. The stone weight is ${c.winch?'raised and held by the ratchet':'resting against its stop'}.</p>${b('raise',c.winch?'Inspect the raised gate':'Wind for me')}`;
 else if(id==='salt-float')content=`<p>${c.float?'The float rises freely. A clear inlet feeds the bypass beneath the outward surface flow.':'A fork of driftwood traps the copper ball under the lip of the well. Lift the red bindings to ease it out.'}</p>${b('free',c.float?'Inspect the moving float':'Pull it free')}`;
 else if(id==='salt-channel')content=`<p>The upper water drifts toward the sea arch. Below it, the lantern ribbon bends toward the sheltered inlet. Three low stones mark the service channel.</p>${b('follow',c.passage?'Read the landing marks again':'Follow the lower stream')}`;
 else if(id==='salt-ledger')content=`<p>A visitor book sits above the splash line. A pressed shell keeps Rowan’s page open.</p>${b('record',c.ledger?'Read the copied entry':'Copy the visitor entry')}`;
 else if(id.startsWith('reef-vane')){const i=['reef-vane-a','reef-vane-b','reef-vane-c'].indexOf(id);content=`<p>${c.bypass?'Turn the spout until the stream catches the shell wheel. Watch how the current bends the jet.':'The spout is dry. Open the clear bypass around the coral.'}</p>${pulseMarkup(HARBOR_PULSE,'Harbour reference')}${pulseMarkup(vanePulse(c,i),c.bypass?'Vane reading':'Vane reading · unsteady flow')}<div class="instrument-settings">${['Aim left','Aim up','Aim right'].map((v,k)=>b(String(k),v,c.vanes[i]===k)).join('')}</div><button data-coast-listen="${c.vanes[i]===VANE_TARGETS[i]?'harbour-pulse':((c.vanes[i]-VANE_TARGETS[i]+3)%3===1?'reef-pulse-wide':'reef-pulse-close')}">Listen to this spacing</button>`;}
 else if(id==='reef-bypass')content=`<p>Young coral has grown over the old intake. An empty channel curves around it.</p>${b('open','Open the clear bypass',c.bypass)}${b('close','Close the bypass',!c.bypass)}`;
 else if(id==='reef-baffle')content=`<p>The weighted baffle can send water through the gallery or around it. The handrail leads to a clear pocket beside the well.</p>${b('1','Divert around the gallery',!!c.baffle)}${b('0','Return to the gallery',!c.baffle)}`;
 else if(id==='reef-well')content=`<p>A brass contact plate fits the listening cup. The lantern catches survey lines in the shell inlay. Pause by the rail to let disturbed silt settle.</p>${b('record',c.response?'Compare the response again':'Record the well’s response')}<details><summary>Visibility assistance</summary><div class="panel-detail-body"><p>Reduce the local silt effect without changing the puzzle.</p><div class="panel-actions"><button data-silt="reduce">Reduce silt</button><button data-silt="normal">Normal silt</button></div></div></details>${c.response?pulseMarkup(RESPONSE_PULSE,'Recorded response'):''}`;
 else content=`<p>Small glassfins trade places in the lee of a branching coral. The ravine loops back toward the well.</p>${b('observe','Record the glassfins')}`;
 return `<div class="coastal-instrument"><p class="instrument-feedback" role="status">${esc(message)||'Take a moment to look around.'}</p>${content}<button class="primary" data-do="resume">Back to exploring</button></div>`;}
