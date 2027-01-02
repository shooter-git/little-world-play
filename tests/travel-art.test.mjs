import {WORLD_RADIUS as R} from '../src/world/world-data.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Texture,Vector3,Ray} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';
import {installExplorerSkin,installPartySkin} from '../src/characters/explorer-skin.mjs';

async function load(name){
 const bytes=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
}

test('Shoulder lining follows the collar on both sides without lifting the outer stitching',async()=>{
 const kit=new Group(),wardrobe=await load('expedition');
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,wardrobe);
 const actor=installExplorerSkin({root:kit.getObjectByName('explorer').clone(true)});
 installPartySkin(actor,wardrobe);
 for(const side of ['L','R'])for(const mesh of [actor.trim,actor.partySuit.low]){
  const close=mesh===actor.trim;
  const shape=(close?kit:wardrobe).getObjectByName(close?'mantle-'+side:'party-shoulder');
  const bones=mesh.skeleton.bones;
  const {skinIndex:id,skinWeight:w}=mesh.geometry.attributes;
  const arm=actor.root.getObjectByName('explorer-arm-'+side);
  const start=id.array.findIndex((k,i)=>i%4===0&&bones[k]===arm)/4;
  assert(start>=0);
  let peak=0;
  for(let j=0;j<shape.geometry.attributes.position.count;j++){
   const i=start+j;
   assert.equal(bones[id.getX(i)],arm);
   assert.equal(bones[id.getY(i)],actor.rig.chest);
   assert(Math.abs(w.getX(i)+w.getY(i)-1)<1e-6);
   if(close&&j>=shape.userData.regions.backstitch)assert.equal(w.getY(i),0);
   peak=Math.max(peak,w.getY(i));
  }
  assert(peak>.028&&peak<=.083);
 }
});

test('Forest and travel models retain their detail budgets in the offline archive',async()=>{
 const trees=await load('loam'),gear=await load('quiver');
 const tris=(root,name)=>root.getObjectByName(name).geometry.index.count/3;
 assert(tris(trees,'stump')+tris(trees,'splinter')<=8200);
 for(const name of ['trailwing','canopywing','sunspindle']){
  assert(tris(gear,name)<=3100);
  assert(tris(gear,name+'-far')<=800);
 }
});

test('The forest keeper keeps her curl silhouette and fitted brows within both model budgets',async()=>{
 const kit=new Group();
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,await load('expedition'));
 const guide=kit.getObjectByName('npc-fernwood');
 const face=guide.getObjectByName('face-fernwood'),{regions:r}=face.userData;
 const coils=Object.keys(r).filter(k=>/^knot\d+$/.test(k));
 assert.equal(coils.length,7);
 assert(r.knot0>r.coils&&r.knot6<r.gather&&r.gather<r.endCoils);
 // Measure the crest directly against the curved forehead.
 const point=i=>new Vector3().fromBufferAttribute(face.geometry.attributes.position,i);
 const indices=face.geometry.index.array;
 const skin=[];
 for(let i=0;i<indices.length;i+=3){
  const tri=Array.from(indices.subarray(i,i+3));
  if(tri.every(k=>k<r.endSkin))skin.push(tri.map(point));
 }
 for(const s of [-1,1]){
  const start=r['brow'+s];
  for(let i=start;i<start+60;i+=5){
   const ray=new Ray(point(i+2),new Vector3(0,0,-1)),hit=new Vector3();
   let rise=Infinity;
   for(const tri of skin)if(ray.intersectTriangle(...tri,false,hit))rise=Math.min(rise,ray.origin.z-hit.z);
   assert(rise>0&&rise<.006,'brow ridge stays close to forehead '+rise);
  }
 }
 let count=0;
 const far=guide.getObjectByName('lookout');
 guide.traverse(o=>{if(o.isMesh&&o!==far)count+=o.geometry.index.count/3});
 assert(count>0&&count<=21000);
 assert(far.geometry.index.count/3<=1400);
});

