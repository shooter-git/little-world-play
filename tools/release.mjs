// Allow editorial corrections on the current branch. Keep the original
// stamp and tag target even if only the release text changes.
import {checkPublicText} from './public-text.mjs';
// Tooling-only commits must never move a tag, including on a workflow retry.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const versionPattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function describe(stamp,catalog,readme,previous,sha){
 const match=stamp.match(/Object\.freeze\(\{version:"([^"]+)",build:"([a-f0-9]{16})"\}\)/);
 if(!match||!versionPattern.test(match[1]))throw Error('Expected a stamped solo version x.y.z');
 const [,version,build]=match;
 if(!catalog.startsWith('const catalog=')||JSON.parse(catalog.slice(14).replace(/;$/,'')).version!==build)
  throw Error('Solo build and catalog disagree');
 const a=version.split('.').map(Number),b=previous.split('.').map(Number);
 const diff=a.findIndex((x,i)=>x!==b[i]);
 if(!versionPattern.test(previous)||!a.every(Number.isSafeInteger)||diff===-1||a[diff]<b[diff])
  throw Error('A new playable catalog needs a higher version than '+previous);
 const lines=readme.split(/\r?\n/).filter(line=>line.startsWith('**'+version+' · '));
 const entry=lines[0]?.match(/^\*\*[\d.]+ · ([^*]+)\*\* — (.+)$/);
 if(lines.length!==1||!entry?.[1].trim()||!entry[2].trim())throw Error('Add one matching Solo release history entry in README.md');
 checkPublicText(entry[1]);
 checkPublicText(entry[2]);
 const tag='v'+version;
 const title='Little World Solo '+tag+' · '+entry[1].trim();
 const notes=[entry[2].trim(),'[Play Little World](https://shooter-git.github.io/little-world-play/)',
  'Installed game showing an older version? Go online, close all game windows and reopen. Keep your site data to preserve your save.',
  'Solo build `'+build+'` · [Source '+sha.slice(0,7)+'](https://github.com/shooter-git/little-world-play/commit/'+sha+')'].join('\n\n');
 return {tag,title,notes,sha,build};
}

// The static site used to live at the repository root. Moving the files
// without changing their contents must preserve the original tag target.
export function plan(ref='HEAD'){
 const changes=git('log','--first-parent','--format=%H',ref,'--','public/catalog.js','catalog.js').split('\n');
 const at=sha=>{
  const prefix=git('ls-tree','--name-only',sha,'public/catalog.js')?'public/':'';
  const file=name=>git('show',sha+':'+prefix+name);
  return {sha,stamp:file('release.mjs'),catalog:file('catalog.js')};
 };
 let current;
 for(const sha of changes){
  const item=at(sha);
  if(current&&item.catalog!==current.catalog){
   const previous=item.stamp.match(/version:"([^"]+)"/)?.[1];
   return describe(current.stamp,current.catalog,git('show',ref+':README.md'),previous,current.sha);
  }
  current=item;
 }
 throw Error('Full history required');
}

export function checkTarget(tags,item){
 if(tags.has(item.tag)&&tags.get(item.tag)!==item.sha)throw Error(item.tag+' already points at another commit');
 return tags.has(item.tag);
}

function publish(item){
 const repo='shooter-git/little-world-play';
 if(process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=='refs/heads/main'||process.env.GITHUB_SHA!==git('rev-parse','HEAD'))
  throw Error('Publish only from the checked-out main workflow');
 const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8'}).trim();
 const tags=new Map(git('tag','--list',item.tag).split('\n').filter(Boolean).map(t=>[t,git('rev-parse',t+'^{commit}')]));
 if(checkTarget(tags,item)){
  const releases=gh('api','--paginate','repos/'+repo+'/releases?per_page=100','--jq','.[] | select(.draft == false) | .tag_name').split('\n');
  if(releases.includes(item.tag)){console.log('Already released '+item.tag);return;}
 }
 if(gh('api','repos/'+repo+'/commits/main','--jq','.sha')!==process.env.GITHUB_SHA)
  throw Error('Main advanced during validation. Re-run on current main.');
 console.log(gh('release','create',item.tag,'-R',repo,'--target',item.sha,'--title',item.title,'--notes',item.notes));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const item=plan();
 if(process.argv.includes('--publish'))publish(item);
 else console.log(JSON.stringify(item,null,2));
}
