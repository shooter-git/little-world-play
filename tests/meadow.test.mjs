import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {SWALLOW,NOTE} from '../src/story/chapter-two/heights/swallow-art.mjs';
import {letters} from '../src/story/chapter-one/clover/wind-letters.mjs';
import {WIND_RIBBONS,WIND_LANDING} from '../src/movement/sailboard.mjs';
import {createWorldData,positionAt} from '../src/world/world-data.mjs';
const world=createWorldData(),site=world.pois.find(x=>x.kind==='flight-trail'),geo=createTerrainGeometry();
geo.computeBoundingSphere();
const ground=createTerrainContact(geo),v=a=>new T.Vector3().fromArray(a);
async function checked(id,ext){
 const b=await readFile(new URL('../assets/stream/'+id+'.'+ext,import.meta.url));
 assert.equal(createHash('sha256').update(b).digest('hex').slice(0,16),id);
 return b;
}
async function setup(t){
 await MeshoptDecoder.ready;
 const data=gunzipSync(await checked(SWALLOW,'task'));
 const model=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(data).buffer,'')).scene;
 const paper=new T.Texture();let disposed=0;
 for(const o of model.children)o.geometry.addEventListener('dispose',()=>disposed++);
 paper.addEventListener('dispose',()=>disposed++);
 const stage=letters(model,ground,site,paper);
 t.after(()=>{stage.dispose();assert.equal(disposed,9)});
 stage.art.updateMatrixWorld(true);return stage;
}
test('Wind letters • both timber feet meet the actual ridge and all flower roots stay seated across LOD',async t=>{
 const {art}=await setup(t),pos=new T.Vector3(),m=new T.Matrix4();
 const flowers=art.getObjectByName('Meadowsweet bloom'),far=art.getObjectByName('Meadowsweet bloom-hill');
 assert.deepEqual(flowers.instanceMatrix.array,far.instanceMatrix.array);
 for(let j=0;j<flowers.count;j++){
  flowers.getMatrixAt(j,m);pos.setFromMatrixPosition(m);
  const d=pos.length()-ground.radiusAt(pos.normalize().toArray());
  assert(d<-.014&&d>-.032,'Plant '+j+' embedded '+d);
 }
 for(const name of ['ridge-fence','ridge-fence-hill']){
  const obj=art.getObjectByName(name),a=obj.geometry.attributes.position;
  const count=[0,0];
  for(let j=0;j<a.count;j++){
   pos.fromBufferAttribute(a,j);
   if(pos.y>-.6)continue;
   const end=pos.x<-1?1:0;
   pos.applyMatrix4(obj.matrixWorld);
   const d=pos.length()-ground.radiusAt(pos.normalize().toArray());
   assert(d<0,'Timber exposed '+d);
   count[end]++;
  }
  assert(count.every(x=>x>3));
 }
 assert.equal((await checked(NOTE,'webp')).toString('ascii',8,12),'WEBP');
});
test('Quiet motion, snapshot joins, map and distant party progress never replay landing effects',async t=>{
 const {art,set}=await setup(t),sim={epoch:3,quests:{clover:4},chapterOne:{ribbons:3}};
 const at=v(WIND_LANDING).multiplyScalar(Math.hypot(...positionAt(WIND_LANDING,1)));
 const update=(p,map=0,quiet=false)=>set(sim,p,p,2,quiet,'balanced',map,null,()=>assert.fail('Unexpected strike'));
 update(v(WIND_RIBBONS[1].position));
 sim.chapterOne.ribbons=7;update(v(site.position));
 sim.chapterOne.landed=true;update(at,0,true);
 sim.epoch++;update(at);
 assert(!art.getObjectByName('Poppy lift').visible);
 update(at,1);assert(!art.visible);
});

test('The paper remains on the distant rail and the two tiers trade places together',async t=>{
 const {art,set}=await setup(t);
 const near=art.getObjectByName('ridge-fence'),far=art.getObjectByName('ridge-fence-hill');
 const note=art.getObjectByName('ridge-letter');
 const centre=new T.Vector3().setFromMatrixPosition(near.parent.matrixWorld);
 const sim={epoch:9,quests:{clover:4},chapterOne:{ribbons:0}};
 const p=new T.Vector3();
 for(const [distance,reading,full] of [[3,false,true],[21,false,true],[23,false,false],[70,false,false],[22,false,false],[20,true,true],[19,false,true],[3,false,true]]){
  p.copy(centre).addScaledVector(v(site.normal),distance);
  set(sim,p,p,1,false,'performance',0,reading?{windLetter:true}:null);
  assert.equal(note.visible,full);
  assert.equal(near.visible,full);
  assert.equal(far.visible,!full);
 }
 const g=far.geometry;
 const paper=[];
 for(let j=0;j<g.attributes.position.count;j++){
  p.fromBufferAttribute(g.attributes.position,j);
  if(Math.abs(p.z-.013)<.0001&&p.x>-.15&&p.y>.80&&p.y<1.72)paper.push(p.clone());
 }
 assert.equal(paper.length,4);
 const size=new T.Box3().setFromPoints(paper).getSize(p);
 assert(size.x>.88&&size.y>.88);
 assert(g.index.count/3<=1000);
 assert(near.geometry.index.count/3<3600);
});
test('Meadow burst disperses with independent lift, then releases the draw without replay',async t=>{
 const {art,set}=await setup(t);
 const sim={epoch:4,quests:{clover:4},chapterOne:{ribbons:7,landed:false}};
 const at=v(positionAt(WIND_LANDING,1)),petals=art.getObjectByName('Poppy lift');
 const testFrame=time=>set(sim,at,at,time,false,'performance',0,null);
 testFrame(0);sim.chapterOne.landed=true;testFrame(.01);testFrame(.43);
 assert(petals.visible);
 const m=new T.Matrix4(),point=new T.Vector3(),heights=new Set();
 for(let j=0;j<petals.count;j++){
  petals.getMatrixAt(j,m);point.setFromMatrixPosition(m);
  assert(m.elements.every(Number.isFinite));
  assert(point.distanceTo(at)<4);
  heights.add(Math.round(point.length()*50));
 }
 assert(heights.size>12);
 assert(petals.count===38&&petals.geometry.index.count/3<=50);
 assert(art.getObjectByName('Meadowsweet bloom').geometry.index.count/3<650);
 assert(art.getObjectByName('Meadowsweet bloom-hill').geometry.index.count/3<=100);
 testFrame(1.29);assert(!petals.visible);
 testFrame(3);assert(!petals.visible);
});