test('Bound cane stays compact on the same side of both folded gear models',async()=>{
 const [hand,worn]=await Promise.all([load('loam'),load('quiver')]);
 for(const [scene,name,sign,rim] of [[hand,'splinter',-1,.533],[worn,'trailwing',1,.496],[worn,'trailwing-far',1,.496]]){
  const {position:p,color:c}=scene.getObjectByName(name).geometry.attributes;
  // Measure each side against its own cane. The offered end sits lower
  // so the brass cap clears the reader's face during the handoff.
  const intact=name==='splinter'?.534:.526;
  let min=Infinity,max=-Infinity,bottom=Infinity,top=-Infinity,cord=0;
  // The flared red panel reaches higher than the old belted fold.
  // Measure each panel against its own cane, including the short side.
  const halves=[0,1].map(()=>({silk:[],tips:[],hem:[]}));
  const offered=name==='splinter';
  for(let i=0;i<p.count;i++){
   const x=sign*p.getX(i),r=c.getX(i),g=c.getY(i),b=c.getZ(i);
   const half=halves[+(x>0)],width=Math.abs(x),y=p.getY(i),end=x>0?rim:intact;
   if(width>.18&&g>2*r&&b>2*r&&g>.045)half.silk.push(y);
   if(width>(offered?.268:.37)&&y>.37&&y<end&&r>.23&&g<.15*r&&b<.08*r){half.tips.push(width);half.hem.push(y);}
   if(r<=.2||g>=.077*r||b>=.08)continue;
   if(x<0){
    if(y<intact-.04)continue;
    assert(p.getY(i)<intact);
    continue;
   }
   if(p.getY(i)<rim+.001)continue;
   assert(x>.21&&x<.32);
   cord++;
   min=Math.min(x,min);max=Math.max(x,max);
   bottom=Math.min(p.getY(i),bottom);top=Math.max(p.getY(i),top);
  }
  // The pivot is low, the outer tips are symmetric even with a repaired spar.
  assert(Math.abs(Math.max(...halves[0].tips)-Math.max(...halves[1].tips))<.002);
  for(const [i,{silk,tips,hem}] of halves.entries()){
   assert(silk.length>=12&&Math.min(...silk)<.06);
   const length=(i?rim:intact)-Math.min(...silk);
   // The new red hem covers the upper pleats. Check both the teal field
   // and the full cloth height, including that hem, against the cane.
   const distant=name.endsWith('-far');
   const teal=(Math.max(...silk)-Math.min(...silk))/length;
   assert(Math.abs(teal-(offered?.717:distant?.669:.745))<.012);
   assert(Math.max(...hem)-Math.min(...silk)>.84*length);
   assert(tips.length>=4);
   const span=Math.max(...tips);
   // Gathered between the hands. The far model samples fewer seam loops.
   const target=offered?.307:distant?.416:.438;
   assert(Math.abs(span-target)<.003);
  }
  assert(cord>=(name.endsWith('-far')?20:120));
  assert(max-min>.05&&max-min<.073);
  assert(top-bottom>.041&&top-bottom<.057);
 }
});

import {MeshStandardMaterial,ShaderLib} from '../vendor/three.module.min.js';
import {brush} from '../src/characters/atelier-cloth.mjs';

test('portrait pigment blends once over the local dye',()=>{
 for(const guide of [false,true]){
  const m=brush(new MeshStandardMaterial({vertexColors:true}),new Texture(),4,guide);
  const {vertexShader,fragmentShader}=ShaderLib.standard;
  const shader={vertexShader,fragmentShader};
  m.onBeforeCompile(shader);
  const fragment=shader.fragmentShader;
  assert.equal(fragment.split('#include <color_fragment>').length,2);
  assert(fragment.indexOf('#include <color_fragment>')<fragment.indexOf('vec3 cheek='));
  assert.match(fragment,/fade\*=vColor\.a;\s*diffuseColor\.a=opacity;/);
  m.map.dispose();m.dispose();
 }
});

