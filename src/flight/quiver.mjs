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
 // Retract belts and keepers into side pockets.
 const ties=part.userData.regions?.ties;
 const ring=part.name.endsWith('-far')?5:7;
 // Skip the repeated UV seam when averaging each pivot.
 let pivotX,pivotY,pivotZ;
 for(let i=0,j=0;i<p.count;i++,j+=3){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x);
  const u=Math.abs(x)-.21-.1*y,v=y-.03,w=z+.373+.045*y;
  // Both LODs start with three hinge rings.
  const link=ties&&i-ties[x<0?0:ties.length/2][0];
  if(ties&&link<3*ring){
   if(link%ring===0){
    pivotX=pivotY=pivotZ=0;
    for(let k=i;k<i+ring-1;k++){
     pivotX+=p.getX(k);pivotY+=p.getY(k);pivotZ+=p.getZ(k);
    }
    pivotX/=ring-1;pivotY/=ring-1;pivotZ/=ring-1;
   }
   const t=Math.floor(link/ring)/2;
   sweep[j]=side*(.137+.118*t)-pivotX;
   sweep[j+1]=.143+.072*t-pivotY;
   sweep[j+2]=-.31-(canopy?.201:.23)*t-pivotZ;
   nest[j]=side*(.136+(canopy?-.012:.009)*t)-pivotX;
   nest[j+1]=.21+(canopy?.315:.145)*t-pivotY;
   nest[j+2]=-.33-(canopy?.263:.16)*t-pivotZ;
   continue;
  }
  if(ties?.some(([lo,hi])=>i>=lo&&i<hi)){
   const upper=y>.25;
   const socket=side*(upper?.158:.145),level=upper?.238:.135;
   sweep[j]=socket+.16*(x-side*.226)-x;
   sweep[j+1]=level+.26*(y-(upper?.39:.138))-y;
   sweep[j+2]=-.35+.16*(z+.44)-z;
   nest[j]=socket-x;
   nest[j+1]=level-y;
   nest[j+2]=-.35-z;
   continue;
  }
  // Fan the free edges, keeping the inner binding on its hinge.
  const fan=canopy?0:Math.max(0,u-.017)*Math.sin(Math.PI*Math.min(1,Math.max(0,v*1.76)));
  sweep[j]=side*(.166+.55*v+.81*u+fan*1.35)-x;
  sweep[j+1]=.139+.8*v-.55*u-.87*fan-y;
  sweep[j+2]=-.445-.18*v+.9*w-.4*fan-z;
  nest[j]=side*((canopy?.025:.085)+.94*v+.23*fan)-x;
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
  const canopy=choice!=='trailwing';
  const open=ease(d,0,.21),seat=ease(d,.21,canopy?.44:.394);
  const blend=ease(d,canopy?.36:.39,.465);
  holder.visible=true;
  holder.morphTargetInfluences[0]=open*(1-seat);
  holder.morphTargetInfluences[1]=seat;
  // Settle into the chord as the full-size wing takes over.
  // Tuck the last fold under the moving sail in chest space.
  if(canopy){
   holder.scale.set(1,1-blend,1-blend);
   holder.position.set(0,blend*.72,blend*-.61);
  }else{
   const lift=ease(d,.4,.465);
   holder.scale.set(1-.13*seat,1-.999*blend,1-blend);
   holder.position.set(0,blend*.351+.125*lift,-.48*blend-.206*lift);
  }
 }
 return {request,update,dispose(){
  disposed=true;
  if(forms)release(forms);
  forms=null;
 }};
}
