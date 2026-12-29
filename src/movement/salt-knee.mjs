// The explorer plays the same rig at every box. Keep the remote state on
// the trail. The right knee and left sole carry the load on the sand.
import {Vector3,Quaternion} from '../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../characters/explorer-skin.mjs';
import {blink} from '../characters/expedition-cast.mjs';
import {express} from '../characters/atelier-motion.mjs';
import {reach} from '../story/chapter-one/fernwood/sprig.mjs';

export function brace(kit){
 const root=kit.getObjectByName('explorer').clone(true);
 for(const part of ['glider','paraglider','paramotor'])root.getObjectByName('explorer-'+part)?.removeFromParent();
 const actor=installExplorerSkin({root}),r=actor.rig;
 root.name='Driftwood · braced';
 const cloth=[];
 root.traverse(m=>{if(m.material?.name==='actor-cloth')cloth.push(m)});
 const v=new Vector3(),knee=new Vector3(),shoulder=new Vector3(),pole=new Vector3();
 const palm=new Quaternion(),joint=new Quaternion(),inv=new Quaternion(),frame=new Quaternion();
 const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),contact=new Vector3();
 function pose(parent,pull,lift,release,t,quiet,coat){
  if(root.parent!==parent)parent.add(root);
  if(coat)for(const m of cloth)m.material=coat;
  const effort=lift*(1-release),breathe=quiet?0:.009*Math.sin(t*3.3);
  root.rotation.y=Math.PI+.49;
  frame.copy(root.quaternion).invert();
  root.position.set(.53,-.518,1.101);
  r.chest.rotation.set(.8-.53*effort-.60*release+breathe,.1+.2*release,-.12+.28*release);
  r.head.rotation.set(.08+.17*effort+.21*release,.23+.16*release,-.023);
  r.wrap?.(r.head.rotation.x);
  blink(r.eyes,t,.57,quiet);express(r,t,.3,.05,0,effort*.42,0,quiet);
  r.face.morphTargetInfluences[2]=-.21*effort+.45*release;
  for(let i=0;i<2;i++){
   const l=r.sides[i],s=i?1:-1;
   if(i){
    l.leg.rotation.set(-.474,0,.085);
    l.knee.rotation.x=2.33;l.ankle.rotation.x=.19;
   }else{
    v.set(-.336,-l.soleFloor-root.position.y,.297);
    reach(l.leg.position,v,pole.set(-.72,0,1),l.leg,l.knee,.39,.4);
    l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert();
    knee.copy(l.knee.position).applyQuaternion(l.leg.quaternion).add(l.leg.position);
   }
   const links=r.ties[i];
   for(let j=0;j<links.length;j++)links[j].rotation.set((j===0?.18:j===1?-.24:.03)+breathe,j===0?s*.18:0,j===0?-s*.12:.018*s);
   shoulder.copy(l.arm.position).applyQuaternion(r.chest.quaternion).add(r.chest.position);
   if(i){
    // Follow the loop in its own rotating frame up to the instant the lid springs free.
    contact.set(.115,.399,.506);
    for(let node=pull;node!==parent;node=node.parent)contact.applyQuaternion(node.quaternion).add(node.position);
    contact.sub(root.position).applyQuaternion(frame);
    palm.copy(frame).multiply(joint.setFromAxisAngle(X,pull.parent.rotation.x)).multiply(joint.setFromAxisAngle(Y,Math.PI+.49)).multiply(joint.setFromAxisAngle(X,-Math.PI/2));
    palm.slerp(joint.setFromAxisAngle(X,-.63),release);
    v.copy(contact).add(pole.set(0,.046,0).applyQuaternion(palm));
    v.lerp(pole.set(.411,1.163,.386),release);
   }else{
    v.copy(knee);v.y+=.122;v.z-=.04;
    palm.setFromAxisAngle(X,-1.57);
   }
   reach(shoulder,v,pole.set(.74*s,-.63,-.48),l.arm,l.elbow,.32,.32);
   joint.copy(l.arm.quaternion);
   l.arm.quaternion.premultiply(inv.copy(r.chest.quaternion).invert());
   l.hand.quaternion.copy(joint).multiply(l.elbow.quaternion).invert().multiply(palm);
   l.knuckle.rotation.z=s*(i?-.24+.88*release:.16);
   l.tip.rotation.z=l.knuckle.rotation.z*1.25;
   l.thumb.rotation.set(-.18,.02*s,s*(i?-.27+.81*release:.49));
  }
 }
 return {actor,pose,hide(){root.removeFromParent()},dispose(){root.removeFromParent();disposeExplorerSkin(actor)}};
}