test('Hand embroidery keeps its colour over dyed leather in full sun',()=>{
 const m=brush(new MeshStandardMaterial({vertexColors:true}),new Texture(),6,true);
 const {vertexShader,fragmentShader}=ShaderLib.standard;
 const shader={vertexShader,fragmentShader};
 m.onBeforeCompile(shader);
 const fragment=shader.fragmentShader;
 assert.equal(fragment.split('#include <color_fragment>').length,2);
 assert.match(fragment,/#include <color_fragment>[^]*float gilt=glove[^]*vec3 excess=max[^]*#include <opaque_fragment>/);
 m.map.dispose();m.dispose();
});

import {rigWinch} from '../src/story/chapter-two/coast/ratchet-rig.mjs';

test('Distant and close coastal machinery stay synchronized while moving',async()=>{
 const source=await load('sickle'),stand=new Group(),batches=[];
 function single(name){const mesh=source.getObjectByName(name);stand.add(mesh);return mesh}
 single('capstan');
 const wheel=single('turnspoke'),gate=single('floodgate'),weight=single('ballast');
 wheel.position.set(1.09,1.31,.465);
 const wind=rigWinch({stand,source,single,wheel,gate,weight,paint:gate.material,batches});
 const find=k=>stand.getObjectByName(k),rim=find('ebb-wheel'),grate=find('ebb-teeth'),chain=find('link');
 for(let i=0;i<240;i++){
  const near=i%34<17;
  wind(i<120,1/60,false,null,near);
  assert.equal(grate.visible,!near);
  assert.equal(grate.position.y,gate.position.y);
  assert.equal(rim.visible,!near);
  assert.equal(wheel.visible,near);
  assert.equal(wheel.rotation.z,rim.rotation.z);
  assert(rim.position.equals(wheel.position));
  assert(chain.visible&&weight.visible&&chain.count>0);
  assert.equal(chain.geometry,source.getObjectByName(near?'link':'ebb-link').geometry);
 }
 wind.dispose();
 for(const mesh of batches)mesh.dispose();
});

import {mountSpring} from '../src/story/chapter-two/coast/limpet.mjs';

test('Coastal art keeps its placement and rotation at both detail levels',async()=>{
 const atlas=new Texture();
 let disposed=false;
 atlas.addEventListener('dispose',()=>{disposed=true});
 const rig=mountSpring(await load('limpet'),{normal:[0,1,0],position:[0,R,0]},{userData:{hearth:atlas}});
 const get=id=>rig.root.getObjectByName(id);
 for(const id of ['cistern','tideline','snag','stick-far']){
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  get(id).material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.shoreWash.value,atlas);
 }
 rig.update(8**2,false,.05,false,0);
 for(let i=0;i<100;i++){
  const near=(i%20)<10;
  rig.update((near?18:28)**2,true,1/60,false,0);
  for(const [a,b] of [['orb','buoy-far'],['snag','stick-far']]){
   assert.equal(get(a).visible,near);
   assert.equal(get(b).visible,!near);
   assert(get(a).position.equals(get(b).position));
   assert(get(a).quaternion.equals(get(b).quaternion));
  }
 }
 assert(get('orb').rotation.y>.25);
 rig.dispose();
 assert.equal(disposed,false);
 atlas.dispose();
});

test('Travel illustrations resolve locally and the motion sheet fits all sixteen frames',async()=>{
 const {ITEM_ART}=await import('../src/art/item-art.mjs');
 const {ITEM_CATALOG}=await import('../src/backpack/backpack.mjs');
 assert.deepEqual(Object.keys(ITEM_ART).sort(),ITEM_CATALOG.map(i=>i.id).sort());
 for(const [key,html] of Object.entries(ITEM_ART)){
  const path='assets/items/'+key+'.png';
  assert.ok(html.includes('src="./'+path+'"'));
  const icon=await readFile(new URL('../'+path,import.meta.url));
  assert.equal(icon.toString('ascii',1,4),'PNG');
 }
 const film=await readFile(new URL('../assets/items/unfold.webp',import.meta.url));
 assert.equal(film.toString('ascii',8,16),'WEBPVP8X');
 assert.deepEqual([film.readUIntLE(24,3)+1,film.readUIntLE(27,3)+1],[4*384,4*216]);
 assert.ok(film.length<160000);
});

