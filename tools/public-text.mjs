// Catch common walkthrough language before it reaches players. This is a
// backstop for an editorial pass. Do not put real answers in these rules.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

import {createWorldData} from '../src/world/world-data.mjs';
import {ITEM_CATALOG} from '../src/backpack/backpack.mjs';
import {ASTER} from '../src/world/celestial-model.mjs';

// Use the existing game vocabulary. Never put combinations or walkthroughs
// into tests or error messages. Match whole names, including possessives.
const world=createWorldData();
const names=[
 ...world.pois.map(p=>p.name),
 // A descriptive suffix is often dropped when discussing a location.
 ...world.pois.map(p=>p.name.replace(/ (?:beach|station|lodge|watch|shelter|lookout|passage|garden|workshop|valve|lens)$/i,''))
  .filter(name=>name.split(/\s+/).length>=2),
 ...world.biomes.map(b=>b.name),
 ...ITEM_CATALOG.map(item=>item.name),
 ...ITEM_CATALOG.filter(item=>item.category==='transport').map(item=>item.name.split(' ')[0]),
 ASTER.name,'Rowan','Architects','Wayfarer'
];
const words=text=>` ${text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()} `;
const protectedNames=[...new Set(names.filter(Boolean).map(words))];

const risks=[
 // Linked commit subjects and generated comparisons may preview old story text.
 /(?:^|[\/\s(])(?:commits?|compare)\/[\w.%-]+/i,
 /\b(?:full changelog|what.s changed)\b/i,
 // Descriptions of timing or access can be tips even without a named location.
 /\b(?:appears?|arrives?|returns?|visits?|meet|spawns?|reachable|visible|available|hides?|waits?) (?:[a-z]+ ){0,5}(?:after dark|before sunrise|at sunset|at midnight|by moonlight|at low tide|at high tide)\b/i,
 /\b(?:is|are|was|were) (?:only )?(?:accessible|reachable|visible|available) (?:from|via|through|using|by|with|near|behind|beyond|under|above)\b/i,

 // A recap or bug description can explain a solution without using
 // an imperative. Use generic example language in the test fixtures.
 /\b(?:is|are|was|were|be|been|gets?|got) (?:only |also |finally |now )?(?:opened|activated|solved|revealed|unlocked|triggered|obtained|restored|completed|lit|powered|accessed|reached|earned|granted|found) (?:by|with|using|via|through|from|at|near|in|on|when|if|once)\b/i,
 /\b(?:turn|press|lower|raise|release|hold|push|touch|drag|align|place|match|rotate|click|tap|pull|light|move|use|equip|bring|wear|carry|insert|take|find|collect|give|combine) (?:[a-z0-9]+ ){1,6}(?:so (?:that )?(?:you|the)|to (?:get|gain|find|light|power|enter|free|start|stop|cross|raise|lower|learn|make|earn|discover|pass|see|wake|meet))\b/i,
 /\b(?:turns?|switches?|lights?|moves?|changes?|falls?|rises?|breaks?|drops?|lifts?|starts?|stops?|wakes?|returns?|responds?|reacts?|works?) (?:[a-z0-9]+ ){0,2}(?:if|when|once|whenever) (?:you|a player|the player|the explorer)\b/i,
 /\b(?:reveals?|revealed|revealing|unlocks?|unlocked|unlocking|betrays?|betrayed|betrayal|culprit|real identity|true identity|turns out to be)\b/i,
 // Review directional variants and implied requirements, even in a
 // change summary that doesn't begin with an instruction.
 /\b(?:needs?|needed|requires?|required|accepts?|accepted|demands?|demanded) (?:exactly |only )?(?:a|an|the|your|both|all|each|every)\b/i,
 /\b(?:(?:turn|roll|swing|point|aim|push|pull|lift|lower|tilt)(?:s|ed|ing)?|(?:slid|swip|mov|rotat|nudg)(?:es?|ed|ing)|drag(?:s|ged|ging)?|spin(?:s|ning)?) (?:[a-z0-9]+ ){0,3}(?:(?:up|down|left|right|back|for|in|out)wards?|counter clockwise|anti clockwise)\b/i,
 /\b(?:tap|press|hold|push|pull|click|turn|strike|touch|rotate|step on|drag|slide) (?:[a-z0-9]+ ){0,5}(?:twice|thrice|once|again|repeatedly|simultaneously|together)\b/i,
 /\b(?:gives?|gave|shows?|showed|tells?|told|offers?|offered|points?|pointed) (?:you|the player|the explorer) (?:where|how|which|what|when|why|who)\b/i,
 // Generic action chains can be a walkthrough even without proper nouns.
 /\b(?:tapping|pressing|holding|turning|placing|aligning|combining|inserting|matching|moving|lighting|rotating|pulling|pushing) (?:[a-z0-9]+ ){1,5}(?:opens?|activates?|triggers?|frees?|completes?|restores?|starts?|allows?|makes|gives?|lets?|causes?)\b/i,
 /\b(?:works?|responds?|appears?|accessible|available|visible|enabled|lit|active) (?:only )?(?:when|while|once|if|until|upon|after|before|during) (?:you|the|a|an|both|all|each|every|your)\b/i,
 /\b(?:red|orange|yellow|green|blue|purple|white|black|violet|gold|silver|amber)(?:\s+(?:then\s+)?(?:red|orange|yellow|green|blue|purple|white|black|violet|gold|silver|amber)){2,}\b/i,
 /\b(?:[a-z]|[0-9])(?:\s*(?:→|➜|⇒|->|then)\s*(?:[a-z]|[0-9])){2,}\b/i,
 /\b(?:short|long|high|low)(?:\s+(?:then\s+)?(?:short|long|high|low)){2,}\b/i,

 // Describing the result of an action can give it away just as easily
 // as a direct instruction. Keep the public description about the change.
 /\b(?:earn(?:s|ed)?|receive(?:s|d)?|obtain(?:s|ed)?|gain(?:s|ed)?|awarded|granted) (?:a |an |the |your )?[a-z]+\b/i,
 /\b(?:listen|watch|look|check|search|wait) (?:closely |carefully )?(?:for|under|behind|above|beneath|inside|beside|between|near|until)\b/i,
 /\b(?:read|trace|follow|count|copy|repeat|notice|study|remember) (?:the |your )?(?:[a-z]+ ){0,3}(?:markings?|marks?|pulses?|lights?|flashes?|sounds?|colou?rs?|beats?|tracks?|shadows?|signals?|clues?|notes?|symbols?|pattern|rhythm|crosswinds?|steps?)\b/i,
 /\b(?:clue|hint|key|missing piece|right (?:one|choice|way)) (?:lies|comes|is|was|sits|hides|waits|points)\b/i,
 /\b(?:hidden|tucked|buried|concealed|waiting|sitting|lies?|rests?|found) (?:just |directly )?(?:under|underneath|beneath|beside|behind|between|beyond|past|within|inside|near|along|above|below|across)\b/i,
 /\b(?:first|second|third|fourth|last|middle|leftmost|rightmost|upper|lower) (?:switch|lever|plate|mark|symbol|slot|dial|key|button|pedal|valve|target|tile|position) (?:first|last|next|then|opens|activates|is)\b/i,
 /\bin (?:exchange|return) for\b/i,
 /\b(?:[1-9]|one|two|three|four|five|six|seven|eight|nine|ten)(?:\s+(?:then\s+)?(?:[0-9]|one|two|three|four|five|six|seven|eight|nine|ten)){2,}\b/i,
 /(?:[⬆⬇⬅➡↑↓←→↖↗↘↙]\ufe0f?[\s,·-]*){3,}/u,
 /\b(?:opens?|activates?|triggers?|appears?|spawns?|drops?|grants?|awards?|yields?|disappears?) (?:as soon as|once|only|after|before|during|at|when|if|upon|the|a|an|your)\b/i,
 /\b(?:the|your) (?:next|last|final|first|second|third|fourth|missing|remaining|hidden) (?:move|step|mark|clue|piece|one|input|button|lever|stop|item|symbol|part|location|destination|choice|position|note|beat|turn|switch|target)\b/i,
 /\b(?:start|begin|finish|end|continue) (?:with|at|by|on) (?:the|your|a|an)\b/i,
 /\b(?:use|equip|wear|carry|bring|take|give|show|put|insert|move|shift|turn|hold|keep|aim|point|guide|drag|slide|fit|pull|drop|place|line up|switch|light|rotate|lift|lower|press|select|choose|match|connect|push|set|flip|pick) (?:the |a |an |your )?(?:[a-z0-9]+ ){1,5}(?:into|towards?|at|before|after|under|above|beneath|beside|behind|between|inside|against|near|until|onto|with|twice|instead|next|first|last|second|third|to the|in the|on the)\b/i,
 /\b(?:answer|password|combination|code|solution|correct choice|pattern|sequence) (?:for |to )?(?:[a-z0-9]+ ){1,4}(?:is|was|starts|begins|ends|goes|must)\b/i,
 /\b(?:you (?:can|will|ll|need to)|players? (?:can|will|must|should)|explorers? (?:can|will|must|should)) (?:get|gain|learn|earn|receive|discover|find|meet|see|take|pick up|use|access|reach|open|turn|solve|collect|restore)\b/i,

 /\b(?:the trick is|the key is|the clue is|how to (?:solve|beat|finish|reach)|hidden in|points? (?:at|to) the|opens? (?:if|when|with)|leads? to (?:the|a|an)|(?:reward|solution|hint|spoiler)s?\s*[:=])/i,
 /\b(?:north|west|south|east|left|right|up|down)(?:\s*(?:[,→>\/\-]|then)\s*(?:north|west|south|east|left|right|up|down)){2,}\b/i,
 /\b(?:first|start by)\b[^.!?]{1,80}\b(?:next|then|finally)\b/i,
 /\b(?:password|pin|code|combination|answer|order|pattern|sequence)\s+(?:of\s+)?\d{3,}\b/i,
 /\b(?:\d+\s+(?:then\s+)?){2,}\d+\b/i,
 /\b(?:the answer is|is found (?:at|in|near)|can be found|must first|prerequisite|requires? (?:a|an|the|you)|in exchange for|as a reward|receive(?:s|d)? the|gives? (?:the player|the explorer)|hand(?:s|ed)? (?:the player|the explorer))\b/i,
 /\b(?:sequence|pattern|combination|order|solution|code|pin|answer)\s+(?:is|was|goes|should be)\b/i,
 /\b\d+(?:\s*[,→\-–>/·]+\s*\d+){2,}\b/,
 /\b(?:dial|turn|move|set|rotate|pull|slide|push|press)\b[^.!?]{0,48}\b(?:left|right|up|down|high|low|middle|centre|center|first|last)\b/i,
 /\b(?:walkthrough|answer key|correct (?:order|answer|combination)|(?:combination|password|pin|passcode|code|answer|order)\s*[:=]|(?:enter|type|dial|use)\s+\d{3,})/i,
 /\b(?:then (?:use|turn|open|go|move|tap|press|hold|select)|(?:to|and) (?:unlock|reveal|solve)|(?:go|head|travel|talk|speak) to the|hidden (?:behind|under|inside)|(?:first|next|last) (?:press|turn|tap|go|use))\b/i,
 /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) [a-z-]+ [a-z-]+s\b/i,
 /\b(?:left|right|up|down)(?:\s*(?:[,→-]|then)\s*(?:left|right|up|down)){2,}\b/i,
 /\b(?:to (?:open|activate|complete|restore|reach|trigger|obtain|access)|only (?:during|at|with|after)|hidden (?:by|at|in|on|near)|located (?:in|at|near)|the (?:trick|answer|solution) (?:to|for)|in this order)\b/i,
 /\b(?:press|set|select|touch|pull|tap|rotate|turn|match|align|hold|slide|place) (?:the |a )?(?:\w+ ){0,3}(?:before|after|then|until|twice|thrice)\b/i,
 /(?:[↑↓←→]\s*){3,}/,

 /\b(?:unlock(?:s|ed)?|reveal(?:s|ed)?|ending|plot twist|secret(?:s)?|solution(?:s)?)\b/i,
 /\b(?:after (?!dark)(?:you|the|restoring|completing|lighting)|before you|once (?:you|both|all)|until (?:you|the)|when you|only if|at (?:night|dawn|dusk|noon)|wait for|return to|follow the|look for|bring the|visit the|choose the|by night)\b/i,
 /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|half|twice|thirty|\d+)\s+(?:times?|seconds?|minutes?|turns?|steps?|[a-z]+s)\b/i,
 /\b(?:clockwise|counterclockwise|in order|sequence is|code is|answer is|gives you|hands you|turn off your)\b/i,
 /(?:^|[.!?]\s+)(?:tap|press|hold|match|set|find|collect|place|pull|push|go to|open the|watch for|lower the|raise the|turn the|wind the|align the)\s/i,
];
export function checkPublicText(message){
 // GitHub displays link text in some views and the destination in
 // others. Read both without treating a URL as part of the sentence.
 const decoded=message.replace(/&#(x[\da-f]+|\d+);/gi,(entity,code)=>{
  const value=Number(code.replace(/^x/i,'0x'));
  return value<=0x10ffff?String.fromCodePoint(value):entity;
 }).replace(/(?:%[0-9a-f]{2})+/gi,chunk=>{
  try{return decodeURIComponent(chunk);}catch{return chunk;}
 });
 const lines=decoded.normalize('NFKC').replace(/[\u200b-\u200d\ufeff*_`~]/g,'')
  .split(/\r?\n/).map(line=>line.trim().replace(/^(?:(?:[-+#>]+|\d+[.)])\s+)+/,'').replace(/\s+/g,' ')).filter(Boolean);
 // Scan the rendered words too. Inline links, code spans and emphasis
 // should not break a warning across Markdown boundaries.
 const plain=lines.join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
  .replace(/`|~~/g,'').replace(/\s+/g,' ').trim();
 // Also read adjacent words as players do across punctuation and arrows.
 const flow=words(plain.replace(/\bv?\d+\.\d+\.\d+\b/gi,'version')).trim();
 // HTML emphasis and entity spacing also affect how the text reads.
 const rendered=plain.replace(/<\/?[a-z][^>]*>/gi,'')
  .replace(/&(?:nbsp|ensp|emsp|thinsp);/gi,' ').replace(/\s+/g,' ').trim();
 const visible=words(rendered.replace(/\bv?\d+\.\d+\.\d+\b/gi,'version')).trim();
 const destinations=[...lines.join(' ').matchAll(/\]\(([^)\s]+)\)/g)].map(match=>words(match[1]).trim());
 const text=words(lines.join(" ")+' '+plain+' '+rendered);
 if(!lines.length||protectedNames.some(name=>text.includes(name))||[...lines,lines.join(' '),plain,flow,rendered,visible,...destinations].some(text=>risks.some(r=>r.test(text))))throw Error('Review public wording for spoilers. Describe the improvement without describing how to play through it.');
}
// Check committed objects, including intermediate commits, even if the
// working tree is on a different branch. Never echo a rejected message.
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']});
export function checkHistory(readme){
 const rows=readme.split(/\r?\n/);
 let inHistory=false,paragraph=[];
 const flush=()=>{
  if(paragraph.length)checkPublicText(paragraph.join('\n'));
  paragraph=[];
 };
 for(const line of rows){
  if(/^#{1,6}\s/.test(line)){
   flush();
   if(line.trim()==='### Solo release history')inHistory=true;
   else if(inHistory&&/^#{4,6}\s/.test(line))paragraph.push(line);
   else inHistory=false;
   continue;
  }
  const entry=line.match(/^\*\*\d+\.\d+\.\d+ · ([^*]+)\*\* — (.+)$/);
  if(entry){
   flush();
   checkPublicText(entry[1]);
   checkPublicText(entry[2]);
   paragraph.push(entry[1]+' '+entry[2]);
  }else if(inHistory&&line.trim()){
   // Include continuations, image captions and bullets below the entry.
   paragraph.push(line);
  }
 }
 flush();
}
function checkRange(refs){
 const log=git('log','--format=%B%x00',...refs,'--');
 for(const message of log.split('\0').filter(s=>s.trim()))checkPublicText(message);
 const edits=git('log','--full-history','--format=%H',...refs,'--','README.md');
 for(const sha of edits.split('\n').filter(Boolean)){
  if(!git('ls-tree',sha,'--','README.md'))continue;
  checkHistory(git('show',sha+':README.md'));
 }
}

function checkPush(remote){
 for(const line of readFileSync(0,'utf8').split(/\r?\n/).filter(Boolean)){
  const [,head,ref,base]=line.split(' ');
  if(/^0+$/.test(head))continue; // deletion
  const name=ref.replace(/^refs\/(?:heads|tags)\//,'');
  checkPublicText(name);
  checkPublicText(name.replace(/[-_/]+/g,' '));
  if(git('cat-file','-t',head).trim()==='tag'){
   const note=git('cat-file','tag',head).split('\n\n').slice(1).join('\n\n').split('-----BEGIN PGP SIGNATURE-----')[0];
   if(note.trim())checkPublicText(note);
  }
  // A new branch can share the entire older history with main.
  const refs=/^0+$/.test(base)?[head,'--not','--remotes='+remote]:[base+'..'+head];
  checkRange(refs);
 }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='--message-file'){
  // Git retains Markdown headings with -m and -F. Check them here and
  // check every final saved message again in the outgoing range.
  const message=readFileSync(process.argv[3],'utf8');
  const entered=process.env.GIT_EDITOR===':'?message:message.split(/^# Please enter the commit message for your changes\./m,1)[0];
  checkPublicText(entered);
  // The push check reads each historical README. Reject a draft while it
  // can still be fixed in the index, even if the working copy has changed.
  if(git('diff','--cached','--name-only','--diff-filter=ACMRT','--','README.md').trim())
   checkHistory(git('show',':README.md'));
 }
 else if(process.argv[2]==='--pre-push')checkPush(process.argv[3]);
 else if(process.argv[2]==='--commits'){
  const base=process.argv[3];
  const ref=/^[a-f0-9]{40}$/.test(base)&&!/^0+$/.test(base)?[base+'..HEAD']:['-1'];
  checkRange(ref);
 }else if(process.argv[2]==='--pull-request'){
  const {pull_request:pr}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  if(pr.head?.ref)checkPublicText(pr.head.ref.replace(/[-_/]+/g,' '));
  checkPublicText(pr.title);
  if(pr.body?.trim()){checkPublicText(pr.body);checkPublicText(pr.title+' '+pr.body);}
 }else checkPublicText(process.argv.slice(process.argv[2]==='--message'?3:2).join(' '));
}
