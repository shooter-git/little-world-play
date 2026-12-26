// Near coastal carvings share the exact pivots and the material of the
// chapter silhouettes, including when the detailed stream is unavailable.
import {Vector3,TextureLoader,MirroredRepeatWrapping} from './vendor/three.module.min.js';
import {loadSculpture} from './packed-sculpture.mjs';
import {MARL,CHALK} from './marl-art.mjs';
export async function loadMarl(loader){
 const kit=await loadSculpture(loader,MARL,'marl.task');
 try{
  const map=await new TextureLoader().loadAsync('./assets/stream/'+CHALK+'.webp');
  map.colorSpace='srgb';map.flipY=false;map.wrapS=map.wrapT=MirroredRepeatWrapping;
  map.repeat.set(4.5,4.5);kit.userData.chalk=map;
 }catch{ /* Vertex colours also carry the entire relief offline. */ }
 return kit;
}
export function disposeMarl(kit){
 kit.userData.chalk?.dispose();
 for(const model of kit.children){model.geometry.dispose();model.material.dispose();}
}
export function installMarl(kit,arch,markers){
 const mounts=[{obj:arch},...markers],rows=[];
 for(const {obj,poi} of mounts){
  const mesh=obj.children[0],key=poi?'marl-buoy':'marl-span';
  const near=kit.getObjectByName(key).geometry,far=mesh.geometry;
  near.computeBoundingSphere();
  const surface=mesh.material;
  if(!poi&&kit.userData.chalk){
   mesh.material=surface.clone();
   mesh.material.map=kit.userData.chalk;
   mesh.material.roughness=1;
   mesh.material.color.setRGB(1.58,1.61,1.70);
  }
  rows.push({surface,carved:surface===mesh.material?null:mesh.material,origin:poi?new Vector3(...poi.position):obj.position,obj,mesh,near,far,limit:poi?15:39,bit:!poi?0:poi.id.endsWith('1')?1:2});
  obj.userData.marl=true;
 }
 return {
  update(eye,tied,time,reduced){
   for(const r of rows){
    const {mesh,obj,bit,near,far}=r;
    const d=eye.distanceToSquared(r.origin),limit=r.limit+(mesh.geometry===near?3:0);
    mesh.geometry=d<limit*limit?near:far;
    if(!bit&&r.carved)mesh.material=mesh.geometry===near?r.carved:r.surface;
    if(!bit)continue;
    // Draw slack out of the mooring when Nori’s knot is tied.
    const fixed=tied&bit;
    mesh.rotation.z=fixed||reduced?0:.085*Math.sin(time*1.48+bit);
    mesh.rotation.x=fixed||reduced?0:.048*Math.cos(time*.95+bit);
   }
  },
  dispose(){
   for(const r of rows){r.mesh.geometry=r.far;r.mesh.material=r.surface;r.carved?.dispose();r.mesh.rotation.set(0,0,0);delete r.obj.userData.marl;}
   disposeMarl(kit);
  }
 };
}
