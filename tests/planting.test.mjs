import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {plantBed,tend} from '../src/story/chapter-one/clover/dew-seeds.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
const bytes=await readFile(new URL('../assets/raindrop.task',import.meta.url));
const source=(await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
const sites=createWorldData().resources.filter(p=>p.region==='fernwood');
const shoot=source.getObjectByName('shoot'),rest=shoot.geometry.attributes;
const {east,west,tip}=shoot.userData.regions;
const at=bed=>bed.getObjectByName('shoot').geometry.attributes;
const reset=bed=>{
 for(const k of ['position','normal'])assert.deepEqual(at(bed)[k].array,rest[k].array);
};
test('Dew, veins and leaf tips turn together without disturbing the neighbouring shoots',()=>{
 assert(0<east&&east<west&&west<tip);
 const [bed,other]=sites.map(site=>plantBed(source,site));
 const attrs=at(bed),x=attrs.position;
 const dist=(a,i,j)=>Math.hypot(a.getX(i)-a.getX(j),a.getY(i)-a.getY(j),a.getZ(i)-a.getZ(j));
 tend(other,2,0,0,false,2);
 tend(bed,1,0,0,false,2);
 tend(bed,2,.09,.09,false,2);
 for(const [start,end]of [[east,west],[west,tip]]){
  let rise=0;
  for(let j=start;j<end;j++){
   rise=Math.max(rise,x.getY(j)-rest.position.getY(j));
   assert(Math.abs(dist(x,start,j)-dist(rest.position,start,j))<1e-6);
  }
  assert(rise>.14);
 }
 assert.equal(x.getY(tip),rest.position.getY(tip));
 reset(other);
 tend(bed,2,.1,.01,true,2);reset(bed);
 const count=x.version;
 for(let j=0;j<40;j++)tend(bed,2,j/30,1/30,false,2);
 assert.equal(x.version,count);
});
test('Across refresh rates the handoff stays below the close bed budget, including rapid watering',()=>{
 for(const site of sites)for(const hz of [20,30,60,120])for(const delay of [.08,.28,.98]){
  const bed=plantBed(source,site);
  let elapsed=0;
  for(const [phase,time]of [[1,0],[2,delay],[3,.84]]){
   for(let i=0;i<=time*hz;i++){
    tend(bed,phase,elapsed,1/hz,false,2);
    elapsed+=1/hz;
    const meshes=bed.children.filter(m=>m.visible);
    assert(meshes.length<=3);
    assert(meshes.reduce((a,m)=>a+m.geometry.index.count/3,0)<=12500);
    assert(meshes.every(m=>m.scale.y>=0));
   }
  }
  reset(bed);
  assert.deepEqual(bed.children.filter(m=>m.visible).map(m=>m.name),['willow','raindrop']);
 }
});
test('A far or hidden bed catches up without replaying a partly unfolded leaf',()=>{
 for(const hide of [true,false]){
  const bed=plantBed(source,sites[0]);
  tend(bed,1,0,0,false,2);
  tend(bed,2,.1,.1,false,2);
  bed.visible=!hide;
  tend(bed,2,.16,.06,false,hide?2:14);
  bed.visible=true;
  tend(bed,2,.17,.01,false,2);
  reset(bed);
  assert.equal(bed.getObjectByName('shoot').scale.y,1);
 }
});
test('Branch tips carry their leaves before the bells open, then release the animated copy',()=>{
 const tree=source.getObjectByName('raindrop');
 const {regions:r,branches}=tree.userData;
 assert.equal(branches.length,3);
 const xyz=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)];
 const span=(p,i)=>Math.hypot(...xyz(p,i).map((x,n)=>x-xyz(p,i+1)[n]));
 for(const end of ['normal','quiet','far','hidden','rewind']){
  const [bed,other]=sites.map(site=>plantBed(source,site));
  const mesh=bed.getObjectByName('raindrop');
  tend(bed,2,0,0,false,2);
  tend(bed,3,.29,.29,false,2);
  const {geometry}=mesh,p=geometry.attributes.position;
  const base=tree.geometry.attributes.position;
  assert.notEqual(geometry,tree.geometry);
  let releases=0;
  geometry.addEventListener('dispose',()=>releases++);
  for(let i=0;i<3;i++){
   const [root,tip]=branches[i];
   const fork=r['fork'+i],leaf=r['leaf'+i]+9,bell=r['bell'+i];
   const reach=span(p,fork)/span(base,fork);
   assert(reach>0&&reach<1);
   assert(span(p,leaf)>0&&span(p,leaf)<span(base,leaf));
   assert.equal(span(p,bell),0);
   xyz(p,bell).forEach((x,k)=>assert(Math.abs(x-(root[k]+(tip[k]-root[k])*reach))<1e-5));
  }
  assert.equal(other.getObjectByName('raindrop').geometry,tree.geometry);
  tend(bed,3,.52,.23,false,2);
  assert(span(p,r.bell0)>0);
  bed.visible=end!=='hidden';
  tend(bed,end==='rewind'?1:3,.86,end==='normal'?.34:.01,end==='quiet',end==='far'?16:2);
  assert.equal(releases,1);
  assert.equal(mesh.geometry,tree.geometry);
  bed.visible=true;
  tend(bed,3,1,.02,false,2);
  assert.equal(mesh.geometry,tree.geometry);
 }
});
