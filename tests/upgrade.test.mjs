import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash,webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const worker=readFileSync('public/sw.js','utf8');
const scope='https://example.test/little-world-play/',prefix='little-world:'+scope+':';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,32);
test('Catalog signatures match all final files, including stamped code',()=>{
 const catalog=JSON.parse(readFileSync('dist/catalog.js','utf8').trim().slice(14,-1));
 assert.deepEqual(catalog.hashes,catalog.paths.map(k=>hash(readFileSync('dist/'+k))));
});

function fixture(legacy=false){
 const events={},requests=[],saved=new Map(),old=prefix+(legacy?'38c5dc7d33d4f2bd':'prior'),next=prefix+'next';
 const current=new Map([['index.html','title'],['main.mjs','updated'],['new.png','new']]);
 const prior=new Map([[scope+'index.html','title'],[scope+'main.mjs','working']]);
 if(legacy)while(prior.size<984)prior.set(scope+prior.size,'art');
 else prior.set(scope+'.offline-ready','prior');
 saved.set(old,prior);
 saved.set('other-app',new Map());
 let stale=true,claimed=false;
 const caches={
  async keys(){return [...saved.keys()]},
  async delete(key){saved.delete(key)},
  async open(name){
   if(!saved.has(name))saved.set(name,new Map());
   const files=saved.get(name);
   return {
    async keys(){return [...files.keys()]},
    async match(url){return files.has(url)?new Response(files.get(url)):undefined},
    async put(url,res){files.set(url,await res.text())}
   };
  }
 };
 runInNewContext(worker,{
  self:{registration:{scope,active:{}},clients:{claim(){claimed=true}},navigator:{onLine:true},
   addEventListener:(name,fn)=>events[name]=fn},
  catalog:{version:'next',paths:[...current.keys()],hashes:[...current.values()].map(hash)},
  importScripts(){},crypto:webcrypto,URL,Response,caches,
  async fetch(url){
   const k=url.slice(scope.length);
   requests.push(k);
   return new Response(stale&&k==='main.mjs'?'stale':current.get(k));
  }
 });
 const run=type=>new Promise((resolve,reject)=>events[type]({waitUntil:p=>p.then(resolve,reject)}));
 return {run,saved,old,next,requests,fix(){stale=false},claimed:()=>claimed};
}

for(const legacy of [true,false])test('Safe offline replacement from '+(legacy?'an earlier release':'a marked download'),async()=>{
 const f=fixture(legacy);
 await assert.rejects(f.run('install'),/Download failed/);
 assert.equal(f.claimed(),false);
 assert.equal(f.saved.get(f.old).get(scope+'main.mjs'),'working');
 assert(!f.saved.get(f.next).has(scope+'.offline-ready'));
 assert.deepEqual(f.requests.sort(),['main.mjs','new.png']);
 f.requests.length=0;
 f.fix();
 await f.run('install');
 assert.deepEqual(f.requests,['main.mjs']);
 assert(f.saved.has(f.old));
 assert.equal(f.saved.get(f.next).get(scope+'.offline-ready'),'next');
 assert.equal(f.saved.get(f.next).get(scope+'main.mjs'),'updated');
 await f.run('activate');
 assert(f.claimed()&&!f.saved.has(f.old)&&f.saved.has('other-app'));
});
