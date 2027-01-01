import {isReef,rig,pose} from '../../chapter-one/tideglass/nacre.mjs';
import {groundCoastalRavine} from './coastal-grounding.mjs';
import * as THREE from '../../../../vendor/three.module.min.js';
import {WORLD_RADIUS,positionAt,tangentBasis,sampleSurface} from '../../../world/world-data.mjs';
import {coastalCurrent} from './coastal-investigation.mjs';
const V=a=>new THREE.Vector3().fromArray(a),wait=()=>new Promise(r=>setTimeout(r,0));
export function createCoastalScene(scene,world,loader,atlas,prepare=async()=>{},ground=null){
 const group=new THREE.Group();group.visible=false;scene.add(group);const sites=world.pois.filter(p=>p.kind==='coastal');let asset=null,loading=false,disposed=false,failed=null,lastNear=0,prepareMs=0,maxTaskMs=0;const models=[],geometries=new Set(),materials=new Set();let silt=null,ribbon=null;
 const bases=sites.map(p=>V(p.position));
 const stations=new Map();
 const ravine=sites.find(p=>p.model==='ravine'),leeCenter=bases[sites.indexOf(ravine)];
 let lee,pendingLee,leeError;
 // The stream can finish between simulation and draw. Give streamed kits
 // the latest visible frame before attaching them, including LOD and light.
 let shorePos,shoreTime,shoreReduced,shoreDay,shorePlayer,shoreFlow,shoreLight,shorePassage;
 let road,loadingRoad,roadError,enamel,customWinch=false,customSpring=false;
 let brook,brookTask,brookError;
 let instruments,stationTask,stationError;
 function free(){
  instruments?.dispose();instruments=stationTask=stationError=null;
  brook?.dispose();brook=brookTask=brookError=null;
  lee?.dispose();lee=pendingLee=leeError=null;
  road?.dispose();road=loadingRoad=roadError=null;
  shorePos=shorePlayer=shoreFlow=shoreLight=null;
  for(const r of stations.values()){r.book?.dispose();r.lights?.dispose();r.dots?.dispose();r.flow?.dispose();r.flow?.material.dispose()}
  stations.clear();
  enamel?.map?.dispose();enamel?.dispose();enamel=null;
  group.clear();models.length=0;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();geometries.clear();materials.clear();asset=silt=ribbon=null;}
 function frame(p){const basis=tangentBasis(p.normal);return new THREE.Matrix4().makeBasis(V(basis.right),V(p.normal),V(basis.forward).negate()).setPosition(V(p.position));}
 async function load(){if(asset||loading||failed||disposed)return;loading=true;try{const g=await loader.loadAsync('./assets/coast-reef-v1.task');if(disposed){g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return;}
 g.scene.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);materials.add(o.material);o.castShadow=false;o.receiveShadow=true;});
 for(const m of materials)if(m.name==='coast-stone'||m.name==='coast-sandstone'){m.onBeforeCompile=sh=>{sh.uniforms.coastAtlas={value:atlas};sh.vertexShader='varying vec3 coastP;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoastP=position;');sh.fragmentShader='uniform sampler2D coastAtlas;varying vec3 coastP;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 grain=texture2D(coastAtlas,vec2('+(m.name==='coast-sandstone'?'.5,0.':'0.,.5')+')+(.02+abs(fract(coastP.xz*.11+coastP.y*.07+.31)*2.-1.)*.96)*.5).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,grain,.42);');};m.customProgramCacheKey=()=> 'coast-stone-v2-'+m.name;}
 enamel=new THREE.MeshStandardMaterial({color:'#217278',roughness:.68});
 if(typeof document!=='undefined'){
  const base=enamel;
  new THREE.TextureLoader().load('./assets/sounding/case.webp',map=>{
   if(base!==enamel){map.dispose();return}
   map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
   base.map=map;base.color.set(0xffffff);base.needsUpdate=true;
  });
 }
 for(const p of sites){const start=performance.now();const source=g.scene.getObjectByName('coast-'+(p.model==='channel'?'channel':p.model));if(!source)throw Error('Missing coast prop: '+p.model);const model=new THREE.Group();model.add(source.clone(true));const f=frame(p);model.matrix.copy(f);model.matrixAutoUpdate=false;model.matrixWorldNeedsUpdate=true;group.add(model);if(p.model==='ravine'){const grounded=await groundCoastalRavine(model,ground,wait);for(const geometry of grounded.geometries)geometries.add(geometry);model.userData.grounding=grounded.pieces;}if(p.id==='salt-ledger')stations.set(p.id,{shelter:model.children[0]});
 if(isReef(p.id))stations.set(p.id,rig(model,p.id,enamel));
 const mechanical={};model.traverse(o=>{if(o.isMesh)mechanical[o.name]=o;});models.push({poi:p,model,mechanical,base:V(p.position)});const cost=performance.now()-start;prepareMs+=cost;maxTaskMs=Math.max(maxTaskMs,cost);await wait();if(disposed){free();return;}}
 const well=models.find(m=>m.poi.id==='reef-well');const positions=new Float32Array(36*3);for(let i=0;i<36;i++){positions[i*3]=Math.sin(i*2.4)*2;positions[i*3+1]=.35+(i%7)*.19;positions[i*3+2]=Math.cos(i*1.8)*2;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(positions,3));const sm=new THREE.PointsMaterial({color:'#adb9a0',size:.65,transparent:true,opacity:0,depthWrite:false});silt=new THREE.Points(sg,sm);silt.matrix.copy(frame(well.poi));silt.matrixAutoUpdate=false;group.add(silt);geometries.add(sg);materials.add(sm);
 ribbon=new THREE.Group();ribbon.add(g.scene.getObjectByName('current-ribbon').clone(true));ribbon.scale.setScalar(.3);group.add(ribbon);await prepare(group);if(disposed){free();return;}asset=g.scene;
 }catch(e){failed=e;console.error('Coast and reef artwork could not load',e);}finally{loading=false;}}
 const up=new THREE.Vector3(0,1,0);let siltAmount=0,visibilityReduced=false,lastPreference=0;
 function update(sim,p,time,mapBlend=0,reduced=false,allowLoad=true,operating=null,light=null,day=1){if(!p)return;const pos=V(p.position),distance=Math.min(...bases.map(b=>b.distanceTo(pos)));if(allowLoad&&distance<65&&mapBlend<.3){lastNear=time;void load();}group.visible=!!asset&&distance<100&&mapBlend<.3;if(!group.visible){if(asset&&distance>145&&time-lastNear>12)free();return;}
 if(!lee||!road){shorePos=pos;shoreTime=time;shoreReduced=reduced;shoreDay=day;}
 if(allowLoad&&ravine&&!pendingLee&&!leeError&&pos.distanceToSquared(leeCenter)<40*40){
  const pending=pendingLee=import('./lee.mjs').then(m=>m.shelter(loader,frame(ravine),ground)).then(value=>{
   if(disposed||pendingLee!==pending){value.dispose();return}
   value.update(shorePos,shoreTime,shoreReduced,shoreDay);
   for(const item of models)if(item.poi===ravine)item.model.visible=false;
   lee=value;group.add(value.root);
  }).catch(e=>{if(pendingLee===pending)leeError=e;});
 }
 lee?.update(pos,time,reduced,day);
 const channel=sites.find(q=>q.id==='salt-channel');
 if(channel&&allowLoad&&!loadingRoad&&!roadError&&pos.distanceToSquared(V(channel.position))<42*42){
  const pending=loadingRoad=import('./lode.mjs').then(m=>m.gallery(loader,channel,ground)).then(value=>{
   if(disposed||loadingRoad!==pending){value.dispose();return}
   value.update(shorePlayer,shoreTime,shoreReduced,shoreFlow,shoreLight,shoreDay,shorePassage);
   for(const item of models)if(item.poi===channel)item.model.visible=false;
   road=value;group.add(value.root);ribbon.visible=false;
   shorePlayer=shoreFlow=shoreLight=null;
  }).catch(e=>{if(loadingRoad===pending)roadError=e});
 }
 const c=sim.coastal||{};
 if(!stationTask&&allowLoad&&typeof document!=='undefined'&&models.some(m=>m.base.distanceToSquared(pos)<42**2&&(m.poi.model==='vane'||m.poi.model==='well'))){
  const pending=stationTask=import('./coquina.mjs').then(async m=>{
   const kit=await m.loadStations(loader);
   if(disposed||pending!==stationTask){
    kit.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
    return;
   }
   instruments=m.installStations(kit,stations,atlas);
  }).catch(e=>{if(pending===stationTask)stationError=e});
 }
 if(!brookTask&&allowLoad&&typeof document!=='undefined'&&models.some(m=>m.base.distanceToSquared(pos)<48**2&&(m.poi.id==='reef-vane-b'||stations.get(m.poi.id)?.gate))){
  const pending=brookTask=import('./brook.mjs').then(async m=>{
   const kit=await m.loadBrook(loader);
   if(disposed||pending!==brookTask){
    kit.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
    return;
   }
   brook=m.mountBrook(kit,stations,atlas);
  }).catch(e=>{if(pending===brookTask)brookError=e});
 }
 for(const item of models){const {poi,model,mechanical:a,base}=item;model.visible=!(lee&&poi===ravine)&&!(road&&poi.id==='salt-channel')&&!(customSpring&&poi.id==='salt-float')&&!(customWinch&&poi.id==='salt-winch')&&base.distanceTo(pos)<46;if(!model.visible)continue;const station=stations.get(poi.id);
 if(station?.shelter){
  const distance=base.distanceTo(pos);
  if(allowLoad&&distance<29&&!station.book&&!station.pending){
   station.pending=import('./pressmark.mjs').then(m=>m.landing(loader)).then(book=>{
    if(disposed||stations.get(poi.id)!==station){book.dispose();return}
    station.book=book;model.add(book.root);
   }).catch(e=>console.warn('Landing detail unavailable',e));
  }
  if(station.book){
   station.book.update(distance,day);
   station.shelter.visible=!station.book.root.visible;
  }
  continue;
 }
 if(station?.instrument)station.instrument.range(base.distanceTo(pos),operating===poi.id);
 if(station?.current)station.current.range(base.distanceTo(pos),operating===poi.id,c.nori);
 if(station){if(operating!==poi.id)pose(station,c.vanes?c:{vanes:[0,0,0],baffle:0,bypass:false,response:false},null,-1,-1,performance.now(),reduced);continue}
 const part=name=>Object.entries(a).find(([n])=>n===name||n.startsWith(name+'.'))?.[1];const shift=(name,value,axis='z')=>{const o=part(name);if(!o)return;o.userData.rest??=o.position.clone();o.position[axis]=o.userData.rest[axis]+value;};
 if(poi.model==='winch'){shift('barrier',c.winch?1.4:0);shift('counterweight',c.winch?1.2:0);const o=part('winch-wheel');if(o)o.rotation.z=c.winch?1.4:0;}
 if(poi.model==='float'){shift('float',c.float?.65:0);const wood=part('driftwood');if(wood)wood.visible=!c.float;const flap=part('tide-flap');if(flap)flap.rotation.x=c.float?1.1:0;}

 }
 const well=models.find(m=>m.poi.id==='reef-well');if(time-lastPreference>1){lastPreference=time;try{visibilityReduced=localStorage.getItem('little-world.silt')==='reduced';}catch{}}
 const nearWell=well.base.distanceTo(pos)<9&&p.mode==='dive';siltAmount=THREE.MathUtils.lerp(siltAmount,nearWell&&Math.hypot(...p.velocity)>2?.16:0,.025);silt.visible=nearWell;silt.material.opacity=visibilityReduced||reduced?Math.min(.025,siltAmount):siltAmount;
 // The visible eddies at the sluice and crosscurrent stay local. The
 // authoritative current still drives swimming and multiplayer prediction.
 const gauge=brook&&p.diving&&c.nori&&p.lanternOn&&!operating&&brook.bearing(pos,c);
 const flow=gauge||coastalCurrent(sim,p),held=!operating&&c.nori&&p.lanternOn?light:null;
 if(!road&&loadingRoad){shorePlayer=p;shoreFlow=flow;shoreLight=held;shorePassage=c.passage;}
 road?.update(p,time,reduced,flow,held,day,c.passage);
 ribbon.visible=!road&&!operating&&!!c.nori&&!!p.lanternOn&&!!flow;if(ribbon.visible){const side=V(p.heading).cross(V(p.normal)).normalize();ribbon.position.copy(pos).addScaledVector(side,.45).addScaledVector(V(p.normal),.15);ribbon.quaternion.setFromUnitVectors(up,V(flow).normalize().negate());if(!reduced)ribbon.rotateY(Math.sin(time*2)*.14);}
 }
 return {group,stations,update,coverSpring(){customSpring=true},coverWinch(){customWinch=true},dispose(){disposed=true;free();scene.remove(group);},stats:()=>({loaded:!!asset,loading,error:stationError?.message||brookError?.message||failed?.message||roadError?.message||leeError?.message||null,resources:geometries.size+materials.size,visibleProps:models.filter(m=>m.model.visible).length,prepareMs,maxTaskMs,siltOpacity:silt?.material.opacity||0})};
}
