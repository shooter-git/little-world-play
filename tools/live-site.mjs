// Compare the new deployment to the same commit that produced the artifact.
// Never use the live catalog as a list of trusted URLs.
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {layout} from './build.mjs';
import {checkSite} from './check-site.mjs';

const site='https://shooter-git.github.io/little-world-play/';

// A complete artifact replaces the previous deployment. Unchanged files
// can disappear too. Use compiled URLs, including sw.js outside the catalog.
export function deployedPaths(sources,retired){
 return [...new Set(['','index.html','release.mjs','catalog.js','sw.js','install.mjs',
  'little-world.manifest.json',...sources.values(),'LICENSE','LICENSES.txt',...retired])];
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
 const {retired}=checkSite({stage:false});
 const paths=deployedPaths(layout(),retired.keys());
 const {verified,bytes}=await verifyLive(paths,path=>retired.get(path)??readFileSync('dist/'+path));
 console.log('Live Pages matched',verified,'URLs and',bytes,'bytes');
}
