import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {createWorldData,tangentBasis,WORLD_RADIUS} from '../src/world/world-data.mjs';
import {departureSites,newDeparture} from '../src/story/chapter-three/departure.mjs';
import {placements} from '../src/world/terrain/bedrock-data.mjs';
import {stoneFloor,rockBlocks} from '../src/world/terrain/bedrock.mjs';
import {createDepartureScene} from '../src/story/chapter-three/aster/departure-render.mjs';
import {finishes} from '../src/world/terrain/horizons.mjs';
const world=createWorldData(),yard=departureSites(world)[0],basis=tangentBasis(yard.normal);
const V=p=>new T.Vector3(...p);
const frame=new T.Matrix4().makeBasis(V(basis.right),V(yard.normal),V(basis.forward).negate())
 .setPosition(V(yard.position).addScaledVector(V(yard.normal),-.165));
const local=frame.clone().invert();
async function geometryOnly(bytes){const jl=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+jl)),binary=bytes.subarray(20+jl+8);for(const m of g.materials||[])delete m.pbrMetallicRoughness?.baseColorTexture;delete g.images;delete g.textures;let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const h=Buffer.alloc(20);h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+binary.length,8);h.writeUInt32LE(json.length,12);h.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);const b=Buffer.concat([h,json,bh,binary]);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');}
const loader={async loadAsync(url){return geometryOnly(await readFile(new URL('../'+url,import.meta.url)))}};
test('mountain faces and walkable collision both clear the full service yard',async()=>{
 assert.equal(yard.id,'departure-yard');
 const kit=(await loader.loadAsync('assets/horizons.task')).scene;
 const space=new T.Box3(V([-11,.19,-9]),V([11,9,9])),tri=new T.Triangle();
 for(const [name,placement] of Object.values(placements).flat()){
  const m=local.clone().multiply(new T.Matrix4().fromArray(placement));
  const g=kit.getObjectByName(name).geometry;
  const point=(v,i)=>v.fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(m);
  for(let i=0;i<g.index.count;i+=3){
   point(tri.a,i);point(tri.b,i+1);point(tri.c,i+2);
   assert.ok(!space.intersectsTriangle(tri),name+' cuts into the yard');
  }
 }
 for(let x=-11;x<=11;x+=.25)for(let z=-9;z<=9;z+=.25){
  const q=V([x,.2,z]).applyMatrix4(frame),feet=q.length()-WORLD_RADIUS,n=q.normalize().toArray();
  assert.ok(stoneFloor(n)<feet+.02&&!rockBlocks(n,feet,9,0),'blocked at '+[x,z]);
 }
});
test('worktop contacts, shared paint, swapping tools and leaving the yard',async()=>{
 const kit=(await loader.loadAsync('assets/horizons.task')).scene;
 const scene=new T.Scene(),view=createDepartureScene(scene,world,loader,undefined,finishes(kit));
 const d=newDeparture(),sim={departure:d},player={position:yard.position,flightScene:true};
 d.flags=['yard','pack-rig','air-bench','air-proof','condenser'];
 d.flight.players.review={};
 async function update(t){
  view.update(sim,player,t,true);
  for(let i=0;i<150&&view.stats().pending;i++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(view.stats().pending,0);
  assert.deepEqual(view.stats().errors,{});
  view.update(sim,player,t,true);
  scene.updateMatrixWorld(true);
 }
 const get=name=>scene.getObjectByName(name);
 const box=name=>{
  const o=get(name),m=local.clone().multiply(o.matrixWorld),v=new T.Vector3();
  const b=new T.Box3(),a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++)b.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(m));
  return b;
 };
 await update(1);
 const visible=name=>{let o=get(name);while(o?.visible)o=o.parent;return !o};
 const paint=get('yard-frame').material;
 let released=0;
 paint.addEventListener('dispose',()=>released++);
 for(const name of ['recorder','yardTrim'])assert.equal(get(name).material,paint);
 const seated=name=>assert.ok(Math.abs(box(name).min.y-1.27)<.005,name+' must rest on the worktop');
 for(const name of ['air-reserve','recorder','left-hinge-carrier','right-hinge-carrier'])seated(name);
 assert.ok(box('recorder').max.x<box('left-hinge-carrier').min.x);
 assert.ok(box('collar').max.x<box('recorder').min.x);
 d.flags=d.flags.filter(x=>x!=='air-proof');
 await update(2);
 seated('brasswork');
 assert.equal(view.pump.visible,true);
 assert.equal(visible('recorder'),false);
 d.flags.push('air-proof');
 await update(3);
 assert.equal(view.pump.visible,false);
 assert.equal(visible('recorder'),true);
 assert.ok(get('yardTrim').visible);
 player.position=V(yard.position).addScaledVector(V(yard.normal),40).toArray();
 await update(4);
 assert.equal(get('yardTrim').visible,false);
 assert.equal(visible('recorder'),false);
 player.position=V(yard.position).negate().toArray();
 await update(25);
 assert.equal(released,1);
 view.dispose();
 assert.equal(released,1);
});
