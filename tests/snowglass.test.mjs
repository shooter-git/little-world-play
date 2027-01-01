import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {SNOWGLASS} from '../src/world/settlements/snowglass-art.mjs';
import {fitNorthlight} from '../src/world/settlements/snowglass.mjs';
import {furnishCottage} from '../src/world/settlements/hearth.mjs';
import {createWorldData} from '../src/world/world-data.mjs';

const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const packed=await bytes('stream/'+SNOWGLASS+'.task');
const art=await decode(gunzipSync(packed));
const kit=await decode(await bytes('landmarks.task'));
const fixtures=()=>createWorldData().pois.filter(p=>p.model==='cottage').map(poi=>{
 const obj=kit.getObjectByName('cottage').clone(true);
 const change=furnishCottage(obj,poi,new T.Texture());
 return {obj,change,poi};
});

test('Near and distant porch details clear the doors, lamps and rotating roof vane',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),SNOWGLASS);
 assert(packed.length<84000);
 const alt=await decode(await bytes('snowglass.task'));
 for(const name of ['northlight-lantern','northlight-pair']){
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
test('Only Northlight buildings receive the extra fittings and each follows the existing camera distance switch',async()=>{
 const buildings=fixtures();
 assert.equal(buildings.length,14);
 const fake={loadAsync:async path=>{assert.equal(path,'./assets/snowglass.task');return {scene:await decode(await bytes('snowglass.task'))}}};
 for(const item of buildings){item.shadowed=false;item.casters=[];}
 await fitNorthlight(fake,buildings,()=>false);
 for(const {obj,change,poi} of buildings){
  const near=obj.getObjectByName('hearth-shell'),far=obj.getObjectByName('hearth-far');
  if(poi.region!=='northlight'){assert.equal(near.children.length+far.children.length,0);continue}
  const registry=buildings.find(i=>i.obj===obj);
  assert.equal(registry.casters.length,1);assert.equal(registry.casters[0],near.children[0]);
  const type=poi.id.endsWith('-2')?'northlight-pair':'northlight-lantern';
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
 await assert.rejects(fitNorthlight(fake,buildings,()=>false),/Incomplete/);
 const late=fixtures();
 await fitNorthlight(fake,late,()=>true);
 for(const {obj}of late)assert.equal(obj.getObjectByName('hearth-shell').children.length,0);
});
test('Only the six lantern panes emit the aurora gradient, at both distances',()=>{
 for(const obj of [art,kit.getObjectByName('cottage')])obj.traverse(o=>{
  if(!o.isMesh)return;
  const {position:p,uv}=o.geometry.attributes;
  const panes=new Map();
  for(let i=0;i<uv.count;i++){
   if(Math.abs(uv.getX(i)-.977)>.00002||Math.abs(uv.getY(i)-.433)>.00002)continue;
   assert(o.name.startsWith('northlight-lantern'),o.name);
   const x=p.getX(i),z=p.getZ(i)-2.52;
   const side=Math.round(Math.atan2(x,z)*3/Math.PI);
   const angle=side*Math.PI/3;
   assert(Math.abs(x*Math.sin(angle)+z*Math.cos(angle)-.754)<.009);
   const k=(side+6)%6;
   if(!panes.has(k))panes.set(k,[]);
   panes.get(k).push(p.getY(i));
  }
  if(!o.name.startsWith('northlight-lantern'))return;
  assert.equal(panes.size,6);
  for(const ys of panes.values()){
   const bank=o.name.endsWith('bank');
   assert.equal(ys.length,bank?9:56);
   assert(Math.min(...ys)<5.7&&Math.max(...ys)>7.07);
  }
 });
});
