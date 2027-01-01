// Separate the two exchanges from repeat visits. No award or save writes here.
import {meetKeeper as meet} from './window-moth.mjs';
import {CHAPTER_ONE_STORY} from './chapter-one/chapter-one.mjs';
import {prepareNursery} from './window-flight.mjs';
// This module joins both solo and shared play after the title screen.
// Prepare only the pose code here. Models remain optional and streamed.
await prepareNursery();
export const paginate=message=>message.replaceAll('. ','.\n').replace('thumb, those','thumb,\nthose');
export const reefPages=message=>message.replace(/ (?=Folks call|Keep your breath|Just don’t|Go slowly|Rowan swore|I told him|I didn’t)/g,'\n');
export function meetKeeper(options){
 const {guide}=options;
 if(options.coast&&guide.id==='clover-npc'&&options.message.startsWith('Jun: 18 Rainmoot?')){
  const w=meet(options);
  w.margin=true;
  let role;
  w.sketch=(dialog,i,lines)=>{
   const tag=dialog.querySelector('small'),name=dialog.querySelector('h2');
   if(!role){
    role=tag.textContent;
    lines.push('09:05. It fits right in the gap.','From the ridge to the water.','Follow the slope on the sketch.','One line, all the way down to the sea.');
   }
   const notes=dialog.querySelector('[data-moth]'),next=dialog.querySelector('[data-next]');
   notes.hidden=i!==8&&!(options.revisit&&i===0);
   notes.textContent='Read field notes';
   notes.onclick=options.notes;
   tag.textContent=i<5?role:i===6?'Clover Fields':'Field journal';
   name.textContent=i<5?guide.name:i===6?'The orchard gate':'18 Rainmoot';
   if(i===4)next.textContent='Write in the margin';
   if(i===5)next.textContent='Look through the gate';
   if(i===6)next.textContent='Open the sketch';
   if(i===7)next.textContent='Trace the descent';
   if(i===8)dialog.querySelector('[data-stop]').textContent='Close journal';
   w.sheet?.layout(i);
  };
  w.paint();
  return w;
 }
 if(options.coast&&guide.id==='tideglass-npc'){
  const w=meet({...options,message:(options.message.startsWith('Iona: Hear that')?options.message.split(' Don’t force flow')[0]:options.message).replace(/ (?=The reef isn’t|Rowan tried|Listening cup|Those old carved|Give the current|When I was a kid|They weren’t|That silhouette|Keep both|And if you’ve got|Just enough)/g,'\n')});
  w.sketch=(dialog,i,lines)=>{
   const notes=dialog.querySelector('[data-moth]');
   notes.hidden=i!==lines.length-1;
   notes.textContent='Read the reef notes';
   notes.onclick=options.notes;
  };
  w.paint();
  return w;
 }
 if(options.coast&&guide.id==='shell-npc'){
  const w=meet(options);
  w.chart=options.message.startsWith('Nori: 18 Rainmoot.');
  w.chime=options.cue;
  w.sketch=(dialog,i,lines)=>{
   const notes=dialog.querySelector('[data-moth]');
   notes.hidden=i!==lines.length-1;
   notes.textContent='Compare field notes';
   notes.onclick=options.notes;
   if(w.chart){
    const next=dialog.querySelector('[data-next]');
    const label=['Read the ledger','Compare the copy','Look up',null,'Take the ribbon','Check the signature'][i];
    if(label)next.textContent=label;
    if(w.sheet)w.sheet.layout(i);
   }
  };
  w.paint();
  return w;
 }
 if(options.finale)options={...options,message:CHAPTER_ONE_STORY.northlight[1]};
 const {message}=options;
 if(guide.region==='northlight'&&CHAPTER_ONE_STORY.northlight.includes(message)){
  if(options.finale){
   const art=new Image();art.src='./assets/chapter-homecoming.webp';
   art.decode?.().catch(()=>{});
  }
  const w=meet(options);
  w.vellum=message===CHAPTER_ONE_STORY.northlight[0]?'first':'return';
  w.chime=options.cue;
  return w;
 }
 if(options.fitting&&guide.region==='ember'){
  const w=meet(options);
  w.smith='fit';
  w.chime=options.cue;
  return w;
 }
 if(guide.region==='ember'&&CHAPTER_ONE_STORY.ember.includes(message)){
  const w=meet(options);
  w.smith=message===CHAPTER_ONE_STORY.ember[0]?'open':'return';
  w.chime=options.cue;
  return w;
 }
 if(guide.region==='sunstone'&&message===CHAPTER_ONE_STORY.sunstone[1]){
  const w=meet(options);
  w.dayglass=true;
  w.chime=options.cue;
  const pages=message.slice(6).split(/ (?=Rowan left|Start with|Rowan asked|Hate it|Anyway|Once those)/);
  let role;
  w.sketch=(dialog,page,lines)=>{
   const label=dialog.querySelector('small');
   if(!role){
    role=label.textContent;
    lines.splice(0,lines.length,...pages);
    return w.paint();
   }
   if(w.mode==='talk'&&w.lensReady&&lines.length===pages.length){
    lines.push('A skink basks on the far bank.','');
    return w.paint();
   }
   const lens=w.mode==='talk'&&page>=pages.length;
   dialog.querySelector('h2').textContent=lens?(page===7?'The far bank':'Sunstone'):guide.name;
   label.textContent=lens?(page===7?'Through the telescope':'Above the canal'):role;
   if(w.mode==='talk'&&page>=6)dialog.querySelector('[data-next]').textContent=page===6?'Raise telescope':'Lower telescope';
   dialog.querySelector('p').hidden=lens;
   w.mask=dialog;
   if(!lens||page!==7)dialog.style.background='';
  };
  w.paint();
  return w;
 }
 if(guide.region==='sunstone'&&message===CHAPTER_ONE_STORY.sunstone[0]){
  const w=meet(options);
  w.bezel=true;
  w.catchLight=()=>options.cue('observatory-fit');
  return w;
 }
 if(guide.id==='shell-npc'&&message==='Nori: Back in one piece. Anything down there worth losing sleep over?'){
  const w=meet(options);
  w.nightAtPier=true;
  return w;
 }
 if(guide.region==='tideglass'&&message===CHAPTER_ONE_STORY.tideglass[0]){
  const w=meet(options);
  w.shallows=true;
  return w;
 }
 if(guide.region==='tideglass'&&message===CHAPTER_ONE_STORY.tideglass[1]){
  const w=meet({...options,message:reefPages(message)});
  w.siphon=true;
  return w;
 }
 if(guide.region!=='shell'||!CHAPTER_ONE_STORY.shell.includes(message))return meet(options);
 const w=meet({...options,message:paginate(message)});
 w.handoff=message===CHAPTER_ONE_STORY.shell[1];
 return w;
}
