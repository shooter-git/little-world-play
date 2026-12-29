import {BufferGeometry,BufferAttribute,Mesh,Sphere,Vector3,Frustum,Matrix4,DynamicDrawUsage,FrontSide} from '../../../vendor/three.module.min.js';

// Reuse every vertex and its computed normal. Only the index lists are split.
// Whole triangles stay together even at a tile edge or a refined mountain cell.
// Three can now reject off-camera surfaces in the main camera and survey lens.
export function tileTerrain(source,columns=12,rows=6){
 const g=source.geometry,p=g.attributes.position,idx=g.index.array;
 const bins=Array.from({length:columns*rows},()=>[]);
 const vertex=new Vector3();
 for(let i=0;i<idx.length;i+=3){
  vertex.fromBufferAttribute(p,idx[i]).normalize();
  const col=Math.floor((Math.atan2(vertex.z,vertex.x)/Math.PI*.5+.5)*columns)%columns;
  const row=Math.min(rows-1,Math.floor(Math.acos(Math.max(-1,Math.min(1,vertex.y)))/Math.PI*rows));
  bins[row*columns+col].push(idx[i],idx[i+1],idx[i+2]);
 }
 const tiles=[];
 for(const ids of bins){
  if(!ids.length)continue;
  const geometry=new BufferGeometry();
  for(const [name,attribute] of Object.entries(g.attributes))geometry.setAttribute(name,attribute);
  geometry.setIndex(new BufferAttribute(new Uint32Array(ids),1));
  const bounds=new Sphere(),centre=bounds.center;
  for(const i of ids)centre.add(vertex.fromBufferAttribute(p,i));
  centre.multiplyScalar(1/ids.length);
  let r2=0;
  for(const i of ids)r2=Math.max(r2,centre.distanceToSquared(vertex.fromBufferAttribute(p,i)));
  bounds.radius=Math.sqrt(r2)+.01;geometry.boundingSphere=bounds;
  const mesh=new Mesh(geometry,source.material);
  mesh.receiveShadow=source.receiveShadow;mesh.matrixAutoUpdate=false;
  mesh.name=source.name+' '+tiles.length;
  tiles.push(mesh);
 }
 return tiles;
}


// Only the index buffer is streamed. Contact, normals and the refinement atlas
// keep the original geometry. Spherical bounds enclose every corner, even at
// the date line and at the stepped joints between mountain refinements.
export function createTerrainStream(source,columns=96,rows=48){
 const g=source.geometry,all=g.index.array,cells=tileTerrain(source,columns,rows);
 const geometry=new BufferGeometry(),visible=new Uint32Array(all.length);
 for(const [k,a] of Object.entries(g.attributes))geometry.setAttribute(k,a);
 const index=new BufferAttribute(visible,1).setUsage(DynamicDrawUsage);
 geometry.setIndex(index);
 const mesh=new Mesh(geometry,source.material);
 mesh.name=source.name;mesh.frustumCulled=false;mesh.receiveShadow=source.receiveShadow;mesh.matrixAutoUpdate=false;
 const frustum=new Frustum(),pv=new Matrix4(),unit=new Vector3(),eye=new Vector3();
 // The inner ball lies wholly inside every triangle, including the chasm.
 let radius=Infinity;
 for(const {geometry:t} of cells){
  const b=t.boundingSphere;
  radius=Math.min(radius,b.center.length()-b.radius);
 }
 for(const c of cells){
  const b=c.geometry.boundingSphere,d=b.center.length();
  c.axis=b.center.clone().normalize();
  c.arc=Math.acos(radius/(d+b.radius))+Math.asin(b.radius/d)+.004;
  c.cosArc=Math.cos(c.arc);c.sinArc=Math.sin(c.arc);c.selected=false;
 }
 // A face rejected by the GPU can also be skipped during streaming.
 // Pad its plane by the maximum camera travel before rebuilding the list
 // plus 5 cm for roundoff. This assumes the original, static world mesh.
 const a=new Vector3(),b=new Vector3(),v=new Vector3(),p=g.attributes.position;
 const planes=new Float32Array(all.length/3*4),last=new Vector3();
 let offset=0;
 for(const cell of cells){
  const ids=cell.geometry.index.array;
  cell.offset=offset;
  for(let i=0;i<ids.length;i+=3){
   a.fromBufferAttribute(p,ids[i]);
   b.fromBufferAttribute(p,ids[i+1]).sub(a);
   v.fromBufferAttribute(p,ids[i+2]).sub(a);
   b.cross(v).normalize();
   planes[offset++]=b.x;planes[offset++]=b.y;planes[offset++]=b.z;
   planes[offset++]=b.dot(a)-1.55;
  }
 }
 let full=false,filtered=false;
 function upload(length){
  geometry.setDrawRange(0,length);
  index.clearUpdateRanges();if(length)index.addUpdateRange(0,length);index.needsUpdate=true;
 }
 function restore(){if(!full){visible.set(all);upload(all.length);full=true;}}
 function update(camera){
  camera.updateMatrixWorld();
  // Use planet local coordinates for Aster's offset centre and for water
  // nested under the terrain. Bounds and visibility planes share this space.
  mesh.updateWorldMatrix(true,false);
  eye.copy(camera.position).applyMatrix4(pv.copy(mesh.matrixWorld).invert());
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld));
  const d=eye.length();
  if(d<=radius){restore();return;}
  unit.copy(eye).multiplyScalar(1/d);
  const ch=radius/d,sh=Math.sqrt(1-ch*ch);
  const filter=camera.isPerspectiveCamera&&mesh.material.side===FrontSide;
  let changed=full||filtered!==filter||(filter&&last.distanceToSquared(eye)>2.25);
  for(const c of cells){
   const hit=unit.dot(c.axis)>=ch*c.cosArc-sh*c.sinArc&&frustum.intersectsSphere(c.geometry.boundingSphere);
   if(hit!==c.selected){changed=true;c.selected=hit;}
  }
  if(!changed)return;
  let n=0;
  filtered=filter;last.copy(eye);
  const {x,y,z}=last;
  for(const c of cells)if(c.selected){
   const ids=c.geometry.index.array;
   if(!filter){visible.set(ids,n);n+=ids.length;continue;}
   for(let i=0,j=c.offset;i<ids.length;i+=3,j+=4){
    if(planes[j]*x+planes[j+1]*y+planes[j+2]*z<planes[j+3])continue;
    visible[n++]=ids[i];visible[n++]=ids[i+1];visible[n++]=ids[i+2];
   }
  }
  full=false;upload(n);
 }
 restore();return {mesh,update,restore,innerRadius:radius};
}
