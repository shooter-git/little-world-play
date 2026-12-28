import {placeLamp} from '../story/chapter-one/shell/tide-lantern.mjs';
import {Box3,Matrix4,Vector3} from '../../vendor/three.module.min.js';
// Small articulated bounds, built once from the same meshes/bones that draw the hero.
// Do not include folded flight equipment. Cloth is enclosed by both influencing
// bone boxes: a skinned vertex is a convex combination of these transformed points.
export function createSwimmerContact(actor){
 const root=actor.root,groups=new Map(),v=new Vector3(),inverse=new Matrix4();root.updateMatrixWorld(true);
 const add=(node,point)=>{if(!groups.has(node))groups.set(node,new Box3());groups.get(node).expandByPoint(point);};
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(let p=mesh;p&&p!==root;p=p.parent)if(/glider|paramotor|paraglider/.test(p.name))return;
  const positions=mesh.geometry.attributes.position;
  if(mesh.isSkinnedMesh){
   const indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;
   for(let i=0;i<positions.count;i++)for(let j=0;j<4;j++)if(weights.getComponent(i,j)>0){const k=indices.getComponent(i,j);v.fromBufferAttribute(positions,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(mesh.skeleton.boneInverses[k]);add(mesh.skeleton.bones[k],v);}
  }else{
   let node=mesh.parent;while(node.parent&&node!==root&&!/^explorer-(head|chest|hand-[LR]|ankle-[LR])$/.test(node.name))node=node.parent;
   inverse.copy(node.matrixWorld).invert().multiply(mesh.matrixWorld);
   for(let i=0;i<positions.count;i++)add(node,v.fromBufferAttribute(positions,i).applyMatrix4(inverse));
  }
 });
 // Fold the two loose tails into the existing torso envelope. The local
 // boxes still follow all eight joints, without 64 more seabed queries.
 const silk=[],chest=actor.rig?.chest,rest=groups.get(chest)?.clone();
 const box=new Box3(),transform=new Matrix4();
 if(rest)for(const chain of actor.rig.ties||[])for(const node of chain){
  if(groups.has(node)){silk.push({node,b:groups.get(node)});groups.delete(node);}
 }
 const bounds=[...groups].map(([node,b])=>({node,points:[...[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>new Vector3(x<0?b.min.x:b.max.x,y<0?b.min.y:b.max.y,z<0?b.min.z:b.max.z))))]}));
 const torso=bounds.find(b=>b.node===chest);
 function fitTails(){
  if(!silk.length)return;
  inverse.copy(chest.matrixWorld).invert();
  const hull=groups.get(chest).copy(rest);
  for(const {node,b} of silk){
   transform.multiplyMatrices(inverse,node.matrixWorld);
   hull.union(box.copy(b).applyMatrix4(transform));
  }
  for(let i=0;i<8;i++)torso.points[i].set(
   i&4?hull.max.x:hull.min.x,i&2?hull.max.y:hull.min.y,i&1?hull.max.z:hull.min.z);
 }
 // The lamp hangs outside the actor hierarchy. Probe the foot and belly
 // of its cage along with the hand to keep the grip intact on steep reefs.
 const lamp={matrix:new Matrix4()},centre=new Vector3(),rings=[];
 for(const [height,radius]of [[0,.155],[.19,.205]]){
  for(let i=0;i<8;i++)rings.push(new Vector3(Math.sin(i*Math.PI/4)*radius,height,Math.cos(i*Math.PI/4)*radius));
 }
 const litBounds=[...bounds,{node:lamp,points:rings}];
 lamp.matrixWorld=lamp.matrix;
 let probes=bounds.length*8;
 const up=new Vector3(),point=new Vector3(),direction=new Vector3();let offset=0;
 return {get offset(){return offset},get probeCount(){return probes},update(ground,normal,active,dt,lit=false){
  probes=bounds.length*8;
  if(!active){offset=0;return 0;}up.fromArray(normal);root.updateMatrixWorld(true);fitTails();
  const hand=lit&&actor.rig?.sides[1]?.hand;
  const support=hand?litBounds:bounds;
  if(hand){
   placeLamp(lamp,hand,up,centre);
   probes+=rings.length;
  }
  let required=0;
  // Radial correction changes the sampled direction slightly on a small planet.
  // Two passes keep the feet/head clear at triangle boundaries on steep slopes.
  for(let pass=0;pass<2;pass++){let extra=0;for(const {node,points}of support)for(const p of points){point.copy(p).applyMatrix4(node.matrixWorld).addScaledVector(up,required);direction.copy(point).normalize();const bed=ground.sample(direction.toArray()).position;const floor=Math.hypot(...bed)+(ground.diveLift?.(bed)||0);extra=Math.max(extra,(floor+.06-point.length())/Math.max(.5,up.dot(direction)));}required+=extra;if(extra<.001)break;}
  // Contact is immediate; release gradually, so arm kicks cannot bob the camera.
  offset=Math.max(required,offset*Math.exp(-Math.max(0,dt)*5));root.position.addScaledVector(up,offset);root.updateMatrixWorld(true);return offset;
 }};
}
