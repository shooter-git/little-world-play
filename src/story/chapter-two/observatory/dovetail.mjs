// Starglass shares Copperwind's optical parts. One pivot swings the fitting
// past the left edge so the five fixed stars are clear during registration.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {COLLAR} from '../heights/collar-art.mjs';
import {DOVETAIL} from './dovetail-art.mjs';
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
export async function loadDovetail(loader,prepare){
 const root=new T.Group(),parts=[],resources=new Set();
 const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.16,side:T.DoubleSide});
 const discard=()=>{root.removeFromParent();for(const g of resources)g.dispose();enamel.dispose()};
 function add(model,name,parent){
  const part=model.getObjectByName(name),proxy=model.getObjectByName(name+'-far');
  if(!part?.geometry||!proxy?.geometry)throw Error('Missing fitting '+name);
  part.material=enamel;
  parts.push({part,near:part.geometry,far:proxy.geometry});
  parent.add(part);
  return part;
 }
 let arm,ring,head;
 const pivot=.875;
 try{
  const models=await Promise.allSettled([loadSculpture(loader,DOVETAIL,'dovetail.task'),loadSculpture(loader,COLLAR,'collar.task')]);
  for(const {value} of models)value?.traverse(o=>{
   if(o.isMesh){resources.add(o.geometry);o.material.dispose()}
  });
  for(const result of models)if(result.status==='rejected')throw result.reason;
  const [{value:bridge},{value:kit}]=models;
  root.position.set(-pivot,2.246,.392);
  add(bridge,'dovetail-axle',root);
  arm=add(bridge,'dovetail-arm',root);
  const fitting=new T.Group();
  fitting.position.x=pivot;arm.add(fitting);
  add(kit,'pinion-socket',fitting);
  ring=add(kit,'pinion-ring',fitting);
  head=add(kit,'pinion-head',fitting);
  await prepare(root);
 }catch(e){discard();throw e}
 let close=true,swung=false,start=null;
 return {root,dispose:discard,update(o,distance,quiet,local,now=performance.now()){
  const near=distance<(close?13:11)**2;
  if(near!==close){
   close=near;
   for(const p of parts)p.part.geometry=near?p.near:p.far;
  }
  const locked=!!o?.mount;
  if(locked!==swung){
   start=locked&&local&&!quiet?now:null;
   swung=locked;
  }
  if(!local||quiet||!close||now-start>=435)start=null;
  arm.rotation.z=locked?1.97*(start===null?1:ease((now-start)/435)):0;
  // The shared reference survives travel. Only the person using the
  // instrument sees his portable head, never a second copy left behind.
  ring.visible=head.visible=!!local&&(!locked||o.compared.length<3);
  if(!ring.visible)return;
  const seat=locked?1:local.seat,turn=locked?1:local.turn;
  ring.rotation.z=Math.PI*.5*(1-turn);
  ring.position.set(0,-.451*(1-seat),.175*(1-seat));
  head.position.copy(ring.position);
 }};
}
