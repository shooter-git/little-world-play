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
for(const path of [...paths,'sw.js'])hash.update(path).update(readFileSync(path));
const version=hash.digest('hex').slice(0,16);
writeFileSync('catalog.js','const catalog='+JSON.stringify({version,paths},null,2)+';\n');
console.log(version,paths.length+' files');
reportBudget('.', [...paths,'catalog.js','sw.js','LICENSE','LICENSES.txt']);
