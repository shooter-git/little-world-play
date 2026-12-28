import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {BIOMES,createWorldData} from '../src/world/world-data.mjs';
import {ITEM_CATALOG} from '../src/backpack/backpack.mjs';
import {checkPublicText,checkHistory} from '../tools/public-text.mjs';

test('Editorial checks cover formatted instructions, counts and combinations',()=>{
 for(const message of [
  'Demo appears after sample time', 'The next symbol is a placeholder',
  'New story. Start with the example.', 'A visitor can move a sample beside the placeholder',
  'Preview the example. You will gain a sample.', 'The answer for the sample is a placeholder',
  'Improve input\n\n- **Press** the example button.',
  'Improve input\n\n1. Hold the example button.',
  'Mock input north / south / east', 'Example 88 99 77', 'Example code 999',
  'Example gate opens with a placeholder', 'The trick is to test a sample',
  'First example, then another', '`Press` the placeholder', '[Press](example) the placeholder',
  'Wait\nfor the sample.', 'Add three example icons',
  'Mock code: 999', 'Sample input ← ↑ →', 'Example left, right, left',
  'Show the correct order', 'Mock example only during sample time',
  'Mock example located near a placeholder', 'Tap mock A → then B',
  'Mock instructions to activate the example', 'Improve example — the answer... is a sample', 'Mock passcode = 999', 'Un\u200block a sample'
 ])assert.throws(()=>checkPublicText(message),/spoilers/);
 for(const message of ['Improve the touch controls','Improve the build checks\n\nHandle older versions.','Solo v1.2.3 · A quieter start'])
  assert.doesNotThrow(()=>checkPublicText(message));
});

