import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deployedPaths,verifyLive} from '../tools/live-site.mjs';

test('Check every compiled URL including unchanged files and retained artwork exactly once',()=>{
 const sources=new Map([['src/a/ui.mjs','ui.mjs'],['src/b/helper.mjs','helper.mjs'],
  ['public/sw.js','sw.js'],['assets/b.webp','assets/b.webp'],['audio/theme.mp3','audio/theme.mp3']]);
 const paths=deployedPaths(sources,['assets/old.webp','assets/b.webp']);
 const expected=['','index.html','sw.js','release.mjs','catalog.js','little-world.manifest.json','install.mjs',
  'ui.mjs','helper.mjs','assets/b.webp','assets/old.webp','audio/theme.mp3','LICENSE','LICENSES.txt'];
 assert.deepEqual(paths.sort(),expected.sort());
});

test('A missing unchanged file blocks publication after retries',async()=>{
 const paths=deployedPaths(new Map([['assets/old.webp','assets/old.webp']]),[]);
 const calls=[];
 await assert.rejects(verifyLive(paths,()=>Buffer.from('ok'),async url=>{
  calls.push(url);
  return url.endsWith('old.webp')?new Response(null,{status:404}):new Response('ok');
 },()=>{}),/differs at 1 URLs/);
 assert.equal(calls.length,paths.length+5);
});

test('Pages propagation retries only stale, missing and interrupted downloads',async()=>{
 const calls=new Map(),delays=[],urls=[];
 const result=await verifyLive(['','file','missing','network'],path=>Buffer.from(path),async(url,opts)=>{
  urls.push([url,opts]);
  const name=url.split('/').at(-1)||'index.html';
  calls.set(name,(calls.get(name)||0)+1);
  if(calls.get(name)===1){
   if(name==='file')return new Response('old');
   if(name==='missing')return new Response(name,{status:404});
   if(name==='network')throw Error('interrupted');
  }
  return new Response(name);
 },ms=>delays.push(ms));
 assert.deepEqual(result,{verified:4,bytes:28});
 assert.deepEqual(delays,[2000]);
 assert.equal(calls.get('index.html'),1);
 assert.equal(urls.length,7);
 for(const [url,opts] of urls){
  assert(url.startsWith('https://shooter-git.github.io/little-world-play/'));
  assert.equal(opts.redirect,'error');
  assert.equal(opts.cache,'no-cache');
 }
});

test('A stale deployment fails closed and does not expose asset paths in CI',async()=>{
 let count=0;
 await assert.rejects(verifyLive(['private-name'],()=>Buffer.from('new'),async()=>{
  count++;
  return new Response('old');
 },()=>{}),e=>e.message.includes('differs')&&!e.message.includes('private-name'));
 assert.equal(count,6);
});
