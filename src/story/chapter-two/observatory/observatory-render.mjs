import {mountGlass,mountCrown,setCrown} from '../../../movement/swift-mount.mjs';
import {observation} from './observatory.mjs';
import * as T from '../../../../vendor/three.module.min.js';
import {tangentBasis} from '../../../world/world-data.mjs';
const V=a=>new T.Vector3().fromArray(a),yieldTask=()=>new Promise(r=>setTimeout(r,0));
export function observatoryFrame(p,ground){const b=tangentBasis(p.normal),up=V(p.normal),m=new T.Matrix4().makeBasis(V(b.right),up,V(b.forward).negate()).setPosition(V(ground.sample(p.normal).position));let lower=0;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,q=new T.Vector3(Math.cos(a)*2.25,-.48,Math.sin(a)*2.25).applyMatrix4(m),g=ground.sample(q.clone().normalize().toArray());lower=Math.max(lower,q.length()-Math.hypot(...g.position)+.03);}if(lower>0)m.setPosition(new T.Vector3().setFromMatrixPosition(m).addScaledVector(up,-lower));return m;}
export function createObservatoryScene(scene,world,loader,atlas,ground,prepare=async()=>{}){const group=new T.Group();group.name='Observatory and Signal Crown';group.visible=false;scene.add(group);const sites=['sunstone-secret','northlight-secret'].map(id=>world.pois.find(p=>p.id===id)),positions=sites.map(p=>V(p.position)),geometries=new Set(),materials=new Set(),models=[];const recordedElevation=observation(world,'aster',900,'northlight-secret').elevation*Math.PI/180;let loading=false,loaded=false,disposed=false,error=null,lastNear=0,prepareMs=0,maxTaskMs=0;
 let glass,enamel,crown,water,request;
 function loadCradle(){
  const owner=glass;
  const active=request=import('./dovetail.mjs').then(m=>{
   if(request===active)return m.loadDovetail(loader,prepare);
  });
  active.then(kit=>{
   if(!kit)return;
   if(request!==active||owner!==glass){kit.dispose();return}
   owner.root.add(kit.root);owner.cradle=kit;
  }).catch(e=>console.warn('Using the Starglass alignment guide',e));
 }
 function free(){request=null;glass?.cradle?.dispose();crown=null;water?.map?.dispose();water=null;glass=null;enamel?.map?.dispose();enamel=null;group.clear();models.length=0;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();geometries.clear();materials.clear();loaded=false;}
 async function load(){if(loaded||loading||error||disposed)return;loading=true;try{const gltf=await loader.loadAsync('./assets/observatory-v1.task');gltf.scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);o.castShadow=false;o.receiveShadow=true;}});if(disposed){free();return;}
 enamel=new T.MeshBasicMaterial({color:'#142349',side:T.DoubleSide});
 water=enamel.clone();materials.add(enamel);materials.add(water);
 if(typeof document!=='undefined'){
  await Promise.all([['swifts',enamel],['sounders',water]].map(async ([name,mat])=>{
   const map=await new T.TextureLoader().loadAsync('./assets/sounding/'+name+'.webp').catch(()=>null);
   if(disposed){map?.dispose();return}
   if(map){map.flipY=false;map.colorSpace=T.SRGBColorSpace;mat.color.set(0xffffff);mat.map=map}
  }));
  if(disposed){free();return}
 }
 for(const m of materials)if(m.name==='observatory-stone'||m.name==='observatory-wood'){m.onBeforeCompile=sh=>{sh.uniforms.obsAtlas={value:atlas};sh.vertexShader='varying vec3 obsP;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nobsP=position;');sh.fragmentShader='uniform sampler2D obsAtlas;varying vec3 obsP;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 grain=texture2D(obsAtlas,vec2(0.,.5)+(.02+fract(obsP.xz*.30+obsP.y*.12)*.96)*.5).rgb;diffuseColor.rgb*=mix(vec3(1.),grain*1.7,.28);');};m.customProgramCacheKey=()=> 'observatory-grain-v1';}
 for(let i=0;i<sites.length;i++){const start=performance.now(),root=gltf.scene.getObjectByName(i?'observatory-crown':'observatory-table');if(!root)throw Error('Missing observatory model');const model=new T.Group();model.add(root.clone(true));if(!i)glass=mountGlass(model,enamel);else crown=mountCrown(model,water);model.matrix.copy(observatoryFrame(sites[i],ground));model.matrixAutoUpdate=false;group.add(model);models.push({model,arm:model.getObjectByName('receiving-arm'),position:positions[i]});const duration=performance.now()-start;prepareMs+=duration;maxTaskMs=Math.max(maxTaskMs,duration);await yieldTask();if(disposed){free();return;}}
 await prepare(group);if(disposed){free();return;}loaded=true;
 }catch(e){error=e.message;free();console.error('Observatory artwork could not load',e);}finally{loading=false;}}
 function update(s,p,time,mapBlend=0,allowLoad=true,field=null,quiet=false){if(!p)return;const pos=V(p.position),distance=Math.min(...positions.map(q=>q.distanceTo(pos)));if(allowLoad&&distance<65&&mapBlend<.3){lastNear=time;void load();}group.visible=loaded&&distance<95&&mapBlend<.3;if(!group.visible){if(loaded&&distance>135&&time-lastNear>12)free();return;}
 const range=positions[0].distanceToSquared(pos);
 if(glass&&!request&&allowLoad&&range<32**2&&typeof window!=='undefined')loadCradle();
 glass?.cradle?.update(s.observatory,range,quiet,field?.fitting);
 for(const item of models){item.model.visible=item.position.distanceTo(pos)<70;if(item.arm){item.arm.rotation.z=recordedElevation;setCrown(crown,s.observatory||{plates:[],angle:0,filter:0});}}}
 return {group,get crown(){return loaded&&group.visible?crown:null},get glass(){return loaded&&group.visible?glass:null},update,dispose(){disposed=true;free();scene.remove(group);},stats:()=>({loaded,loading,error,resources:geometries.size+materials.size,visibleProps:models.filter(m=>m.model.visible).length,prepareMs,maxTaskMs})};}
