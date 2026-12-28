import {Vector3,Quaternion} from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {express} from '../../../characters/atelier-motion.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';

// The moving hand follows the pin in stand space. Keep three points of
// purchase fixed as the explorer shifts his weight onto the downstroke.
export function takeHold(kit,stand){
 const root=kit.getObjectByName('explorer').clone(true);
 for(const k of ['glider','paraglider','paramotor'])root.getObjectByName('explorer-'+k)?.removeFromParent();
 const actor=installExplorerSkin({root}),r=actor.rig;
 root.name='Capstan grip';stand.add(root);
 root.rotation.y=Math.PI;
 const frame=root.quaternion.clone().invert(),inv=new Quaternion(),joint=new Quaternion(),palm=new Quaternion();
 const v=new Vector3(),pole=new Vector3(),shoulder=new Vector3(),z=new Vector3(0,0,1);
 function pose(a,lift,t,quiet){
  const x=Math.cos(a),y=Math.sin(a),low=(1-y)*.5,load=lift*(1-lift)*4;
  const breath=quiet?0:Math.sin(t*3.6)*.008;
  root.position.set(1.457+.115*x,.024-.104*low,1.345);
  r.chest.rotation.set(.108+.39*low+breath+.053*load,-.088,.08*x-.07);
  r.head.rotation.set(.12+.095*low,.26-.17*x,.022);
  r.wrap?.(r.head.rotation.x);
  blink(r.eyes,t,.47,quiet);express(r,t,.3,.05,0,.09+.34*load,0,quiet);
  for(let i=0;i<2;i++){
   const l=r.sides[i],s=i?1:-1;
   v.set(i?1.24:1.715,.07-l.soleFloor,i?1.191:1.548).sub(root.position).applyQuaternion(frame);
   reach(l.leg.position,v,pole.set(.65*s,0,1),l.leg,l.knee,.39,.4);
   l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert();
   const links=r.ties[i];
   for(let j=0;j<links.length;j++)links[j].rotation.set((j===0?.16:j===1?-.25:.04)+breath-.1*low,j===0?s*.19:0,j===0?-s*.13:.019*s);
   shoulder.copy(l.arm.position).applyQuaternion(r.chest.quaternion).add(r.chest.position);
   if(i)v.set(1.09+.32*x,1.31+.32*y,.856);
   else v.set(1.98,1.28,.817);
   palm.setFromAxisAngle(z,s*(2.68+.16*y-.165*load));
   v.sub(root.position).applyQuaternion(frame).add(pole.set(0,.046,0).applyQuaternion(palm));
   reach(shoulder,v,pole.set(.84*s,-.72,-.45),l.arm,l.elbow,.32,.32);
   joint.copy(l.arm.quaternion);
   l.arm.quaternion.premultiply(inv.copy(r.chest.quaternion).invert());
   l.hand.quaternion.copy(joint).multiply(l.elbow.quaternion).invert().multiply(palm);
   l.knuckle.rotation.z=-s*.24;l.tip.rotation.z=-s*.3;
   l.thumb.rotation.set(-.18,.02*s,s*.14);
  }
 }
 return {root,pose,dispose(){root.removeFromParent();disposeExplorerSkin(actor)}};
}
