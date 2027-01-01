import * as T from '../../../../vendor/three.module.min.js';
import {FLIGHT_CLIFF,WORLD_RADIUS,tangentBasis} from '../../../world/world-data.mjs';
import {TALUS} from './sundrop-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

export function fitEscarpment(kit,paint){
 const fine=kit.getObjectByName('sundrop').geometry,bank=kit.getObjectByName('sundrop-bank').geometry;
 const v=n=>new T.Vector3().fromArray(n);
 const {right,forward}=tangentBasis(FLIGHT_CLIFF),up=v(FLIGHT_CLIFF);
 paint.flipY=false;paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=2;
 const material=new T.MeshStandardMaterial({vertexColors:true,map:paint,roughness:.92,side:T.DoubleSide});
 const mesh=new T.Mesh(fine,material);
 mesh.name='Copperwind · escarpment';
 mesh.matrixAutoUpdate=false;
 mesh.matrix.makeBasis(v(right),up,v(forward).negate()).setPosition(up.multiplyScalar(WORLD_RADIUS));
 mesh.receiveShadow=true;
 const centre=new T.Vector3(10,12,0).applyMatrix4(mesh.matrix);
 const materials=new Set(kit.children.map(x=>x.material));
 for(const item of materials)item.dispose();
 return {mesh,update(eye,map){
  const d=eye.distanceToSquared(centre);
  mesh.visible=map<.2;
  if(d>72*72)mesh.geometry=bank;
  else if(d<63*63)mesh.geometry=fine;
 },dispose(){
  mesh.removeFromParent();material.dispose();paint.dispose();fine.dispose();bank.dispose();
 }};
}

export async function loadEscarpment(loader){
 const [body,sheet]=await Promise.allSettled([
  loadSculpture(loader,TALUS.rock,'sundrop.task'),
  new T.TextureLoader().loadAsync('./assets/stream/'+TALUS.paint+'.webp')
 ]);
 const kit=body.value,paint=sheet.value;
 try{
  return fitEscarpment(kit,paint);
 }catch(e){
  paint?.dispose();
  kit?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  throw body.reason||sheet.reason||e;
 }
}
