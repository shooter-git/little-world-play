import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {TIDESPIRE} from '../src/world/settlements/tidespire-art.mjs';
import {fitTideglass} from '../src/world/settlements/tidespire.mjs';
import {furnishCottage} from '../src/world/settlements/hearth.mjs';
import {createWorldData} from '../src/world/world-data.mjs';

const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const decode=async b=>(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const packed=await bytes('stream/'+TIDESPIRE+'.task');
const art=await decode(gunzipSync(packed));
const kit=await decode(await bytes('landmarks.task'));
const fixtures=()=>createWorldData().pois.filter(p=>p.model==='cottage').map(poi=>{
 const obj=kit.getObjectByName('cottage').clone(true);
 const change=furnishCottage(obj,poi,new T.Texture());
 return {obj,change,poi};
});

test('Near and distant porch details clear the doors, lamps and rotating roof vane',async()=>{
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),TIDESPIRE);
 assert(packed.length<84000);
 const alt=await decode(await bytes('tidespire.task'));
 for(const name of ['tideglass-spiral','tideglass-ray']){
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
test('Only Tideglass buildings receive the extra fittings and each follows the existing camera distance switch',async()=>{
 const buildings=fixtures();
 assert.equal(buildings.length,14);
 const fake={loadAsync:async path=>{assert.equal(path,'./assets/tidespire.task');return {scene:await decode(await bytes('tidespire.task'))}}};
 for(const item of buildings){item.shadowed=false;item.casters=[];}
 await fitTideglass(fake,buildings,()=>false);
 for(const {obj,change,poi} of buildings){
  const near=obj.getObjectByName('hearth-shell'),far=obj.getObjectByName('hearth-far');
  if(poi.region!=='tideglass'){assert.equal(near.children.length+far.children.length,0);continue}
  const registry=buildings.find(i=>i.obj===obj);
  assert.equal(registry.casters.length,1);assert.equal(registry.casters[0],near.children[0]);
  const type=poi.id.endsWith('-2')?'tideglass-ray':'tideglass-spiral';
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
 await assert.rejects(fitTideglass(fake,buildings,()=>false),/Incomplete/);
 const late=fixtures();
 await fitTideglass(fake,late,()=>true);
 for(const {obj}of late)assert.equal(obj.getObjectByName('hearth-shell').children.length,0);
});

test('Only the ten pearl strings carry the sway channel and each hangs below its own anchor',()=>{
 const anchors=new Map();
 for(const name of ['tideglass-spiral','tideglass-ray','tideglass-spiral-bank','tideglass-ray-bank']){
  const {position:p,uv}=art.getObjectByName(name).geometry.attributes;
  for(let j=0;j<uv.count;j++){
   if(Math.abs(uv.getX(j)-.982)>=.00002||uv.getY(j)<=.609)continue;
   assert.equal(name,'tideglass-ray');
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j),arm=uv.getY(j)-.61;
   const key=Math.sign(x)*(1+Math.round((Math.abs(x)-1.799)/.2427));
   assert(Math.abs(key)>=1&&Math.abs(key)<=5);
   const group=anchors.get(key)||{min:1,max:0};
   const pin=y+arm;
   if(group.pin!==undefined)assert(Math.abs(pin-group.pin)<.00004);
   group.pin=pin;group.min=Math.min(group.min,arm);group.max=Math.max(group.max,arm);
   anchors.set(key,group);
   assert(z>3.67&&y>1.86&&Math.abs(x)-.235*arm>1.65);
  }
 }
 assert.equal(anchors.size,10);
 for(const {min,max} of anchors.values())assert(min<.001&&max>.25&&max<.31);
});
