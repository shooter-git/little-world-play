import {isReef,rig,pose} from '../../chapter-one/tideglass/nacre.mjs';
import {groundCoastalRavine} from './coastal-grounding.mjs';
import * as THREE from '../../../../vendor/three.module.min.js';
import {WORLD_RADIUS,positionAt,tangentBasis,sampleSurface} from '../../../world/world-data.mjs';
import {coastalCurrent} from './coastal-investigation.mjs';
const V=a=>new THREE.Vector3().fromArray(a),wait=()=>new Promise(r=>setTimeout(r,0));
export function createCoastalScene(scene,world,loader,atlas,prepare=async()=>{},ground=null){
 const group=new THREE.Group();group.visible=false;scene.add(group);const sites=world.pois.filter(p=>p.kind==='coastal');let asset=null,loading=false,disposed=false,failed=null,lastNear=0,prepareMs=0,maxTaskMs=0;const models=[],geometries=new Set(),materials=new Set();let silt=null,fish=null,ribbon=null;
 const bases=sites.map(p=>V(p.position));
 const stations=new Map();
 let road,loadingRoad,roadError,enamel,customWinch=false,customSpring=false;
 function free(){
  road?.dispose();road=loadingRoad=roadError=null;
  for(const r of stations.values()){r.lights?.dispose();r.dots?.dispose();r.flow?.dispose();r.flow?.material.dispose()}
  stations.clear();
  enamel?.map?.dispose();enamel?.dispose();enamel=null;
  group.clear();models.length=0;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();geometries.clear();materials.clear();asset=silt=fish=ribbon=null;}
 function frame(p){const basis=tangentBasis(p.normal);return new THREE.Matrix4().makeBasis(V(basis.right),V(p.normal),V(basis.forward).negate()).setPosition(V(p.position));}
 async function load(){if(asset||loading||failed||disposed)return;loading=true;try{const g=await loader.loadAsync('./assets/coast-reef-v1.task');if(disposed){g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return;}
 g.scene.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);materials.add(o.material);o.castShadow=false;o.receiveShadow=true;});
 for(const m of materials)if(m.name==='coast-stone'||m.name==='coast-sandstone'){m.onBeforeCompile=sh=>{sh.uniforms.coastAtlas={value:atlas};sh.vertexShader='varying vec3 coastP;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoastP=position;');sh.fragmentShader='uniform sampler2D coastAtlas;varying vec3 coastP;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 grain=texture2D(coastAtlas,vec2(0.,.5)+(.02+fract(coastP.xz*.22+coastP.y*.12)*.96)*.5).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,grain,.42);');};m.customProgramCacheKey=()=> 'coast-stone-v1';}
 enamel=new THREE.MeshStandardMaterial({color:'#217278',roughness:.68});
 if(typeof document!=='undefined'){
  const base=enamel;
  new THREE.TextureLoader().load('./assets/sounding/case.webp',map=>{
   if(base!==enamel){map.dispose();return}
   map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
   base.map=map;base.color.set(0xffffff);base.needsUpdate=true;
  });
 }
 for(const p of sites){const start=performance.now();const source=g.scene.getObjectByName('coast-'+(p.model==='channel'?'channel':p.model));if(!source)throw Error('Missing coast prop: '+p.model);const model=new THREE.Group();model.add(source.clone(true));const f=frame(p);model.matrix.copy(f);model.matrixAutoUpdate=false;model.matrixWorldNeedsUpdate=true;group.add(model);if(p.model==='ravine'){const grounded=await groundCoastalRavine(model,ground,wait);for(const geometry of grounded.geometries)geometries.add(geometry);model.userData.grounding=grounded.pieces;}if(isReef(p.id))stations.set(p.id,rig(model,p.id,enamel));
 const mechanical={};model.traverse(o=>{if(o.isMesh)mechanical[o.name]=o;});models.push({poi:p,model,mechanical,base:V(p.position)});const cost=performance.now()-start;prepareMs+=cost;maxTaskMs=Math.max(maxTaskMs,cost);await wait();if(disposed){free();return;}}
 const well=models.find(m=>m.poi.id==='reef-well');const positions=new Float32Array(36*3);for(let i=0;i<36;i++){positions[i*3]=Math.sin(i*2.4)*2;positions[i*3+1]=.35+(i%7)*.19;positions[i*3+2]=Math.cos(i*1.8)*2;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(positions,3));const sm=new THREE.PointsMaterial({color:'#adb9a0',size:.65,transparent:true,opacity:0,depthWrite:false});silt=new THREE.Points(sg,sm);silt.matrix.copy(frame(well.poi));silt.matrixAutoUpdate=false;group.add(silt);geometries.add(sg);materials.add(sm);
 const fg=new THREE.IcosahedronGeometry(.15,0),fm=new THREE.MeshStandardMaterial({color:'#c4d6ba',roughness:.45});fish=new THREE.InstancedMesh(fg,fm,8);fish.userData.base=frame(sites.find(p=>p.id==='reef-ravine-observation'));fish.frustumCulled=false;group.add(fish);geometries.add(fg);materials.add(fm);
 ribbon=new THREE.Group();ribbon.add(g.scene.getObjectByName('current-ribbon').clone(true));ribbon.scale.setScalar(.3);group.add(ribbon);await prepare(group);if(disposed){free();return;}asset=g.scene;
 }catch(e){failed=e;console.error('Coast and reef artwork could not load',e);}finally{loading=false;}}
 const m4=new THREE.Matrix4(),temp=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);let siltAmount=0,visibilityReduced=false,lastPreference=0;
 function update(sim,p,time,mapBlend=0,reduced=false,allowLoad=true,operating=null,light=null,day=1){if(!p)return;const pos=V(p.position),distance=Math.min(...bases.map(b=>b.distanceTo(pos)));if(allowLoad&&distance<65&&mapBlend<.3){lastNear=time;void load();}group.visible=!!asset&&distance<100&&mapBlend<.3;if(!group.visible){if(asset&&distance>145&&time-lastNear>12)free();return;}
 const channel=sites.find(q=>q.id==='salt-channel');
 if(channel&&allowLoad&&!loadingRoad&&!roadError&&pos.distanceToSquared(V(channel.position))<42*42){
  const pending=loadingRoad=import('./lode.mjs').then(m=>m.gallery(loader,channel,ground)).then(value=>{
   if(disposed||loadingRoad!==pending){value.dispose();return}
   road=value;group.add(road.root);
  }).catch(e=>{if(loadingRoad===pending)roadError=e});
 }
 const c=sim.coastal||{};for(const item of models){const {poi,model,mechanical:a,base}=item;model.visible=!(road&&poi.id==='salt-channel')&&!(customSpring&&poi.id==='salt-float')&&!(customWinch&&poi.id==='salt-winch')&&base.distanceTo(pos)<46;if(!model.visible)continue;const station=stations.get(poi.id);
 if(station){if(operating!==poi.id)pose(station,c.vanes?c:{vanes:[0,0,0],baffle:0,bypass:false,response:false},null,-1,-1,performance.now(),reduced);continue}
 const part=name=>Object.entries(a).find(([n])=>n===name||n.startsWith(name+'.'))?.[1];const shift=(name,value,axis='z')=>{const o=part(name);if(!o)return;o.userData.rest??=o.position.clone();o.position[axis]=o.userData.rest[axis]+value;};
 if(poi.model==='winch'){shift('barrier',c.winch?1.4:0);shift('counterweight',c.winch?1.2:0);const o=part('winch-wheel');if(o)o.rotation.z=c.winch?1.4:0;}
 if(poi.model==='float'){shift('float',c.float?.65:0);const wood=part('driftwood');if(wood)wood.visible=!c.float;const flap=part('tide-flap');if(flap)flap.rotation.x=c.float?1.1:0;}

 }
 const well=models.find(m=>m.poi.id==='reef-well');if(time-lastPreference>1){lastPreference=time;try{visibilityReduced=localStorage.getItem('little-world.silt')==='reduced';}catch{}}
 const nearWell=well.base.distanceTo(pos)<9&&p.mode==='dive';siltAmount=THREE.MathUtils.lerp(siltAmount,nearWell&&Math.hypot(...p.velocity)>2?.16:0,.025);silt.visible=nearWell;silt.material.opacity=visibilityReduced||reduced?Math.min(.025,siltAmount):siltAmount;
 const fishBase=sites.find(q=>q.id==='reef-ravine-observation');fish.visible=false /* Authored glassfins now live in the streamed deep-reef kit. */;for(let i=0;fish.visible&&i<8;i++){temp.position.set(Math.sin(time*.28+i)*1.7,.6+i%3*.25,Math.cos(time*.2+i)*2);temp.rotation.y=-time*.2-i;temp.scale.set(1.8,.7,.6);temp.updateMatrix();m4.multiplyMatrices(fish.userData.base,temp.matrix);fish.setMatrixAt(i,m4);}if(fish.visible)fish.instanceMatrix.needsUpdate=true;
 const flow=coastalCurrent(sim,p);road?.update(p,time,reduced,flow,!operating&&c.nori&&p.lanternOn?light:null,day,c.passage);
 ribbon.visible=!road&&!operating&&!!c.nori&&!!p.lanternOn&&!!flow;if(ribbon.visible){const side=V(p.heading).cross(V(p.normal)).normalize();ribbon.position.copy(pos).addScaledVector(side,.45).addScaledVector(V(p.normal),.15);ribbon.quaternion.setFromUnitVectors(up,V(flow).normalize().negate());if(!reduced)ribbon.rotateY(Math.sin(time*2)*.14);}
 }
 return {group,stations,update,coverSpring(){customSpring=true},coverWinch(){customWinch=true},dispose(){disposed=true;free();scene.remove(group);},stats:()=>({loaded:!!asset,loading,error:failed?.message||roadError?.message||null,resources:geometries.size+materials.size,visibleProps:models.filter(m=>m.model.visible).length,prepareMs,maxTaskMs,siltOpacity:silt?.material.opacity||0})};
}
