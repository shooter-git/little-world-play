import {Group,Matrix4,Vector3,Quaternion,MathUtils} from '../../vendor/three.module.min.js';
// A child pivot keeps the camera-facing transform independent of the somersault.
export function installExplorerRoll(actor){
 const pivot=new Group();pivot.name='explorer-roll-pivot';pivot.position.y=.9;
 const children=[...actor.root.children];actor.root.add(pivot);for(const child of children){pivot.add(child);child.position.y-=.9;}
 actor.rollPivot=pivot;actor.rollSupport=[];actor.rollInverse=new Matrix4();actor.rollMatrix=new Matrix4();
 pivot.traverse(mesh=>{if(!mesh.isMesh)return;let parent=mesh;while(parent&&parent!==pivot){if(['explorer-glider','explorer-paraglider','explorer-paramotor'].includes(parent.name))return;parent=parent.parent;}
  if(mesh.geometry.attributes.position)actor.rollSupport.push(prepare(mesh));
 });
 return actor;
}
function prepare(mesh){
  const attribute=mesh.geometry.attributes.position;
  const points=new Float32Array(attribute.count*3);for(let i=0;i<attribute.count;i++){points[i*3]=attribute.getX(i);points[i*3+1]=attribute.getY(i);points[i*3+2]=attribute.getZ(i);}const skin=mesh.isSkinnedMesh?prepareSkin(mesh):null;
  // The satchel swings away from the shin. Its bind position can sit
  // several centimetres below the visible bag when rolling off the hip.
  const swing=mesh.morphTargetDictionary?.satchel;
  let pouch;
  if(swing!==undefined){
   const attr=mesh.geometry.morphAttributes.position[swing],indices=[];
   for(let i=0;i<attr.count;i++)if(attr.getX(i)||attr.getY(i)||attr.getZ(i))indices.push(i);
   pouch={attr,indices,swing};
  }
  return {mesh,points,skin,pouch};
}
// A coat without a pack keeps the bind positions, but draws a shorter
// index list. Cache the drawn vertices so hidden gear cannot carry weight.
const used=new WeakMap();
function coverage(geometry){
 const {index,drawRange,attributes}=geometry;
 if(!index)return null;
 let mask=used.get(geometry);
 if(mask?.index===index&&mask.start===drawRange.start&&mask.count===drawRange.count)return mask.drawn;
 const {start,count}=drawRange,stop=Math.min(index.count,start+count);
 const drawn=new Uint8Array(attributes.position.count);
 for(let i=start;i<stop;i++)drawn[index.getX(i)]=1;
 used.set(geometry,{index,start,count,drawn});
 return drawn;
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
function support(mesh,points,skin,local,lowest,drawn){
 if(!skin){
  const e=local.elements,x=e[1],y=e[5],z=e[9],w=e[13];
  for(let i=0;i<points.length;i+=3)if(!drawn||drawn[i/3])lowest=Math.min(lowest,x*points[i]+y*points[i+1]+z*points[i+2]+w);
  return lowest;
 }
 const {basis,ends,weights,rows,matrix}=skin;
 const {bones,boneInverses}=mesh.skeleton;
 // A skinned position is a weighted sum. Add the object translation
 // once afterwards, even if packed weights only sum to nearly one.

 local.multiply(mesh.bindMatrixInverse);
 const offset=local.elements[13];local.elements[13]=0;
 for(let i=0;i<bones.length;i++){
  const e=matrix.multiplyMatrices(local,bones[i].matrixWorld).multiply(boneInverses[i]).multiply(mesh.bindMatrix).elements;
  basis[4*i]=e[1];basis[4*i+1]=e[5];basis[4*i+2]=e[9];basis[4*i+3]=e[13];
 }
 for(let i=0,j=0,k=0;i<ends.length;i++,j+=3){
  if(drawn&&!drawn[i]){k=ends[i];continue;}
  const x=points[j],y=points[j+1],z=points[j+2];
  let yLocal=offset;
  for(;k<ends[i];k++){
   const n=rows[k];
   yLocal+=(basis[n]*x+basis[n+1]*y+basis[n+2]*z+basis[n+3])*weights[k];
  }
  lowest=Math.min(lowest,yLocal);
 }
 return lowest;
}
// Flight cases stream in after the rig is bound. Each stowed model is
// rigid during a roll. Share its support vertices by geometry so a change
// of equipment or companion detail cannot leave the previous case behind.
const foldedPoints=new WeakMap();
function casePoints(mesh){
 const g=mesh.geometry;
 let points=foldedPoints.get(g);
 if(!points){
  const p=g.attributes.position;
  points=!p.isInterleavedBufferAttribute&&!p.normalized&&p.itemSize===3?p.array:prepare(mesh).points;
  foldedPoints.set(g,points);
 }
 return points;
}
// Work in the tangent frame of the triangle supporting the player.
// The camera and physics keep their radial up. The roll aligns to the
// slope as the knees load, then unwinds in time for independent boot IK.
const up=new Vector3(0,1,0),radial=new Vector3(),normal=new Vector3(),axis=[];
const inverse=new Quaternion(),tilt=new Quaternion(),frame=new Matrix4();
function slopeFrame(actor,ground){
 const {root,rollPivot:pivot}=actor;
 const radius=root.position.length();
 radial.copy(root.position).normalize();
 const hit=ground.footing(radial.toArray(axis),radius);
 normal.fromArray(hit.normal).normalize();
 const cosine=normal.dot(radial);
 // Never stand on a wall or catch the deck while rolling below it.
 if(cosine<.67||Math.abs(Math.hypot(...hit.position)-radius)>.25)return 0;
 inverse.copy(root.quaternion).invert();
 normal.applyQuaternion(inverse);
 tilt.setFromUnitVectors(up,normal);
 const t=1-actor.rollRemaining/actor.rollDuration;
 const load=MathUtils.smoothstep(t,0,.158);
 const rise=MathUtils.smoothstep(t,.59,.83);
 frame.makeRotationFromQuaternion(tilt).transpose();
 tilt.slerp(identity,1-load*(1-rise));
 pivot.quaternion.premultiply(tilt);
 return cosine;
}
const identity=new Quaternion();
export function applyExplorerRoll(actor,ground){
 const pivot=actor.rollPivot;if(!pivot)return;
 // Preserve the flight solver's shoulder-pivot offset on wing release.
 // Remove last frame's shift even on a cancelled roll or teleport.
 if(actor.rollShift||actor.rollReach){
  if(!(actor.coastPitch||actor.coastBank))pivot.position.z=(actor.rollMount?.z||0)+(actor.rollReach||0);
  actor.rollShift=actor.rollReach||0;
 }
 pivot.rotation.set((actor.rollAngle||0)+(actor.dropPitch||0)+(actor.coastPitch||0),actor.rollTwist||0,(actor.rollBank||0)+(actor.dropBank||0)+(actor.coastBank||0));
 if(!(actor.rollRemaining>0))return;
 // Rotate the single support row instead of projecting every vertex twice.
 const slope=ground?.footing?slopeFrame(actor,ground):0;
 actor.root.updateMatrixWorld(true);actor.rollInverse.copy(actor.root.matrixWorld).invert();let lowest=Infinity;
 if(slope)actor.rollInverse.premultiply(frame);
 const suit=actor.partySuit;
 const supports=suit?.low?.visible?(suit.rollSupport??=[prepare(suit.low)]):actor.rollSupport;
 for(const {mesh,points,skin,pouch} of supports){
  const g=mesh.geometry;
  const partial=mesh===suit?.low||mesh.worn||suit?.simplified||g.drawRange.count<g.index?.count;
  const drawn=partial?coverage(g):null;
  if(pouch){
   const {attr,indices,swing}=pouch,p=mesh.geometry.attributes.position,t=mesh.morphTargetInfluences[swing];
   for(let j=0;j<indices.length;j++){
    const i=indices[j];
    points[i*3]=p.getX(i)+t*attr.getX(i);
    points[i*3+1]=p.getY(i)+t*attr.getY(i);
    points[i*3+2]=p.getZ(i)+t*attr.getZ(i);
   }
  }
  lowest=support(mesh,points,skin,actor.rollMatrix.multiplyMatrices(actor.rollInverse,mesh.matrixWorld),lowest,drawn);
 }
 const kit=actor.flightCase;
 if(kit?.visible&&!actor.deployment){
  lowest=support(kit,casePoints(kit),null,actor.rollMatrix.multiplyMatrices(actor.rollInverse,kit.matrixWorld),lowest,coverage(kit.geometry));
 }
 if(Number.isFinite(lowest))actor.bodyOffset=-lowest/(slope||1);
}
