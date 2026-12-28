// Allow editorial corrections on the current branch. Keep the original
// stamp and tag target even if only the release text changes.
import {checkPublicText} from './public-text.mjs';
// Tooling-only commits must never move a tag, including on a workflow retry.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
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
 return {...playerNotes(version,build,readme),sha,build};
}

function playerNotes(version,build,readme){
 const lines=readme.split(/\r?\n/).filter(line=>line.startsWith('**'+version+' · '));
 const entry=lines[0]?.match(/^\*\*[\d.]+ · ([^*]+)\*\* — (.+)$/);
 if(lines.length!==1||!entry?.[1].trim()||!entry[2].trim())throw Error('Add one matching Solo release history entry in README.md');
 checkPublicText(entry[1]);
 checkPublicText(entry[2]);
 const tag='v'+version;
 const title='Little World Solo '+tag+' · '+entry[1].trim();
 const notes=[entry[2].trim(),'[Play Little World](https://shooter-git.github.io/little-world-play/)',
  'Installed game showing an older version? Go online, close all game windows and reopen. Keep your site data to preserve your save.',
  'Solo build `'+build+'`'].join('\n\n');
 checkPublicText(entry[1]+' '+entry[2]);
 checkPublicText(title);
 checkPublicText(notes);
 return {tag,title,notes};
}

// Published text can be changed outside Git, including by enabling
// automatically generated release notes. Never print unreviewed text.
export function verifyPublished(releases,readme){
 if(!releases.some(row=>!row.draft))throw Error('No published notes to review.');
 for(const {tag_name:tag,name,body,draft} of releases){
  if(draft)continue;
  const text=(body??'').replace(/\r\n/g,'\n').trimEnd();
  const build=text.match(/Solo build `([a-f0-9]{16})`$/)?.[1];
  if(!build||!tag.startsWith('v')||!versionPattern.test(tag.slice(1)))
   throw Error('Unexpected public release format. Review the published notes.');
  const expected=playerNotes(tag.slice(1),build,readme);
  if(name!==expected.title||text!==expected.notes)
   throw Error('Review the published title and notes for '+tag+'. They differ from the approved text.');
 }
}

// A new tag belongs to the verified workflow commit, which can include
// documentation or CI changes after the catalog was stamped. A rerun must
// preserve an existing tag within the same uninterrupted playable build.
export function releaseTarget(head,first,existing,later){
 if(!existing)return head;
 if(existing===first||later().includes(existing))return existing;
 throw Error('The existing tag is outside this build on the main branch');
}

// The static site used to live at the repository root. Walk both paths.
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
   const head=git('rev-parse',ref+'^{commit}');
   const release=describe(current.stamp,current.catalog,git('show',ref+':README.md'),previous,head);
   const existing=git('tag','--list',release.tag)&&git('rev-parse','refs/tags/'+release.tag+'^{commit}');
   release.sha=releaseTarget(head,current.sha,existing,()=>
    git('rev-list','--first-parent',current.sha+'..'+head).split('\n'));
   return release;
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
 const tagged=checkTarget(tags,item);
 if(tagged){
  const releases=gh('api','--paginate','repos/'+repo+'/releases?per_page=100','--jq','.[] | select(.draft == false) | .tag_name').split('\n');
  if(releases.includes(item.tag)){console.log('Already released '+item.tag);return;}
 }
 if(gh('api','repos/'+repo+'/commits/main','--jq','.sha')!==process.env.GITHUB_SHA)
  throw Error('Main advanced during validation. Re-run on current main.');
 const target=tagged?['--verify-tag']:['--target',process.env.GITHUB_SHA];
 console.log(gh('release','create',item.tag,'-R',repo,...target,'--title',item.title,'--notes',item.notes));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.includes('--audit')){
  verifyPublished(JSON.parse(readFileSync(0,'utf8')).flat(),readFileSync('README.md','utf8'));
 }else{
  const item=plan();
  if(process.argv.includes('--publish'))publish(item);
  else console.log(JSON.stringify(item,null,2));
 }
}
