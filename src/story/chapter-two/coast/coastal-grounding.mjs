import * as T from '../../../../vendor/three.module.min.js';

// The Blender ravine batches ten stones and branching corals by material.
// Recover disconnected islands so rigid pieces follow the actual seabed instead
// of stretching, or carrying the entire ten-metre assembly on one tangent plane.
export function geometryIslands(geometry){
 const a=geometry.attributes.position,parents=Array.from({length:a.count},(_,i)=>i),weld=new Map();
 const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;};
 const unite=(a,b)=>{parents[find(b)]=find(a);};
 for(let i=0;i<a.count;i++){const key=[a.getX(i),a.getY(i),a.getZ(i)].map(n=>Math.round(n*1e5)).join(',');if(weld.has(key))unite(i,weld.get(key));else weld.set(key,i);}
 const index=geometry.index;for(let i=0;i<(index?.count||a.count);i+=3){const x=index?index.getX(i):i,y=index?index.getX(i+1):i+1,z=index?index.getX(i+2):i+2;unite(x,y);unite(x,z);}
 const groups=new Map();for(let i=0;i<a.count;i++){const root=find(i);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(i);}return [...groups.values()];
}
export function coastalPieces(geometry,toFrame,coral=false){
 const islands=geometryIslands(geometry);if(!coral)return islands;
 // A branched coral has disconnected cylinder caps in the export. Join stems
 // sharing a root, not neighbouring plants, before applying a rigid placement.
 const clusters=[],point=new T.Vector3(),a=geometry.attributes.position;
 for(const vertices of islands){let low=Infinity;for(const i of vertices){point.fromBufferAttribute(a,i).applyMatrix4(toFrame);low=Math.min(low,point.y);}const root=new T.Vector3();let count=0;
  for(const i of vertices){point.fromBufferAttribute(a,i).applyMatrix4(toFrame);if(point.y<low+.12){root.add(point);count++;}}root.divideScalar(count);
  const cluster=clusters.find(c=>Math.hypot(c.root.x-root.x,c.root.z-root.z)<.3&&Math.abs(c.root.y-root.y)<.15);
  if(cluster)cluster.vertices.push(...vertices);else clusters.push({root,vertices:[...vertices]});
 }
 return clusters.map(c=>c.vertices);
}
export async function groundCoastalRavine(model,ground,yieldControl=null){
 if(!ground)return {geometries:[],pieces:[]};
 model.updateMatrixWorld(true);const frame=model.matrixWorld.clone(),inverseFrame=frame.clone().invert(),oldUp=new T.Vector3().setFromMatrixColumn(frame,1).normalize(),result={geometries:[],pieces:[]};
 const meshes=[];model.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
 for(const mesh of meshes){
  const geometry=mesh.geometry.clone(),position=geometry.attributes.position,normal=geometry.attributes.normal,world=mesh.matrixWorld.clone(),inverse=world.clone().invert(),normalToWorld=new T.Matrix3().getNormalMatrix(world),normalToLocal=new T.Matrix3().getNormalMatrix(inverse);
  const point=new T.Vector3(),direction=new T.Vector3();
  const coral=mesh.name.includes('coral');
  for(const vertices of coastalPieces(geometry,inverseFrame.clone().multiply(world),coral)){
   const bounds=new T.Box3();for(const i of vertices){point.fromBufferAttribute(position,i).applyMatrix4(world).applyMatrix4(inverseFrame);bounds.expandByPoint(point);}
   const base=new T.Vector3((bounds.min.x+bounds.max.x)/2,bounds.min.y,(bounds.min.z+bounds.max.z)/2);if(coral){const root=new T.Vector3();let count=0;for(const i of vertices){point.fromBufferAttribute(position,i).applyMatrix4(world).applyMatrix4(inverseFrame);if(point.y<bounds.min.y+.12){root.add(point);count++;}}base.x=root.x/count;base.z=root.z/count;}const oldBase=base.clone().applyMatrix4(frame),up=oldBase.clone().normalize(),rotation=new T.Quaternion().setFromUnitVectors(oldUp,up),seat=new T.Vector3().fromArray(ground.sample(up.toArray()).position);
   // Seat the whole footprint. A centre-only sample leaves uphill corners floating.
   let lower=0;
   for(const x of coral?[base.x-.08,base.x,base.x+.08]:[bounds.min.x,base.x,bounds.max.x])for(const z of coral?[base.z-.08,base.z,base.z+.08]:[bounds.min.z,base.z,bounds.max.z]){
    point.set(x,base.y,z).applyMatrix4(frame).sub(oldBase).applyQuaternion(rotation).add(seat);direction.copy(point).normalize();const surface=ground.sample(direction.toArray());
    lower=Math.max(lower,(point.length()-Math.hypot(...surface.position)+.06)/Math.max(.2,up.dot(direction)));
   }
   seat.addScaledVector(up,-lower);
   for(const i of vertices){
    point.fromBufferAttribute(position,i).applyMatrix4(world).sub(oldBase).applyQuaternion(rotation).add(seat).applyMatrix4(inverse);position.setXYZ(i,point.x,point.y,point.z);
    if(normal){point.fromBufferAttribute(normal,i).applyMatrix3(normalToWorld).normalize().applyQuaternion(rotation).applyMatrix3(normalToLocal).normalize();normal.setXYZ(i,point.x,point.y,point.z);}
   }
   result.pieces.push({mesh:mesh.name,vertices:vertices.length,correction:seat.clone().sub(oldBase).dot(up),normal:up.toArray()});
   if(yieldControl&&result.pieces.length%4===0)await yieldControl();
  }
  position.needsUpdate=true;if(normal)normal.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();mesh.geometry=geometry;result.geometries.push(geometry);
 }
 return result;
}
