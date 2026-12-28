import * as T from '../../../vendor/three.module.min.js';

// A sculpt authored on a flat workbench. Evaluate each section against
// the rendered triangle grid once, before any culling or detail changes.
export function fitBankRoots(chunk,scene,source,ground){
 if(!source||!ground?.radiusAt)return;
 const roots=[];
 for(const matrix of chunk.matrices){
  const fit=chunk.coppice.get(matrix);
  if(Math.hypot(fit[2],fit[3])>25.4)roots.push(matrix);
 }
 if(!roots.length)return;
 const model=source.geometry,{position,uv,color}=model.attributes;
 const size=position.count,total=size*roots.length,indices=model.index.array;
 const geo=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(new Float32Array(total*3),3);
 const brush=new T.Float32BufferAttribute(new Float32Array(total*2),2);
 const paint=new T.Uint8BufferAttribute(new Uint8Array(total*color.itemSize),color.itemSize,true);
 const centre=new T.Vector3(),up=new T.Vector3(),side=new T.Vector3(),travel=new T.Vector3();
 const v=new T.Vector3(),axis=[];
 for(const [slot,m] of roots.entries()){
  centre.setFromMatrixPosition(m);
  up.copy(centre).normalize();
  travel.fromArray(ground.sample(up.toArray()).normal).projectOnPlane(up).normalize();
  side.crossVectors(up,travel);
  const scale=m.getMaxScaleOnAxis();
  const skew=Math.sin(centre.x*.9+centre.y*.6)*.33;
  const run=1.05-.48*Math.hypot(...chunk.coppice.get(m).subarray(2))/127;
  for(let i=0;i<size;i++){
   const at=slot*size+i,x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   // The upper splice lies inside the trunk. Roots peel apart on the
   // outer bank. The buried tips still follow the fall line at bends.
   const stem=T.MathUtils.smoothstep(z,.08,.72);
   v.copy(centre).addScaledVector(side,(x+skew*z*stem)*scale).addScaledVector(travel,z*scale*run);
   const d=v.length();
   const floor=ground.radiusAt(v.normalize().toArray(axis));
   v.multiplyScalar(T.MathUtils.lerp(d,floor,stem)+(y-stem*.071)*scale);
   xyz.setXYZ(at,v.x,v.y,v.z);
   brush.setXY(at,uv.getX(i),uv.getY(i));
   paint.copyAt(at,color,i);
  }
 }
 geo.setAttribute('position',xyz);geo.setAttribute('uv',brush);geo.setAttribute('color',paint);
 const buffer=new T.BufferAttribute(new Uint16Array(indices.length*roots.length),1).setUsage(T.DynamicDrawUsage);
 function put(slot,offset){
  for(let j=0;j<indices.length;j++)buffer.array[offset+j]=slot*size+indices[j];
 }
 for(let i=0;i<roots.length;i++)put(i,indices.length*i);
 geo.setIndex(buffer);
 geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,source.material);
 mesh.name='Clover · Bank roots';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
 mesh.visible=false;scene.add(mesh);
 const cost=indices.length/3;
 let last=0;
 chunk.bank={mesh,roots,cost,count:0,
  shown(matrix){const i=roots.indexOf(matrix);return i>=0&&!!(last&(1<<i))},
  select(near){
   let mask=0,count=0;
   for(let i=0;i<roots.length;i++)if(near.includes(roots[i])){
    mask|=1<<i;count++;
   }
   if(mask!==last){
    let n=0;
    for(let i=0;i<roots.length;i++)if(mask&(1<<i)){put(i,n);n+=indices.length;}
    if(n){
     buffer.clearUpdateRanges();buffer.addUpdateRange(0,n);buffer.needsUpdate=true;
    }
    mesh.visible=!!n;geo.setDrawRange(0,n);last=mask;this.count=count;
   }
   return count*cost;
  }
 };
}
