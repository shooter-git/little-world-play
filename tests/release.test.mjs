import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {releaseTarget,checkTarget,describe,plan,verifyPublished} from '../tools/release.mjs';

const build='1234567890abcdef',sha='a'.repeat(40);
function sample(version='1.4.0',previous='1.3.0',notes='**'+version+' · Garden** — Dive in.',id=build){
 return describe('Object.freeze({version:"'+version+'",build:"'+build+'"})','const catalog={"version":"'+id+'"};',notes,previous,sha);
}
test('The release describes the playable HEAD, even after a docs-only change',()=>{
 const item=plan();
 assert.equal(item.build,JSON.parse(readFileSync('public/catalog.js','utf8').trim().slice(14,-1)).version);
 assert.match(item.title,/^Little World Solo v/);
 assert.match(item.sha,/^[a-f0-9]{40}$/);
 assert.ok(item.notes.includes(item.build));
 assert.doesNotMatch(item.notes,/\/commit\/|\bSource\b/);
});
test('Require a single matching release entry and the exact cache ID',()=>{
 for(const s of ['','**1.3.0 · Garden** — Dive in.','**1.4.0 · A** — A\n**1.4.0 · B** — B'])assert.throws(()=>sample(undefined,undefined,s),/README/);
 assert.throws(()=>sample(undefined,undefined,undefined,'a'.repeat(16)),/disagree/);
});
test('Accept numeric patch, minor and major increments, reject reuse and rollback',()=>{
 for(const v of ['1.3.1','1.10.0','2.0.0'])assert.equal(sample(v).tag,'v'+v);
 for(const v of ['1.3.0','1.2.9','0.99.0','01.4.0','1.4'])assert.throws(()=>sample(v));
});
test('A retry can use the same commit but never retarget a release',()=>{
 const item=sample();
 assert.equal(checkTarget(new Map(),item),false);
 assert.equal(checkTarget(new Map([[item.tag,sha]]),item),true);
 assert.throws(()=>checkTarget(new Map([[item.tag,'b'.repeat(40)]]),item),/already/);
});

test('Player-facing titles and summaries both pass the editorial check',()=>{
 for(const [title,body] of [['The secret','Better lighting.'],['A clearer view','Wait for the bell.'],['Small changes','Tap the symbol twice.'],['Motion','Count three turns.']]){
  assert.throws(()=>sample('1.4.0','1.3.0','**1.4.0 · '+title+'** — '+body),/spoilers/);
 }
});
test('All public history entries are reviewed independently',async()=>{
 const {checkPublicText}=await import('../tools/public-text.mjs');
 const notes=readFileSync('README.md','utf8').split('\n').filter(line=>/^\*\*\d/.test(line));
 assert(notes.length>0);
 for(const note of notes){
  const [,title,body]=note.match(/^\*\*[\d.]+ · ([^*]+)\*\* — (.+)$/);
  checkPublicText(title);checkPublicText(body);
 }
});

test('Live release review rejects unexpected edits without repeating them',()=>{
 const readme='**1.4.0 · Garden** — Dive in.';
 const {tag,title,notes}=sample();
 const release={tag_name:tag,name:title,body:notes.replaceAll('\n','\r\n')+'\r\n'};
 assert.throws(()=>verifyPublished([],readme),/No published/);
 verifyPublished([{draft:true},release],readme);
 for(const edit of [{name:'Example'}, {body:'Example\n\n'+notes}, {body:notes+'\nExample'}, {tag_name:'Example'}]){
  assert.throws(()=>verifyPublished([release,{...release,...edit}],readme),
   error=>/Review/.test(error.message)&&!error.message.includes('Example'));
 }
});

test('First publication tags the tested main tip, even with a later tooling commit',()=>{
 const head='c'.repeat(40),middle='b'.repeat(40),afterStamp=()=>[head,middle];
 assert.equal(releaseTarget(head,sha,'',afterStamp),head);
 for(const tag of [sha,middle,head])assert.equal(releaseTarget(head,sha,tag,afterStamp),tag);
 assert.throws(()=>releaseTarget(head,sha,'d'.repeat(40),afterStamp),/outside/);
});
