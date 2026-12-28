// Each deployment gets its own cache. Let existing games finish before switching.
importScripts('./catalog.js');
const scope=self.registration.scope;
const prefix='little-world:'+scope+':';
const cacheName=prefix+catalog.version;
const assets=new Set(catalog.paths.map(path=>new URL(path,scope).href));
const entry=new URL('index.html',scope).href;

// Only explicit complete downloads opt into offline upgrades. Older workers
// had no completion marker, so recognize their exact scoped catalog counts.
const legacy={
 '38c5dc7d33d4f2bd':984,
 '83065a37090db836':978,
 'b9734f44ec41e606':947,
 'f6c321887d90e131':946,
 'b17cf32c8bfa6763':946,
 '7cafe1bddfdf984c':945,
 '736be536502ffed0':938,
 '5984f194f0ead60a':932,
 'c2657799057b84dd':928,
 'a07032d182ab1f04':924,
 'fb3171868820c3e7':924,
 'f566e9b2a3153fbe':923,
 '279509b7506db505':915,
 '84bb5f243b8a4cfb':915,
 '45833bbfaeb1cb92':911,
 '31a1221a1050924a':907,
 '5c2ce6c67b382c4d':906,
 '23a7c0829515f424':902,
 '03af28dcdf99d1fe':898,
 '4a4b6874365abcf4':893,
 'dc1127b1147f698a':888,
 '6561396e815bf28a':884,
 'bf3a3b193a6a9113':880,
 '95c2da12570d6640':876,
 '47ea4458162f6319':872,
 '6868676418a8ccad':868,
 'd33e92778dc4ccf8':868,
 '9a32b8583e743a8d':868,
 '55b4a1a141061fe5':864,
 '77e18f0f37e8f959':856,
 '66aa0dc6752c176d':845,
 'e5b1087fdda15b03':845,
 '86a122a7493986a5':845,
 '6c570b62f4c0ecb2':844,
 '26d6fb4d11557970':691,
 '8cdd3c70e0f0aeac':690,
 'a812851bdc421051':687,
 '5cb41da7964bc569':687,
};
const complete=new URL('.offline-ready',scope).href;
const hashes=new Map(Array.from(assets,(url,i)=>[url,catalog.hashes?.[i]]));
async function matches(url,response){
 if(response?.status!==200)return false;
 const hash=hashes.get(url);
 if(!hash)return true;
 const bytes=await response.clone().arrayBuffer();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(digest.subarray(0,16),b=>b.toString(16).padStart(2,'0')).join('')===hash;
}

async function offlineSource(){
 if(!self.registration.active)return;
 for(const key of (await caches.keys()).reverse()){
  if(key===cacheName||!key.startsWith(prefix))continue;
  const old=await caches.open(key);
  if(await old.match(complete))return old;
  const count=legacy[key.slice(prefix.length)];
  if(count&&(await old.keys()).length===count)return old;
 }
}

async function populate(cache,previous,report){
 const pending=Array.from(assets);
 let done=0;
 async function next(){
  while(pending.length){
   const url=pending.shift();
   try{
    if(!await matches(url,await cache.match(url))){
     let response=await previous?.match(url);
     if(!await matches(url,response)){
      response=await download(url,true);
      if(!await matches(url,response))throw Error('Offline file missing or stale');
     }
     await cache.put(url,response);
    }
    if(++done<assets.size)report?.({done,total:assets.size});
   }catch(error){pending.length=0;throw error}
  }
 }
 const results=await Promise.allSettled(Array.from({length:4},next));
 if(results.some(r=>r.status==='rejected'))throw Error('Download failed');
 await cache.put(complete,new Response(catalog.version));
 report?.({done,total:assets.size});
}

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  // A rejected install leaves the former worker and its cache active.
  // A subsequent attempt checks and reuses already staged files.
  const previous=await offlineSource();
  if(previous)return populate(cache,previous);
  // Retry individual shell requests just like other game downloads.
  // Refresh each file even when retrying a previously failed install.
  const paths=['index.html','little-world.manifest.json','assets/icons/icon-192-v3.png','assets/icons/icon-512-v3.png'];
  const urls=paths.map(path=>new URL(path,scope).href);
  const files=await Promise.all(urls.map(url=>download(url,true)));
  if(!(await Promise.all(files.map((file,i)=>matches(urls[i],file)))).every(Boolean))throw Error('Offline setup interrupted');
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

self.addEventListener('message',event=>{
 if(event.data!=='download'||!event.ports[0])return;
 const port=event.ports[0];
 event.waitUntil(caches.open(cacheName)
  .then(cache=>populate(cache,null,status=>port.postMessage(status)))
  .catch(()=>port.postMessage({error:'Download failed'})));
});
