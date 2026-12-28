import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkPublicText} from '../tools/public-text.mjs';

test('Editorial checks cover formatted instructions, counts and combinations',()=>{
 for(const message of [
  'Improve input\n\n- **Press** the example button.',
  'Improve input\n\n1. Hold the example button.',
  'Wait\nfor the sample.', 'Add three example icons',
  'Mock code: 999', 'Sample input ← ↑ →', 'Example left, right, left',
  'Show the correct order', 'Mock passcode = 999', 'Un\u200block a sample'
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
 check('.githooks/commit-msg',[file],'Improve controls\n\n# '+example,true);
 check('.githooks/commit-msg',[file],'Improve controls\n\n'+example,false);
 for(const [title,body,ok] of [['Motion',null,true],['Motion','Smoother controls',true],[example,null,false],['Motion',example,false]]){
  check(process.execPath,['tools/public-text.mjs','--pull-request'],JSON.stringify({pull_request:{title,body}}),ok);
 }
});
