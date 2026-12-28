// Catch common walkthrough language before it reaches players. This is a
// backstop for an editorial pass. Do not put real answers in these rules.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const risks=[
 /\b(?:walkthrough|answer key|correct (?:order|answer|combination)|(?:combination|password|pin|passcode|code|answer|order)\s*[:=]|(?:enter|type|dial|use)\s+\d{3,})/i,
 /\b(?:then (?:use|turn|open|go|move|tap|press|hold|select)|(?:to|and) (?:unlock|reveal|solve)|(?:go|head|travel|talk|speak) to the|hidden (?:behind|under|inside)|(?:first|next|last) (?:press|turn|tap|go|use))\b/i,
 /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) [a-z-]+ [a-z-]+s\b/i,
 /\b(?:left|right|up|down)(?:\s*(?:[,→-]|then)\s*(?:left|right|up|down)){2,}\b/i,
 /(?:[↑↓←→]\s*){3,}/,

 /\b(?:unlock(?:s|ed)?|reveal(?:s|ed)?|ending|plot twist|secret(?:s)?|solution(?:s)?)\b/i,
 /\b(?:after (?!dark)(?:you|the|restoring|completing|lighting)|before you|once (?:you|both|all)|until (?:you|the)|when you|only if|at (?:night|dawn|dusk|noon)|wait for|return to|follow the|look for|bring the|visit the|choose the|by night)\b/i,
 /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|half|twice|thirty|\d+)\s+(?:times?|seconds?|minutes?|turns?|steps?|[a-z]+s)\b/i,
 /\b(?:clockwise|counterclockwise|in order|sequence is|code is|answer is|gives you|hands you|turn off your)\b/i,
 /(?:^|[.!?]\s+)(?:tap|press|hold|match|set|find|collect|place|pull|push|go to|open the|watch for|lower the|raise the|turn the|wind the|align the)\s/i,
];
export function checkPublicText(message){
 const lines=message.normalize('NFKC').replace(/[\u200b-\u200d\ufeff*_`~]/g,'')
  .split(/\r?\n/).map(line=>line.trim().replace(/^(?:(?:[-+#>]+|\d+[.)])\s+)+/,'').replace(/\s+/g,' ')).filter(Boolean);
 if(!lines.length||[...lines,lines.join(' ')].some(text=>risks.some(r=>r.test(text))))throw Error('Review public wording for spoilers. Describe the improvement without describing how to play through it.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='--commits'){
  const base=process.argv[3];
  const ref=/^[a-f0-9]{40}$/.test(base)&&!/^0+$/.test(base)?[base+'..HEAD']:['-1'];
  const log=execFileSync('git',['log','--format=%B%x00',...ref],{encoding:'utf8'});
  for(const message of log.split('\0').filter(s=>s.trim()))checkPublicText(message);
 }else if(process.argv[2]==='--pull-request'){
  const {pull_request:pr}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  checkPublicText(pr.title);
  if(pr.body?.trim())checkPublicText(pr.body);
 }else checkPublicText(process.argv.slice(process.argv[2]==='--message'?3:2).join(' '));
}
