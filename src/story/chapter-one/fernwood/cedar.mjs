// Scene 02. Environment only. A cabinet keeps its own hinge, inventory and collision.
import {DoubleSide,MeshStandardMaterial,TextureLoader,SRGBColorSpace} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {CEDAR,BARK} from './cedar-art.mjs';

export function mountHollow(site,art,map){
 const near=art.getObjectByName('cedar-hollow'),far=art.getObjectByName('cedar-snag');
 const bundle=art.getObjectByName('trail-provisions');
 const prior=site.garden,lid=site.obj.getObjectByName('arched_lid');
 map.colorSpace=SRGBColorSpace;map.flipY=false;
 const finish=new MeshStandardMaterial({name:'Storm cedar',vertexColors:true,map,emissiveMap:map,emissive:0x585950,roughness:.91,side:DoubleSide});
 for(const o of [near,far,bundle]){
  o.material.dispose();o.material=finish;
  o.matrixAutoUpdate=false;
 }
 bundle.visible=false;
 // A loaded save is already empty. Animate only the transition seen nearby.
 let spent=false,revealAt=-1;
 function reveal(open,time,reduced,first){
  if(!open)revealAt=-1;
  else if(!spent&&!first&&site.obj.visible&&near.visible)revealAt=time;
  spent=open;
  const t=time-revealAt;
  bundle.visible=revealAt>=0&&near.visible&&t>=.19&&t<1.62;
  if(!bundle.visible)return;
  const lift=reduced?1:Math.min(1,Math.max(0,(t-.31)/.55));
  const take=reduced?0:Math.min(1,Math.max(0,(t-1.18)/.44));
  const f=lift*lift*(3-2*lift);
  bundle.position.set(0,.45+.49*f+.15*take,.043+.074*f);
  bundle.rotation.set(.34*f,0,reduced?0:.072*Math.sin(5.5*lift));
  bundle.scale.setScalar(1-take*take);
  bundle.updateMatrix();
 }
 function sync(){
  near.visible=lid.visible;far.visible=!lid.visible;
 }
 return {art,install(){
  site.obj.add(art);lid.coffer.reveal=reveal;
  site.garden=(distance,tier,map)=>{prior(distance,tier,map);sync()};
  sync();
 },dispose(){
  delete lid.coffer.reveal;art.removeFromParent();bundle.geometry.dispose();site.garden=prior;
  near.geometry.dispose();far.geometry.dispose();map.dispose();finish.dispose();
 }};
}
export async function cedar(site,loader){
 const art=await loadSculpture(loader,CEDAR,'cedar.task');
 try{
  const map=await new TextureLoader().loadAsync('./assets/stream/'+BARK+'.webp');
  return mountHollow(site,art,map);
 }catch(e){
  art.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
  throw e;
 }
}
