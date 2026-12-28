// Exercise a complete installed update on one origin and scope before Pages.
// The fixture differs by one module. No package install or external service.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync} from 'node:fs';
import {rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';

const catalog=JSON.parse(readFileSync('dist/catalog.js','utf8').trim().slice(14,-1));
const worker=readFileSync('dist/sw.js','utf8');
const first=structuredClone(catalog);
first.version='previous';
const oldLabel="export const GAME_RELEASE={build:'previous'};";
first.hashes[first.paths.indexOf('release.mjs')]=createHash('sha256').update(oldLabel).digest('hex').slice(0,32);
const host='/little-world-play/';
const check=async expected=>{
 const scope=location.origin+'/little-world-play/';
 const until=async probe=>{
  while(!await probe())await new Promise(done=>setTimeout(done,120));
 };
 const r=await navigator.serviceWorker.register(scope+'sw.js',{scope,updateViaCache:'none'});
 await until(async()=>{
  const reg=await navigator.serviceWorker.getRegistration(scope);
  if(!reg)throw Error('install');
  return reg.active?.state==='activated';
 });
 await fetch('/active');
 const frame=document.body.appendChild(document.createElement('iframe'));
 const load=async()=>{
  const loaded=new Promise(done=>frame.onload=done);
  frame.src=scope+'release.mjs';
  await loaded;
  return frame.contentDocument.body.innerText;
 };
 if(!(await load()).includes('previous'))throw Error('initial');
 const channel=new MessageChannel();
 await new Promise((resolve,reject)=>{
  channel.port1.onmessage=({data})=>{
   if(data.error)reject(Error('download'));
   else if(data.done===data.total)resolve();
  };
  r.active.postMessage('download',[channel.port2]);
 });
 await fetch('/switch');
 await r.update();
 await until(async()=>(await navigator.serviceWorker.getRegistration(scope)).waiting?.state==='installed');
 if(!(await load()).includes('previous'))throw Error('open client');
 frame.remove();
 await until(async()=>(await navigator.serviceWorker.getRegistration(scope)).active?.state==='activated'&&
  !(await caches.keys()).some(k=>k.endsWith(':previous')));
 await fetch('/disconnect');
 document.body.appendChild(frame);
 if(!(await load()).includes(expected))throw Error('offline start');
 const cache=await caches.open('little-world:'+scope+':'+expected);
 if((await cache.keys()).length!==Number(document.body.dataset.size)+1)throw Error('partial');
};

let switched=false,offline=false,attempts=0,downloads=0;
let finish,fail;
const result=new Promise((ok,no)=>{finish=ok;fail=no});
const server=createServer((req,res)=>{
 res.setHeader('Cache-Control','no-cache');
 const path=req.url;
 if(process.env.DEBUG_UPDATE)console.log('Update check',path);
 if(path==='/'){
  res.setHeader('Content-Type','text/html');
  res.end('<body data-size="'+catalog.paths.length+'"><script>('+check.toString()+')("'+catalog.version+'").then(()=>fetch("/pass"),e=>fetch("/fail?"+encodeURIComponent(e.message)))</script>');
  return;
 }
 if(path==='/switch')switched=true;
 if(path==='/disconnect')offline=true;
 if(path==='/pass'){
  if(attempts===2&&downloads===2&&offline)finish();
  else fail(Error('Unexpected update traffic'));
 }
 if(path.startsWith('/fail?'))fail(Error('Browser update check failed'+(process.env.DEBUG_UPDATE?' '+path:'')));
 if(!path.startsWith(host)){res.end();return}
 if(offline){res.writeHead(503).end();return}
 const file=path.slice(host.length);
 if(file.endsWith('.js')||file.endsWith('.mjs'))res.setHeader('Content-Type','text/javascript');
 if(file==='sw.js'){res.end(worker);return}
 if(file==='catalog.js'){res.end('const catalog='+JSON.stringify(switched?catalog:first)+';');return}
 if(!catalog.paths.includes(file)){res.writeHead(404).end();return}
 if(switched)downloads++;
 if(file==='release.mjs'){
  if(!switched){res.end(oldLabel);return}
  if(++attempts===1){res.writeHead(503).end();return}
 }
 res.end(readFileSync('dist/'+file));
});
const profile=mkdtempSync(join(tmpdir(),'solo-check-'));
server.listen(0,'127.0.0.1');
await once(server,'listening');
const browser=spawn(process.env.CHROMIUM||'google-chrome',[
 '--headless','--disable-gpu','--disable-background-networking','--no-first-run',
 '--user-data-dir='+profile,...(process.env.CHROMIUM_ARGS?.split(' ')||[]),
 'http://127.0.0.1:'+server.address().port+'/'
],{stdio:process.env.DEBUG_UPDATE?'inherit':'ignore'});
browser.once('error',fail);
browser.once('exit',()=>fail(Error('Browser stopped early')));
const timeout=setTimeout(()=>fail(Error('Browser update timed out')),150000);
try{
 await result;
 console.log('Installed update, retry, open tab and offline restart passed');
}finally{
 clearTimeout(timeout);
 server.closeAllConnections();
 server.close();
 if(browser.pid&&browser.exitCode===null&&browser.signalCode===null){
  const stopped=once(browser,'exit');
  browser.kill();
  await stopped;
 }
 // Chrome subprocesses can finish writing after the main process exits.
 await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