test('Pegs and hems stay anchored throughout the catch and rebound, including separate visitors',async t=>{
 const T=await import('../vendor/three.module.min.js');
 const {createTerrainGeometry}=await import('../src/world/terrain/terrain-geometry.mjs');
 const {createTerrainContact}=await import('../src/world/terrain/terrain-contact.mjs');
 const {CLEARING,kindling}=await import('../src/backpack/kindling.mjs');
 const {positionAt,offsetNormal}=await import('../src/world/world-data.mjs');
 const vertex=(m,i)=>m.getVertexPosition(i,new Vector3()).applyMatrix4(m.matrixWorld);
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const ground=createTerrainContact(terrain),model=await load('kindling');
 const rest=model.getObjectByName('kindling-shell').geometry.attributes.position;
 const s={players:{a:{},b:{},c:{camp:offsetNormal(CLEARING,-6,0)},d:{camp:offsetNormal(CLEARING,0,6)}},quests:{clover:4}};
 const stage=kindling(model,ground);
 t.after(()=>{stage.dispose();terrain.dispose()});
 const pos=new T.Vector3().fromArray(positionAt(CLEARING,1)),cam=new T.PerspectiveCamera();
 cam.position.copy(pos);
 const draw=(now,quiet=false)=>{stage.set(s,pos,cam,now,quiet,0,.82,null,null,null,'d');stage.art.updateMatrixWorld(true)};
 const shells=()=>stage.art.getObjectsByProperty('name','kindling-shell');
 draw(0);assert(!shells()[0].morphTargetInfluences);
 assert.deepEqual(shells()[1].morphTargetInfluences,[1,1]); // initiated while loading
 s.players.a.camp=CLEARING;draw(.1);
 assert(shells()[1].morphTargetInfluences[0]<1&&shells()[1].morphTargetInfluences[1]===1);
 const shell=shells()[2],pegs=[],hem=[],pt=new T.Vector3();
 for(let i=0;i<rest.count;i++){
  if(Math.abs(rest.getX(i))>1.755)pegs.push(i);
  else if(rest.getY(i)<=.085)hem.push(i);
 }
 assert(pegs.length>60&&hem.length>60);
 const anchors=[...pegs,...hem].map(i=>[i,vertex(shell,i)]);
 for(let frame=0;frame<=60;frame++){
  if(frame===10)s.players.b.camp=offsetNormal(CLEARING,6,0);
  draw(.1+frame/60);
  if(frame===11)assert(shells()[3].morphTargetInfluences[0]>shell.morphTargetInfluences[0]);
  for(const [i,base]of anchors){
   shell.getVertexPosition(i,pt).applyMatrix4(shell.matrixWorld);
   assert(pt.distanceTo(base)<1e-7);
  }
 }
 for(const m of shells().slice(1))assert.deepEqual(m.morphTargetInfluences,[0,0]);
 s.players.a.camp=null;draw(2);s.players.a.camp=CLEARING;draw(2.1,true);draw(2.12);
 assert.deepEqual(shells().at(-1).morphTargetInfluences,[0,0]);
});
function verifySails(root){
 for(const far of [false,true]){
  const suffix=far?'-far':'';
  const g=root.getObjectByName('Trailwing-sail'+suffix).geometry;
  const frame=root.getObjectByName('Trailwing-frame'+suffix).geometry;
  assert((g.index.count+frame.index.count)/3<(far?1400:10500));
  const p=g.attributes.position,areas=[0,0],tips=[0,0];
  for(let i=0;i<g.index.count;i+=3){
   const [a,b,c]=g.index.array.subarray(i,i+3);
   const side=p.getX(a)>0?1:0;
   for(const j of [a,b,c]){
    const distance=p.getX(j)*(side?1:-1);
    assert(distance>.17,'The fabric crosses the central frame');
    tips[side]=Math.max(tips[side],distance);
   }
   const x=p.getX(a),z=p.getZ(a);
   areas[side]+=Math.abs((p.getX(b)-x)*(p.getZ(c)-z)-(p.getX(c)-x)*(p.getZ(b)-z))/2;
  }
  assert(Math.abs(areas[0]-areas[1])<1e-4);
  assert(Math.abs(areas[0]-4.45061)<(far?.13:.001));
  for(const x of tips)assert(Math.abs(x-2.90)<.0001);
 }
}
test('Both sails stay separate at each distance',async()=>verifySails(await load('actor-kit')));
import {fieldStand} from '../src/story/folding-scope.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {BIOMES,offsetNormal,tangentBasis,positionAt,sampleSurface} from '../src/world/world-data.mjs';
test('The field telescope seats three feet while raising its sight, independently per player',async()=>{
 const kit=await load('secrets-kit'),far=kit.getObjectByName('oriel-far').geometry;
 const surfaceMesh=createTerrainGeometry();surfaceMesh.computeBoundingSphere();
 const terrain=createTerrainContact(surfaceMesh),v=new Vector3();
 const rigs=Array.from({length:4},()=>{
  const root=kit.getObjectByName('folding-telescope').clone(true);
  root.matrixAutoUpdate=false;
  const tube=root.getObjectByName('telescope-barrel'),glass=root.getObjectByName('telescope-lens');
  return {root,tube,glass,near:tube.geometry,place:fieldStand(root,far)};
 });
 let total=0,slopes=0,cliffs=0;
 const edges=[[-56,-48],[44,44],[68,-48],[-12,76],[-44,-36],[76,-32],[-64,36]];
 for(const [biome,{normal}] of BIOMES.entries()){
  for(const n of [normal,offsetNormal(normal,9,17),offsetNormal(normal,-16,-12),offsetNormal(normal,28,-21),offsetNormal(normal,...edges[biome])]){
   if(sampleSurface(n)<.1)continue;
   const p={normal:n,position:positionAt(n,1),scoping:true,grounded:true};
   const up=new Vector3(...n),eye=new Vector3(...p.position);
   for(const [i,{root,tube,glass,near,place}]of rigs.entries()){
    const h=new Vector3(...tangentBasis(n).forward).applyAxisAngle(up,i*Math.PI/2);
    const face=h.toArray();
    const show=(dt,quiet=false,cam=eye)=>{
     place(p,face,cam,terrain,0,false,quiet,dt);root.updateMatrixWorld(true);
    };
    show(.016);
    if(!root.visible){
     assert([4,5].includes(biome)&&n!==normal);
     show(.3);assert(!root.visible);assert(p.scoping);
     place({...p,scoping:false},face,eye,terrain,0,false);cliffs++;continue;
    }
    const start=tube.position.y,separation=glass.position.y-start;
    assert(start<1.13);
    let queries=terrain.stats().queries;
    for(const step of [.14,.18]){
     show(step);assert.equal(terrain.stats().queries,queries);
     assert(Math.abs(glass.position.y-tube.position.y-separation)<1e-6);
     const lengths=[];
     for(const leg of root.children.filter(c=>c.name.startsWith('telescope-tripod'))){
      let floor=Infinity,hinge=Infinity;
      const a=leg.geometry.attributes.position;
      const pivot=new Vector3(0,tube.position.y-.23,0).applyMatrix4(root.matrixWorld);
      for(let j=0;j<a.count;j++){
       v.fromBufferAttribute(a,j).applyMatrix4(leg.matrixWorld);
       hinge=Math.min(hinge,v.distanceTo(pivot));
       const r=v.length();
       floor=Math.min(floor,r-terrain.radiusAt(v.normalize().toArray()));
      }
      assert(floor<0&&floor>-.065,'foot '+floor);
      assert(hinge<.125,'hinge '+hinge);
      lengths.push(leg.matrix.determinant()/(leg.scale.x*leg.scale.y*leg.scale.z));
     }
     assert.equal(lengths.length,3);
     queries=terrain.stats().queries;
     if(Math.max(...lengths)-Math.min(...lengths)>.08)slopes++;
    }
    assert(Math.abs(tube.position.y-1.35)<1e-5);
    assert(Math.abs(v.set(0,1,0).transformDirection(tube.matrixWorld).dot(h)-Math.cos(.3))<1e-5);
    assert.equal(tube.geometry,near);
    show(0,false,eye.clone().addScaledVector(up,14));assert.equal(tube.geometry,far);
    show(0);assert.equal(tube.geometry,near);
    place(p,face,eye,terrain,1,false);assert(!root.visible);
    place({...p,scoping:false},face,eye,terrain,0,false);assert(!root.visible);
    show(.001,true);assert(Math.abs(tube.position.y-1.35)<1e-5);
    place({...p,scoping:false},face,eye,terrain,0,false);
    total++;
   }
   assert.equal(new Set(rigs.map(o=>o.root.matrix.elements.join())).size,4);
  }
 }
 console.log({total,slopes,cliffs});assert(total>=132&&cliffs>0&&slopes>=8,total+' / '+slopes);
});
import {gunzipSync} from 'node:zlib';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {createLivingScene} from '../src/world/terrain/living-render.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {LANDSCAPE_SITES} from '../src/world/terrain/living-landscape.mjs';
import {ALPENGLOW} from '../src/story/chapter-two/heights/alpenglow-art.mjs';

