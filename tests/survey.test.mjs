import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMiniMap,sampleRows} from '../src/interface/mini-map.mjs';
import {BIOMES,normalize,scale,add,tangentBasis,WORLD_RADIUS,offsetNormal,sampleSurface,biomeAt} from '../src/world/world-data.mjs';

test('Background, sliced and independent terrain surveys agree at every sample',async t=>{
 const results=[];
 globalThis.self={postMessage:data=>results.push(data)};
 t.after(()=>delete globalThis.self);
 await import('../src/interface/relief-worker.mjs');
 let buffers;
 for(const n of [...BIOMES.map(b=>b.normal),[0,0,1],[0,0,-1]]){
  const basis=tangentBasis(n);
  self.onmessage({data:{n,basis,...buffers}});
  const grid=results.pop();
  if(buffers)assert.equal(grid.samples, buffers.samples);
  const samples=new Float64Array(2304),biomes=new Uint8Array(2304);
  for(let row=0;row<48;row+=2)sampleRows(n,basis,row,row+2,samples,biomes);
  assert.deepEqual(grid.samples,samples);assert.deepEqual(grid.biomes,biomes);
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
   const point=normalize(add(scale(n,WORLD_RADIUS),add(scale(basis.right,(x/47*2-1)*85),scale(basis.forward,(1-y/47*2)*85))));
   const index=y*48+x;
   assert.equal(samples[index],sampleSurface(point));
   assert.equal(BIOMES[biomes[index]],biomeAt(point));
  }
  buffers=grid;
 }
});

function scene(t){
 const ops=[],jobs=[];
 function canvas(){
  const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{
   get(obj,k){
    return obj[k]||((...args)=>{
     for(const v of args)if(typeof v==='number')assert(Number.isFinite(v),k);
     if(['fillText','putImageData','quadraticCurveTo','moveTo','arc','drawImage'].includes(k))ops.push([k,...args]);
    });
   }
  });
  return {width:192,getContext:()=>ctx};
 }
 globalThis.document={createElement:canvas};
 t.after(()=>{delete globalThis.Worker;delete globalThis.document});
 const person=(id,x,y)=>{
  const n=offsetNormal(BIOMES[0].normal,x,y);
  return {id,position:scale(n,R),normal:n,heading:tangentBasis(n).forward};
 };
 const player=person('me',0,0),peer=person('guide',0,9);
 const s={world:{pois:[]},discovered:[],players:{me:player,guide:peer,left:person('left',1,8),right:person('right',2,9)}};
 const ids=[{id:'guide',symbol:'◆',color:'#abc'},{id:'left',symbol:'▲'},{id:'right',symbol:'✦'}];
 return {ops,jobs,player,person,s,peer,ids,make:()=>createMiniMap(canvas(),{schedule:f=>jobs.push(f)})};
}

test('One bearing per tracked companion, with live bearings while a plate is pending',t=>{
 const {ops,jobs,player,person,s,peer,ids,make}=scene(t);
 const map=make();
 for(const [x,y,marker,tab] of [[0,9,0,1],[1,1,0,1],[0,0,0,0],[35,4,1,0],[100,38,1,0]]){
  ops.length=0;Object.assign(peer,person('guide',x,y));
  map.update(s,player,'player:guide',ids);
  const badges=ops.filter(r=>r[0]==='fillText');
  assert.equal(badges.filter(r=>r[1]==='◆').length,marker);
  assert.equal(badges.length,2+marker);
  for(let i=0;i<badges.length;i++)for(let j=0;j<i;j++)
   assert(Math.hypot(badges[i][2]-badges[j][2],badges[i][3]-badges[j][3])>31);
  assert.equal(ops.filter(r=>r[0]==='quadraticCurveTo').length,tab);
  assert.equal(jobs.length,1);
 }
 delete s.players.guide;
 ops.length=0;map.update(s,player,'player:guide',ids);
 assert.equal(ops.filter(r=>r[0]==='fillText').length,2);
});

test('A failed worker switches to bounded batches and ignores abandoned world data',t=>{
 const {ops,jobs,player,s,ids,make}=scene(t);
 let worker,requests=0,terminations=0;
 globalThis.Worker=class{
  constructor(){worker=this}
  postMessage(){requests++}
  terminate(){terminations++}
 };
 const map=make();
 map.update(s,player,null,ids);map.update(s,player,null,ids);
 assert.equal(requests,1);assert.equal(jobs.length,0);
 worker.onerror({preventDefault(){}});
 assert.equal(terminations,1);assert.equal(jobs.length,1);
 s.world={pois:[]};map.update(s,player,null,ids);
 jobs.shift()();assert.equal(jobs.length,0);
 map.update(s,player,null,ids);
 let count=0;
 while(jobs.length){jobs.shift()();count++}
 assert.equal(count,24);assert.equal(requests,1);
 assert.equal(ops.filter(r=>r[0]==='putImageData').length,2);
 map.update(s,player,null,ids);assert.equal(jobs.length,0);
});
