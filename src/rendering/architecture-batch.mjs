import * as T from '../../vendor/three.module.min.js';

// Bake static, opaque solids by finish at kit scale, retaining the exact
// source triangles for the camera. Doors, wheels and breakable seals stay live.
export function batchArchitecture(root,moving){
 // The two rotating dials and their matching bases keep their LOD nodes.
 if(root.children.some(o=>o.name.endsWith('-outer'))||root.getObjectByName('mill-base')||root.getObjectByName('dawnwell-court')||root.getObjectByName('solstice-court')||root.getObjectByName('meridian-dial')||root.getObjectByName('burl-cabinet'))return;
 const groups=new Map();
 root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert();
 function visit(part){
  if(part===moving||!part.visible||part.name.includes('-details-'))return;
  const m=part.material,a=part.geometry?.attributes;
  if(part.isMesh&&!part.isSkinnedMesh&&m?.isMeshStandardMaterial&&
   !m.transparent&&!m.map&&!m.normalMap&&!m.alphaTest&&!m.emissiveMap&&a?.normal){
   const program=m.customProgramCacheKey(),architecture=program.startsWith('natural-architecture-');
   if(architecture||m.onBeforeCompile===T.Material.prototype.onBeforeCompile){
    const key=[program,m.side,m.metalness,m.roughness,part.castShadow,part.receiveShadow].join('/');
    const group=groups.get(key)||[];groups.set(key,group);group.push(part);
   }
  }
  for(const c of part.children)visit(c);
 }
 for(const child of root.children)visit(child);
 for(const parts of groups.values()){
  if(parts.length<2)continue;
  const first=parts[0],base=first.material,architecture=base.customProgramCacheKey().startsWith('natural-architecture-');
  const n=parts.reduce((total,m)=>total+m.geometry.attributes.position.count,0);
  const geometry=new T.BufferGeometry(),positions=new Float32Array(n*3),normals=new Float32Array(n*3),colors=new Float32Array(n*3),extra=new Float32Array(n*3),original=architecture?new Float32Array(n*3):null;
  const indices=[],v=new T.Vector3();
  let offset=0;
  for(const part of parts){
   const {attributes:a,index}=part.geometry,m=part.material;
   const matrix=new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld);
   const normal=new T.Matrix3().getNormalMatrix(matrix);
   for(let i=0;i<a.position.count;i++){
    const k=(offset+i)*3;
    v.fromBufferAttribute(a.position,i);
    if(original)v.toArray(original,k);
    v.applyMatrix4(matrix).toArray(positions,k);
    v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(normals,k);
    if(m.vertexColors&&a.color)v.fromBufferAttribute(a.color,i);else v.set(1,1,1);
    colors[k]=v.x*m.color.r;colors[k+1]=v.y*m.color.g;colors[k+2]=v.z*m.color.b;
    m.emissive.toArray(extra,k);
    for(let j=0;j<3;j++)extra[k+j]*=m.emissiveIntensity;
   }
   const reverse=matrix.determinant()<0;
   for(let i=0;i<(index?.count??a.position.count);i++){
    const j=reverse&&i%3!==0?i+(i%3===1?1:-1):i;
    indices.push(offset+(index?index.getX(j):j));
   }
   offset+=a.position.count;
   // Keep children, transform nodes and any named anchors in place.
   if(part.children.length)part.layers.disableAll();else part.removeFromParent();
  }
  geometry.setIndex(indices);
  for(const [name,data] of Object.entries({position:positions,normal:normals,color:colors,localFinish:original,glowTint:extra}))
   if(data)geometry.setAttribute(name,new T.BufferAttribute(data,3));
  const material=base.clone();material.color.set(0xffffff);material.vertexColors=true;material.emissive.set(0);
  material.customProgramCacheKey=()=>base.customProgramCacheKey()+'/aven-static-1';
  material.onBeforeCompile=shader=>{
   base.onBeforeCompile(shader);
   shader.vertexShader='attribute vec3 localFinish,glowTint; varying vec3 vGlowTint;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvGlowTint=glowTint;')
    .replace('vStructurePosition=position;','vStructurePosition=localFinish;');
   shader.fragmentShader='varying vec3 vGlowTint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlowTint;');
  };
  const obj=new T.Mesh(geometry,material);obj.name=root.name+' · masonry';
  obj.castShadow=first.castShadow;obj.receiveShadow=first.receiveShadow;obj.matrixAutoUpdate=false;
  root.add(obj);
 }
}
