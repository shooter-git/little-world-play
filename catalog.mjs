import {reportBudget} from './tools/budget.mjs';
// Run with Node 22 after any change to the playable files.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const paths=readdirSync('.', {recursive:true,withFileTypes:true})
 .filter(f=>f.isFile())
 .map(f=>f.parentPath.replaceAll('\\','/')+'/'+f.name)
 .map(path=>path.replace(/^\.\//,''))
 .filter(path=>/^(?:assets|audio|vendor)\/|^[\w.-]+\.(?:html|css|mjs|json)$/.test(path)&&path!=='catalog.mjs')
 .sort();
const hash=createHash('sha256');
// Hash the label with a blank ID to avoid a circular reference. The label
// is part of the module a player actually runs, even after an offline launch.
const stamp=/build:"[a-f0-9]{16}"/;
const release=readFileSync('release.mjs','utf8');
if(!stamp.test(release))throw Error('Missing solo build stamp');
const template=release.replace(stamp,'build:"0000000000000000"');
for(const path of [...paths,'sw.js'])hash.update(path).update(path==='release.mjs'?template:readFileSync(path));
const version=hash.digest('hex').slice(0,16);
const label=template.replace(stamp,'build:"'+version+'"');
const catalog='const catalog='+JSON.stringify({version,paths},null,2)+';\n';
if(process.argv.includes('--check')){
 if(label!==release||catalog!==readFileSync('catalog.js','utf8'))throw Error('Stale build. Run node catalog.mjs');
}else{
 writeFileSync('release.mjs',label);
 writeFileSync('catalog.js',catalog);
}
console.log(version,paths.length+' files');
reportBudget('.', [...paths,'catalog.js','sw.js','LICENSE','LICENSES.txt']);
