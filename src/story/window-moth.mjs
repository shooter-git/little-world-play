import {unfold} from '../backpack/backpack-view.mjs';
import {speechBeats} from '../characters/atelier-motion.mjs';
import {BIOMES} from '../world/world-data.mjs';

// Local encounters are repeatable. Only the original talk action advances a quest.
const keepers={
 "fernwood":["SS", "Hold still a second—she likes the warmth off my palm. Watch how cleanly her wings hold the glow.", "There—that’s her hello. Rowan burned an entire Tuesday morning right on this porch learning how to flash it back. Told me he was weeding.", "Already feels cooler down by the creek. The canopy clearing’s next—sun hits harder up there, so give that shoot an extra pour.", "Those roots will hold through August. Bring the dew seeds back to Heartwood’s basin—she’s been waiting all morning.", "Start down by the brook where the soil’s packed hardest. Break the crust first or the water just runs off downhill and leaves the roots thirsty.", "Even the ferns on my windowsill perked up when that second root took. One last bed up on the hillside and we’re ahead of the heat."],
 "clover":["LS", "Look at that gold trim along his wingtips. He’s been answering my orchard lamps since dusk—thinks he owns the place.", "Oh, great—now you’ve formally invited him to supper. Fair warning, he eats the bruised plums first, bless him.", "Ha—I could smell fresh grain all the way from the mill door! Orchard terrace is next, right below the old plum trees.", "That’s plenty to wake the stones. Haul that load up to Copperwind and let’s give the mill a proper turn.", "East terrace first—it’s the driest patch on the hill. Get seed in the furrow and water behind it; you’ll know sungrain’s ripe the second the heads bow over.", "Two terraces green and the wind’s finally shifting uphill. Hit the windmill terrace and we’ll actually hear those copper sails earn their keep."],
 "shell":["SSL", "First winter I kept this tower, I swore there was a skiff signalling off the point every evening. Took me a week to realize it had wings. Watch the cove.", "Tracked your glass straight back to the pier. Keep a steady hand like that and I’ll hand you my keys next winter.", "One less crate banging holes in my rocks. Coral chest’s wedged farther round the point—watch your footing on the kelp.", "That’s the lot. Carry them up to Shellsong before the mist thickens.", "Start with the driftwood chest before the wash drags it back out. Break the salt crust off the iron clasp first or you’ll snap a nail trying to pry it.", "Good timing—tide’s just starting to turn back in. Grab the shoreline chest while your knees are still dry."],
 "tideglass":["LSL", "People think the reef is quiet just because it doesn’t shout. Even this little night-skimmer speaks the local tongue.", "Glassfins do something like that in deep water. One flash for a stranger, twice when they decide you belong.", "Did you see that? Didn’t take five seconds for a silver shoal to slip through the gap you opened. Reef- edge net is next.", "Water’s clear all the way to the drop. Bring the tumbled sea glass up to the beacon.", "Start at the lagoon net. Unknot the stone anchors underneath before you lift—yank it straight up and you’ll tear the young staghorn right off the rock.", "The current’s already running cleaner past the pilings. Clear that last net out of the tidepool and the shallows can breathe again."],
 "sunstone":["SL", "Watch the far wall of the canal. She’s been testing reflections off my sluice gates every twilight—strictly consistent intervals, too.", "Ha—look at her circle right to your sleeve! My very first mirror was a bent soup spoon when I was eight. She approved of that one too.", "Better—there’s a straight bar of light along the upper canal again. Zenith mirror’s next; mind the brass lock, it sticks if you rush it.", "That’s all the light the dome needs. Bring the three prism shards inside when you’re ready.", "Begin at the dawn mirror—that’s my baseline angle. Sweep the reflection gently across the poppy slope until the receiver stone catches clean.", "Two channels reading true. Set the dusk mirror south and Dawnwell will finally stop squinting half- blind."],
 "ember":["SLL", "Rowan and I used to sit on this wall counting those flashes between gusts. Think you’ve got the timing to answer him?", "Dropped right out of a gale onto your shoulder. Unbelievable. I’ve been trying that since breakfast.", "Hear that? Pipe stopped coughing like an old stove. Take the ridge valve next—that one runs hotter.", "Three vents breathing clean. Bring those warm crystals back to the station before they cool off.", "Start at the lower vent valve—easiest one to bleed. Turn slow and let the gauge needle settle before you touch it again, or you’ll chase it all afternoon.", "Pressure’s nearly square across the flank. Summit valve’s the last stubborn one; crack it steady and listen for the hum."],
 "northlight":["LSSL", "On nights when the aurora hangs dead still, I watch the smaller lights down near the snow. Answer her gently.", "Listen to that—two small lights holding a conversation under ten thousand stars. I could sit here till morning.", "One quadrant clear—the frost is already backing off the rim. Move to the polar lens next; zenith takes a light touch.", "All three lenses true. Carry the star ice into the center ring.", "Begin with the dawn star lens. Swing the brass arc onto the stars first; only sharpen the focus once the glass stops drifting.", "Nearly there. Bring the evening lens around to the crescent and the orrery can finally read the whole sky at once."]
};
export function linesFor(guide,sim,message){
 const region=guide.region,stage=sim.quests[region],notes=keepers[region];
 let text=message.replace(new RegExp('^'+guide.name+':\\s*'),'');
 if(region==='tideglass'&&/^(Hear that overhang|All this time|Don’t force flow)/.test(text))return text.split('\n');
 if(region==='clover'&&text.startsWith('18 Rainmoot?'))
  return text.split(/ (?=Came skimming|asked me if|Remember it clear|Never saw)/);
 if(region==='shell'&&text.startsWith('18 Rainmoot.'))
  return text.split(/ (?=Look here|Now look|Forty minutes|There’s a rusted|Clip this|Currents lie)/);
 if(region==='northlight'&&(text.startsWith('I wondered how long')||text.startsWith('Your journal remembers')))
  return text.split(/ (?=Rowan left these pages with me|Told me|Before we|Rowan’s atlas|Everyone down|He didn’t|The night|looked past|Go back|Now that)/);
 if(region==='ember'&&text.startsWith('Tell me Safa sent'))
  return text.split(/ (?=Good\. Because|Lower, ridge|or you’ll blow)/);
 if(region==='ember'&&text.startsWith('Keep that. Old survey'))
  return text.split(/ (?=Plenty of stations|And since Safa|I can bolt|Won’t fly|Leave yourself)/);
 if(region==='sunstone'&&text.startsWith('Half a degree here,'))
  return text.split(/ (?=People blame|So that’s where|Never mind|Dawn, Zenith|Align them)/);
 if(region==='fernwood'&&text.startsWith('You’ve got clean boots.'))return text.split(/ (?=I’m Mira\.|Take Rowan’s|The old Trailwing|Rowan left|If you run)/);
 if(region==='fernwood'&&text.startsWith('There. Even the conservatory'))return text.replace('ready—Jun','ready— Jun').split(/ (?=Keep the book\.|Head east to|Jun’s mill|And remember that stone\.)/);
 // Give the interrupted reach and the pause before Rowan's absence their
 // own beats. Keep the lines intact when stepping back through the exchange.
 if(region==='clover'&&text.startsWith('Hold on—is that Rowan’s old canvas?'))
  return text.split(/ (?=I told him last autumn|Actually, hang on|Mira’s fibres|and I’d love|Help me wake)/);
 if(region==='clover'&&text.startsWith('Now listen to her.'))
  return text.replace('cliffs—and','cliffs— and').split(/ (?=Wing’s balanced|Find flat ground|Rowan used to|Told me the view|\.\.\.he didn’t|If you feel|and if you head)/);
 if(!notes)return [text];
 if(text.startsWith('Help all three ')){
  const work=sim.world.resources.filter(x=>x.region===region);
  const done=work.filter(x=>sim.workProgress[x.id]?.complete);
  const next=work.find(x=>!sim.workProgress[x.id]?.complete);
  text=notes[[5,3,6,4][Math.min(3,done.length)]]+(next?' Next stop · '+next.name.toLowerCase():'');
 }
 if(region==='fernwood'&&text.startsWith(notes[5]))return text.split(/ (?=Break the crust|Next stop)/);
 if(stage===2&&text.startsWith('Restore the '))text=notes[4];
 const parts=[];
 for(const sentence of text.match(/.{1,132}(?=\s|$)/gu)||[text]){
  if(parts.length&&parts.at(-1).length+sentence.length<135)parts[parts.length-1]+=' '+sentence.trim();
  else parts.push(sentence.trim());
 }
 return parts;
}

