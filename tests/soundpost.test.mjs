import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {Vector3,Matrix4} from '../vendor/three.module.min.js';
import {tangentBasis,createWorldData} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
const data=name=>readFileSync(new URL('../assets/'+name,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
import {SOUNDPOST} from '../src/story/chapter-two/coast/soundpost-art.mjs';
import {mountPost} from '../src/story/chapter-two/coast/soundpost.mjs';
import {strength,hearCup} from '../src/story/chapter-two/coast/cup-bearing.mjs';

test('Bearing follows the camera across the tangent plane and sleeps away from the reef',()=>{
 const p={position:[0,100,0],normal:[0,1,0],mode:'dive'},f=[0,0,1],src={position:[0,92,8]};
 assert(strength(p,f,src)>strength(p,[1,0,0],src));
 assert(strength(p,f,src)>strength(p,f,{position:[0,100,32]}));
 assert.equal(strength(p,f,{position:[0,100,80]}),0);
 const gauges=new Map(),rates=[];
 const el={setAttribute:(k,v)=>gauges.set(k,v),toggleAttribute:(k,v)=>gauges.set(k,v),removeAttribute:k=>gauges.delete(k)};
 const s={investigation:{rubbing:true},coastal:{nori:true,winch:true,float:true,passage:true,ledger:true,account:true,iona:true},world:{pois:[{id:'reef-bypass',...src}]}};
 const read=(t,front=f,active=true)=>hearCup(el,p,s,{getForward:()=>front},{knock:(sample,rate)=>{assert(sample(44100).every(Number.isFinite));rates.push(rate)}},active,true,t);
 assert.equal(read(0,[1,0,0]),'Faint');assert.equal(read(120),'Clear');
 assert.equal(rates.length,1);read(2040);assert(rates[1]>rates[0]);
 assert.equal(gauges.get('data-ping'),false);
 read(2400,f,false);assert.equal(gauges.size,0);
 s.coastal.response=true;assert.equal(read(4400),'');assert.equal(rates.length,2);
});

test('Both pier streams have grounded legs, working fittings and a distant silhouette',async()=>{
 const packed=data('stream/'+SOUNDPOST+'.task');
 assert.equal(hash(packed),SOUNDPOST);assert(packed.length<80000);
 const site=createWorldData(20260909).pois.find(p=>p.id==='tideglass-npc');
 const basis=tangentBasis(site.normal),up=new Vector3(...site.normal);
 const f=new Vector3(...basis.forward).applyAxisAngle(up,site.yaw||0);
 const frame=new Matrix4().makeBasis(up.clone().cross(f).normalize(),up,f).setPosition(new Vector3(...site.position));
 const surface=createTerrainGeometry();surface.computeBoundingSphere();
 const ground=createTerrainContact(surface);
 for(const bytes of [data('soundpost.task'),gunzipSync(packed)]){
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'');
  const post=mountPost(scene,{matrix:frame});
  for(const name of ['pier-bench','pier-distant']){
   const a=scene.getObjectByName(name).geometry.attributes.position;
   const corners=new Set();
   for(let i=0;i<a.count;i++){
    const p=new Vector3().fromBufferAttribute(a,i);
    if(p.y>-.105)continue;
    corners.add([p.x>1.15,p.z>.166].join());
    p.applyMatrix4(frame);
    const gap=p.length()-ground.radiusAt(p.normalize().toArray());
    assert(gap<-.01,name+' gap '+gap);
   }
   assert.equal(corners.size,4);
  }
  const v=new Vector3();
  for(let i=0;i<=100;i++){
   post.draw(1,false,{seat:Math.min(i/50,1),fit:Math.max(i/50-1,0)},1);
   for(const o of [post.cell,post.cup]){
    o.updateMatrix();
    const a=o.geometry.attributes.position;
    for(let j=0;j<a.count;j++){
     v.fromBufferAttribute(a,j).applyMatrix4(o.matrix);
     assert(v.y>.909,'table');
     if(v.y<.942-.001)assert(Math.abs(v.x-1.466)>.121||Math.abs(v.z-.159)>.084,'horn rest');
     if(v.y<.984&&v.y>.945){
      const d=Math.hypot(v.x-1.084,v.z-.118);
      assert(d<.094||d>.128,'cradle '+d);
     }
     if(o===post.cup&&v.y<1.26)assert(Math.hypot(v.x-post.cell.position.x,v.z-post.cell.position.z)>.084,'glass');
    }
   }
  }
  post.draw(10,false,null,1);assert(!post.cup.visible&&scene.getObjectByName('pier-horn').visible);
  post.draw(1,true,null,1);assert(!post.cup.visible&&!post.cell.visible&&post.shell.visible);
  post.draw(28,false,null,1);assert(!scene.visible);
  post.dispose();
 }
 surface.dispose();
});
