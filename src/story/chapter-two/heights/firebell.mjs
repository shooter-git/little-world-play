import {AVEN_RADIUS} from '../../../world/planet-physics.mjs';
// Ember Heights. The offline survey and the lookout use the same tangent frame.
import {BufferAttribute,Mesh,MeshStandardMaterial,DoubleSide,TextureLoader,SRGBColorSpace} from '../../../../vendor/three.module.min.js';
import {FIREBELL,SHALE} from './firebell-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
export async function loadBank(loader){
 const root=await loadSculpture(loader,FIREBELL,'firebell.task');
 const map=await new TextureLoader().loadAsync('./assets/stream/'+SHALE+'.webp').catch(()=>null);
 if(map){map.colorSpace=SRGBColorSpace;map.flipY=false}
 return {root,map};
}
export function firebellBank({root,map},post,haze){
 const mat=new MeshStandardMaterial({vertexColors:true,map,roughness:1,side:DoubleSide});
 // Carry the terrain's second atmospheric layer continuously over the rock face.
 if(haze)mat.onBeforeCompile=shader=>{
  shader.uniforms.hazeColor=haze;
  shader.fragmentShader='uniform vec3 hazeColor;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight=mix(outgoingLight,hazeColor,(1.-exp(-length(vViewPosition)*.0036*(.12+.88*smoothstep(40.,150.,length(vViewPosition)))))*clamp(('+(AVEN_RADIUS+210)+'.-length(cameraPosition))/180.,0.,1.));\n#include <opaque_fragment>');
 };
 const near=root.getObjectByName('Firebell').geometry,far=root.getObjectByName('Firebell-far').geometry;
 // Painted roots stay fixed. Bake a per-tuft wind pose once, reusing
 // Three's existing morph path for the near mesh and its distant companion.
 for(const obj of root.children){
  if(!obj.name.startsWith('Firebell'))continue;
  const g=obj.geometry,p=g.attributes.position,regions=obj.userData.regions;
  const wind=new Float32Array(3*p.count);
  for(let j=0;regions['root-'+j]!==undefined;j++){
   const first=regions['root-'+j],end=regions['root-'+(j+1)]??obj.userData.splitStart;
   const base=p.getY(first)+.11;
   for(let i=first;i<end;i++){
    const weight=Math.max(0,p.getY(i)-base);
    wind[i*3]=weight*weight*(.21+.08*Math.cos(j));
    wind[i*3+2]=wind[i*3]*Math.sin(j*2.4)*.72;
   }
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new BufferAttribute(wind,3)];
  g.computeBoundingSphere();
 }
 // Neutral grey in the right margin leaves the foliage vertex paint intact.
 mat.color.setScalar(map?2.26:.6);
 const mesh=new Mesh(far,mat);
 mesh.name='Firebell bank';mesh.matrixAutoUpdate=false;mesh.matrix.copy(post.matrix);
 mesh.receiveShadow=true;
 mesh.visible=false;
 return {mesh,
  update(d,mapBlend,time=0,quiet=false,wind=.4){
   mesh.visible=d<49*49&&mapBlend<.2;
   if(!mesh.visible)return;
   const radius=mesh.geometry===near?18:15;
   mesh.geometry=d<radius*radius?near:far;
   mesh.morphTargetInfluences[0]=quiet?0:(.28+.72*wind)*(.56*Math.sin(time*2.45)+.44*Math.cos(time*3.62));
  },
  dispose(){
   mesh.removeFromParent();map?.dispose();mat.dispose();
   root.children.forEach(obj=>{obj.material.dispose();obj.geometry.dispose()});
  }};
}