test('High country has matching streamed and raw silhouettes, anchored details and a stable return visit',async()=>{
 const bytes=gunzipSync(await readFile(new URL('../assets/stream/'+ALPENGLOW+'.task',import.meta.url)));
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,'');
 const raw=await load('living-high-mountain-v3');
 for(const key of ['rock','alpine','echo','summit','shelter','scree']){
  const name='fell-'+key;
  const fine=scene.getObjectByName(name).geometry;
  assert.ok(fine.index.count>scene.getObjectByName(name+'-outer').geometry.index.count);
  for(const id of [name,name+'-outer']){
   const expected=raw.getObjectByName(id).geometry;
   const actual=scene.getObjectByName(id).geometry;
   assert.equal(actual.index.count,expected.index.count);
   for(const attribute of ['position','color'])assert.deepEqual(actual.attributes[attribute].array,expected.attributes[attribute].array);
  }
 }
 const g=createTerrainGeometry();g.computeBoundingSphere();
 const ground=createTerrainContact(g),l=createLivingScene(new Group(),createWorldData(),{loadAsync:async()=>({scene:await load('living-high-mountain-v3')})},ground,new Texture(),async()=>{},{loadAsync:async()=>new Texture()});
 const n=LANDSCAPE_SITES.find(p=>p.model==='echo').normal;
 const player={velocity:[0,0,0],normal:n,position:n.map(x=>x*ground.radiusAt(n))};
 const update=(t,reduced=false,map=0,p=player)=>l.update({players:{p}},p,t,map,reduced,true,'performance');
 const zone=l.review()[1];
 let prior;
 for(const t of [2,40]){
  update(t);
  while(zone.loading)await new Promise(r=>setTimeout(r,10));
  assert.equal(zone.error,null);
  update(t);
  const shelf=zone.batches.find(b=>b.key==='echo');
  assert.ok(l.cameraObjects.length);
  assert.ok(zone.batches.find(b=>b.key==='scree').placements.length);
  assert.equal(shelf.garden.mesh.count,1);
  const origin=new Vector3().setFromMatrixPosition(shelf.garden.stands[0]);
  assert.ok(Math.abs(origin.length()-ground.radiusAt(n))<.001);
  if(prior)assert.deepEqual(prior,shelf.garden.stands[0]);
  prior=shelf.garden.stands[0];
  const up=new Vector3(...n),forward=new Vector3(1,0,0).cross(up).normalize();
  const target=origin.addScaledVector(up,-5).addScaledVector(forward,-3),eye=target.clone().addScaledVector(forward,-5);
  const old=target.clone(),start=eye.clone();
  l.ascent(target,eye,up,forward,.84,5);
  l.ascent(target,eye,up,forward.clone().negate(),.26,5);
  assert.ok(eye.equals(start)&&target.equals(old));
  l.ascent(target,eye,up,forward,.26,5);
  assert.ok(eye.clone().sub(start).dot(up)<0&&target.clone().sub(old).dot(up)>0);
  assert.equal(zone.breeze.value.x,t);
  update(t+1,true);assert.equal(zone.breeze.value.x,-1);
  update(t+2,false,1);assert.equal(zone.group.visible,false);
  update(t+22,true,0,{normal:n.map(x=>-x),position:player.position.map(x=>-x)});
  assert.equal(zone.asset,null);assert.equal(l.cameraObjects.length,0);
 }
 l.dispose();g.dispose();
});

test('Snowy pine sprays stay folded and sample only their own paint at both distances',async()=>{
 const kit=await load('natural-kit');
 for(const name of ['pine','pine-lod']){
  const mesh=kit.getObjectByName(name+'-needle-sprays');
  const {position,uv}=mesh.geometry.attributes,index=mesh.geometry.index;
  let roots=0;
  for(let i=0;i<uv.count;i++){
   assert(uv.getX(i)>.515&&uv.getX(i)<.985&&uv.getY(i)>.015&&uv.getY(i)<.485,'Wrong foliage tile');
   if(uv.getY(i)>.483)roots++;
  }
  assert.equal(roots,39*(name==='pine'?3:2));
  const point=i=>new Vector3().fromBufferAttribute(position,index.getX(i));
  for(let i=0;i<index.count;i+=3){
   const a=point(i),b=point(i+1),c=point(i+2);
   assert(b.sub(a).cross(c.sub(a)).length()>.00005,'Collapsed spray '+name+' '+i);
  }
 }
});
