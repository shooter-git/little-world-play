import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
const scope='https://example.test/little-world-play/';
function worker(statuses,online=true){
 const events={},requests=[],delays=[],cache=new Map();
 runInNewContext(source,{
  self:{registration:{scope},navigator:{onLine:online},addEventListener:(name,handler)=>events[name]=handler},
  catalog:{paths:['main.mjs'],version:'test'},importScripts(){},URL,
  caches:{open:async()=>({match:url=>cache.get(url),put:(url,response)=>cache.set(url,response)})},
  setTimeout:(cb,ms)=>{delays.push(ms);queueMicrotask(cb)},
  fetch:async(url,options)=>{
   requests.push(options.cache);
   assert.equal(url,scope+'main.mjs');
   const next=statuses.shift();
   if(next==='network')throw new TypeError('Network unavailable');
   return new Response('entry',typeof next==='number'?{status:next}:next);
  }
 });
 function get(path='main.mjs',method='GET'){
  let value;
  events.fetch({request:{url:scope+path,method},respondWith:promise=>value=promise});
  return value;
 }
 return {events,get,requests,cache,delays};
}

test('Interrupted imports retry just the requested file and cache only success',async()=>{
 const {get,requests,delays}=worker([503,'network',200]);
 assert.equal((await get()).status,200);
 assert.equal(await (await get()).text(),'entry');
 assert.deepEqual(requests,['no-cache','reload','reload']);
 assert.equal(delays.length,2);
});

test('Permanent errors, a long retry interval and offline requests fail promptly',async()=>{
 for(const [status,online] of [[404,true],[503,false],[{status:429,headers:{'Retry-After':'60'}},true]]){
  const {get,requests,cache}=worker([status],online);
  assert.equal((await get()).status,status.status||status);
  assert.equal(requests.length,1);
  assert.equal(cache.size,0);
 }
});

test('Retries end after three attempts without caching errors or intercepting unrelated requests',async()=>{
 const {get,cache,requests}=worker([408,502,504]);
 assert.equal(get('user.json'),undefined);
 assert.equal(get('main.mjs','POST'),undefined);
 assert.equal((await get()).status,504);
 assert.equal(cache.size,0);
 assert.equal(requests.length,3);
});

test('Offline installation shares the same retry limit',async()=>{
 const {events,requests}=worker([503,503,503,200]);
 const messages=[];
 let task;
 events.message({data:'download',ports:[{postMessage:item=>messages.push(item)}],waitUntil:p=>task=p});
 await task;
 assert.equal(messages[0].error,'Download failed');
 assert.equal(requests.length,3);
});
