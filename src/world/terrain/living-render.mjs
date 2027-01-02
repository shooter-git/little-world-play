import {cloudpetrels,bindPetrel,postFlock} from './cloudpetrel.mjs';
import {alpinePart,scree,ledgeView} from './alpenglow.mjs';
import {createGlassfins} from './glassfin.mjs';
import {gardenPart,gardenInstance,finishGarden,openFlower,colonyMaterial,fitColonyView} from '../../story/chapter-one/tideglass/reef-garden.mjs';
import {bindTide,strokePhase,tideDetail} from '../../story/chapter-one/tideglass/pelagic.mjs';
import {dressShoal} from '../../characters/cast-portraits.mjs';
import {createShoal} from '../../wildlife/wildlife-motion.mjs';
import * as T from '../../../vendor/three.module.min.js';
import {livingPlacement} from './living-placement.mjs';
import {loadLivingMaterials} from './living-materials.mjs';
import {WORLD_RADIUS,positionAt,sampleSurface,tangentBasis} from '../world-data.mjs';
import {DEEP_REEF,HIGH_MOUNTAIN,LANDSCAPE_SITES,MOUNTAIN_TRAIL,landscapePoint,landscapeLocal,landscapeResponse,cavernVaultHeight} from './living-landscape.mjs';
const V=a=>new T.Vector3().fromArray(a),pause=()=>new Promise(r=>setTimeout(r,0));
function frame(normal,height){const b=tangentBasis(normal);return new T.Matrix4().makeBasis(V(b.right),V(normal),V(b.forward).negate()).setPosition(V(normal).multiplyScalar(WORLD_RADIUS+height));}
export function createLivingScene(scene,world,loader,ground,atlas,prepare=async()=>{},textureLoader,decor=null,bed=null,sight=null){
 const cameraShell=new T.Group(),shellMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});cameraShell.matrix.copy(frame(DEEP_REEF,-43));cameraShell.matrixAutoUpdate=false;
 for(const side of [-1,1]){const g=new T.BoxGeometry(4.5,13,42);g.translate(side*17.25,4,0);cameraShell.add(new T.Mesh(g,shellMaterial));}
 const vertices=[],indices=[];for(let iz=0;iz<=14;iz++)for(let ix=0;ix<=20;ix++){const x=-17.4+ix*34.8/20,z=-21+iz*3;vertices.push(x,cavernVaultHeight(x,z),-z);}for(let iz=0;iz<14;iz++)for(let ix=0;ix<20;ix++){const k=iz*21+ix;indices.push(k,k+1,k+21,k+1,k+22,k+21);}const vault=new T.BufferGeometry();vault.setAttribute('position',new T.Float32BufferAttribute(vertices,3));vault.setIndex(indices);vault.computeVertexNormals();cameraShell.add(new T.Mesh(vault,shellMaterial));
 cameraShell.updateMatrixWorld(true);
 const zones=[{name:'deep-reef',anchor:DEEP_REEF,range:105},{name:'high-mountain',anchor:HIGH_MOUNTAIN,range:155}].map(o=>({...o,group:new T.Group(),asset:null,loading:false,error:null,lastNear:0,batches:[],motion:[],geometry:new Set(),materials:new Set()}));
 for(const z of zones){z.group.visible=false;scene.add(z.group);}let disposed=false;
 // Scratch frame shared by the current school. All anchors stay on the same
 // tangent plane as landscapePoint. Only the last pose is retained per animal.
 const up=new T.Vector3(),right=new T.Vector3(),vertical=new T.Vector3(),position=new T.Vector3();
 const heading=new T.Vector3(),size=new T.Vector3(),reef=V(DEEP_REEF),axis=[0,0,0];
 const matrix=new T.Matrix4(),partMatrix=new T.Matrix4(),turn=new T.Matrix4(),instance=new T.Matrix4();
 const cameraObjects=[];
 const ranges={glassfin:30,lanternfish:34,jelly:37,ray:34,kelp:24,coral:28,anemone:24,
  rock:48,scree:26,alpine:35,petrel:55};
 const lastPosition=new T.Vector3(),sway=new T.Matrix4(),observer=new T.Vector3();
 // Compact the visible instances while leaving their canonical orientation,
 // placement, and camera proxies untouched. Never re-sort a school.
 function visibleRange(batch,quality){
  const max=ranges[batch.key];
  return !quality||!max?Infinity:max*(quality==='performance'?1:quality==='balanced'?1.4:1.95);
 }
 function keep(quality,key,i,d2){
  if(quality!=='performance')return true;
  if(key==='lanternfish')return i<20;
  if(key==='glassfin')return i<16||d2<100;
  if(key==='jelly')return i<7;
  if(key==='alpine'||key==='coral'||key==='kelp')return i%2===0||d2<12*12;
  return true;
 }
 function compact(z,quality){
  if(z.lastQuality===quality&&z.lastCull?.distanceToSquared(observer)<.64)return;
  (z.lastCull??=new T.Vector3()).copy(observer);z.lastQuality=quality;
  for(const b of z.batches){
   if(b.animate)continue;
   const range=visibleRange(b,quality);
   if(range===Infinity&&!b.garden)continue;
   if(b.garden){
    const part=b.garden;
    part.mesh.count=part.bank.count=0;
    for(let i=0;i<b.transforms.length;i++){
     const pose=b.transforms[i],d2=lastPosition.setFromMatrixPosition(pose).distanceToSquared(observer);
     if(d2<=range*range&&keep(quality,b.key,i,d2))gardenInstance(part,part.stands?.[i]||pose,i,quality?d2:0);
    }
    finishGarden(part);
    continue;
   }
   let count=0;
   for(let i=0;i<b.transforms.length;i++){
    const pose=b.transforms[i],d2=lastPosition.setFromMatrixPosition(pose).distanceToSquared(observer);
    if(d2>range*range||!keep(quality,b.key,i,d2))continue;
    for(const part of b.parts)part.mesh.setMatrixAt(count,matrix.multiplyMatrices(pose,part.local));
    count++;
   }
   for(const part of b.parts){part.mesh.count=count;part.mesh.instanceMatrix.needsUpdate=true;}
  }
 }
 function clear(z){
  if(z.schist&&bed.schist){
   bed.schist.value=null;bed.glen.value=null;bed.fellWeight.value=0;
   z.schist=null;z.trail?.dispose();z.trail=null;
  }
  if(z.imprint){
   z.imprint.dispose();z.imprint=null;
   bed.bankContact.value=null;bed.bankWeight.value.set(0,0);
  }
  z.glass=null;z.lastCull=null;z.surfaces?.dispose();z.surfaces=null;for(let i=cameraObjects.length-1;i>=0;i--)if(cameraObjects[i].userData.zone===z.name)cameraObjects.splice(i,1);for(const b of z.batches)b.flock?.shade?.dispose();for(const b of z.batches)for(const part of b.parts){part.mesh.dispose();part.bank?.dispose();}z.group.clear();for(const g of z.geometry)g.dispose();for(const m of z.materials)m.dispose();z.geometry.clear();z.materials.clear();z.batches=[];z.motion=[];z.kelp=null;z.tide=null;z.breeze=z.fell=null;z.banks=null;z.asset=null;}
 function makeBatch(z,key,placements,animate=null){
  const source=z.asset.getObjectByName('living-'+key);if(!source)throw Error('Missing living landscape model '+key);const placement=livingPlacement(source,key);
  // Loose boulders and low alpine patches belong on ledges, not ravine walls.
  // Keep authored points of interest fixed; only decorative scatter is filtered.
  if(key==='rock'||key==='alpine')placements=placements.filter(p=>p.matrix||V(ground.sample(p.normal).normal).dot(V(p.normal))>=(key==='alpine'?.94:.8));
  const parts=[];
  source.traverse(o=>{if(!o.isMesh)return;const batch=new T.InstancedMesh(o.geometry,o.material,placements.length);batch.castShadow=false;batch.receiveShadow=true;batch.frustumCulled=!animate;z.group.add(batch);const part={mesh:batch,local:o.matrixWorld.clone(),name:o.name};bindTide(part,o,placements.length,z.geometry);
   if(key==='petrel')bindPetrel(part,o,placements.length,z.geometry);
   parts.push(part);});
  const transforms=placements.map(p=>p.matrix||ground.matrix(p.normal,p.yaw||0,p.scale||1,placement.bounds,placement.align,.08));
  const garden=z.name==='high-mountain'?alpinePart(z,key,transforms,ground,sight):gardenPart(z,key,placements.length,transforms[0]);
  // A near cliff can pin the camera inside its former proxy. The
  // dressed rocks clear the eye-to-player corridor in their shader.
  const cutaway=key==='rock'&&garden?.stands&&sight;
  if(!cutaway&&['rock','cavern','shelter','lamp-rest','summit'].includes(key))for(const transform of transforms)for(const part of parts){const proxy=new T.Mesh(part.mesh.geometry,part.mesh.material);proxy.matrixAutoUpdate=false;proxy.matrix.multiplyMatrices(transform,part.local);proxy.updateMatrixWorld(true);proxy.userData.zone=z.name;cameraObjects.push(proxy);}
  if(garden?.bloom){
   // The observation and collision anchors stay untouched. The deep
   // colony grows out of the exterior face in the vault's tangent frame.
   const ledges=[1.04,0,.84,0,.26,2.32,0,1.63];
   const axis=V(tangentBasis(z.anchor).right),up=V(z.anchor);
   for(const [i,m] of transforms.entries()){
    const start=new T.Vector3().setFromMatrixPosition(m);
    const target=start.clone();
    if(ledges[i]){
     target.addScaledVector(axis,20.04-start.dot(axis))
      .addScaledVector(up,WORLD_RADIUS-43+ledges[i]-start.dot(up));
    }else{
     const burial=ground.radiusAt(placements[i].normal)-start.length();
     target.addScaledVector(V(placements[i].normal),Math.max(0,burial-.05));
    }
    garden.seats.push({centre:target,offset:target.clone().applyMatrix4(m.clone().invert())});
   }
  }
  if(garden){
   for(const {mesh} of parts){z.group.remove(mesh);mesh.dispose();}
   parts.length=0;parts.push(garden);
  }
  // Decorative solids inherit the precise support transform of the masonry,
  // not its bounding box. No contact, occluder or moving-joint changes.
  const fittingName={cavern:'vaultSides',kelp:garden?null:'ribbons'}[key];
  const fitting=!garden?.stands&&fittingName&&(key==='cavern'?z.asset:decor)?.getObjectByName(fittingName);
  if(fitting?.isMesh){
   const finish=key==='cavern'?colonyMaterial(z.tide,z.surfaces.textures.get('slate'),observer):fitting.material;
   if(key==='cavern')z.materials.add(finish);
   const mesh=new T.InstancedMesh(fitting.geometry,finish,placements.length);
   if(key==='cavern')fitColonyView(mesh);
   mesh.name='Dressed '+key;mesh.receiveShadow=true;
   mesh.frustumCulled=!animate;
   // The reef owns these colonies. Other fittings remain in the shared
   // kit. Their geometry and materials survive individual zone unloads.
   z.group.add(mesh);
   parts.push({mesh,local:new T.Matrix4(),name:fitting.name});
  }
  const b={key,parts,placements,transforms,animate,garden:garden?.bank?garden:null};
  if(key==='petrel')b.flock=cloudpetrels(placements[0].normal,ground,z);
  if(key==='glassfin'){
   z.glass=parts[0].mesh;
   b.shoal=createGlassfins(world.pois.find(p=>p.id==='reef-ravine-observation'));
   parts[0].mesh.name='Glassfin rank';
  }else if(key==='lanternfish'||key==='ray'){
   b.shoal=createShoal({count:placements.length,...(key==='ray'?{seed:93,centre:[-38,2.7,7],extent:[7,.45,7],speed:.85,spacing:2.3,social:false}:{})});
  }
  z.batches.push(b);if(garden?.surge){b.animate=null;z.kelp=garden;}else if(animate)z.motion.push(b);
  for(let i=0;i<transforms.length;i++)for(const part of parts){matrix.multiplyMatrices(transforms[i],part.local);part.mesh.setMatrixAt(i,matrix);}for(const p of parts){p.mesh.instanceMatrix.needsUpdate=true;p.mesh.computeBoundingSphere();}
 }
 async function load(z){if(z.loading||z.asset||z.error||disposed)return;z.loading=true;try{
  const deep=z.name==='deep-reef';
  const gltf=await loader.loadAsync('./assets/living-'+z.name+(deep?'-v4.task':'-v3.task'));
  if(gltf.scene.getObjectByName(deep?'deep-ray':'summit-petrel'))dressShoal(gltf.scene,deep);
  if(disposed){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return;}z.asset=gltf.scene;z.asset.traverse(o=>{if(o.isMesh){z.geometry.add(o.geometry);z.materials.add(o.material);}});z.surfaces=await loadLivingMaterials(z.asset,textureLoader);if(disposed){clear(z);return;}z.asset.traverse(o=>{if(o.isMesh){z.geometry.add(o.geometry);z.materials.add(o.material);o.material.side=T.DoubleSide;}});
  const point=(x,d,scale=1,yaw=0)=>({normal:landscapePoint(z.anchor,x,d),scale,yaw});
  if(z.name==='deep-reef'){
   const station=frame(DEEP_REEF,-43);
   makeBatch(z,'cavern',[{matrix:station}]);
   // Dressed terrain on the existing rendered grade. This detail is too
   // shallow to obstruct a swim or become a camera collision surface.
   z.banks=[];
   if(z.asset.getObjectByName('sunBank')){
    const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
    const slate=z.surfaces.textures.get('slate');
    finish.onBeforeCompile=s=>{
     s.uniforms.tide=z.tide;
     s.vertexShader='varying vec3 ledge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nledge=position;');
     if(slate)s.uniforms.slate={value:slate};
     s.fragmentShader='uniform vec2 tide;varying vec3 ledge;\n'+(slate?'uniform sampler2D slate;\n':'')+s.fragmentShader.replace('#include <opaque_fragment>',`
      float stone=smoothstep(.0,.057,vColor.b-vColor.r);
      float vein=${slate?'clamp(.26+texture2D(slate,vec2(ledge.x+.34*ledge.y,ledge.z+.64*ledge.y)*.52).g*5.,.49,1.43)':'1.'};
      float layer=sin(ledge.y*45.+ledge.x*14.+7.*sin(2.4*ledge.z)+.68*sin(13.*ledge.x));
      outgoingLight+=diffuseColor.rgb*vec3(.36,.39,.42)*(.12+.88*tide.y);
      outgoingLight*=mix(1.,(.77+.126*layer)*vein,stone);
      #include <opaque_fragment>`);
    };
    finish.customProgramCacheKey=()=>'shingle-'+!!slate;
    z.materials.add(finish);
    for(const name of ['sunBank','ebbBank']){
     const mesh=new T.Mesh(z.asset.getObjectByName(name).geometry,finish);
     mesh.name=name;mesh.matrixAutoUpdate=false;mesh.matrix.copy(station);mesh.visible=false;
     mesh.geometry.computeBoundingSphere();
     const centre=mesh.geometry.boundingSphere.center.clone().applyMatrix4(station);
     z.group.add(mesh);z.banks.push({mesh,centre});
    }
    if(bed){
     try{
      const [{SHINGLE},{unpackPigment}]=await Promise.all([import('../../story/chapter-one/tideglass/shingle-art.mjs'),import('../../characters/atelier-cloth.mjs')]);
      const r=await fetch('./assets/stream/'+SHINGLE+'.task');
      if(!r.ok||!r.body)throw Error('Missing limestone contacts');
      const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      if(disposed)return;
      z.imprint=unpackPigment(bytes,512);z.imprint.name='Limestone shadows';
      (bed.bankContact??={value:null}).value=z.imprint;
      bed.bankWeight??={value:new T.Vector2()};
     }catch(e){console.warn('Reef contact unavailable',e);}
    }
   }
   await pause();
   const rocks=[],kelp=[],coral=[];for(let i=0;i<62;i++){const a=i*2.39996,r=27+i%7*3.3;const rock=point(Math.sin(a)*r,Math.cos(a)*r,.7+i%4*.4,a);if(LANDSCAPE_SITES.filter(p=>p.region==='tideglass').every(p=>V(p.normal).distanceTo(V(rock.normal))*WORLD_RADIUS>10))rocks.push(rock);if(i<42)coral.push(point(Math.sin(a)*r,Math.cos(a)*r,.7+i%3*.4,a));}
   for(let i=0;i<45;i++){const a=i*2.39996;kelp.push(point(-21+Math.sin(a)*9,26+Math.cos(a)*16,.65+i%5*.13,a));}
   for(let i=0;i<18;i++)coral.push(point((i%2?1:-1)*(10+i%3),-17+i*1.9,.4+i%3*.2,i));makeBatch(z,'rock',rocks);await pause();makeBatch(z,'kelp',kelp,'kelp');makeBatch(z,'coral',coral);await pause();
   const anemoneSite=LANDSCAPE_SITES.find(p=>p.model==='anemone');makeBatch(z,'anemone',Array.from({length:8},(_,i)=>({normal:landscapePoint(anemoneSite.normal,Math.sin(i*2.4)*2.5,Math.cos(i*2.4)*2.5),scale:.8+i%3*.2})),'anemone');
   makeBatch(z,'lamp-rest',[point(-10,-12)]);
   for(const [key,count]of [['lanternfish',32],['ray',4],['jelly',9]])makeBatch(z,key,Array.from({length:count},(_,i)=>({normal:DEEP_REEF,index:i})),key);
   const glass=world.pois.find(p=>p.id==='reef-ravine-observation');makeBatch(z,'glassfin',Array.from({length:24},(_,i)=>({normal:glass.normal,index:i})),'glassfin');
  }else{
   const rocks=[],alpine=[];for(let i=0;i<66;i++){const a=i*2.39996,x=9+Math.sin(a)*(24+i%7*3),d=-43+Math.cos(a)*(29+i%5*4);const close=MOUNTAIN_TRAIL.some(p=>Math.hypot(x-p[0],d-p[1])<6);if(!close&&!(Math.abs(x)<16&&Math.abs(d)<22)){const q=point(x,d,.75+i%4*.35,a);if(V(ground.sample(q.normal).normal).dot(V(q.normal))>.83)rocks.push(q);};}
   for(let j=2;j<7;j++){const a=MOUNTAIN_TRAIL[j];for(let i=0;i<6;i++)alpine.push(point(a[0]+4+Math.sin(i*2.4)*2,a[1]+Math.cos(i*2.4)*3,.4+i%3*.14,i));}
   for(let i=0;i<25;i++)alpine.push(point(29+Math.sin(i*2.4)*5,5+Math.cos(i*2.4)*5,.6+i%3*.2,i));
   makeBatch(z,'rock',rocks);await pause();makeBatch(z,'alpine',alpine);for(const key of ['echo','shelter','summit']){const p=LANDSCAPE_SITES.find(p=>p.model===key);makeBatch(z,key,[{normal:p.normal}]);}
   if(z.asset.getObjectByName('fell-scree'))makeBatch(z,'scree',scree(z.batches,ground));
   if(bed&&z.surfaces.textures.has('schist')){
    const stone=z.schist=z.surfaces.textures.get('schist');
    (bed.schist??={value:null}).value=stone;
    (bed.glen??={value:null}).value=null;
    bed.fellWeight??={value:0};
    // Stream the print independently. A slow or interrupted fetch must
    // never stall the geometry or attach to a later visit.
    void (async()=>{try{
     const [{GLEN},{unpackPigment}]=await Promise.all([import('./glen-art.mjs'),import('../../characters/atelier-cloth.mjs')]);
     const r=await fetch('./assets/stream/'+GLEN+'.task');
     if(!r.ok||!r.body)throw Error('Missing trail print');
     const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     if(disposed||z.schist!==stone)return;
     z.trail=unpackPigment(bytes,1024);z.trail.name='Ember Heights trail';
     bed.glen.value=z.trail;
    }catch{ /* Bare slate remains usable without the contact print. */ }})();
   }
   makeBatch(z,'petrel',Array.from({length:6},(_,i)=>({normal:LANDSCAPE_SITES.find(p=>p.model==='petrel').normal,index:i})),'petrel');
  }
  await prepare(z.group);
 }catch(e){z.error=e.message;clear(z);console.error('Living landscape artwork',e);}finally{z.loading=false;}}
 function update(sim,p,time,mapBlend=0,reduced=false,allowLoad=true,quality=null,lamp=null,day=1){if(!p)return;const pos=observer.fromArray(p.position);
  for(const z of zones){const distance=landscapeLocal(p.normal,z.anchor).distance;if(distance<z.range&&mapBlend<.3&&allowLoad){z.lastNear=time;void load(z);}z.group.visible=!!z.asset&&!z.loading&&distance<z.range+25&&mapBlend<.3;
   if(z.schist&&bed.fellWeight)bed.fellWeight.value=z.group.visible?(z.trail?1:-1):0;
   if(!z.group.visible){if(z.asset&&!z.loading&&distance>z.range+65&&time-z.lastNear>15)clear(z);continue;}
   if(z.breeze)z.breeze.value.set(reduced?-1:time,day);
   if(z.tide)z.tide.value.set(reduced?0:time,day);
   if(z.kelp){
    const {surge,company,guests}=z.kelp;
    surge.value.set(pos.x,pos.y,pos.z,reduced?-1:time);
    guests.value=0;
    if(!reduced)for(const id in sim.players){
     const other=sim.players[id];
     if(other===p||other.id===p.id||other.mode!=='dive'||!other.position)continue;
     company.value[guests.value++].fromArray(other.position);
     if(guests.value===company.value.length)break;
    }
   }
   if(z.banks)for(let i=0;i<z.banks.length;i++){
    const {mesh,centre}=z.banks[i];
    const range=quality==='performance'?22:quality==='balanced'?27:35;
    const d=centre.distanceTo(pos);
    mesh.visible=d<range;
    if(z.imprint)bed.bankWeight.value.setComponent(i,T.MathUtils.clamp((range-d)/3,0,1));
   }
   compact(z,quality);
   const speed=Math.hypot(...p.velocity);
   let floor;
   for(const b of z.motion){
    if(!b.shoal)continue;
    if(b.animate==='glassfin'){
     b.swimmers=b.shoal.update(time,p,reduced,lamp);continue;
    }
    const anchor=z.anchor;
    const near=landscapeLocal(p.normal,anchor),diver=b.diver??={};
    diver.x=near.x;diver.z=near.z;diver.speed=speed;diver.lanternOn=p.lanternOn;
    diver.y=b.animate==='lanternfish'?pos.dot(reef)-WORLD_RADIUS+43:pos.length()-WORLD_RADIUS-(floor??=sampleSurface(p.normal));
    b.swimmers=b.shoal.update(time,diver,reduced);
   }
   for(const b of z.motion){
    const range=visibleRange(b,quality),max2=range*range;
    if(b.flock){postFlock(b,observer,range,time,p,sim.players,reduced);continue}
    const tidal=b.parts[0]?.beat,flower=b.parts[0]?.bloom;
    // All sea creatures need a clock, including drifting jellies without
    // a shoal controller. Advance once per batch before culling individuals.
    if(tidal){
     b.stepDelta=Math.max(0,Math.min(.15,time-(b.lastMotionTime??time)));
     b.lastMotionTime=time;
    }
    let count=0,nearest=Infinity;
    for(let i=0;i<b.placements.length;i++){
    const item=b.placements[i],t=reduced?0:time;
    if(flower){
     matrix.copy(b.transforms[i]);
    }else if(b.animate==='kelp'||b.animate==='anemone'){
     matrix.copy(b.transforms[i]);const local=sway;if(b.animate==='kelp')local.makeRotationZ(Math.sin(t*.65+i)*.07);else{const origin=lastPosition.setFromMatrixPosition(matrix),open=landscapeResponse('anemone',{distance:origin.distanceTo(pos)}).openness;local.makeScale(1, .28+.72*open,1);}matrix.multiply(local);
    }else{
     let x=0,y=0,d=0,scale=1;
     if(b.swimmers){const f=b.swimmers[i];x=f.x;d=f.z;y=f.y;scale=b.animate==='ray'?1.25:b.animate==='glassfin'?f.scale:.85+i%4*.16;}
     if(b.animate==='jelly'){const spread=1.2+((i*7)%11)/11*3.4;x=Math.sin(i*2.4)*spread+Math.sin(t*.09+i)*.3;d=-31+Math.cos(i*2.4)*spread+Math.sin(t*.075+i*1.7)*.25;y=5+Math.sin(t*(.31+i*.012)+i)*1.5+i%3*1.2;scale=.8+i%3*.2;}
     if(!item.axes){
      const anchor=z.anchor;
      const basis=tangentBasis(anchor);
      item.axes={origin:V(anchor).multiplyScalar(WORLD_RADIUS),right:V(basis.right),forward:V(basis.forward)};
     }
     const axes=item.axes;
     if(b.animate==='glassfin'){
      const sh=b.shoal;
      up.copy(sh.up);
      position.copy(sh.origin).addScaledVector(sh.right,x).addScaledVector(up,y).addScaledVector(sh.forward,d);
     }else{
      up.copy(axes.origin).addScaledVector(axes.right,x).addScaledVector(axes.forward,d).normalize();
      // A cavern school moves within the vault's tangent volume. Its position
      // is independent of the floor, so skip those 32 terrain queries entirely.
      const radius=b.animate==='lanternfish'?(WORLD_RADIUS-43+y)/up.dot(reef):WORLD_RADIUS+sampleSurface(up.toArray(axis))+y;
      position.copy(up).multiplyScalar(radius);
     }
     if(b.animate==='jelly'){
      const pulse=tidal?0:Math.sin(t*1.7+i);
      right.set(up.y,-up.x,0).normalize();vertical.crossVectors(right,up).normalize();
      size.set(scale*(1+.045*pulse),scale*(1-.055*pulse),scale*(1+.045*pulse));
      matrix.makeBasis(right,up,vertical).setPosition(position).scale(size);
     }else{
      // Use motion across the sphere, including turns, climbs and descents.
      const f=b.swimmers?.[i];
      if(f)heading.copy(axes.right).multiplyScalar(f.vx).addScaledVector(axes.forward,f.vz).addScaledVector(up,f.vy);
      else heading.copy(axes.forward);
      if(!item.lastPosition){
       item.lastPosition=position.clone();item.heading=axes.forward.clone();
      }else if(time===item.frameTime)heading.copy(item.heading);
      else if(time>item.frameTime&&position.distanceToSquared(item.lastPosition)>1e-8)heading.subVectors(position,item.lastPosition);
      // The glassfin pilot retains its bearing between strokes. A held
      // pose (or reduced motion) must never snap back to the world axis.
      if(b.animate==='glassfin'){
       const glide=Math.cos(f.pitch);
       heading.copy(b.shoal.forward).multiplyScalar(glide*Math.cos(f.yaw))
        .addScaledVector(b.shoal.right,glide*Math.sin(f.yaw)).addScaledVector(up,Math.sin(f.pitch));
      }
      item.lastPosition.copy(position);item.frameTime=time;
      if(heading.lengthSq()>1e-8)item.heading.copy(heading).normalize();
      right.crossVectors(up,item.heading);
      if(right.lengthSq()<1e-8)right.copy(axes.right);else right.normalize();
      vertical.crossVectors(item.heading,right).normalize();
      matrix.makeBasis(right,vertical,item.heading).setPosition(position).scale(size.setScalar(scale));
      if(b.animate==='glassfin'&&!reduced)matrix.multiply(turn.makeRotationZ(f.bank));
     }
    }
    const distance2=lastPosition.setFromMatrixPosition(matrix).distanceToSquared(observer);
    if(distance2>max2||!keep(quality,b.key,i,distance2))continue;
    if(flower){
     nearest=Math.min(nearest,distance2);
     // Use the original 2–5 m response around the interaction point.
     // On the exposed ledge, keep the same closed radius and let
     // the crown open fully a half metre sooner in the narrow lane.
     const reach=b.parts[0].seats[i].centre.distanceTo(observer);
     const ledge=reach+Math.max(0,reach-2)*.2;
     const open=landscapeResponse('anemone',{distance:Math.min(Math.sqrt(distance2),ledge)}).openness;
     openFlower(b.parts[0],i,count,open,time,reduced);
    }
    if(tidal){
     strokePhase(b,item,i,reduced);
     nearest=Math.min(nearest,distance2);
    }
    for(const part of b.parts){
     partMatrix.copy(part.local);
     if(part.beat)part.beat.setXYZW(count,item.beat,item.gain,part.local.elements[14],item.tint);
     else if(part.name.startsWith('fin-')){
      const side=part.name.startsWith('fin--')?-1:1;
      partMatrix.premultiply(turn.makeRotationZ(side*Math.sin(t*1.87+i)*.23));
     }else if(part.name.startsWith('tail-')){
     partMatrix.multiply(turn.makeRotationY(Math.sin(t*(6.7+i%5*.39)+i*2.43)*.43));
    }
    part.mesh.setMatrixAt(count,instance.multiplyMatrices(matrix,partMatrix));}
    count++;
   }
   for(const part of b.parts){
    if(part.bloom){
     part.bloom.needsUpdate=part.offset.needsUpdate=true;
     const limit=part.mesh.geometry===part.outer?12:15;
     part.mesh.geometry=nearest>limit*limit?part.outer:part.detail;
    }
    if(part.beat)tideDetail(part,nearest);
    part.mesh.count=part.name==='ribbons'?Math.min(count,quality==='performance'?9:20):count;
    part.mesh.instanceMatrix.needsUpdate=true;
   }
   }
  }
 }
 // Only expose the encounter after its first pose. A restored diver
 // may enter directly on the reef while its assets are still in flight.
 function schoolStatus(){
  const reef=zones[0];
  if(reef.error)return 'failed';
  return reef.group.visible&&reef.glass?.count>0?'ready':'loading';
 }
 function retrySchool(){
  const reef=zones[0];
  if(!disposed&&reef.error&&!reef.loading){
   reef.error=null;
   void load(reef);
  }
 }
 return {schoolStatus,retrySchool,ascent:ledgeView(LANDSCAPE_SITES.find(p=>p.model==='echo'),ground),cameraShell,cameraObjects,update,dispose(){disposed=true;for(const z of zones){clear(z);scene.remove(z.group);}cameraShell.traverse(o=>o.geometry?.dispose());shellMaterial.dispose();},review:()=>zones,stats:()=>zones.map(z=>({name:z.name,loaded:!!z.asset,loading:z.loading,error:z.error,visible:z.group.visible,textures:z.surfaces?.textures.size||0,textureFailures:z.surfaces?.failures||[],batches:z.batches.reduce((n,b)=>n+b.parts.length,0),instances:z.batches.reduce((n,b)=>n+b.placements.length,0)}))};
}