test('The Git hook and workflow check the whole message without printing rejected text',t=>{
 const dir=mkdtempSync(join(tmpdir(),'editorial-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'message');
 const example='Press the placeholder button.';
 function check(command,args,text,ok){
  writeFileSync(file,text);
  const result=spawnSync(command,args,{encoding:'utf8',env:{...process.env,GITHUB_EVENT_PATH:file}});
  assert.ifError(result.error);
  if(ok)assert.equal(result.status,0,result.stderr);
  else{
   assert.notEqual(result.status,0);
   assert.match(result.stderr,/spoilers/);
   assert.ok(!(result.stdout+result.stderr).includes(example));
  }
 }
 check('.githooks/commit-msg',[file],'Improve controls\n\n# '+example,false);
 check('.githooks/commit-msg',[file],'Improve controls\n\n'+example,false);
 check('.githooks/commit-msg',[file],'# Improve controls\n\n## Motion quality',true);
 check('.githooks/commit-msg',[file],'# Improve controls\n\n## '+example,false);
 check(process.execPath,['tools/public-text.mjs','--pull-request'],JSON.stringify({
  pull_request:{title:'Better visuals',head:{ref:'watch-closely-for-sample'}}
 }),false);
 for(const [title,body,ok] of [['Motion',null,true],['Motion','Smoother controls',true],[example,null,false],['Motion',example,false]]){
  check(process.execPath,['tools/public-text.mjs','--pull-request'],JSON.stringify({pull_request:{title,body}}),ok);
 }
});

test('Review catalog names, indirect hints and numeric patterns without listing game answers',()=>{
 for(const name of [BIOMES[0].npc,BIOMES.at(-1).landmark,ITEM_CATALOG[0].name]){
  assert.throws(()=>checkPublicText('Refine '+name.toUpperCase().replaceAll(' ','-')+'’s motion'),/spoilers/);
 }
 for(const message of ['A sample can be found near a placeholder','Mock sequence is blue','Example 88-99-77','Move the example left'])
  assert.throws(()=>checkPublicText(message),/spoilers/);
 for(const message of ['Improve hand alignment and camera movement','Little World Solo v1.2.3','Improve examples in the release guide'])
  assert.doesNotThrow(()=>checkPublicText(message));
});

test('Pre-push checks outgoing history, release entries and tags before publication',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'push-check-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const env={...process.env,GIT_AUTHOR_NAME:'Test',GIT_AUTHOR_EMAIL:'',GIT_COMMITTER_NAME:'Test',GIT_COMMITTER_EMAIL:''};
 const git=(...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim();
 const commit=message=>{
  git('commit','--allow-empty','-qm',message);
  return git('rev-parse','HEAD');
 };
 const zero='0'.repeat(40),example='Press the placeholder button.';
 function check(head,base,ok,ref='refs/heads/main'){
  const input=`HEAD ${head} ${ref} ${base}\n`;
  const result=spawnSync(process.execPath,[resolve('tools/public-text.mjs'),'--pre-push','origin'],{cwd,env,input,encoding:'utf8'});
  assert.ifError(result.error);
  if(ok)assert.equal(result.status,0,result.stderr);
  else{
   assert.notEqual(result.status,0);
   assert.match(result.stderr,/spoilers/);
   assert.ok(!(result.stdout+result.stderr).includes(example));
  }
 }
 git('init','-q');
 const old=commit(example);
 git('update-ref','refs/remotes/origin/main',old);
 const safe=commit('Improve legibility');
 check(safe,old,true);
 check(safe,zero,true,'refs/heads/topic');
 check(safe,zero,false,'refs/heads/press-the-placeholder');
 check(zero,old,true);
 git('tag','-a','v0.0.1','-m',example);
 check(git('rev-parse','v0.0.1'),zero,false,'refs/tags/v0.0.1');
 commit('Improve legibility\n\n'+example);
 const later=commit('Update tests');
 check(later,safe,false);
 writeFileSync(join(cwd,'README.md'),'**1.2.3 · Example** — '+example+'\n');
 git('add','README.md');
 const message=join(cwd,'message');
 writeFileSync(message,'Improve touch feedback');
 const inspect=()=>spawnSync(process.execPath,[resolve('tools/public-text.mjs'),'--message-file',message],{cwd,env,encoding:'utf8'});
 writeFileSync(join(cwd,'README.md'),'**1.2.3 · Example** — Improve touch feedback.\n');
 assert.match(inspect().stderr,/spoilers/);
 check(commit('Edit release notes'),later,false);
 git('add','README.md');
 assert.equal(inspect().status,0);
});

test('An abbreviated location still needs editorial review',()=>{
 const place=createWorldData().pois.find(p=>/ beach$/i.test(p.name)&&p.name.split(' ').length>=3);
 assert.ok(place);
 assert.throws(()=>checkPublicText('Improve '+place.name.split(' ').slice(0,-1).join(' ')),/spoilers/);
});

test('Indirect hints, formatted links and follow-up paragraphs get reviewed',()=>{
 for(const text of [
  'Study the sample markings', 'An example lies just inside a placeholder',
  'The clue is on a sample', 'Improved the earned sample item',
  'A mock count of one, two, one', 'Mock controls ⬆️ ➡️ ⬇️',
  '[More](https://example.invalid/listen%20for%20sample)',
 ])assert.throws(()=>checkPublicText(text),/spoilers/);
 const section='### Solo release history\n\n**1.0.0 · Sample** — Improved legibility.';
 assert.throws(()=>checkHistory(section+'\n\n- Watch closely\n  for an example.'),/spoilers/);
 assert.doesNotThrow(()=>checkHistory(section+'\n\n## Documentation\nPress the placeholder.'));
 assert.doesNotThrow(()=>checkHistory(readFileSync('README.md','utf8')));
});

test('Search, sharing and installation previews get the same editorial review',()=>{
 const html=readFileSync('public/index.html','utf8');
 const previews=[...html.matchAll(/<meta\s+(?:name|property)="((?:og:|twitter:)?description)"\s+content="([^"]+)"/g)];
 assert.deepEqual(previews.map(m=>m[1]).sort(),['description','og:description','twitter:description']);
 for(const [,,description] of previews)checkPublicText(description);
 checkPublicText(JSON.parse(readFileSync('public/little-world.manifest.json','utf8')).description);
});

test('Action outcomes and short patterns need editorial review',()=>{
 for(const message of [
  'Easier to slide the sample upwards', 'Dragging the placeholder inwards', 'Swipe inward', 'Spin the sample counter-clockwise',
  'The placeholder needs both examples', 'Testers press A twice', 'A sample shows you where to test',
  'Aligning a placeholder opens another', 'A sample responds only when both examples match',
  'Mock input red → green → red', 'Mock input A → B → C', 'Mock input long, short, long',
  'Pre&#115;s the example', 'P&#x72;ess the example',
 ])assert.throws(()=>checkPublicText(message),/spoilers/);
});

test('Public summaries preserve test failures without showing the fixture or its output',t=>{
 const dir=mkdtempSync(join(tmpdir(),'summary-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'example.test.mjs'),privateText='private sample';
 const workflow=readFileSync('.github/workflows/solo-release.yml','utf8');
 assert.ok(workflow.includes('node --test --test-reporter=./tools/public-report.mjs tests/*.test.mjs'));
 const env={...process.env};
 delete env.NODE_TEST_CONTEXT;
 for(const fail of [false,true]){
  writeFileSync(file,`import test from 'node:test';
   test('${privateText}',()=>{console.log('${privateText}');console.error('${privateText}');
    if(${fail})throw Error('${privateText}');
   });`);
  const result=spawnSync(process.execPath,['--test','--test-reporter=./tools/public-report.mjs',file],{encoding:'utf8',env});
  assert.ifError(result.error);
  assert.equal(result.status,fail?1:0);
  assert.ok(![result.stdout,result.stderr].some(s=>s.includes(privateText)));
  assert.ok(result.stdout.includes(fail?'Failed 1':'Checks passed 1'));
 }
});

test('Indirect hints and rendered wording are checked with fictional samples',()=>{
 for(const example of [
  'A sample is powered by another example', 'Example can be reached via the placeholder',
  'Use the sample to enter the example', 'The placeholder changes when you touch the sample',
  'A sample turns out to be a placeholder', 'The sample revealed the example',
  'Pre<em>ss</em> the example', 'The <b>answer</b>&nbsp;is the example',
  'Improve handling\n\nThe example is now activated with a sample.'
 ])assert.throws(()=>checkPublicText(example),/spoilers/);
 checkPublicText('Improve lighting, touch accuracy and animation blending');
 checkHistory(readFileSync('README.md','utf8'));
});

test('Player updates omit history previews and indirect timing hints',()=>{
 for(const text of [
  '[Changes](https://github.com/example/demo/compare/v1...v2)',
  'See https://github.com/example/demo/commit/abcdef0',
  'Full changelog for the update', 'The example appears there after dark',
  'A placeholder is accessible via another example',
 ])assert.throws(()=>checkPublicText(text),/spoilers/);
 checkPublicText('Better contrast after dark');
});

test('Nested update headings and their contents stay in the editorial check',()=>{
 const intro='### Solo release history\n\n';
 for(const text of ['#### The answer is a sample','#### Changes\n\nThe answer is a sample',
                    '##### The answer\nis a sample'])
  assert.throws(()=>checkHistory(intro+text),/spoilers/);
 checkHistory(intro+'#### Improvements\nSmoother motion.\n## Development\nPress the example');
});
