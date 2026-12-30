import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {newDeparture,validDeparture,starboard,departureSites,departureAction,departureTick} from '../src/story/chapter-three/departure.mjs';
import {haulContext} from '../src/story/chapter-three/workshop/haul-feedback.mjs';
import {createWorldData,tangentBasis} from '../src/world/world-data.mjs';
import {GUST} from '../src/story/chapter-two/heights/gust-art.mjs';
import {prepareGust,moveGust,gustAction,gustView,paintGust} from '../src/story/chapter-two/heights/gust.mjs';
import {fitGust,mountGust} from '../src/story/chapter-two/heights/gust-rig.mjs';
const world=createWorldData(),site=departureSites(world)[2],basis=tangentBasis(site.normal);
const place=(x,z,y=2)=>site.position.map((v,i)=>v+x*basis.right[i]-z*basis.forward[i]+y*site.normal[i]);
function setup(){
 const p={id:'review',position:place(0,10)},d=newDeparture();
 const sim={world,observatory:{reported:true},departure:d,players:{review:p}};
 const act=key=>assert(departureAction(sim,p.id,'departure:'+key).ok,key);
 const tick=(n,move=0)=>{for(let i=0;i<n;i++)departureTick(sim,p,{moveX:0,moveY:move},1/60);};
 return {sim,d,p,act,tick,context:(c=null)=>haulContext(sim,p.id,c)};
}
function coast(d){d.flags.push('yard','frame','ground-fire','hop','condenser','cooler','air-bench','coast');}
const bytes=k=>readFile(new URL('../assets/'+k,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const parse=async b=>(await loader.parseAsync(Uint8Array.from(b).buffer,'')).scene;
function model(sim){
 const m={};prepareGust(m,sim,'review');return m;
}
for(const reverse of [false,true])test('Both ends under load, '+(reverse?'windward':'lee')+' first and a saved position',()=>{
 const {sim,d,p,act,tick}=setup();coast(d);
 const use=k=>act(gustAction(model(sim).gust,k));
 assert.equal(model(sim).mode,'perch');
 assert.equal(gustAction(model(sim).gust,'rotor'),undefined);
 const side=reverse?7:-7;
 p.position=place(side,1,1);
 for(const k of ['rotor','collector','reserve','damping','yaw'])use(k);
 tick(720);
 assert.equal(d.bench.yaw,1);
 if(reverse){
  assert(!d.flags.includes('power'));use('yaw');tick(720);
 }
 assert.deepEqual(d.observations.ridgeExposures,[reverse?'windward':'lee']);
 assert.equal(model(sim).mode,'perch');
 p.position=place(-side,1,1);tick(180);
 assert.equal(model(sim).gust.fault,'yaw');
 use('yaw');tick(720);
 assert(d.flags.includes('guidance'));
 assert.equal(model(sim).mode,'pack');
 use('rotor');use('jet');use('jet');tick(300);
 assert.equal(d.bench.otherJet,1);use('otherJet');
 assert(!d.flags.includes('pack-rig'));
 use('latch');tick(80);use('rotor');tick(200);
 assert(!d.flags.includes('pack-rig'));
 assert.equal(model(JSON.parse(JSON.stringify(sim))).gust.fault,undefined);
 use('rotor');tick(200);
 assert(d.flags.includes('pack-rig'));assert.equal(model(sim).mode,'perch');
});
test('Busy players watch without taking control. The operator moves a part once at release.',()=>{
 const {sim,d,p}=setup();coast(d);p.position=place(7,1);
 d.crew.friend={working:'steer'};
 const busy=model(sim);assert(busy.gust.walk);assert(!gustAction(busy.gust,'collector'));
 d.crew.friend.working=null;
 const a=model(sim).gust;a.scale=142;
 const move=(k,x,y)=>{
  const g={k,x,y,sx:0,sy:0,origin:0,moved:true};moveGust(a,g);
  return gustAction(a,k,g);
 };
 assert.equal(move('collector',65,0),'set:collector=2');
 assert.equal(move('collector',-64,0),undefined);
 assert.equal(move('yaw',0,65),undefined);
 assert.equal(move('yaw',0,-72),'set:yaw=3');
 assert.equal(move('reserve',0,6),undefined);
 assert.equal(d.bench.collector,0);
 assert.equal(d.bench.yaw,0);
});
test('The folded nozzles stay vertical, touch targets stay separate and the gimbal stays in view',async()=>{
 const stream=await bytes('stream/'+GUST+'.task');
 assert.equal(createHash('sha256').update(stream).digest('hex').slice(0,16),GUST);
 const raw=await parse(await bytes('gust.task'));
 const kit=await parse(gunzipSync(stream));
 let triangles=0;
 assert.equal(raw.children.length,14);
 for(const mesh of raw.children){
  const geom=kit.getObjectByName(mesh.name).geometry;
  assert.deepEqual(geom.attributes.position.array,mesh.geometry.attributes.position.array);
  assert.equal(geom.index.count,mesh.geometry.index.count);triangles+=geom.index.count/3;
 }
 assert.equal(triangles,7920);
 const rig=mountGust(kit),jet=await parse(await bytes('trailjet.task')),nose=new T.Group();
 const {sim,d,p}=setup();coast(d);p.position=place(-7,1);
 const worldFrame=new T.Matrix4().makeRotationFromEuler(new T.Euler(.221,-.397,1.363)).setPosition(117,54,-412);
 jet.matrixAutoUpdate=false;
 jet.matrixWorldNeedsUpdate=true;
 jet.matrix.copy(worldFrame).multiply(new T.Matrix4().makeTranslation(1.5,2,-3));
 const lens=new T.PerspectiveCamera();
 for(const pack of [false,true]){
  if(pack)d.flags.push('power','guidance');
  for(const a of [-.078,0,.078]){
   nose.userData.testTilt=a;
   nose.matrix.copy(worldFrame).multiply(new T.Matrix4().makeTranslation(0,4.3,-3)).multiply(new T.Matrix4().makeRotationZ(a)).multiply(new T.Matrix4().makeTranslation(0,-3,0));
   for(let i=0;i<(pack?10:5);i++){
    Object.assign(d.bench,pack?{jet:Math.min(2,Math.floor(i/3)),otherJet:i===9?2:i%3,latch:i===9?3:0}:{collector:i,reserve:i,damping:i,yaw:i});
    fitGust(rig,nose,pack?jet:null,d.bench,true,1,true);
    for(const [W,H,w,h]of [[320,568,296,315],[390,844,366,571],[844,390,514,346],[1366,768,1342,521]]){
     const m=model(sim),box={left:12,top:16,width:w,height:h};
     assert(gustView(rig,lens,m,null,box,W,H));
     const targets=[],noop=()=>{};
     paintGust({beginPath:noop,arc:noop,stroke:noop},m,w,h,0,null,{hit:(k,x,y,width,height)=>targets.push({k,x,y,width,height}),circ:noop,line:noop,type:noop,fade:noop});
     assert.equal(targets.length,pack?6:5);
     for(const q of targets){
      assert(q.width>=44&&q.height>=44&&q.x>=20&&q.x<w-20&&q.y>=20&&q.y<h-20,JSON.stringify({W,i,a,q}));
      for(const other of targets)if(q!==other)assert(Math.abs(q.x-other.x)>=(q.width+other.width)/2-.01||Math.abs(q.y-other.y)>=(q.height+other.height)/2-.01,JSON.stringify({W,i,a,q,other}));
     }
    }
   }
  }
 }
 Object.assign(d.bench,{jet:2,otherJet:2,latch:3});
 fitGust(rig,nose,jet,d.bench,true,4,true);
 for(const pod of rig.pods){
  const up=new T.Vector3(0,1,0).applyQuaternion(pod.quaternion).applyQuaternion(pod.parent.quaternion);
  assert(up.distanceTo(new T.Vector3(0,1,0))<.0001);
 }
 fitGust(rig,nose,jet,d.bench,false,5,true);assert(!rig.root.visible);
});
test('Single-control saves preserve both slides until the first independent adjustment',()=>{
 for(let i=0;i<5;i++){
  const {sim,d,p,act}=setup();coast(d);d.flags.push('power','guidance');p.position=place(7,1);
  d.bench.jet=i;delete d.bench.otherJet;
  const saved=JSON.parse(JSON.stringify({...newDeparture(),bench:d.bench}));
  assert(validDeparture(saved));
  const left=[0,1,2,1,0][i];
  assert.equal(starboard(saved.bench),left);
  assert.equal(model(sim).gust.b.jet,left);
  act('set:otherJet=0');
  assert.equal(d.bench.jet,left);assert.equal(d.bench.otherJet,0);
  assert(validDeparture({...newDeparture(),bench:d.bench}));
  d.bench.otherJet=3;assert(!validDeparture({...newDeparture(),bench:d.bench}));
 }
});
test('Opening either side releases the catch and clears the previous run',()=>{
 for(const side of ['jet','otherJet']){
  const {sim,d,p,act,tick}=setup();coast(d);d.flags.push('power','guidance');p.position=place(7,1);
  const rejected=cmd=>assert.equal(departureAction(sim,p.id,'departure:'+cmd).ok,false);
  act('work:pack');rejected('set:latch=3');rejected('set:'+side+'=3');
  act('set:jet=2');act('set:otherJet=2');act('set:latch=3');tick(126);
  act('set:'+side+'=1');assert.equal(d.bench.latch,0);assert.equal(d.machine.proof,0);
  act('set:'+side+'=2');tick(200);assert(!d.flags.includes('pack-rig'));
  act('set:latch=3');tick(120);assert(!d.flags.includes('pack-rig'));
  tick(80);assert(d.flags.includes('pack-rig'));rejected('set:'+side+'=0');
 }
});
