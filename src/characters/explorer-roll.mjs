import {Group,Matrix4} from '../../vendor/three.module.min.js';
// A child pivot keeps the camera-facing transform independent of the somersault.
export function installExplorerRoll(actor){
 const pivot=new Group();pivot.name='explorer-roll-pivot';pivot.position.y=.9;
 const children=[...actor.root.children];actor.root.add(pivot);for(const child of children){pivot.add(child);child.position.y-=.9;}
 actor.rollPivot=pivot;actor.rollSupport=[];actor.rollInverse=new Matrix4();actor.rollMatrix=new Matrix4();
 pivot.traverse(mesh=>{if(!mesh.isMesh)return;let parent=mesh;while(parent&&parent!==pivot){if(['explorer-glider','explorer-paraglider','explorer-paramotor'].includes(parent.name))return;parent=parent.parent;}
  const attribute=mesh.geometry.attributes.position;if(!attribute)return;
  const points=new Float32Array(attribute.count*3);for(let i=0;i<attribute.count;i++){points[i*3]=attribute.getX(i);points[i*3+1]=attribute.getY(i);points[i*3+2]=attribute.getZ(i);}const skin=mesh.isSkinnedMesh?prepareSkin(mesh):null;
  actor.rollSupport.push({mesh,points,skin});
 });
 return actor;
}
// In a roll only the component along local gravity is needed. A row
// per joint gives the exact skinned height without constructing the
// same transform once for every vertex of the gloves and boots.
function prepareSkin(mesh){
 const {skinIndex,skinWeight}=mesh.geometry.attributes;
 const bones=mesh.skeleton.bones.length;
 const weights=[],rows=[],vertices=[];
 for(let i=0;i<skinIndex.count;i++){
  for(let k=0;k<4;k++){
   const w=skinWeight.getComponent(i,k);
   if(!w)continue;
   rows.push(skinIndex.getComponent(i,k)*4);
   weights.push(w);
  }
  vertices.push(rows.length);
 }
 return {ends:new Uint32Array(vertices),rows:new Uint16Array(rows),
  weights:new Float64Array(weights),basis:new Float64Array(4*bones),matrix:new Matrix4()};
}
function support(mesh,points,skin,local,lowest){
 if(!skin){
  const e=local.elements,x=e[1],y=e[5],z=e[9],w=e[13];
  for(let i=0;i<points.length;i+=3)lowest=Math.min(lowest,x*points[i]+y*points[i+1]+z*points[i+2]+w);
  return lowest;
 }
 const {basis,ends,weights,rows,matrix}=skin;
 const {bones,boneInverses}=mesh.skeleton;
 local.multiply(mesh.bindMatrixInverse);
 for(let i=0;i<bones.length;i++){
  const e=matrix.multiplyMatrices(local,bones[i].matrixWorld).multiply(boneInverses[i]).multiply(mesh.bindMatrix).elements;
  basis[4*i]=e[1];basis[4*i+1]=e[5];basis[4*i+2]=e[9];basis[4*i+3]=e[13];
 }
 for(let i=0,j=0,k=0;i<ends.length;i++,j+=3){
  const x=points[j],y=points[j+1],z=points[j+2];
  let yLocal=0;
  for(;k<ends[i];k++){
   const n=rows[k];
   yLocal+=(basis[n]*x+basis[n+1]*y+basis[n+2]*z+basis[n+3])*weights[k];
  }
  lowest=Math.min(lowest,yLocal);
 }
 return lowest;
}
export function applyExplorerRoll(actor){
 const pivot=actor.rollPivot;if(!pivot)return;
 pivot.rotation.set((actor.rollAngle||0)+(actor.coastPitch||0),actor.rollTwist||0,(actor.rollBank||0)+(actor.coastBank||0));
 if(!(actor.rollRemaining>0))return;
 // Exact rigid-mesh support, only during the short roll: hats, pack and boots
 // stay above the local ground plane throughout the turn, in every hemisphere.
 actor.root.updateMatrixWorld(true);actor.rollInverse.copy(actor.root.matrixWorld).invert();let lowest=Infinity;
 for(const {mesh,points,skin} of actor.rollSupport){
  lowest=support(mesh,points,skin,actor.rollMatrix.multiplyMatrices(actor.rollInverse,mesh.matrixWorld),lowest);
 }
 if(Number.isFinite(lowest))actor.bodyOffset=-lowest;
}