export const longFlashMs=450;
export const flashLength=ms=>ms>=longFlashMs?'L':'S';

export function beginSignal(w){
 w.repeat=w.mode==='answer';w.beat=-1;w.shown=0;w.lower=0;w.mode='watch';w.clock=0;w.matches=0;w.pulse=0;w.retry=false;
}
export function reply(w,key){
 if(w.mode!=='answer'||(key!=='L'&&key!=='S'))return;
 w.retry=key!==w.code[w.matches];
 w.pulse=key==='L'?.74:.26;
 if(w.retry)return 'miss';
 if(++w.matches===w.code.length){w.mode='visit';w.clock=0;return 'visit';}
 return 'yes';
}
export function advance(w,dt){
 dt=Math.max(0,Math.min(.1,dt));
 w.time+=dt;w.clock+=dt;
 w.pulse=Math.max(0,w.pulse-dt);
 w.beat=-1;
 if(w.mode!=='watch')return;
 let t=w.clock-1;
 if(t<0)return;
 for(let i=0;i<w.code.length;i++){
  const duration=w.code[i]==='L'?.82:.28;
  if(t<duration){w.beat=i;w.shown=i+1;return;}
  if((t-=duration+.45)<0)return;
 }
 w.mode='answer';
}

export function meetKeeper({guide,sim,message,cue,leave,takePack,heardMill=false,fitting=false,finale=false,slip=false,overlay=false}){
 const [code,intro,thanks]=keepers[guide.region],role=BIOMES.find(b=>b.id===guide.region).role;
 const w={id:guide.id,keeper:true,finale,epoch:sim.epoch,code,clock:0,time:0,mode:'talk',beat:-1,pulse:0,matches:0};
 const lines=overlay?['Lay the rubbing over the sketch.',...message.replace(/^Mira: /,'').split(/ (?=He didn’t|Keep both sheets)/)]:slip?[...message.replace(/^Mira: /,'').split(/ (?=I took it|Showed it|That’s the bent|I remember when|Said he|I wrote the date|If Rowan)/),'The lines look like planting rows. Try turning the paper.','Contours. And there’s the cedar, bent over the stream.']:fitting?['The cage holds firm.','The crystal catches the light.', 'Don’t lean back when the prop bites. Let the wing lift first.', 'Sunspindle packed for everyone. Equip it from your backpack. Power starts after a short glide. Push up to climb. Tap Cut or press Space to coast, then Start or Space to restart.']:linesFor(guide,sim,message);
 const dialog=document.createElement('dialog');
 dialog.id='reef-winch';dialog.className='keeper';dialog.setAttribute('aria-labelledby','keeper-name');
 dialog.innerHTML=`<div class="winch-top"><div><small>${role}</small><h2 id="keeper-name">${guide.name}</h2></div><button aria-label="Leave conversation" data-exit>×</button></div>
 <div class="winch-desk"><div class="wing-sequence" hidden>${[...code].map(k=>'<i class="'+k+'"></i>').join('')}</div>
 <p aria-live="polite"></p><div class="wing-actions"><button data-back aria-label="Previous page">‹</button><button data-next></button><button data-moth>Watch the moth</button><button data-lamp data-pointer-release aria-label="Tap for a short flash or hold for a long flash"><span>Tap or hold to glow</span></button><button data-short>Short</button><button data-long>Long</button><button data-stop></button></div></div>`;
 let page=0,closed=false,assembly;
 const find=k=>dialog.querySelector('[data-'+k+']');
 const text=dialog.querySelector('p'),track=dialog.querySelector('.wing-sequence');
 const name=k=>k==='L'?'long':'short';
 const sequence=[...code].map(name).join(', ');
 track.setAttribute('role','img');track.setAttribute('aria-label',sequence);
 function layout(){
  w.side=innerHeight<=540||innerWidth>=980;
  w.shift=innerHeight<700?.27:.18;
 }
 layout();window.addEventListener('resize',layout);
 w.intro=guide.region==='fernwood'&&lines[0].startsWith('You’ve got clean boots.');
 // Make the handoff available even when the close-up art is still streaming.
 if(w.intro)lines.push('Rowan’s blanket is rolled up on top. The teal sails on either side open into one hang glider.',
  'A hand-stitched journal, half blank. A brass survey pin. One dry pinecone.');
 // These observations belong to this visit alone. Inspecting
 // a pocket never dispatches an interaction or changes expedition state.
 if(w.intro){
  const notes=[
   ['Field journal','A cedar sprig in green ink. Rowan left the facing page blank.'],
   ['Survey pin','A thin brass needle, tucked safely through the lining.'],
   ['Dry pinecone','A pinecone in a pocket sewn just big enough to hold it.'],
   ['Trailwing','Red twine holds the glider’s cracked left spar together. Jun should see this.']
  ];
  const marks=notes.map(([name],i)=>{
   const b=document.createElement('button');
   b.type='button';b.dataset.pocket=name;b.setAttribute('aria-label','Examine '+name.toLowerCase());
   b.hidden=true;dialog.insertBefore(b,dialog.querySelector('.winch-desk'));
   b.onclick=()=>{
    if(!w.inspected||w.mode!=='talk'||page!==7||b.hidden)return;
    w.detail=i;cue('observatory-fit');paint();find('back').focus({preventScroll:true});
   };
   return b;
  });
  w.locate=(i,x,y)=>{
   const b=marks[i];
   if(x==null){if(!b.hidden)b.hidden=true;return}
   // Keep the two small fittings a finger-width apart in short landscape views.
   const px=Math.round(x*100),py=Math.round(y*100);
   if(i===1){b.pinX=px;b.pinY=py;return}
   if(i===2){
    const pin=marks[1],gap=Math.ceil(480000/innerHeight);
    const shift=Math.max(0,Math.ceil((gap-py+pin.pinY)/2));
    place(pin,pin.pinX,pin.pinY-shift);
    place(b,px,py+shift);
   }else place(b,px,py);
  };
  function place(b,px,py){
   if(b.lastX!==px){b.lastX=px;b.style.left=px/100+'%'}
   if(b.lastY!==py){b.lastY=py;b.style.top=py/100+'%'}
   if(b.hidden)b.hidden=false;
  }
  // Introduce the glider at the lift, before the player opens the inventory.
  // Keep the illustration out of the initial request and the action row.
  let sail;
  w.showPocket=()=>{
   if(page!==7||w.mode!=='talk'||!w.pack)w.detail=null;
   const back=find('back'),item=notes[w.detail];
   if(item||page!==7||w.mode!=='talk')for(const b of marks)b.hidden=true;
   back.setAttribute('aria-label',item?'Back to the open pack':'Previous page');
   back.textContent=item?'‹ Pack':'‹';
   const show=w.mode==='talk'&&(page===6||w.detail===3);
   if(show&&!sail){
    sail=document.createElement('button');
    sail.type='button';
    sail.className='trailwing-fold';
    sail.innerHTML='<img src="./assets/items/trailwing-folded.webp" alt=""><span>Trailwing<small>▶ Watch it open</small></span><img src="./assets/items/trailwing.png" alt="">';
    const label=sail.querySelector('small');
    sail.onclick=()=>unfold(sail,label);
    for(const img of sail.querySelectorAll('img'))img.onerror=()=>img.hidden=true;
    text.before(sail);
   }
   if(sail){
    if(!show&&sail.querySelector('.wing-film'))sail.click();
    sail.hidden=!show;
   }
   if(!item)return;
   dialog.querySelector('#keeper-name').textContent=item[0];
   text.textContent=item[1];
   find('moth').hidden=true;
  };
 }
 w.returnBook=guide.region==='fernwood'&&lines[0].startsWith('There. Even the conservatory');
 if(guide.region==='clover')w.orchard=lines[0].startsWith('Hold on—is that Rowan’s old canvas?')?'grain':lines[0].startsWith('Now listen to her.')?'wing':null;
 // Local listeners can still step back. Skips, late arrivals and old saves
 // always retain the full exchange.
 if(heardMill&&w.orchard==='wing')page=1;
 if(slip){
  w.slip=true;w.chime=cue;w.overlay=overlay;
  const last=lines.length-1;
  dialog.classList.add('survey');
  w.sketch=(_,i)=>{
   if(overlay){
    find('moth').hidden=true;
    dialog.querySelector('small').textContent=i?role:'Field journal';
    dialog.querySelector('h2').textContent=i?guide.name:'Two sheets';
    if(i===0){
     find('next').textContent=w.noSheet?'Ask Mira':'Lay them together';
     if(w.noSheet)text.textContent='The two sheets are in your journal.';
    }
    w.sheet?.layout(i,1);
    return;
   }
   const study=i>=last-1;
   dialog.querySelector('small').textContent=study?'Field journal':role;
   dialog.querySelector('h2').textContent=study?'The torn sketch':guide.name;
   find('moth').hidden=true;
   if(i===last-2)find('next').textContent='Take a closer look';
   if(i===last-1)find('next').textContent=w.noSheet?'Read the sketch':'Turn the paper';
   if(i===last-1&&w.noSheet)text.textContent='The paper is in your field journal. The handwriting is easier to read from the other side.';
   if(i===last)find('stop').textContent='Keep exploring';
   w.sheet?.layout(i,last);
  };
  w.finishTurn=()=>{if(!closed&&page===(overlay?0:last-1))find('next').click()};
 }
 function paint(){
  w.page=page;
  const talk=w.mode==='talk',end=page===lines.length-1,listen=w.mode==='watch',answer=w.mode==='answer',visit=w.mode==='visit';
  w.paintedReady=w.ready;w.paintedOffline=w.offline;
  text.textContent=talk?lines[page]:listen?intro:visit?thanks:w.retry?'Try a '+name(code[w.matches])+' flash. Keep going.':'Your turn. Tap for a dot, hold for a dash.';
  track.hidden=talk||visit;
  for(let i=0;i<code.length;i++)track.children[i].dataset.light=i<w.matches?'lit':i===w.beat?'now':listen&&i>=w.shown?'waiting':'';
  find('back').hidden=!talk||page===0;
  find('next').hidden=!talk||end;find('next').textContent='Next  '+(page+1)+' / '+lines.length+'  ›';
  find('moth').hidden=finale||fitting||listen||!!w.offline||!w.ready||talk&&!end;
  find('moth').textContent=talk?'Watch the moth':'Watch again';
  if(!answer)cancelHold();
  lamp.hidden=find('short').hidden=find('long').hidden=!answer;
  find('stop').hidden=talk&&!end;find('stop').textContent=finale?'Continue':talk||visit?'Keep exploring':'Back';
  if(fitting){
   dialog.querySelector('small').textContent=page===2?role:'Flight workshop';
   dialog.querySelector('h2').textContent=page===2?guide.name:'Sunspindle';
   find('next').textContent=['Fit the crystal','Shoulder the harness','Flying tips'][page]||'';
  }
  assembly?.refresh();
  if(w.intro&&!talk){
   // The last insert names the pack. Hand the stage back to Mira
   // when the player moves from the flap to the moth.
   dialog.querySelector('#keeper-name').textContent=guide.name;
   dialog.querySelector('small').textContent=role;
   w.lifting=false;
  }
  if(w.intro&&talk){
   if(page===5)find('next').textContent='Lift Rowan’s pack';
   if(page===6)find('next').textContent='Open the flap';
   dialog.querySelector('#keeper-name').textContent=page>=6?'Rowan’s pack':guide.name;
   dialog.querySelector('small').textContent=page<6?role:page===6?'In your hands':'Under the flap';
   w.lifting=page>=6;
   w.pack?.();
  }
  w.showPocket?.();
  w.sketch?.(dialog,page,lines);
  if(w.returnBook&&w.inkReady){
   if(lines.length===5){
    lines.push('Leave room on the facing page.','');
    return paint();
   }
   const reading=talk&&page>=5;
   dialog.querySelector('#keeper-name').textContent=reading?'Rowan’s journal':guide.name;
   dialog.querySelector('small').textContent=reading?'Inside cover':role;
   if(talk&&page===4)find('next').textContent='Open the journal';
   if(talk&&page===5)find('next').textContent='Look up';
   text.hidden=reading&&end;
  }
  // Only the speaker gets a performance. Reading a page, assembling
  // the wing and waiting for a tap keep the mouth at rest.
  const spoken=(talk||listen||visit)&&dialog.querySelector('#keeper-name').textContent===guide.name?text.textContent:'';
  if(w.spokenLine!==spoken){
   w.spokenLine=spoken;
   w.speech=spoken?speechBeats(spoken,guide.region):null;
  }
  if(answer&&document.activeElement===find('stop'))lamp.focus({preventScroll:true});
  if(!dialog.contains(document.activeElement)||document.activeElement?.hidden){
   (answer?find('short'):listen?find('stop'):talk&&!end?find('next'):find('stop')).focus({preventScroll:true});
  }
 }
 function close(accepted=true){
  if(closed)return;
  closed=true;w.sheet?.dispose();assembly?.dispose();cancelHold();window.removeEventListener('blur',cancelHold);document.removeEventListener('visibilitychange',cancelHold);window.removeEventListener('resize',layout);window.removeEventListener('keydown',key,true);
  dialog.close();dialog.remove();document.body.classList.remove('at-winch');leave(accepted);
 }
 const lamp=find('lamp'),caption=lamp.querySelector('span');
 let pointer,start,timer;
 function cancelHold(){
  if(pointer===undefined)return;
  pointer=undefined;w.glowing=false;clearTimeout(timer);
  lamp.removeAttribute('data-hold');caption.textContent='Tap or hold to glow';
 }
 window.addEventListener('blur',cancelHold);
 document.addEventListener('visibilitychange',cancelHold);
 lamp.onpointerdown=e=>{
  if(w.mode!=='answer'||pointer!==undefined||e.button!==0)return;
  e.preventDefault();
  lamp.setPointerCapture(e.pointerId);
  pointer=e.pointerId;start=e.timeStamp;w.glowing=true;
  lamp.dataset.hold='short';caption.textContent='•  Short';
  timer=setTimeout(()=>{
   lamp.dataset.hold='long';caption.textContent='━  Long · release';
  },longFlashMs);
 };
 // The text changes on release. Suppress the compatibility tap before it can
 // hit a different button that just moved under the finger.
 lamp.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
 lamp.oncontextmenu=e=>e.preventDefault();
 lamp.onpointercancel=lamp.onlostpointercapture=e=>{if(e.pointerId===pointer)cancelHold();};
 lamp.onpointerup=e=>{
  if(e.pointerId!==pointer)return;
  const length=flashLength(e.timeStamp-start);
  cancelHold();flash(length);
 };
 lamp.onclick=e=>{if(!e.detail&&!e.pointerType)flash('S');};
 function flash(k){
  if(pointer!==undefined)return;
  const result=reply(w,k);
  if(result)cue(result==='visit'?'dew-bells':result==='miss'?'star-miss':k==='S'?'reef-vane':'observatory-fit');
  paint();
 }
 function key(e){
  e.stopPropagation();
  if(e.repeat)return;
  if(w.detail!=null&&(e.code==='Escape'||e.code==='KeyE')){
   e.preventDefault();find('back').click();return;
  }
  if(e.code==='Escape'){e.preventDefault();close();}
  if(e.code==='KeyE'){e.preventDefault();if(w.mode==='talk'&&page<lines.length-1)find('next').click();else if(w.mode==='visit'||w.mode==='talk')close();}
  if(w.mode==='answer'&&['Digit1','Digit2'].includes(e.code))flash(e.code==='Digit1'?'S':'L');
 }
 find('exit').onclick=()=>close();
 dialog.oncancel=e=>{e.preventDefault();close();};
 find('stop').onclick=()=>{
  if(w.mode==='watch'||w.mode==='answer'){if(w.intro){lines.length=6;page=5}w.intro=false;w.lower=w.time;w.mode='talk';w.clock=0;w.beat=-1;paint();}
  else close();
 };
 find('back').onclick=()=>{
  if(w.detail!=null){w.detail=null;paint();return}
  if(!page)return;page--;w.clock=0;paint();
 };
 find('next').onclick=()=>{if(page>=lines.length-1||assembly?.play())return;
  if(w.intro&&page===5&&!w.taken){
   w.taken=true;takePack?.();
   if(closed)return;
  }
  page++;w.clock=0;paint();};
 find('moth').onclick=()=>{beginSignal(w);paint();};
 find('short').onclick=()=>flash('S');find('long').onclick=()=>flash('L');
 w.tick=(dt,phase,valid)=>{
  if(!valid)return close(false);
  const mode=w.mode,prev=w.beat;advance(w,dt);assembly?.tick();
  if(w.beat>=0&&w.beat!==prev)cue(code[w.beat]==='L'?'observatory-fit':'reef-vane');
  if(mode!==w.mode||prev!==w.beat||w.ready!==w.paintedReady||w.offline!==w.paintedOffline)paint();
 };
 if(fitting)w.loaded=import('./chapter-one/ember/yoke-input.mjs').then(({controls})=>{
  if(!closed){assembly=controls(w,dialog,find,text);paint()}
 }).catch(()=>{});
 w.close=()=>close(false);document.body.append(dialog);document.body.classList.add('at-winch');
 w.paint=paint;dialog.showModal();paint();window.addEventListener('keydown',key,true);
 return w;
}
