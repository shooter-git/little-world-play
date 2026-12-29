// A local performance in the pitched tent. Use the same skin and bones as
// traversal without changing a collision pose or a remote explorer.
import {Vector3,Quaternion,MathUtils} from '../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../characters/explorer-skin.mjs';
import {trailCoat} from '../characters/trail-coat.mjs';
import {blink} from '../characters/expedition-cast.mjs';
import {express} from '../characters/atelier-motion.mjs';
const ease=(a,b,t)=>MathUtils.smoothstep(t,a,b);
const target=new Vector3(),slope=new Quaternion();
const down=new Vector3(0,-1,0),shoulder=new Vector3(),reach=new Vector3(),bend=new Vector3(),point=new Vector3(),rotation=new Quaternion();
function aim(l,chest,x,y,z,side){
 shoulder.copy(l.arm.position).applyQuaternion(chest.quaternion).add(chest.position);
 reach.set(x,y,z).sub(shoulder);
 const d=reach.length();
 reach.normalize();
 bend.set(side*.77,-.3,-1).addScaledVector(reach,-bend.dot(reach)).normalize();
 const h=Math.sqrt(Math.max(0,.32*.32-d*d/4));
 point.copy(reach).multiplyScalar(d/2).addScaledVector(bend,h).normalize();
 l.arm.quaternion.setFromUnitVectors(down,point);
 point.copy(reach).multiplyScalar(d/2).addScaledVector(bend,-h).normalize();
 l.elbow.quaternion.setFromUnitVectors(down,point);
 l.hand.quaternion.premultiply(rotation.copy(l.elbow.quaternion).invert());
 l.elbow.quaternion.premultiply(rotation.copy(l.arm.quaternion).invert());
 l.arm.quaternion.premultiply(rotation.copy(chest.quaternion).invert());
}
export function keepsake(kit){
 const root=kit.getObjectByName('explorer').clone(true);
 for(const name of ['glider','paraglider','paramotor'])root.getObjectByName('explorer-'+name)?.removeFromParent();
 const actor=installExplorerSkin({root});
 // Set the bag down by the folded bedding. Only the private camp
 // actor is undressed. Remote players and the shared rig keep their kit.
 const gear=trailCoat([actor]);
 gear.unpack();
 const bag=gear.pack;
 if(bag){
  const g=bag.geometry,{regions:r,splitStart,parents}=actor.rig.scarf.userData;
  const seam=g.index.array.findIndex(i=>(i<splitStart?i:parents[i-splitStart])>=r.roll);
  if(seam>g.drawRange.start)g.setDrawRange(g.drawRange.start,seam-g.drawRange.start);
  // Ease the two unfastened tabs back against the top of the sack.
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const k=i<splitStart?i:parents[i-splitStart];
   if((k>=r.tabL&&k<r.tabL+56||k>=r.tabR&&k<r.tabR+56)&&p.getY(i)>1.34){
    const f=MathUtils.smoothstep(p.getY(i),1.34,1.411);
    p.setY(i,p.getY(i)-.048*f);p.setZ(i,p.getZ(i)+.103*f);
   }
  }
  gear.shelf.name='Camp satchel';
 }
 // Borrow the local coat, including its dye and cloth shader. Remote
 // visitor colours and the shared art kit must stay untouched.
 const dyed=[];
 root.traverse(o=>{if(o.material?.name==='actor-cloth')dyed.push(o)});
 root.name='Explorer at dusk';
 const r=actor.rig;
 let cone;
 function rest(){
  if(cone)cone.position.set(0,0,0);
  cone=null;root.removeFromParent();gear.shelf.removeFromParent();
 }
 function pose(room,t,quiet,coat){
  if(root.parent!==room.g){
   rest();room.g.add(root);cone=room.contents[3];
   if(room.blanket&&bag){
    gear.shelf.position.set(-.166,room.bagFloor,-.508);
    gear.shelf.quaternion.copy(room.bagSlope);
    room.g.add(gear.shelf);
   }
  }
  if(coat)for(const mesh of dyed)mesh.material=coat;
  if(quiet)t=3.6;
  const lower=ease(.42,1.88,t),release=ease(2,2.39,t),back=ease(2.31,3.37,t);
  const lift=1-lower;
  const breathe=quiet?0:.008*Math.sin(t*2.8);
  const tilt=.34+.53*lower-.47*back+breathe;
  const base=room.floor;
  root.quaternion.copy(room.slope||slope.identity());
  slope.copy(root.quaternion).invert();
  root.position.set(0,-.529,0).applyQuaternion(root.quaternion);
  root.position.x+=.297;root.position.y+=base;root.position.z+=.265;
  r.chest.rotation.x=tilt;
  r.head.rotation.set(.043-.264*lower-.083*back,.14+.08*lower-.915*ease(2.69,3.56,t),-.063+.049*lower);
  r.wrap?.(r.head.rotation.x);
  blink(r.eyes,t,0,quiet);express(r,t,.35,0,0,0,0,quiet);
  r.face.morphTargetInfluences[2]=.11+.52*ease(1.6,2.54,t);
  for(let i=0;i<2;i++){
   const chain=r.ties[i];
   for(let j=0;j<chain.length;j++){
    const wave=quiet?0:.018*Math.sin(3*t-.51*j+i);
    chain[j].rotation.set((j===0?.12:j===1?-.21:0)+wave,(i?1:-1)*(j===0?.21:-.046),j===0?(i?.18:-.16):0);
   }
  }
  cone.position.set(-.021*lift,.32*lift+.017*Math.sin(Math.PI*lower),-.03*lift);
  const cx=.343+cone.position.x,cy=room.pine+cone.position.y,cz=.831+cone.position.z;
  for(let i=0;i<2;i++){
   const l=r.sides[i],s=i?1:-1;
   l.leg.rotation.set(-.55,0,s*.085);
   l.knee.rotation.set(2.406,0,0);
   l.ankle.rotation.x=.19;
   const loosen=ease(2.025+i*.05,2.41+i*.05,t);
   l.hand.rotation.set(-1.149+.32*release-.19*back,s*.008,-s*.083);
   l.hand.quaternion.premultiply(slope);
   l.knuckle.rotation.z=s*(.561+.16*loosen-.37*back);
   l.tip.rotation.z=s*(.66+.28*loosen-.42*back);
   l.tip.children[0].rotation.z=-s*.262*(1-loosen);
   l.tip.children[2].rotation.z=-s*.164*(1-loosen);
   l.thumb.rotation.set(-.466,s*.136,s*(.865-.54*loosen));
   target.set(cx+s*(.1265+.1375*release-.079*back),
    cy+.163+.236*back,cz-.08-.219*back).sub(root.position).applyQuaternion(slope);
   aim(l,r.chest,target.x,target.y,target.z,s);
  }
 }
 return {actor,pose,rest,dispose(){rest();gear.dispose();disposeExplorerSkin(actor)}};
}
