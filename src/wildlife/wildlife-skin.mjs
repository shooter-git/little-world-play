import * as T from '../../vendor/three.module.min.js';
import {natureUniforms} from '../art/natural-art.mjs';

// The Blender exports split ears, faces, legs and markings by material.
// Pack their original triangles into one weighted draw per animal. Each
// joint keeps its rest transform and animation. Species share geometry.
const fibres={
 deer:[0,1],fox:[1,1],'fur-white':[2,1],shell:[0,0],feather:[1,0],
 leather:[1,2],canvas:[2,2]
};
export function wildlifeFinish(atlas){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
 material.onBeforeCompile=s=>{
  s.uniforms.furMap={value:atlas};
  s.uniforms.coatDay=natureUniforms.natureDay;
  s.vertexShader='attribute vec3 marking;attribute vec3 coat;varying vec3 vCoat,vFur;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vColor.rgb*=marking;vCoat=coat;vFur=position*6.;`);
  s.fragmentShader='uniform float coatDay;uniform sampler2D furMap;varying vec3 vCoat,vFur;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 axis=abs(cross(dFdx(vFur),dFdy(vFur)));
   axis/=max(.000001,dot(axis,vec3(1.)));
   vec2 tile=vCoat.xy/3.+.008;
   vec3 grain=texture2D(furMap,tile+fract(vFur.yz)*.317).rgb*axis.x+
     texture2D(furMap,tile+fract(vFur.xz)*.317).rgb*axis.y+
     texture2D(furMap,tile+fract(vFur.xy)*.317).rgb*axis.z;
   diffuseColor.rgb*=mix(1.,.75+.5*clamp(dot(grain,vec3(.47,1.55,.16)),0.,1.),vCoat.z);
  `).replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.075+.27*edge*edge);
   // Cool reflected sky on the stag, strongest along the velvet, ears
   // and the lower legs against the dark ground. Preserve dark pupils.
   float dusk=(1.-smoothstep(.02,.36,coatDay))*step(.99,vCoat.y)*(1.-step(.5,vCoat.x));
   float sky=.051+.41*edge*edge;
   float bounce=smoothstep(.014,.19,diffuseColor.r);
   outgoingLight+=dusk*sky*(vec3(.095,.158,.24)*(.48+.52*bounce)+diffuseColor.rgb*vec3(.68,.95,1.15));
   #include <opaque_fragment>`);
 };
 return material;
}

function bake(root,parts){
 // Only near heads carry the painted blink. The shared geometry keeps
 // the same bone order and draw count. Each animal controls its own timing.
 const lids=parts.some(p=>p.geometry.attributes._lid)?[]:null;
 const position=[],normal=[],color=[],marking=[],coat=[],ids=[],indices=[],weights=[];
 // Flexion channels are front left, front right, back left, back right.
 // Resolve by joint name once so mesh traversal order cannot swap a stride.
 const legs=root.name==='deer'?['L','R','back-L','back-R'].map(suffix=>
  parts.findIndex(part=>part.parent.name==='deer-leg-'+suffix)):null;
 const inv=root.matrixWorld.clone().invert(),v=new T.Vector3();
 for(const [bone,m] of parts.entries()){
  const g=m.geometry,offset=position.length/3,local=inv.clone().multiply(m.matrixWorld);
  const n=new T.Matrix3().getNormalMatrix(local),tile=fibres[m.material.name.replace(/^actor-/,'')];
  for(let i=0;i<g.attributes.position.count;i++){
   v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(local).toArray(position,position.length);
   if(lids){
    const key=g.attributes._lid;
    if(key)lids.push((key.getX(i)*255-128)*.0005,(key.getY(i)*255-128)*.0005,(key.getZ(i)*255-128)*.0005);
    else lids.push(0,0,0);
   }
   v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(n).toArray(normal,normal.length);
   m.material.color.toArray(color,color.length);
   const paint=g.attributes.color;
   if(paint)marking.push(paint.getX(i),paint.getY(i),paint.getZ(i));else marking.push(1,1,1);
   coat.push(tile?.[0]||0,tile?.[1]||0,tile?1:0);
   const flex=g.attributes._flex;
   let leg=0,share=0;
   if(flex&&legs)for(let channel=0;channel<4;channel++){
    const amount=flex.getComponent(i,channel);
    if(amount>0){leg=legs[channel];share=amount;break;}
   }
   ids.push(bone,leg,0,0);weights.push(1-share,share,0,0);
  }
  for(const index of g.index.array)indices.push(index+offset);
 }
 const g=new T.BufferGeometry();
 for(const [key,list] of Object.entries({position,normal,color,coat,marking}))g.setAttribute(key,new T.Float32BufferAttribute(list,3));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 if(lids){
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.Float32BufferAttribute(lids,3)];
 }
 g.setIndex(indices);g.computeBoundingSphere();return g;
}
export function bindWildlife(root,material,cache,wardrobe){
 root.updateMatrixWorld(true);
 const parts=[];root.traverse(o=>{if(o.isMesh)parts.push(o);});
 const key=root.name;
 if(!cache.has(key))cache.set(key,bake(root,parts));
 // Same skeleton and binding order, distinct painted surfaces. Bake once
 // per herd, avoiding per-animal duplicate buffers even when views differ.
 const wood=key+'-wood';
 if(wardrobe&&!cache.has(wood)){
  const distant=parts.map(m=>({
   geometry:wardrobe.getObjectByName(m.name+'-wood').geometry,
   matrixWorld:m.matrixWorld,material:m.material,parent:m.parent
  }));
  cache.set(wood,bake(root,distant));
 }
 const geometry=cache.get(key),joints=parts.map(p=>p.parent);
 // Keep the paws in the hillside frame. The spine can counter-roll above
 // them without a second draw or any change to the shared bind geometry.
 if(key==='fox'&&root.getObjectByName('fox-head')&&joints.includes(root)){
  const spine=new T.Group();
  spine.name='fox-spine';
  root.add(spine);
  for(const node of [...root.children]){
   if(node.name==='fox-head'||node.name==='fox-tail'){
    // Identity bind frame preserves rest positions for pre-bound joints.
    spine.add(node);
   }
  }
  for(let i=0;i<joints.length;i++)if(joints[i]===root)joints[i]=spine;
 }
 for(const p of parts)p.removeFromParent();
 const mesh=new T.SkinnedMesh(geometry,material);
 mesh.name=key+'-coat';mesh.castShadow=mesh.receiveShadow=true;
 root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new T.Skeleton(joints));
 // Pre-bound every gait and ear flick instead of reskinning all vertices on CPU.
 mesh.boundingSphere=geometry.boundingSphere.clone();mesh.boundingSphere.radius*=1.65;
 if(cache.has(wood))mesh.userData.gate={near:geometry,far:cache.get(wood)};
 return mesh;
}
