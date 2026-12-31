import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {CRAGFOX} from '../src/world/settlements/cragfox-art.mjs';
import {fitEmber} from '../src/world/settlements/cragfox.mjs';
import {furnishCottage} from '../src/world/settlements/hearth.mjs';
import {createWorldData} from '../src/world/world-data.mjs';

const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const packed=await bytes('stream/'+CRAGFOX+'.task');
const art=await decode(gunzipSync(packed));
const kit=await decode(await bytes('landmarks.task'));
const fixtures=()=>createWorldData().pois.filter(p=>p.model==='cottage').map(poi=>{
 const obj=kit.getObjectByName('cottage').clone(true);
 const change=furnishCottage(obj,poi,new T.Texture());
 return {obj,change,poi};
});

test('Near and distant porch details clear the doors, lamps and rotating roof vane',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),CRAGFOX);
 assert(packed.length<84000);
 const alt=await decode(await bytes('cragfox.task'));
 for(const name of ['ember-altimeter','ember-fox']){
  const crowns=[];
  for(const suffix of ['','-bank']){
   const key=name+suffix,g=art.getObjectByName(key).geometry,b=alt.getObjectByName(key).geometry;
   assert.deepEqual(g.index.array,b.index.array);
   for(const k of ['position','color','normal','uv'])assert.deepEqual(g.attributes[k].array,b.attributes[k].array);
   const v=new T.Vector3(),a=new T.Vector3(),last=new T.Vector3();
   for(let j=0;j<g.index.count;j+=3){
    const point=(out,k)=>out.fromBufferAttribute(g.attributes.position,g.index.getX(j+k));
    point(v,0);point(a,1);point(last,2);
    assert(a.sub(v).cross(last.sub(v)).lengthSq()>1e-13,key+' collapsed face '+j/3);
   }
   assert(g.index.count/3<=(suffix?630:4200));
   const pos=g.attributes.position;
   let top=-Infinity;
   for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    assert(y>2.76||x>1.25||z< -2.58&&y>2.47&&x<.25,key+' door '+[x,y,z]);
    if(y>5.68)assert(Math.hypot(x,z)>.826,key+' vane');
    if(y<2.61&&y>1.99&&z>3.38&&z<3.775)assert(x>1.7||x<1.26,key+' lamp '+[x,y,z]);
    top=Math.max(top,y);
   }
   crowns.push(top);
  }
  assert(Math.abs(crowns[0]-crowns[1])<.14,name+' height '+crowns);
 }
});
test('Only Ember buildings receive the extra fittings and each follows the existing camera distance switch',async()=>{
 const buildings=fixtures();
 assert.equal(buildings.length,14);
 const fake={loadAsync:async path=>{assert.equal(path,'./assets/cragfox.task');return {scene:await decode(await bytes('cragfox.task'))}}};
 for(const item of buildings){item.shadowed=false;item.casters=[];}
 await fitEmber(fake,buildings,()=>false);
 for(const {obj,change,poi} of buildings){
  const near=obj.getObjectByName('hearth-shell'),far=obj.getObjectByName('hearth-far');
  if(poi.region!=='ember'){assert.equal(near.children.length+far.children.length,0);continue}
  const registry=buildings.find(i=>i.obj===obj);
  assert.equal(registry.casters.length,1);assert.equal(registry.casters[0],near.children[0]);
  const type=poi.id.endsWith('-2')?'ember-fox':'ember-altimeter';
  for(const [distance,tier,map,bank]of [[11,'performance',0,false],[25,'performance',0,true],[6,'balanced',0,false],[9,'balanced',.8,true]]){
   change(distance,tier,map);
   const shown=[];
   obj.traverseVisible(o=>{if(o.name.startsWith(type))shown.push(o)});
   assert.equal(shown.length,1);
   assert.equal(shown[0].name,type+(bank?'-bank':''));
   assert.equal(shown[0].material,(bank?far:near).material);
   assert(shown[0].userData.noSight);
  }
 }
 await assert.rejects(fitEmber(fake,buildings,()=>false),/Incomplete/);
 const late=fixtures();
 await fitEmber(fake,late,()=>true);
 for(const {obj}of late)assert.equal(obj.getObjectByName('hearth-shell').children.length,0);
});

test('Only the two dial hands move and their entire sweep stays inside the bezel',()=>{
 for(const name of ['ember-fox','ember-altimeter']){
  for(const suffix of ['','-bank']){
   const {position:p,uv}=art.getObjectByName(name+suffix).geometry.attributes;
   let points=0,reach=0;
   for(let i=0;i<p.count;i++){
    if(Math.abs(uv.getX(i)-.979)>=.00002||Math.abs(uv.getY(i)-.58)>=.00002)continue;
    points++;
    assert(p.getZ(i)>3.399&&p.getZ(i)<3.459);
    reach=Math.max(reach,Math.hypot(p.getX(i),p.getY(i)-6.415));
   }
   if(name==='ember-fox')assert.equal(points,0);
   else {assert.equal(points,28);assert(reach>.8&&reach<.87)}
  }
 }
});

test('The approach and both wall racks stay within the existing roof and sill clearances',()=>{
 for(const suffix of ['','-bank']){
  const p=art.getObjectByName('ember-fox'+suffix).geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
   if(z>3.25&&z<5)assert(y>2.76,'The canopy must clear the doorway');
   if(y<2.76)assert(x>=3.16&&x<=3.54&&y>.36&&y<=1.02&&Math.abs(z)<2.12);
  }
 }
});
