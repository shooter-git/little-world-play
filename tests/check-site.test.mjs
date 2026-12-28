import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkAssets,previousAssets} from '../tools/check-site.mjs';

const art=Buffer.from('sample');
const hash=createHash('sha256').update(art).digest('hex').slice(0,16);
const path='assets/stream/'+hash+'.task';
const make=(code,data=art,file=path)=>{
 const files=new Map([['main.mjs',Buffer.from(code)],[file,data]]);
 return checkAssets([...files.keys()],name=>files.get(name));
};

test('Validate direct references, compressed streams and named illustrations',()=>{
 assert.equal(make("const id='"+hash+"'"),1);
 assert.equal(make("load('./assets/sample.webp')",art,'assets/sample.webp'),1);
 assert.throws(()=>make("load('./assets/absent.webp')"),/missing/);
 assert.throws(()=>make("const id='1234567890abcdef'"),/matches/);
 assert.throws(()=>make('sample',Buffer.from('corrupt')),/content address/);
 assert.throws(()=>make('sample',Buffer.from('version https://git-lfs.github.com/spec/v1')),/LFS/);
 assert.throws(()=>make('sample',Buffer.alloc(0)),/Empty/);
 assert.throws(()=>make('sample',art,'assets/../sample.webp'),/Unsafe/);
});

test('Only previous content-addressed artwork may supplement the Pages artifact',()=>{
 const out=new Map(),keep='assets/current-'+hash+'.webp';
 const previous=[path,path,keep,'assets/current.webp','main.mjs','assets/../'+hash+'.task','private/'+hash+'.task'];
 assert.deepEqual(previousAssets(previous,[keep],()=>art,(p,b)=>out.set(p,b)),{count:1,bytes:art.length});
 assert.deepEqual([...out],[[path,art]]);
 assert.throws(()=>previousAssets([path],[],()=>Buffer.from('broken'),()=>{}),/content address/);
});
