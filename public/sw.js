// Each deployment gets its own cache. Let existing games finish before switching.
importScripts('./catalog.js');
const scope=self.registration.scope;
const prefix='little-world:'+scope+':';
const cacheName=prefix+catalog.version;
const assets=new Set(catalog.paths.map(path=>new URL(path,scope).href));
const entry=new URL('index.html',scope).href;

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  // Retry individual shell requests just like other game downloads.
  // Refresh each file even when retrying a previously failed install.
  const paths=['index.html','little-world.manifest.json','assets/icons/icon-192-v3.png','assets/icons/icon-512-v3.png'];
  const urls=paths.map(path=>new URL(path,scope).href);
  const files=await Promise.all(urls.map(url=>download(url,true)));
  if(files.some(file=>file.status!==200))throw Error('Offline setup interrupted');
  await Promise.all(files.map((file,i)=>cache.put(urls[i],file)));
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
 })());
});

// A failed static import poisons this page's module graph. Retry the file
// before returning it to the browser, whether playing or downloading.
const temporary=new Set([408,429,500,502,503,504]);
async function download(url,refresh=false){
 for(let attempt=0;;attempt++){
  const last=attempt===2||self.navigator.onLine===false;
  let response;
  try{
   response=await fetch(url,{cache:refresh||attempt?'reload':'no-cache',credentials:'omit',redirect:'error'});
  }catch(error){
   if(last||error.name!=='TypeError')throw error;
  }
  if(response&&(last||!temporary.has(response.status)))return response;
  const after=response?.headers.get('Retry-After');
  const delay=after&&(Number.isFinite(Number(after))?Number(after)*1000:Date.parse(after)-Date.now());
  if(delay>2000)return response;
  response?.body?.cancel().catch(()=>{});
  await new Promise(resolve=>setTimeout(resolve,Math.max(delay||0,350*(attempt+1)+Math.random()*150)));
 }
}

async function serve(url){
 const cache=await caches.open(cacheName).catch(()=>null);
 const stored=await cache?.match(url);
 if(stored)return stored;
 const response=await download(url);
 if(cache&&response.status===200){
  try{await cache.put(url,response.clone())}catch{/* Still playable when storage is full. */}
 }
 return response;
}

self.addEventListener('fetch',event=>{
 const {request}=event;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 url.search='';url.hash='';
 const path=url.href===scope?entry:url.href;
 if(!assets.has(path))return;
 event.respondWith(serve(path));
});

// A weak connection can interrupt a single file in a long download.
// Keep completed entries, retry transient failures and stop the queue
// before telling the player they can try again.
async function storeOffline(cache,url){
 if(await cache.match(url))return;
 const result=await download(url);
 if(result.status!==200)throw Error('Download failed: '+result.status);
 await cache.put(url,result);
}

self.addEventListener('message',event=>{
 if(event.data!=='download'||!event.ports[0])return;
 const port=event.ports[0];
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const pending=Array.from(assets);
  let done=0;
  async function next(){
   while(pending.length){
    const url=pending.shift();
    try{await storeOffline(cache,url)}
    catch(error){pending.length=0;throw error}
    port.postMessage({done:++done,total:assets.size});
   }
  }
  const results=await Promise.allSettled(Array.from({length:4},next));
  if(results.some(r=>r.status==='rejected'))throw Error('Download failed');
 })().catch(()=>port.postMessage({error:'Download failed'})));
});
