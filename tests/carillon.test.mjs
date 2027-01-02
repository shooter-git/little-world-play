import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {CARILLON} from '../src/story/chapter-two/heights/carillon-art.mjs';
import {loadHall} from '../src/story/chapter-two/heights/carillon.mjs';
import {mountChime,setChime} from '../src/story/chapter-two/heights/chime.mjs';
import {newHeights,heightsTick,heightsAction,validHeights,heightsHint,mountainRoof} from '../src/story/chapter-two/heights/heights.mjs';
import {createWorldData,tangentBasis,sampleSurface} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
const read=k=>readFileSync(new URL('../assets/'+k,import.meta.url));
const parse=b=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(b).buffer,'');
const v=a=>new T.Vector3(...a);
test('Workshop follows the terrace, preserves both routes and drives the live pivots on both asset paths',async()=>{
 const world=createWorldData(),original=(await parse(read('heights-mountain-v1.task'))).scene;
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain);
 const packed=read('stream/'+CARILLON+'.task');
 assert.equal(createHash('sha256').update(packed).digest('hex').slice(0,16),CARILLON);
 const oak=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 for(const bytes of [read('carillon.task'),gunzipSync(packed)]){
  const models=[],chimes=new Map(),old=new Map();
  for(const poi of world.pois.filter(p=>p.kind==='heights'&&p.id.startsWith('mountain-'))){
   const model=new T.Group(),b=tangentBasis(poi.normal);
   model.matrix.makeBasis(v(b.right),v(poi.normal),v(b.forward).negate()).setPosition(v(poi.position));
   model.matrixAutoUpdate=false;
   model.add(original.getObjectByName('heights-'+poi.model).clone(true));
   models.push({poi,model});
   if(poi.model!=='entry'){
    const rig=mountChime(model,poi.id,oak,oak);
    chimes.set(poi.id,rig);old.set(poi.id,{...rig});
   }
  }
  assert.equal(chimes.size,4);
  let meshes=0,disposed=0;
  const kit=await loadHall({loadAsync:()=>parse(bytes)},oak,async scene=>{
   scene.traverse(o=>{
    if(!o.isMesh)return;
    meshes++;o.geometry.addEventListener('dispose',()=>disposed++);
    const a=o.geometry.attributes;
    for(const key of ['position','normal','color','uv'])assert(a[key].array.every(Number.isFinite));
   });
  });
  kit.mount(models,chimes,ground);
  for(const {poi,model}of models){
   const kind=poi.model,entry=kind==='entry';
   const find=n=>model.getObjectByName('carillon-'+n);
   kit.update(kind,4,false);
   const near=find(entry?'nave':kind),far=find(entry?'silhouette':kind==='phase'?'choir':'case');
   assert(!model.getObjectByName('heights-'+kind).visible);
   assert(near.parent.visible&&!far.visible);
   if(entry){
    const lamp=find('lamplight'),a=lamp.geometry.attributes.position;
    kit.update(kind,42**2,false,1);assert(!lamp.visible);
    kit.update(kind,6**2,false,0);assert(lamp.visible&&lamp.material.opacity>.15);
    for(let j=0;j<a.count;j++){
     const p=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(model.matrix);
     const gap=p.length()-ground.radiusAt(p.normalize().toArray());
     assert(gap>.017&&gap<.021,'light follows the drawn slope');
    }
    // Both LODs conform to the spherical roof and embed the outer piers.
    for(const o of [near,far]){
     const a=o.geometry.attributes.position,p=new T.Vector3(),feet=new Set();
     let crown=0;
     for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i);
      const {x,y,z}=p;
      if(Math.abs(x)<3.5)assert(y>4.05,'open central aisle');
      p.applyMatrix4(model.matrix);
      const altitude=p.length()-R,n=p.normalize().toArray();
      if(y<0&&Math.abs(x)>5.3&&altitude<sampleSurface(n)-.04)feet.add(Math.sign(x)+':'+Math.round(z/5));
      if(y>5.7&&Math.abs(x)<6){
       const roof=mountainRoof(world,n);
       if(roof&&Math.abs(altitude-roof.top)<.035)crown++;
      }
     }
     assert(feet.size>=10,'posts meet ground');
     assert(crown>100,'walkable roof');
    }
   }else{
    const rig=chimes.get(poi.id),ref=old.get(poi.id);
    assert.equal(rig.plate,ref.plate);
    for(let i=0;i<=60;i++){
     const action={f:i/(kind==='bypass'||kind==='response'?60:30),swing:i*.013};
     for(const item of [rig,ref])setChime(item,{sent:0},action,null,1800+i,false);
     for(const k of Object.keys(ref)){
      if(ref[k]===rig[k])continue;
      const a=rig[k],b=ref[k];
      assert.equal(a.parent,near.parent);
      a.updateMatrix();b.updateMatrix();
      assert(a.matrix.equals(b.matrix),kind+' '+k);
     }
     if(rig.recorder){
      const {ink,red,roll,pen,paper}=rig.recorder;
      for(const reply of [0,1])for(const still of [true,false]){
       const h={sent:reply,reply,baseline:!!reply},t=i*42;
       const m={reply,replyAt:1,busy:true,waiting:false,peg:reply};
       setChime(rig,h,null,m,1+t,still);
       const beats=reply?[0,3,5,9]:[0,2,5,8];
       assert(paper.visible);
       assert.deepEqual(ink.map(x=>x.visible),beats.map(n=>n*250<=t));
       assert.equal(red.visible,!!reply&&t>=750);
       if(red.visible)assert.equal(red.position.x,ink[1].position.x);
       if(still)assert.equal(roll.rotation.x,0);
       else assert(Math.abs(pen.position.x-(Math.min(9,t/250)-4.5)*.126)<1e-6);
       setChime(rig,{...h,baseline:true,challenge:true},null,null,t,still);
       assert(!paper.visible);
      }
     }
     if(kind==='tension'){
      assert.equal(rig.pawl,find('pawl'));
      assert(!rig.recorder);
      assert.equal(rig.pawl.parent,near.parent);
      assert(rig.pawl.position.distanceTo(new T.Vector3(-.992,1.302,.057))<.0001);
      const tip=new T.Vector3(.183,.203,.018).applyQuaternion(rig.pawl.quaternion).add(rig.pawl.position);
      // Compare the pivot to the actual leading and falling faces of each tooth,
      // interpolated in wheel space rather than a circular bounding box.
      const point=tip.sub(rig.hub.position).applyQuaternion(rig.hub.quaternion.clone().invert());
      const phase=((Math.atan2(point.x,point.y)+Math.PI/2)*7/Math.PI+14)%1;
      const ramp=Math.max(0,Math.min(phase/.72,1,(.959-phase)/.117));
      const clearance=Math.hypot(point.x,point.y)-(.504+.069*ramp);
      assert(Math.abs(clearance)<.011,'catch at '+i+' dropped clear of tooth by '+clearance);
     }
     if(rig.rope)assert(Math.abs(rig.rope.position.y+rig.rope.scale.y-2.17)<1e-5);
    }
    if(rig.pipes){
     setChime(rig,{phase:1},null,null,0,true);
     const a=rig.pipes.geometry.attributes.position;
     for(const [x,y]of [[-.57,.3],[-.21,.088],[.185,.239],[.57,.024]]){
      let top=-Infinity;
      for(let i=0;i<a.count;i++)if(Math.abs(a.getX(i)-x)<.126)top=Math.max(top,a.getY(i)+rig.pipes.position.y);
      assert(Math.abs(top-1.43-y)<.005,'tube contact');
     }
    }
   }
   kit.update(kind,48**2,false);assert(far.visible&&!near.parent.visible);
   kit.update(kind,48**2,true);assert(!far.visible&&near.parent.visible);
  }
  kit.dispose();assert.equal(disposed,meshes);
  for(const {poi,model} of models){
   assert(model.getObjectByName('heights-'+poi.model).visible);
   assert.equal(model.children.length,1);
   if(old.has(poi.id))for(const [key,value] of Object.entries(old.get(poi.id)))assert.equal(chimes.get(poi.id)[key],value);
  }
 }
 terrain.dispose();oak.dispose();
});

test('Collection is local to the instrument and safe on retries and rejoining',()=>{
 const h={...newHeights(),jun:true,screen:true,lock:true,sight:true,ridge:true,notch:true,bearing:true,detached:true,rook:true,bypass:true,tension:1,phase:1};
 const sim={heights:h,coastal:{reported:true},time:0,secrets:{echoes:[]},observed:[]};
 const q={id:'mountain-response',region:'ember',position:[0,0,0]};
 const act=(command,p=q)=>heightsAction(sim,p,q,command).ok;
 for(const [call,keep] of [['baseline','tear-first'],['change','tear-second']]){
  assert(act(call));assert(!act(keep));
  sim.time+=3;heightsTick(sim);
  assert(validHeights(h,sim));
  assert.equal(heightsHint(sim)[2],q.id);
  assert(!act('baseline'));assert(!act('change'));
  assert(!act(keep,{position:[0,10,0]}));
  assert(!act(keep==='tear-first'?'tear-second':'tear-first'));
  assert(!h[call==='change'?'challenge':'baseline']);
  assert(act(keep));assert(!act(keep));assert(validHeights(h,sim));
 }
 assert.deepEqual(sim.secrets.echoes,['ember']);
 assert.equal(heightsHint(sim)[2],'ember-npc');
});
