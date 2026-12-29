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

test('Worker install retries a failed shell asset without repeating successful files',async()=>{
 for(const last of [200,503]){
  const events={},files=new Map(),requests=[];
  const options={
   self:{registration:{scope},navigator:{onLine:true},addEventListener:(name,f)=>events[name]=f},
   catalog:{paths:[],version:'test'},importScripts(){},URL,
   caches:{open:async()=>({put:(url,r)=>files.set(url,r)})},
   setTimeout:f=>queueMicrotask(f),
   fetch:async(url,{cache})=>{
    assert.equal(cache,'reload');requests.push(url);
    if(!url.endsWith('index.html'))return new Response('ok');
    const count=requests.filter(value=>value===url).length;
    if(count===1)throw new TypeError('Connection reset');
    return new Response('index',{status:count===2?503:last});
   }
  };
  runInNewContext(source,options);
  let job;events.install({waitUntil:p=>job=p});
  if(last===200)await job;else await assert.rejects(job,/interrupted/);
  assert.equal(files.size,last===200?4:0);
  assert.equal(requests.length,6);
 }
});

test('The first offline request is bounded even if the worker never activates',async()=>{
 const install=readFileSync(new URL('../public/install.mjs',import.meta.url),'utf8');
 const device={},updates=[];
 let expire,registrations=0;
 const worker={postMessage:()=>{}};
 const sw={ready:new Promise(()=>{}),register:async()=>{registrations++;return {}}};
 const sandbox={worldWorker:Promise.resolve({}),navigator:{serviceWorker:sw,userAgent:''},
  document:{querySelector:()=>device},window:{addEventListener(){}},
  setTimeout:fn=>{expire=fn},clearTimeout(){},
  MessageChannel:class{
   port1={close(){}};port2={};
   constructor(){queueMicrotask(()=>this.port1.onmessage({data:{done:1,total:1}}))}
  }};
 runInNewContext(install.replace('export async function','async function'),sandbox);
 const pending=sandbox.downloadWorld(text=>updates.push(text));
 await new Promise(resolve=>setImmediate(resolve));
 expire();
 await assert.rejects(pending,/timed out/);
 sw.ready=Promise.resolve({active:worker});
 await sandbox.downloadWorld(text=>updates.push(text));
 assert.equal(registrations,1);
 assert.equal(updates.at(-1),'Ready to play offline');
});

// Run the actual boot script with the same history entry across reloads.
function boot(online,controlled){
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
 const pages=[],events={},history={state:null,replaceState(state){this.state=state}};
 const sw=controlled?{controller:{},removeEventListener(){}}:null;
 const scope={document:{
   getElementById:id=>pages.at(-1)[id],
   addEventListener:(name,fn)=>events[name]=fn,
   createElement:()=>({}),body:{append(node){pages.at(-1)[node.id]=node}}
  },navigator:{onLine:online,serviceWorker:sw},history,
  setTimeout:fn=>fn(),clearTimeout(){},location:{reload:load}};
 function load(){
  pages.push({retry:{hidden:true},play:{disabled:true},'arrival-progress':{},'boot-status':{}});
  runInNewContext(script,scope);
 }
 load();
 return {pages,history,fire:type=>events[type]({target:pages.at(-1)['expedition-entry']})};
}

test('An interrupted installed launch gets exactly one offline reload, reset on success',()=>{
 for(const online of [true,false]){
  const {pages,history,fire}=boot(online,true);
  fire('error');
  assert.equal(pages.length,2);
  assert.equal(history.state.littleWorldRetry,true);
  fire('error');
  assert.equal(pages.length,2);
  assert.equal(pages.at(-1).retry.hidden,false);
  pages.at(-1).retry.onclick();
  fire('load');
  assert.equal(history.state,null);
 }
});

test('Without a controller an offline launch waits for manual retry',()=>{
 const {pages,history,fire}=boot(false,false);
 fire('error');
 assert.equal(pages.length,1);
 assert.equal(history.state,null);
 assert.equal(pages[0].retry.hidden,false);
});
