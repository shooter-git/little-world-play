import {WHISPERFALL} from './whisperfall-layout.mjs';
import * as THREE from '../../../../vendor/three.module.min.js';
import {WORLD_RADIUS,offsetNormal,positionAt,tangentBasis,sub,dot,sampleSurface} from '../../../world/world-data.mjs';
const V=a=>new THREE.Vector3().fromArray(a);
export function createWhisperfallScene(scene,world,loader,atlas,kit,prepare=async()=>{},refit=()=>{}){
 const origin=world.pois.find(p=>p.id==='fernwood-secret'),basis=tangentBasis(origin.normal),base=V(positionAt(origin.normal)),right=V(basis.right),up=V(origin.normal),back=V(basis.forward).negate();
 const frame=new THREE.Matrix4().makeBasis(right,up,back).setPosition(base),group=new THREE.Group();group.matrix.copy(frame);group.matrixAutoUpdate=false;group.visible=false;scene.add(group);
 const cameraShell=new THREE.Group();cameraShell.matrix.copy(frame);cameraShell.matrixAutoUpdate=false;cameraShell.matrixWorldNeedsUpdate=true;const shellMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),shellGeometries=[];
 for(const [x,z,hx,hz,y,h] of [...WHISPERFALL.walls.map(([x,z,hx,hz])=>[x,-z,hx,hz,2.8,6.8]),[0,15,9,5.5,7.2,1.1]]){const g=new THREE.BoxGeometry(hx*2,h,hz*2);g.translate(x,y,z);const a=g.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+localGround(a.getX(i),a.getZ(i)));g.computeBoundingSphere();cameraShell.add(new THREE.Mesh(g,shellMaterial));shellGeometries.push(g);}
 function localGround(x,z){const n=offsetNormal(origin.normal,x,-z),p=V(positionAt(n)).sub(base);return p.dot(up);}
 let loading=false,disposed=false,failed=null,art=null,lastNear=0,prepareMs=0;
 const resources=new Set();
 function free(){
  for(const r of resources)r.dispose();
  resources.clear();group.clear();delete group.userData.fittings;if(art){art=null;refit();}
 }
 async function load(){
  if(loading||art||failed||disposed)return;
  loading=true;
  try{
   const {buildMill}=await import('./cascade.mjs');
   if(disposed)return;
   const mill=await buildMill(loader,group,resources,localGround,origin.normal);
   if(disposed){free();return;}
   const start=performance.now();
   await prepare(group);prepareMs=performance.now()-start;
   if(disposed)free();else{art=mill;refit();}
  }catch(e){failed=e;free();console.error('Whisperfall scene could not load',e);}
  finally{loading=false;}
 }
 function update(sim,pos,time,mapBlend=0,reduced=false,allowLoad=true,lamp=false,dt=1/60,gliding=false){
  const distance=base.distanceTo(pos);
  // Give a fast approach two seconds of extra lead at 18 m/s. Keep
  // the draw radius unchanged and defer the request at walking speed.
  if(allowLoad&&distance<(gliding?120:84)&&mapBlend<.3){lastNear=time;if(!art&&!loading&&!failed)void load();}
  group.visible=!!art&&distance<94&&mapBlend<.3;
  if(!group.visible){if(art&&distance>180&&time-lastNear>15)free();return;}
  art.update(sim.investigation,time,reduced,distance,lamp,dt,pos);
 }
 return {group,cameraShell,update,lift:point=>group.visible&&art?art.lift(point):0,stats:()=>({loaded:!!art,loading,prepareMs,maxPrepareTaskMs:prepareMs,error:failed?.message||null,drawCalls:group.children.filter(o=>o.visible).length,resources:resources.size}),dispose(){disposed=true;if(!loading)free();for(const g of shellGeometries)g.dispose();shellMaterial.dispose();scene.remove(group);}};
}
