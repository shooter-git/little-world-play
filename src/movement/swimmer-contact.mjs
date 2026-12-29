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
 // Refit moving details in their parent's space. Scarf and fingertips
 // still contribute their full bounds without a terrain query per joint.
 const folds=[],box=new Box3(),transform=new Matrix4();
 function fold(node,children){
  const hull=groups.get(node);
  if(!hull)return;
  const parts=[];
  for(const child of children)if(groups.has(child)){
   parts.push({node:child,b:groups.get(child)});groups.delete(child);
  }
  if(parts.length)folds.push({node,hull,rest:hull.clone(),parts});
 }
 fold(actor.rig?.chest,(actor.rig?.ties||[]).flat());
 const ends=folds[0]; // Only refit the loose ends while visible.
 for(const l of actor.rig?.sides||[])if(l.tip)fold(l.tip,l.tip.children);
 const bounds=[...groups].map(([node,b])=>({node,points:Array.from({length:8},()=>new Vector3())}));
 function corners({points},b){
  for(let i=0;i<8;i++)points[i].set(i&4?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&1?b.max.z:b.min.z);
 }
 for(const item of bounds)corners(item,groups.get(item.node));
 for(const f of folds)f.bound=bounds.find(b=>b.node===f.node);
 function refit(){
  for(const f of folds){
   inverse.copy(f.node.matrixWorld).invert();
   f.hull.copy(f.rest);
   const trim=actor.trim?.geometry;
   if(f!==ends||!trim||trim.drawRange.count>=trim.index.count)for(const {node,b} of f.parts){
    transform.multiplyMatrices(inverse,node.matrixWorld);
    f.hull.union(box.copy(b).applyMatrix4(transform));
   }
   corners(f.bound,f.hull);
  }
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
  if(!active){offset=0;return 0;}up.fromArray(normal);root.updateMatrixWorld(true);refit();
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
