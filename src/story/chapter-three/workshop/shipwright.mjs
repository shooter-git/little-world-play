import * as T from '../../../../vendor/three.module.min.js';

// The Blender launch collection shares one four-quadrant hand-painted atlas.
// Collapse rigid shells only. Keep the optional cooler, each detachable drive,
// named empties, armatures, forming stock and payload mechanisms independent.
const shells=new Set(['wayfarer-frame','wayfarer-drive','wayfarer-cabin',
 'wayfarer-hatch','wayfarer-cooler','journey-instruments','journey-yard',
 'tidal-works','ridge-station','route-marker','aster-shore','shore-receiver',
 'forming-jig','loaded-cradle','launch-marks','suspended-nose','condenser-load']);
export function plateShell(root,name){
 if(name==='drive-plume'||name==='ridge-station'||name==='suspended-nose'||name==='tidal-works'||name==='condenser-load'){
  root.traverse(p=>{if(p.userData.detail)p.visible=p.userData.detail==='near';});
  if(name==='drive-plume'||root.getObjectByName('crossbeam')||root.getObjectByName('kestrel')||root.getObjectByName('bellglass')||root.getObjectByName('tidehouse'))return root;
 }
 if(!shells.has(name))return root;
 if(name.startsWith('wayfarer-')&&root.getObjectByName('voyager-'+name.slice(9))){
  root.traverse(p=>{if(p.isMesh){p.visible=p.userData.detail!=='far';p.receiveShadow=true;}});
  return root;
 }
 const parts=[];
 root.updateWorldMatrix(true,true);
 root.traverse(p=>{
  const a=p.geometry?.attributes,m=p.material;
  if(p.isMesh&&!p.isSkinnedMesh&&!p.children.length&&p.visible&&m?.name?.startsWith('journey-')
    &&m.isMeshStandardMaterial&&!m.transparent&&a?.uv&&a.normal)parts.push(p);
 });
 const stock=parts.find(p=>p.material.map)?.material;
 if(parts.length<2||!stock)return root;
 const count=parts.reduce((sum,p)=>sum+p.geometry.attributes.position.count,0);
 const positions=new Float32Array(3*count),normals=new Int8Array(3*count),uv=new Float32Array(2*count);
 const tints=new Float32Array(3*count),metal=new Uint8Array(2*count),order=[];
 const inverse=root.matrixWorld.clone().invert(),v=new T.Vector3();
 let offset=0;
 const retired=new Set(),materials=new Set(),maps=new Set();
 for(const p of parts){
  const m=p.material,{attributes:a,index}=p.geometry;
  const local=new T.Matrix4().multiplyMatrices(inverse,p.matrixWorld),normal=new T.Matrix3().getNormalMatrix(local);
  const flipped=local.determinant()<0;
  for(let i=0;i<a.position.count;i++){
   const j=offset+i;
   v.fromBufferAttribute(a.position,i).applyMatrix4(local).toArray(positions,3*j);
   v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);
   normals[j*3]=Math.round(v.x*127);normals[j*3+1]=Math.round(v.y*127);normals[j*3+2]=Math.round(v.z*127);
   uv[2*j]=a.uv.getX(i);uv[2*j+1]=a.uv.getY(i);
   m.color.toArray(tints,j*3);
   metal[2*j]=m.map?255:0;metal[2*j+1]=Math.round(255*m.roughness);
  }
  for(let i=0;i<(index?.count??a.position.count);i++){
   const k=flipped&&i%3!==0?i+(i%3===1?1:-1):i;
   order.push(offset+(index?index.getX(k):k));
  }
  offset+=a.position.count;
  retired.add(p.geometry);materials.add(m);if(m.map&&m.map!==stock.map)maps.add(m.map);
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(order);
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 geometry.setAttribute('normal',new T.BufferAttribute(normals,3,true));
 geometry.setAttribute('color',new T.BufferAttribute(tints,3));
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 geometry.setAttribute('plate',new T.BufferAttribute(metal,2,true));
 const material=new T.MeshStandardMaterial({map:stock.map,side:stock.side,vertexColors:true,roughness:1});
 material.name='Wayfarer · enamel and copper';
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 plate;varying vec2 vPlate;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vPlate=plate;
  `);
  s.fragmentShader='varying vec2 vPlate;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 pigment=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=mix(vec3(1.),pigment,vPlate.x);
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=vPlate.y;
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*mix(.12,.039,vPlate.y);
  `);
 };
 const shell=new T.Mesh(geometry,material);
 shell.name=name+' · plated';shell.receiveShadow=true;
 for(const p of parts)p.removeFromParent();
 root.add(shell);
 // A named socket or an animated child may still use one of the source assets.
 root.traverse(p=>{
  retired.delete(p.geometry);
  materials.delete(p.material);
  maps.delete(p.material?.map);
 });
 for(const x of retired)x.dispose();for(const x of materials)x.dispose();for(const x of maps)x.dispose();
 return root;
}
