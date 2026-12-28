// Compare the new deployment to the same commit that produced the artifact.
// Never use the live catalog as a list of trusted URLs.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {layout} from './build.mjs';
import {checkSite} from './check-site.mjs';

const site='https://shooter-git.github.io/little-world-play/';
const shell=['','index.html','release.mjs','catalog.js','sw.js','install.mjs','little-world.manifest.json',
 'assets/icons/icon-192-v3.png','assets/icons/icon-512-v3.png'];

export function deployedPaths(sources,changes,retired){
 const paths=new Set([...shell,...retired]);
 // A compiler change can alter output even when a module did not change.
 const compiler=changes.has('tools/build.mjs');
 for(const [source,url] of sources){
  if(changes.has(source)||compiler&&source.startsWith('src/'))paths.add(url);
 }
 for(const path of ['LICENSE','LICENSES.txt'])if(changes.has(path))paths.add(path);
 return [...paths];
}

export async function verifyLive(paths,read,request=fetch,wait=delay){
 const pending=paths.slice();
 let bytes=0;
 for(let pass=0;pass<6;pass++){
  if(pass)await wait(2000*2**(pass-1));
  const queue=pending.splice(0);
  async function worker(){
   while(queue.length){
    const path=queue.shift(),expected=read(path||'index.html');
    let ok=false;
    try{
     const res=await request(site+path,{redirect:'error',cache:'no-cache',signal:AbortSignal.timeout(16000)});
     ok=res.status===200&&expected.equals(Buffer.from(await res.arrayBuffer()));
    }catch{}
    if(ok)bytes+=expected.length;
    else pending.push(path);
   }
  }
  await Promise.all(Array.from({length:5},worker));
  if(!pending.length)return {verified:paths.length,bytes};
  console.log('Waiting for Pages to serve',pending.length,'updated URLs');
 }
 // Keep content identifiers out of public workflow logs.
 throw Error('Live deployment differs at '+pending.length+' URLs. Run node tools/live-site.mjs --details locally for paths.'
  +(process.argv.includes('--details')?' '+pending.join(', '):''));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {prior,retired}=checkSite({stage:false});
 const changes=prior?new Set(execFileSync('git',['diff','--no-renames','--name-only','-z',prior,'HEAD'],{encoding:'utf8'}).split('\0')):new Set(layout().keys());
 const paths=deployedPaths(layout(),changes,retired.keys());
 const {verified,bytes}=await verifyLive(paths,path=>retired.get(path)??readFileSync('dist/'+path));
 console.log('Live Pages matched',verified,'URLs and',bytes,'bytes');
}
