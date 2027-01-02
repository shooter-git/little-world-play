import {fieldStand} from './folding-scope.mjs';
import {campTime} from '../backpack/campsite.mjs';
import {underDeck} from './chapter-one/shell/pier-layout.mjs';
import {lampAssembly,lampDetail,placeLamp,clipLamp} from './chapter-one/shell/tide-lantern.mjs';
import {celestialPosition,CHART_STARS} from '../world/celestial-model.mjs';
import {setShadowQuality} from '../rendering/graphics-quality.mjs';
import {createMarineMotion,stepMarineMotion} from '../wildlife/marine-behavior.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {WORLD_RADIUS,positionAt,offsetNormal,sampleSurface,tangentBasis} from '../world/world-data.mjs';
import {lanternProfile} from './secrets.mjs';
import {sampleSunlight} from '../world/environment.mjs';
const V=a=>new THREE.Vector3().fromArray(a);
function pose(normal,position,yaw=0,size=1){const up=V(normal),forward=V(tangentBasis(normal).forward).applyAxisAngle(up,yaw),right=new THREE.Vector3().crossVectors(up,forward).normalize();return new THREE.Matrix4().makeBasis(right,up,forward).scale(new THREE.Vector3().setScalar(size)).setPosition(V(position));}
export function createSecretsScene(scene,kit,world,atlas,glowMap=null,paint=null,aster=new THREE.Group(),ground=null,renderer=null){
 const workshop=lampAssembly(kit,paint),lanterns=new WeakMap();
 atlas.colorSpace=THREE.SRGBColorSpace;const sway=new THREE.Matrix4(),clones=[],lights=new Map(),camps=new Map(),plants=[],fauna=[];
 const prototype=kit.getObjectByName('echo-stone');if(!prototype)throw Error('Missing secrets asset kit');
 const materials=new Set();kit.traverse(o=>{if(!o.isMesh||!o.material.name.startsWith('secrets-'))return;const m=o.material;if(materials.has(m))return;materials.add(m);if(m.name.includes('glow')||m.name.includes('amber')){m.emissive.set('#59dcca');m.emissiveIntensity=.45;}if(m.name.includes('limestone')||m.name.includes('reef')){const tile=m.name.includes('reef')?[.5,.5]:[0,.5];m.onBeforeCompile=shader=>{shader.uniforms.secretAtlas={value:atlas};shader.vertexShader='varying vec3 secretP;varying vec3 secretN;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsecretP=position;secretN=normal;');shader.fragmentShader='uniform sampler2D secretAtlas;varying vec3 secretP;varying vec3 secretN;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec3 w=pow(abs(normalize(secretN)),vec3(4.));w/=max(w.x+w.y+w.z,.001);vec2 tile=vec2(${tile[0]},${tile[1]});vec3 tex=texture2D(secretAtlas,tile+(.02+abs(fract(secretP.yz*.13+.23)*2.-1.)*.96)*.5).rgb*w.x+texture2D(secretAtlas,tile+(.02+abs(fract(secretP.xz*.13+.23)*2.-1.)*.96)*.5).rgb*w.y+texture2D(secretAtlas,tile+(.02+abs(fract(secretP.xy*.13+.23)*2.-1.)*.96)*.5).rgb*w.z;diffuseColor.rgb=mix(diffuseColor.rgb,tex,.85);`);};m.customProgramCacheKey=()=>`secret-${tile.join('-')}`;}});
 function model(name,normal,position,size=1,yaw=0){const source=kit.getObjectByName(name);if(!source)throw Error('Missing '+name);const obj=source.clone(true);obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});obj.matrix.copy(pose(normal,position,yaw,size));obj.matrixAutoUpdate=false;scene.add(obj);const entry={obj,position:V(position)};if(name==='tide-lantern'){entry.lamp=workshop?.attach(obj);lanterns.set(obj,entry);}clones.push(entry);return obj;}
 const onPier=underDeck(world);
 for(const poi of world.pois.filter(p=>p.kind==='secret'&&['tideglass','shell'].includes(p.region)))for(let i=0;i<24;i++){const n=offsetNormal(poi.normal,Math.sin(i*2.399)*(5+i%6),Math.cos(i*2.399)*(5+i%6));if(poi.region!=='tideglass'&&(sampleSurface(n)<.3||onPier(n)))continue;const name=poi.region==='tideglass'||i%4===0?'luminous-mushroom':'grotto-fern';const point=positionAt(n);
  plants.push({name,normal:n,yaw:i,size:.7+(i%3)*.25,position:V(point),base:pose(n,point,i,.7+(i%3)*.25),matrix:new THREE.Matrix4()});
 }
 // Keep the individual sway and the original authored submesh transforms.
 const beds=[],scratch=new THREE.Matrix4(),bedView=new THREE.Frustum(),crown=new THREE.Sphere();
 for(const name of new Set(plants.map(p=>p.name))){
  const group=plants.filter(p=>p.name===name),source=kit.getObjectByName(name);
  source.updateWorldMatrix(true,true);
  const inverse=source.matrixWorld.clone().invert();
  source.traverse(o=>{
   if(!o.isMesh)return;
   const mesh=new THREE.InstancedMesh(o.geometry,o.material,group.length);
   mesh.name=name;mesh.visible=false;mesh.receiveShadow=true;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   scene.add(mesh);
   beds.push({mesh,group,local:new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld)});
  });
 }
 // Swap one instanced bed per species after the compressed models are ready.
 function plantBeds(catalog,ground,seat){
  const installed=new Set();
  for(const plant of plants){
   plant.base.copy(seat(ground,plant.normal,plant.yaw,plant.size,catalog[plant.name][0].name));
  }
  for(let i=beds.length-1;i>=0;i--){
   const {mesh,local}=beds[i],name=mesh.name;
   if(installed.has(name)){
    scene.remove(mesh);mesh.dispose();beds.splice(i,1);
   }else{
    installed.add(name);
    local.identity();
    const sample=catalog[name][1];
    mesh.geometry=sample.geometry;mesh.material=sample.material;
    mesh.boundingSphere=null;mesh.boundingBox=null;
   }
  }
 }
 const reef=world.pois.find(p=>p.id==='tideglass-secret');
 const carved=kit.getObjectByName('moonwake-arch');
 const chamber=model('waterfall-grotto',reef.normal,positionAt(reef.normal),carved?1:.6);
 const sightOrigin=new THREE.Vector3(),clock={value:0},levels=[],flex=new Set();
 function details(root,range){
  root.traverse(o=>{
   if(!o.isMesh||!o.userData.shelf)return;
   const near=o.geometry,far=kit.getObjectByName(o.userData.shelf+'-shoalview').geometry;
   levels.push({root,o,near,far,range});
   if(root===chamber||flex.has(o.material))return;
   const bell=o.material.name==='bell';
   flex.add(o.material);
   // All six bells share the same program. Use world position for phase
   // so their pulses stay independent without material clones or new buffers.
   o.material.customProgramCacheKey=()=>bell?'moon-bell':'moon-disc';
   o.material.onBeforeCompile=shader=>{
    shader.uniforms.lagoonTime=clock;
    shader.vertexShader='uniform float lagoonTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',bell?`
     vec3 transformed=position;
     float phase=lagoonTime*2.12+dot(modelMatrix[3].xyz,vec3(.53,.25,.32));
     float strand=max(.0,.14-position.y);
     float pulse=sin(phase-.96*position.y);
     transformed.xz*=1.+.092*pulse;
     transformed.y-=.064*pulse*(position.y-.04);
     transformed.xz+=strand*vec2(.115*sin(phase-strand*3.),.09*cos(phase-strand*2.4));`:`
     vec3 transformed=position;
     float span=max(abs(position.x)-.24,0.);
     float phase=lagoonTime*1.79-1.5*span+position.z*.83;
     transformed.y+=.34*span*span*sin(phase);
     float tail=max(-position.z-.61,.0);
     transformed.x+=.144*tail*tail*sin(phase-1.35*tail);`);
   };
  });
 }
 details(chamber,23);
 for(let i=0;i<7;i++){
  const obj=model(i===0?'reef-ray':'moon-jelly',reef.normal,reef.position,i===0?1:.65);
  details(obj,i===0?9:6);fauna.push({obj,index:i});
 }
 aster.position.fromArray(celestialPosition('aster',0));scene.add(aster);const stars=[];for(const s of CHART_STARS){const star=new THREE.Mesh(new THREE.SphereGeometry(s.radius,8,6),new THREE.MeshBasicMaterial({color:s.color,fog:false,transparent:true,opacity:1,toneMapped:false}));star.position.fromArray(celestialPosition(s.id,0));scene.add(star);stars.push(star);}
 // One shared line batch. Stars retain the same true positions as the lens.
 const wire=new THREE.BufferGeometry(),pins=new THREE.LineSegments(wire,new THREE.LineBasicMaterial({color:0xc1e6ff,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
 wire.setAttribute('position',new THREE.Float32BufferAttribute(CHART_STARS.flatMap(s=>s.position),3));
 const recorded=new Set(),edges=new THREE.Uint16BufferAttribute(new Uint16Array(24),1);
 wire.setIndex(edges);
 pins.visible=false;scene.add(pins);
 function constellations(ids,night){
  if(ids.length!==recorded.size||ids.some(k=>!recorded.has(k))){
   recorded.clear();let n=0;
   for(const k of ids){
    recorded.add(k);
    const i=CHART_STARS.findIndex(s=>s.id===k+':0');
    if(i>=0)for(let k=i;k<i+4;k++){edges.setX(n++,k);edges.setX(n++,k+1)}
   }
   edges.needsUpdate=true;wire.setDrawRange(0,n);
  }
  pins.visible=!!ids.length&&night>0;pins.material.opacity=.47*night;
 }
 function update(sim,localId,camera,mapBlend,time,actors=null,graphics={},quiet=false,hideLocal=false,canvasReady=false,dt){const p=sim.players[localId];if(!p)return;const pos=V(p.position),day=sampleSunlight(p.campSun?campTime(sim,localId):time,p.normal).daylight;for(const item of clones){item.obj.visible=mapBlend<.4&&item.position.distanceTo(pos)<(item.range||100);if(item.lamp&&!item.carried)lampDetail(item.lamp,camera.position.distanceTo(item.position),true);}
 // The camera can face out to sea while the entire bank is behind it.
 const cull=!!camera?.projectionMatrix&&!hideLocal;
 if(cull)camera.updateMatrixWorld();
 if(cull)bedView.setFromProjectionMatrix(scratch.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(let i=0;i<plants.length;i++){
  const plant=plants[i];
  const range=graphics.id==='performance'&&plant.name==='grotto-fern'?(plant.visible?14:12):34;
  plant.visible=mapBlend<.4&&plant.position.distanceToSquared(pos)<range*range&&
    (!cull||bedView.intersectsSphere(crown.set(plant.position,plant.size*1.9)));
  if(plant.visible)plant.matrix.copy(plant.base).multiply(sway.makeRotationZ(quiet?0:Math.sin(time*.8+i)*.025));
 }
 for(const {mesh,group,local} of beds){
  let n=0;
  for(const plant of group)if(plant.visible)mesh.setMatrixAt(n++,scratch.multiplyMatrices(plant.matrix,local));
  mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=true;
 }
 workshop?.update(time,quiet);
 const submerged=camera.position.length()<WORLD_RADIUS-.1&&mapBlend<.2;aster.position.fromArray(celestialPosition('aster',time));aster.visible=!submerged;const light=mapBlend>.5?1:Math.max(0,Math.min(1,(.25-day)*6));
 for(const star of stars){star.visible=!submerged&&light>0;star.material.opacity=light}
 constellations(sim.secrets?.constellations||[],submerged?0:light);
 for(const [id,player]of Object.entries(sim.players)){
  let item=lights.get(id);
  if(!item){
   const obj=model('tide-lantern',player.normal,player.position,.65),light=new THREE.PointLight('#ffe0a1',0,20,2);
   light.name=`Tide lantern light ${id}`;light.castShadow=id===localId;light.shadow.mapSize.set(512,512);light.shadow.bias=-.0001;light.shadow.normalBias=.02;light.shadow.radius=2;
   const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:'#ffd68c',transparent:true,opacity:0,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false}));halo.name='Tide lantern glow';halo.scale.setScalar(.7);const bounce=new THREE.PointLight('#ffe0a1',0,3.5,2);bounce.name='Lantern ground bounce';scene.add(light,halo,bounce);
   const scope=model('folding-telescope',player.normal,player.position);item={obj,light,scope,stand:fieldStand(scope,kit.getObjectByName('oriel-far')?.geometry),halo,bounce,parts:lanterns.get(obj).lamp};
   // A diffused lantern does not project its centimetre-wide cage across the world.
   obj.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}if(o.name==='lantern-light'){if(!item.parts){o.material=o.material.clone();o.material.emissive.set('#ffd080');item.bulb=o.material;}item.emitter=o;}});
   lanterns.get(obj).carried=true;
   lights.set(id,item);
  }
  const normal=V(player.normal),basis=tangentBasis(player.normal,player.heading),hand=V(player.position).addScaledVector(V(basis.right),.48).addScaledVector(normal,-.1).addScaledVector(V(player.heading),.36);
  const actor=actors?.get(id),rolling=(actor?.rollRemaining||0)>0,lanternEnabled=!!player.lanternOn&&mapBlend<.2;
  const socket=actor?.rig?.sides[1]?.hand;
  // Keep the cage in the pack while the folding crossbar sweeps over
  // the harness. The lamp still illuminates the player during the swap.
  const folding=player.mode==='glide'
   ? player.flight?.gear===0&&actor?.deployment<.955
   : actor?.deployment>0&&actor.glider?.visible;
  const stowed=folding||actor?.brakeSeated||actor?.retrievingLamp;
  const held=!stowed&&item.parts&&socket&&actor.rig.sides[1].knuckle&&player.mode!=='glide'&&player.mode!=='sail';
  const clipped=player.mode==='glide'&&actor?.rig?.chest;
  const docked=player.mode==='sail'&&actor?.sunskate;
  if(clipped)clipLamp(item.obj,clipped,hand);
  else if(docked){
   docked.updateWorldMatrix(true,false);
   item.obj.matrix.makeScale(.65,.65,.65).setPosition(-.20,.79-.706*.65,.963).premultiply(docked.matrixWorld);
   hand.setFromMatrixPosition(item.obj.matrix);
  }else if(held)placeLamp(item.obj,socket,normal,hand);
  else if(socket&&player.mode!=='glide'){socket.updateWorldMatrix(true,false);socket.getWorldPosition(hand);hand.addScaledVector(normal,-.48);}
  // The hanging housing must not enter sloping seabed during a swim stroke.
  if(!held&&(player.diving||player.mode==='dive')){const hn=hand.clone().normalize(),floor=WORLD_RADIUS+sampleSurface(hn.toArray())+.16;if(hand.length()<floor)hand.copy(hn).multiplyScalar(floor);}
  if(!held&&!docked&&!clipped)item.obj.matrix.copy(pose(player.normal,hand.toArray(),0,.65));
  lampDetail(item.parts,camera.position.distanceTo(hand),id===localId);
  item.obj.visible=lanternEnabled&&!rolling&&!stowed&&!(hideLocal&&id===localId);
  item.obj.updateMatrixWorld(true);
  if(item.emitter)item.emitter.getWorldPosition(item.light.position);else item.light.position.copy(hand).addScaledVector(normal,.19);
  // The magical pack protects the lantern during a roll; its warm light remains.
  if(rolling||stowed)item.light.position.copy(V(player.position)).addScaledVector(normal,-.35);
  const profile=lanternProfile(sampleSunlight(time,player.normal).daylight,WORLD_RADIUS-item.light.position.length());
  item.light.visible=true;item.light.color.set(profile.color);item.light.intensity=lanternEnabled?profile.intensity*(docked ? .38 : hideLocal&&id===localId&&player.mode==='walk' ? .14 : 1):0;item.light.distance=profile.distance;item.light.decay=profile.decay;
  // A small shadowless fill approximates warm light reflected off nearby ground.
  item.bounce.visible=true;item.bounce.color.copy(item.light.color);item.bounce.intensity=lanternEnabled?profile.intensity*.018:0;item.bounce.position.copy(V(player.position)).addScaledVector(V(player.heading),-.7).addScaledVector(normal,-.15);
  const local=id===localId;
  item.light.castShadow=local;
  if(local){
   const enabled=graphics.shadows!==false&&lanternEnabled&&(!graphics.id||graphics.id==='ultra');
   const shadow=item.light.shadow;
   const size=graphics.id==='balanced'||graphics.id==='performance'?256:512;
   shadow.mapSize.set(size,size);
   // PCF uses a comparison sampler even at zero intensity. Allocate a valid
   // depth cube once instead of rendering the whole village in six directions.
   // Keep an existing full cube when stowing the lamp to avoid reallocation.
   if(shadow.map&&shadow.map.width!==size&&(enabled||shadow.map.width!==1)){
    shadow.map.dispose();shadow.map=null;
   }
   if(!enabled&&!shadow.map&&renderer?.shadowMap.type===THREE.PCFShadowMap){
    const target=new THREE.WebGLCubeRenderTarget(1);
    const depth=new THREE.CubeDepthTexture(1,THREE.UnsignedIntType);
    depth.compareFunction=renderer.capabilities.reversedDepthBuffer?THREE.GreaterEqualCompare:THREE.LessEqualCompare;
    depth.minFilter=depth.magFilter=THREE.LinearFilter;
    target.depthTexture=depth;
    renderer.initRenderTarget(target);
    shadow.map=target;
   }
   setShadowQuality(item.light,enabled);
   if(enabled)shadow.intensity=.62;
  }
  const shadowCamera=item.light.shadow.camera;if(shadowCamera.near!==profile.shadowNear||shadowCamera.far!==profile.shadowFar){shadowCamera.near=profile.shadowNear;shadowCamera.far=profile.shadowFar;shadowCamera.updateProjectionMatrix();}
  if(item.bulb)item.bulb.emissiveIntensity=profile.glow;
  item.halo.visible=item.obj.visible&&!!glowMap;item.halo.position.copy(item.light.position);item.halo.material.opacity=profile.halo;item.halo.material.color.copy(item.light.color);
  item.stand(player,basis.forward,camera.position,ground,mapBlend,hideLocal&&id===localId,quiet,dt);
 let camp=camps.get(id);if(player.camp&&!canvasReady){if(!camp){camp={obj:model('traveller-camp',player.camp,positionAt(player.camp))};camps.set(id,camp)}camp.obj.matrix.copy(pose(player.camp,positionAt(player.camp)));camp.obj.visible=mapBlend<.2&&V(positionAt(player.camp)).distanceTo(pos)<100}else if(camp)camp.obj.visible=false;}
 for(const [id,item]of lights)if(!sim.players[id]){scene.remove(item.obj,item.scope,item.light,item.halo,item.bounce);item.light.shadow.dispose();item.bulb?.dispose();item.halo.material.dispose();lights.delete(id);for(let i=clones.length-1;i>=0;i--)if([item.obj,item.scope].includes(clones[i].obj))clones.splice(i,1);}for(const [id,camp]of camps)if(!sim.players[id]){scene.remove(camp.obj);camps.delete(id);for(let i=clones.length-1;i>=0;i--)if(camp.obj===clones[i].obj)clones.splice(i,1);}
 for(const f of fauna){const a=time*.10+f.index,n=offsetNormal(reef.normal,Math.sin(a)*(3+f.index),Math.cos(a)*(3+f.index)),floor=sampleSurface(n);const h=Math.max(floor+1.1,Math.min(-1.2,floor+2.4+Math.sin(time*.4+f.index)*.3));f.obj.visible=mapBlend<.2&&floor< -2.3&&V(positionAt(n)).distanceTo(pos)<70;const next=V(offsetNormal(reef.normal,Math.sin(a+.01)*(3+f.index),Math.cos(a+.01)*(3+f.index))),up=V(n),forward=next.sub(up).projectOnPlane(up).normalize(),right=new THREE.Vector3().crossVectors(up,forward).normalize();if(f.index===0){const home={normal:n,position:up.clone().multiplyScalar(WORLD_RADIUS+h).toArray(),heading:forward.toArray()};f.motion||=createMarineMotion(home);const state=stepMarineMotion(f.motion,home,time,Object.values(sim.players),'ray'),nose=V(state.heading),side=new THREE.Vector3().crossVectors(V(state.normal),nose).normalize(),back=new THREE.Vector3().crossVectors(nose,side).normalize();f.obj.matrix.makeBasis(side,back,nose).setPosition(V(state.position));}else f.obj.matrix.makeBasis(right,up,forward).scale(new THREE.Vector3().setScalar(.65)).setPosition(up.multiplyScalar(WORLD_RADIUS+h));}
 rockAndFaunaDetail(camera.position,quiet?0:time);
 return {heldLamp:lights.get(localId)?.obj,underwater:camera.position.length()<WORLD_RADIUS-.1,lanterns:[...lights.values()].map(item=>item.light)};
 }
 function rockAndFaunaDetail(eye,time){
  clock.value=time;
  for(const part of levels){
   if(!part.root.visible)continue;
   const distance=sightOrigin.setFromMatrixPosition(part.root.matrix).distanceToSquared(eye);
   const limit=part.range+(part.o.geometry===part.near?1:0);
   part.o.geometry=distance>limit*limit?part.far:part.near;
  }
 }
 function dispose(){
  for(const item of lights.values()){
   scene.remove(item.obj,item.scope,item.light,item.halo,item.bounce);
   item.light.shadow.dispose();
   item.bulb?.dispose();
   item.halo.material.dispose();
  }
  lights.clear();
  pins.removeFromParent();
  pins.geometry.dispose();
  pins.material.dispose();
  workshop?.dispose();
 }
 return {update,plantBeds,rockAndFaunaDetail,dispose,celestial:{aster,stars},architecture:[chamber],stats:()=>({flora:plants.length,fauna:fauna.length,lights:lights.size})};
}
