import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {LOFT} from '../src/story/chapter-one/clover/loft-art.mjs';
import {fitOrchard} from '../src/story/chapter-one/clover/loft.mjs';
import {furnishCottage} from '../src/world/settlements/hearth.mjs';
import {createWorldData} from '../src/world/world-data.mjs';

const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const packed=await bytes('stream/'+LOFT+'.task');
const art=await decode(gunzipSync(packed));
const kit=await decode(await bytes('landmarks.task'));
const fixtures=()=>createWorldData().pois.filter(p=>p.model==='cottage').map(poi=>{
 const obj=kit.getObjectByName('cottage').clone(true);
 const change=furnishCottage(obj,poi,new T.Texture());
 return {obj,change,poi};
});

test('Near and distant porch details clear the doors, lamps and rotating roof vane',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),LOFT);
 assert(packed.length<32000);
 const alt=await decode(await bytes('loft.task'));
 for(const name of ['orchard-dryer','trail-shelter']){
  const crowns=[];
  for(const suffix of ['','-bank']){
   const key=name+suffix,g=art.getObjectByName(key).geometry,b=alt.getObjectByName(key).geometry;
   assert.deepEqual(g.index.array,b.index.array);
   for(const k of ['position','color','normal','uv'])assert.deepEqual(g.attributes[k].array,b.attributes[k].array);
   assert(g.index.count/3<=(suffix?360:2200));
   const pos=g.attributes.position;
   let top=-Infinity;
   for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
    assert(y>2.76||x>1.25,key+' door '+[x,y,z]);
    if(y>5.68)assert(Math.hypot(x,z)>.755,key+' vane');
    if(y<2.61&&y>1.99&&z>3.38&&z<3.775)assert(x>1.7||x<1.26,key+' lamp '+[x,y,z]);
    top=Math.max(top,y);
   }
   crowns.push(top);
  }
  assert(Math.abs(crowns[0]-crowns[1])<.03);
 }
});
test('Only orchard buildings receive the extra fittings and each follows the existing camera distance switch',async()=>{
 const buildings=fixtures();
 assert.equal(buildings.length,14);
 const fake={loadAsync:async path=>{assert.equal(path,'./assets/loft.task');return {scene:await decode(await bytes('loft.task'))}}};
 await fitOrchard(fake,buildings,()=>false);
 for(const {obj,change,poi} of buildings){
  const near=obj.getObjectByName('hearth-shell'),far=obj.getObjectByName('hearth-far');
  if(poi.region!=='clover'){assert.equal(near.children.length+far.children.length,0);continue}
  const type=poi.id.endsWith('-2')?'trail-shelter':'orchard-dryer';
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
 const late=fixtures();
 await fitOrchard(fake,late,()=>true);
 for(const {obj}of late)assert.equal(obj.getObjectByName('hearth-shell').children.length,0);
});
