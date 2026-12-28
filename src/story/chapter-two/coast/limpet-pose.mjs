import {Vector3,Quaternion} from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {express} from '../../../characters/atelier-motion.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';

const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
export function heave(kit,stand){
 const root=kit.getObjectByName('explorer').clone(true);
 for(const part of ['glider','paraglider','paramotor'])root.getObjectByName('explorer-'+part)?.removeFromParent();
 const actor=installExplorerSkin({root}),r=actor.rig;
 root.name='Hauling';stand.add(root);
 root.rotation.y=-Math.PI/2;
 const frame=root.quaternion.clone().invert(),inv=new Quaternion(),joint=new Quaternion(),palm=new Quaternion();
 const v=new Vector3(),pole=new Vector3(),shoulder=new Vector3(),turn=new Vector3(0,0,1);
 function pose(wood,draw,age,t,quiet){
  const recoil=ease((age-.26)/.39),land=ease((age-.64)/.24),recover=ease((age-.84)/.48);
  const jump=.212*Math.sin(recoil*Math.PI),letGo=ease((age-.268)/.19);
  const breath=quiet?0:.007*Math.sin(t*3.4);
  const back=.334*recoil;
  root.position.set(1.938+.062*draw+back,.448+.20*draw+.071*recoil+.038*recover-.127*(land-recover)+jump,.003);
  r.chest.rotation.set(1.033-.37*draw-.57*recoil+.38*land-.17*recover+breath,.14*letGo,.031);
  r.head.rotation.set(-.22+.25*draw+.29*recoil,-.11*letGo,.02);
  r.wrap?.(r.head.rotation.x);
  blink(r.eyes,t,.47,quiet);express(r,t,.3,.08,0,.58*draw*(1-recover),0,quiet);
  r.face.morphTargetInfluences[2]=.54*(recoil-recover);
  for(let i=0;i<2;i++){
   const s=i?1:-1,l=r.sides[i];
   v.set((i?1.876:2.121)+back,.782-l.soleFloor+jump*(i?1.36:1),.226*s).sub(root.position).applyQuaternion(frame);
   reach(l.leg.position,v,pole.set(s*.88,0,1),l.leg,l.knee,.39,.4);
   l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert();
   const links=r.ties[i];
   for(let j=0;j<links.length;j++)links[j].rotation.set((j===0?.18:j===1?-.32:.08)+breath-.42*jump,j===0?s*.21:0,j===0?-s*.16:.022*s);
   shoulder.copy(l.arm.position).applyQuaternion(r.chest.quaternion).add(r.chest.position);
   // The handles run across the fork on its X axis, parallel to the glove's local Z.
   palm.copy(frame).multiply(wood.quaternion).multiply(root.quaternion)
    .multiply(joint.setFromAxisAngle(turn,-s*(.93-.15*draw-.64*letGo)));
   palm.slerp(joint.setFromAxisAngle(turn,-s*.24),letGo);
   v.set(1.211,1.236,.18*s).applyQuaternion(wood.quaternion).add(wood.position).sub(root.position).applyQuaternion(frame);
   v.add(pole.set(0,.046,0).applyQuaternion(palm));
   v.lerp(pole.set(s*(.444-.109*recover),1.302-.42*recover,.396-.156*recover),letGo);
   reach(shoulder,v,pole.set(s*.77,-.71,-.66),l.arm,l.elbow,.32,.32);
   joint.copy(l.arm.quaternion);
   l.arm.quaternion.premultiply(inv.copy(r.chest.quaternion).invert());
   l.hand.quaternion.copy(joint).multiply(l.elbow.quaternion).invert().multiply(palm);
   l.knuckle.rotation.z=s*(-.27+.78*letGo);l.tip.rotation.z=l.knuckle.rotation.z*1.24;
   l.thumb.rotation.set(-.18,.02*s,s*(.15+.39*letGo));
  }
 }
 return {root,pose,dispose(){root.removeFromParent();disposeExplorerSkin(actor)}};
}
