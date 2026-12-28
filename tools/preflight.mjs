// Check the exact tree Git will send, independent of untracked files, ignored
// game art, staged edits and a stale dist directory. No network or publishing.
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const run=(args,options={})=>execFileSync(process.execPath,args,{stdio:'inherit',...options});
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(process.argv[2]==='--pre-push'){
 const rows=readFileSync(0,'utf8');
 run(['tools/public-text.mjs','--pre-push',process.argv[3]],{input:rows,stdio:['pipe','inherit','inherit']});
 const main=rows.split(/\r?\n/).map(row=>row.split(' ')).find(row=>row[2]==='refs/heads/main');
 if(!main)process.exit(0);
 if(main[1]!==sha)throw Error('Check out the exact main candidate before shipping.');
}
const env={...process.env};
// Git sets repository-local variables when invoking hooks. Do not let them
// change the checkout used by the verifier or by the tests' scratch repos.
for(const name of execFileSync('git',['rev-parse','--local-env-vars'],{encoding:'utf8'}).trim().split('\n'))delete env[name];
const cwd=mkdtempSync(join(tmpdir(),'little-world-preflight-'));
try{
 execFileSync('git',['clone','--quiet','--local','--no-checkout','.',cwd],{env});
 execFileSync('git',['checkout','--quiet','--detach',sha],{cwd,env});
 const check=(...args)=>run(args,{cwd,env});
 check('tools/build.mjs');
 const tests=readdirSync(join(cwd,'tests')).filter(name=>name.endsWith('.test.mjs')).sort();
 if(!tests.length)throw Error('No release checks found');
 check('--test','--test-reporter=./tools/public-report.mjs',...tests.map(file=>'tests/'+file));
 check('tools/check-site.mjs');
 check('tools/release.mjs');
 console.log('Verified committed tree',sha);
}finally{
 rmSync(cwd,{recursive:true,force:true,maxRetries:3});
}
