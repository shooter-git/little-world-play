// A bounded optical pass through the same celestial meshes/materials as the world.
// One existing WebGL context; 256-square target; no terrain, wildlife, shadow maps or second world.
import * as THREE from '../../../vendor/three.module.min.js';
import {celestialPosition,archiveCelestialPosition,BODY_BY_ID} from '../../world/celestial-model.mjs';
import {sampleSunlight} from '../../world/environment.mjs';
export function createCelestialLens(renderer,objects,detail){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#060f20');const camera=new THREE.PerspectiveCamera(30,1,.05,10000),clones=new Map();
 for(const [id,object]of Object.entries(objects)){const copy=object.clone(true);copy.traverse(o=>{o.castShadow=false;o.receiveShadow=false;if(detail?.has(o.geometry))o.geometry=detail.get(o.geometry);});scene.add(copy);clones.set(id,copy);}
 const ground=new THREE.Mesh(new THREE.SphereGeometry(BODY_BY_ID['little-world'].radius,32,16),new THREE.MeshBasicMaterial({color:'#091b21',fog:false}));scene.add(ground);
 const sun=new THREE.DirectionalLight('#fff0ce',3.4),ambient=new THREE.AmbientLight('#a3bdd0',.25);scene.add(sun,sun.target,ambient);
 const target=new THREE.WebGLRenderTarget(256,256,{depthBuffer:true});target.texture.colorSpace=THREE.SRGBColorSpace;
 const pixels=new Uint8Array(256*256*4),flipped=new Uint8ClampedArray(pixels.length);let last=null,disposed=false;
 return {render(canvas,view,observer,time){if(disposed||!canvas)return;const key=JSON.stringify([view.bodyId,!!view.archived,view.tracking?null:view.centre,view.zoom,observer,Math.floor(time*2)]);if(last?.canvas===canvas&&last.key===key)return;last={canvas,key};
  for(const [id,obj]of clones){obj.position.fromArray((view.archived?archiveCelestialPosition:celestialPosition)(id,time));obj.visible=true;}
  const sunlight=sampleSunlight(time).sunDirection;sun.position.fromArray(observer.map((v,i)=>v+sunlight[i]*100));sun.target.position.fromArray(observer);
  camera.position.fromArray(observer);camera.up.set(0,1,0);camera.lookAt(...observer.map((v,i)=>v+view.centre[i]));camera.fov=2*Math.atan(1/(2.5*view.zoom))*180/Math.PI;camera.updateProjectionMatrix();
  const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;try{renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,256,256,pixels);}finally{renderer.setRenderTarget(previous);renderer.shadowMap.enabled=shadows;}
  for(let y=0;y<256;y++)flipped.set(pixels.subarray((255-y)*1024,(256-y)*1024),y*1024);if(canvas.width!==256||canvas.height!==256){canvas.width=canvas.height=256;}const context=canvas.getContext('2d');if(context)context.putImageData(new ImageData(flipped,256,256),0,0);
 },dispose(){if(disposed)return;disposed=true;target.dispose();ground.geometry.dispose();ground.material.dispose();scene.clear();clones.clear();last=null;},stats:()=>({targetPixels:256*256,bodyMeshes:clones.size,sharedGeometry:true,idleUpdatesPerGameSecond:2})};
}
