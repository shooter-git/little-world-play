// Visual only. Unlocks and equipment belong to the simulation.
import {Mesh,BufferAttribute} from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {QUIVER} from '../art/quiver-art.mjs';
import {equippedTransport} from '../backpack/backpack.mjs';

// Each pilot drives two weights over shared geometry.
function hinges(part){
 const g=part.geometry,p=g.attributes.position;
 const sweep=new Float32Array(p.count*3),nest=new Float32Array(p.count*3);
 const canopy=!part.name.startsWith('trailwing');
 for(let i=0,j=0;i<p.count;i++,j+=3){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x);
  const u=Math.abs(x)-.21-.1*y,v=y-.03,w=z+.373+.045*y;
  // Fan the free edges, keeping the inner binding on its hinge.
  const fan=canopy?0:Math.max(0,u-.032)*Math.sin(Math.PI*Math.min(1,Math.max(0,v*2.12)));
  sweep[j]=side*(.166+.55*v+.81*u+fan*1.05)-x;
  sweep[j+1]=.139+.8*v-.55*u-.74*fan-y;
  sweep[j+2]=-.445-.18*v+.9*w-.4*fan-z;
  nest[j]=side*(.025+.94*v+.23*fan)-x;
  nest[j+1]=(canopy?.51:.362)+.12*v-.3*u-.5*fan-y;
  nest[j+2]=(canopy?-.577:-.462)+.27*w-z;
 }
 g.morphTargetsRelative=true;
 g.morphAttributes.position=[new BufferAttribute(sweep,3),new BufferAttribute(nest,3)];
 g.computeBoundingSphere();
}
function ease(d,a,b){
 const t=Math.max(0,Math.min(1,(d-a)/(b-a)));
 return t*t*(3-2*t);
}
export function flightCases(loader){
 let ready,disposed=false,forms,retryAt=0;
 function release(model){
  for(const m of model.children)m.geometry.dispose();
 }
 function request(){
  if(disposed)return;
  if(!ready&&performance.now()>=retryAt){
   ready=loadSculpture(loader,QUIVER,'quiver.task').then(model=>{
    for(const part of model.children)part.material.dispose();
    if(disposed)release(model);
    else {for(const part of model.children)hinges(part);forms=model;}
   }).catch(()=>{
    // Missing art must leave the pack, controls and flight usable.
    retryAt=performance.now()+15000;ready=null;
   });
  }
  return ready;
 }
 function update(actor,sim,id,blocked){
  const p=sim.players[id],rig=actor.rig;
  let holder=actor.flightCase;
  const choice=!blocked&&p&&!p.departurePack&&!p.departureAir&&!p.departureCabin&&
   rig?.scarf&&!rig.scarf.worn&&rig.chest&&equippedTransport(sim,id).id;
  const d=actor.deployment||0;
  if(!choice||choice==='none'||d>=.465){
   if(holder)holder.visible=false;
   return;
  }
  if(!forms){request();return}
  const far=!!(actor.partySuit?.low?.visible||actor.partySuit?.simplified);
  if(!holder||holder.caseId!==choice||holder.far!==far){
   const model=forms.getObjectByName(far?choice+'-far':choice);
   if(!model){if(holder)holder.visible=false;return}
   if(!holder){
    holder=new Mesh(model.geometry,rig.scarf.material);
    holder.name='Folded flight gear';
    actor.flightCase=holder;rig.chest.add(holder);
   }
   holder.caseId=choice;holder.far=far;holder.geometry=model.geometry;holder.updateMorphTargets();
  }
  const open=ease(d,0,.21),seat=ease(d,.21,.44);
  const canopy=choice!=='trailwing',blend=ease(d,.36,.465);
  holder.visible=true;
  holder.morphTargetInfluences[0]=open*(1-seat);
  holder.morphTargetInfluences[1]=seat;
  // Settle into the chord as the full-size wing takes over.
  holder.scale.set(1,1-blend,1-blend);
  holder.position.set(0,blend*(canopy?.72:.54),blend*(canopy?-.61:-.47));
 }
 return {request,update,dispose(){
  disposed=true;
  if(forms)release(forms);
  forms=null;
 }};
}
