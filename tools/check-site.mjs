// Verify the actual Pages artifact. Never let a retired URL mask an incomplete
// new catalog. Only after checking the new game may we add old content hashes.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkTarget, plan} from './release.mjs';

const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,16);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const named=/^assets\/(?:stream\/|[\w-]+-)([0-9a-f]{16})\.(?:webp|task|png|jpg)$/;
const tags=()=>git('tag','--list','v*','--sort=-version:refname').split('\n')
 .filter(tag=>/^v\d+\.\d+\.\d+$/.test(tag));

export function checkAssets(paths,read){
 const urls=new Set(paths),assets=new Set(),sources=[];
 for(const path of paths){
  if(!/^[\w.-]+(?:\/[\w.-]+)*$/.test(path)||path.split('/').some(s=>s.startsWith('.')))
   throw Error('Unsafe catalog path');
  const data=read(path);
  if(!data.length||data.subarray(0,40).toString().startsWith('version https://git-lfs.github.com/'))
   throw Error('Empty file or LFS pointer in the game catalog');
  if(path.startsWith('assets/')){
   const hash=digest(data),id=path.match(named)?.[1];
   if(id&&hash!==id)throw Error('Artwork does not match its content address');
   assets.add(hash);
  }else if(!path.includes('/')&&path!=='release.mjs'&&/\.(?:mjs|css|html|json)$/.test(path)){
   sources.push(data.toString());
  }
 }
 for(const source of sources){
  // Direct shell, art, audio and module references. Variable file names also
  // need the stream IDs and the browser playthroughs described in CONTRIBUTING.
  for(const [,prefix,path] of source.matchAll(/['"`](\.\/)?([\w][\w./-]*\.(?:webp|task|mp3|jpg|png|mjs|css|manifest\.json))['"`]/g)){
   if(!urls.has(path)&&!(!prefix&&!path.includes('/')&&urls.has('assets/'+path)))
    throw Error('A referenced file is missing from the offline catalog');
  }
  for(const [,hash] of source.matchAll(/['"]([0-9a-f]{16})['"]/g)){
   if(!assets.has(hash))throw Error('No artwork matches a referenced content hash');
  }
 }
 return assets.size;
}

export function previousAssets(previous,paths,read,put){
 const current=new Set(paths);
 let bytes=0,count=0;
 for(const path of new Set(previous)){
  const hash=path.match(named)?.[1];
  if(!hash||current.has(path))continue;
  const data=read(path);
  if(digest(data)!==hash)throw Error('Previous artwork does not match its content address');
  put(path,data);bytes+=data.length;count++;
 }
 return {count,bytes};
}

export function checkSite({stage=true}={}){
 const item=plan(),versions=tags();
 if(!versions.length)throw Error('Fetch the release tags before shipping');
 if(versions.includes(item.tag)){
  checkTarget(new Map([[item.tag,git('rev-parse',item.tag+'^{commit}')]]),item);
 }
 const prior=versions.find(tag=>tag!==item.tag);
 if(prior){
  const old=prior.slice(1).split('.').map(Number),next=item.tag.slice(1).split('.').map(Number);
  const i=old.findIndex((n,j)=>n!==next[j]);
  if(i===-1||old[i]>next[i])throw Error('Refusing to deploy over a newer release');
 }
 const dist=resolve('dist'),read=path=>readFileSync(resolve(dist,path));
 const catalog=JSON.parse(read('catalog.js').toString().trim().slice(14,-1));
 if(catalog.version!==item.build)throw Error('Build differs from the release commit');
 const total=checkAssets(catalog.paths,read);
 console.log('Checked',catalog.paths.length,'catalog entries and',total,'unique artwork hashes');
 const retired=new Map();
 if(!prior)return {prior,retired};
 const previous=git('show',prior+':public/catalog.js');
 const tree=JSON.parse(previous.slice(14,-1)).paths;
 const {count,bytes}=previousAssets(tree,catalog.paths,
  path=>execFileSync('git',['show',prior+':'+path],{maxBuffer:32*1024*1024}),
  (path,data)=>{
   retired.set(path,data);
   if(!stage)return;
   const dest=resolve(dist,path);
   if(existsSync(dest)&&!read(path).equals(data))throw Error('Conflicting asset URL');
   mkdirSync(dirname(dest),{recursive:true});
   writeFileSync(dest,data);
  });
 console.log('Previous release',prior,'·',count,'retired URLs ·',bytes,'bytes on Pages only');
 return {prior,retired};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))checkSite();
