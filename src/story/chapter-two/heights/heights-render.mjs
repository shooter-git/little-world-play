import {GLAZE} from '../../chapter-one/clover/sheaf-art.mjs';
import {chimeMode,mountChime,setChime} from './chime.mjs';
import * as THREE from '../../../../vendor/three.module.min.js';
import {tangentBasis,offsetNormal,positionAt} from '../../../world/world-data.mjs';
const V=a=>new THREE.Vector3().fromArray(a),wait=()=>new Promise(r=>setTimeout(r,0));
export function createHeightsScene(scene,world,loader,atlas,prepare=async()=>{}){
 const chimes=new Map();let survey;let enamel,cedar,rim,oak;
 const group=new THREE.Group();scene.add(group);group.visible=false;const sites=world.pois.filter(p=>p.kind==='heights'),models=[],geometries=new Set(),materials=new Set();let asset=null,loading=false,disposed=false,error=null,lastNear=0,maxTaskMs=0,prepareMs=0;
 const frame=p=>{const b=tangentBasis(p.normal);return new THREE.Matrix4().makeBasis(V(b.right),V(p.normal),V(b.forward).negate()).setPosition(V(p.position));};
 const cameraShell=new THREE.Group(),shellGeometries=[],shellMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),entry=sites.find(p=>p.id==='mountain-entry');cameraShell.matrix.copy(frame(entry));cameraShell.matrixAutoUpdate=false;
 for(const [x,z,w,d,y,h]of [[-7,10,2.8,24,3.5,7],[7,10,2.8,24,3.5,7],[0,11,13,22,6.1,1.8]]){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);shellGeometries.push(g);cameraShell.add(new THREE.Mesh(g,shellMaterial));}
 function free(){survey=null;oak?.map?.dispose();oak?.dispose();oak=null;rim?.map?.dispose();rim?.dispose();rim=null;chimes.clear();enamel?.map?.dispose();enamel?.dispose();enamel=null;cedar?.map?.dispose();cedar?.dispose();cedar=null;group.clear();models.length=0;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();geometries.clear();materials.clear();asset=null;}
 async function load(){if(loading||asset||error||disposed)return;loading=true;try{const gltf=await loader.loadAsync('./assets/heights-mountain-v1.task');gltf.scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);o.castShadow=false;o.receiveShadow=true;}});if(disposed){free();return;}
 for(const m of materials)if(m.name==='heights-stone'){m.onBeforeCompile=sh=>{sh.uniforms.heightsAtlas={value:atlas};sh.vertexShader='varying vec3 heightsP;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheightsP=position;');sh.fragmentShader='uniform sampler2D heightsAtlas;varying vec3 heightsP;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 grain=texture2D(heightsAtlas,vec2(0.,.5)+(.02+fract(heightsP.xz*.22+heightsP.y*.12)*.96)*.5).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,grain,.45);');};m.customProgramCacheKey=()=> 'heights-stone-v1';}
 enamel=new THREE.MeshStandardMaterial({color:'#b88440',roughness:.59,side:THREE.DoubleSide});
 cedar=new THREE.MeshStandardMaterial({color:'#162334',roughness:.88,side:THREE.DoubleSide});
 rim=new THREE.MeshBasicMaterial({color:'#b58433',side:THREE.DoubleSide});
 oak=new THREE.MeshStandardMaterial({color:'#c58c63',vertexColors:true,roughness:.9,side:THREE.DoubleSide});
 if(typeof document!=='undefined'){
  const deck=oak;
  new THREE.TextureLoader().load('./assets/stream/'+GLAZE+'.webp',map=>{
   if(deck!==oak){map.dispose();return}
   map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;
   deck.map=map;deck.color.set(0xffffff);deck.needsUpdate=true;
  });
  for(const [base,name] of [[enamel,'ram'],[cedar,'cedar'],[rim,'swallow']]){
   new THREE.TextureLoader().load('./assets/sounding/'+name+'.webp',map=>{
    if(base!==enamel&&base!==cedar&&base!==rim){map.dispose();return}
    map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
    base.map=map;base.color.set(0xffffff);base.needsUpdate=true;
   });
  }
 }
 for(const poi of sites){const start=performance.now(),source=gltf.scene.getObjectByName('heights-'+poi.model);if(!source)throw Error('Missing heights prop '+poi.model);const model=new THREE.Group();model.add(source.clone(true));model.matrix.copy(frame(poi));model.matrixAutoUpdate=false;group.add(model);const parts={};model.traverse(o=>{if(o.isMesh){const name=o.name.split('.')[0];parts[name]=o;o.userData.rest=o.position.clone();o.userData.rotation=o.rotation.clone();}});if(poi.model==='survey'){
  survey=model;
  survey.controls=parts;
  parts['swallow-rim'].material=rim;
  parts['heights-survey-heights-wood'].material=oak;
  const crest=parts['ridge-crest'],normal=offsetNormal(poi.normal,0,-14);
  // The far marker follows Aven's local up, not the instrument frame.
  group.add(crest);crest.matrix.copy(frame({normal,position:positionAt(normal)}));
  crest.matrix.multiply(new THREE.Matrix4().makeRotationY(Math.PI));crest.matrixAutoUpdate=false;
 }
 if(poi.model==='beacon'){
  const terrace=sites.find(q=>q.model==='survey'),back=V(terrace.position).sub(V(poi.position)).transformDirection(model.matrix.clone().invert());
  model.matrix.multiply(new THREE.Matrix4().makeRotationY(Math.atan2(back.x,back.z)));
 }
 if(chimeMode(poi.id))chimes.set(poi.id,mountChime(model,poi.id,enamel,cedar));models.push({poi,model,parts,position:V(poi.position)});const ms=performance.now()-start;prepareMs+=ms;maxTaskMs=Math.max(maxTaskMs,ms);await wait();if(disposed){free();return;}}
 await prepare(group);if(disposed){free();return;}asset=gltf.scene;
 }catch(e){error=e.message;console.error('Heights artwork could not load',e);}finally{loading=false;}}
 function update(sim,p,time,mapBlend=0,reduced=false,allowLoad=true,operating=null){if(!p)return;const pos=V(p.position),distance=Math.min(...sites.map(q=>V(q.position).distanceTo(pos)));if(allowLoad&&distance<65&&mapBlend<.3){lastNear=time;void load();}group.visible=!!asset&&distance<105&&mapBlend<.3;if(!group.visible){if(asset&&distance>145&&time-lastNear>12)free();return;}const h=sim.heights||{};
 for(const {poi,model,parts,position}of models){model.visible=position.distanceTo(pos)<65;if(parts['ridge-crest'])parts['ridge-crest'].visible=model.visible;if(!model.visible)continue;const shift=(n,v,axis='y')=>{const o=parts[n];if(o)o.position[axis]=o.userData.rest[axis]+v;},turn=(n,v,axis='z')=>{const o=parts[n];if(o)o.rotation[axis]=o.userData.rotation[axis]+v;};
 if(poi.model==='screen'){turn('screen',h.screen?1.35:0,'y');if(parts['jammed-brace'])parts['jammed-brace'].visible=!h.screen;}
 if(poi.model==='survey'){
  const now=performance.now(),smooth=reduced||!parts.last?1:1-Math.exp((parts.last-now)*.021);
  parts.last=now;
  const pin=parts['transit-lock'],bubble=parts['level-bubble'],pointer=parts.housing;
  pin.position.x+=smooth*(pin.userData.rest.x+(h.lock?.22:0)-pin.position.x);
  bubble.position.x+=smooth*(((h.balance||0)-1)*.257-bubble.position.x);
  pointer.rotation.z+=smooth*((2-(h.housing||0))*Math.PI/3-pointer.rotation.z);}
 if(poi.model==='bridge'){const o=parts['bridge-leaf'],a=h.bridge?0:-1.2;if(o){o.rotation.x=o.userData.rotation.x+a;o.position.y=o.userData.rest.y-2*Math.sin(a);o.position.z=o.userData.rest.z-2+2*Math.cos(a);}}
 const chime=chimes.get(poi.id);
 if(chime&&operating!==poi.id)setChime(chime,h,null,null,time*1000,reduced);
 if(poi.model==='saddle')turn('telltale',reduced?0:Math.sin(time*2)*.12,'y');
 }
 }
 return {group,get survey(){return survey},chimes,cameraShell,update,dispose(){disposed=true;free();for(const g of shellGeometries)g.dispose();shellMaterial.dispose();scene.remove(group);},stats:()=>({loaded:!!asset,loading,error,resources:geometries.size+materials.size,visibleProps:models.filter(m=>m.model.visible).length,prepareMs,maxTaskMs})};
}
