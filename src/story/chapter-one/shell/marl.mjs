// Near coastal carvings share the exact pivots and the material of the
// chapter silhouettes, including when the detailed stream is unavailable.
import {OCEAN_RADIUS,waveHeight} from '../../../world/terrain/ocean.mjs';
import {Mesh,MeshBasicMaterial,DoubleSide,BufferGeometry,Float32BufferAttribute,DynamicDrawUsage,Vector3,TextureLoader,MirroredRepeatWrapping} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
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
// Broken white water around both feet. A single strip per side lies on
// the spherical ocean. Keep it out of the world-wide ocean shader.
function shorebreak(arch){
 const n=48,g=new BufferGeometry(),idx=[],rgb=[],phase=[];
 const p=new Float32BufferAttribute(new Float32Array(n*2*3*3),3).setUsage(DynamicDrawUsage);
 const origin=new Vector3(),flat=new Vector3(),up=new Vector3(0,1,0).applyQuaternion(arch.quaternion);
 for(const sign of [-1,1])for(let i=0;i<n;i++){
  const a=Math.PI*2*i/n,k=phase.length,j=k*3,b=i===n-1?j-3*i:j+3;
  const x=Math.sin(a),z=Math.cos(a),r=.98+.04*Math.sin(5*a+sign)+.03*Math.cos(7*a);
  const dx=1.14*Math.sign(x)*Math.abs(x)**.68*r,dz=1.9*Math.sign(z)*Math.abs(z)**.68*r;
  origin.set(sign*5.5+dx,0,dz).applyQuaternion(arch.quaternion).add(arch.position);
  flat.copy(origin).setLength(OCEAN_RADIUS).sub(origin);
  phase.push({x:sign*5.5,dx,dz,a:sign*1.4+a,h:flat.dot(up),xyz:origin.setLength(OCEAN_RADIUS).toArray()});
  rgb.push(.21,.64,.65,0, .95,1,.95,.66, .5,.97,.94,0);
  idx.push(j,b,j+1,b,b+1,j+1,j+1,b+1,j+2,b+1,b+2,j+2);
 }
 const c=new Float32BufferAttribute(rgb,4).setUsage(DynamicDrawUsage);
 g.setAttribute('position',p);g.setAttribute('color',c);g.setIndex(idx);
 const mat=new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false});
 mat.forceSinglePass=true;
 const surf=new Mesh(g,mat);
 surf.name='Limestone swash';surf.renderOrder=3;surf.visible=false;surf.frustumCulled=false;
 arch.add(surf);
 return {dispose(){surf.removeFromParent();g.dispose();mat.dispose()},update(eye,d,time,quiet,day){
  surf.visible=d<34**2&&arch.visible&&eye.lengthSq()>(OCEAN_RADIUS+.1)**2;
  if(!surf.visible)return;
  mat.color.setScalar(.095+.905*day);
  mat.opacity=Math.min(1,(34-Math.sqrt(d))/11);
  const t=quiet?0:time;
  for(let i=0;i<phase.length;i++){
   const {x,dx,dz,a,h,xyz}=phase[i],j=i*3;
   const peak=.5+.5*Math.cos(5*a+t*2.7+.68*Math.sin(3*a-t));
   const wash=.5+.5*Math.sin(2*a-1.7*t),foam=.012+.065*peak*wash;
   const y=h+waveHeight(xyz,time)+.003,r=1+.112*wash+.065*peak;
   p.setXYZ(j,x+.76*dx,y,.76*dz);
   p.setXYZ(j+1,x+r*dx,y+foam,r*dz);
   c.setW(j+1,.14+.67*peak);
   const tail=r+.02+.25*peak;
   p.setXYZ(j+2,x+tail*dx,y-.023,tail*dz);
  }
  p.needsUpdate=c.needsUpdate=true;
 }};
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
 const foam=shorebreak(arch);
 return {
  update(eye,tied,time,reduced,day=1){
   for(const r of rows){
    const {mesh,obj,bit,near,far}=r;
    const d=eye.distanceToSquared(r.origin),limit=r.limit+(mesh.geometry===near?3:0);
    mesh.geometry=d<limit*limit?near:far;
    if(!bit&&r.carved)mesh.material=mesh.geometry===near?r.carved:r.surface;
    if(!bit){foam.update(eye,d,time,reduced,day);continue}
    // Draw slack out of the mooring when Nori’s knot is tied.
    const fixed=tied&bit;
    if(fixed&&!r.tied&&r.tied!==undefined)r.drop=time;
    r.tied=fixed;
    // A loose staff rides low on the lee side. Seat the cork with a
    // quick dip and a small rebound. Joining a saved world starts at rest.
    const age=fixed&&!reduced&&r.drop!=null?time-r.drop:2;
    const settle=age>=0&&age<1.3?Math.exp(-4.4*age):0;
    const lean=bit===1?1:-1;
    mesh.position.y=settle?-.24*Math.sin(10.4*age)*settle:0;
    mesh.rotation.y=fixed?.94*lean*(1-settle):0;
    mesh.rotation.z=fixed||reduced?0:lean*.34+.085*Math.sin(time*1.48+bit);
    mesh.rotation.x=fixed||reduced?0:.048*Math.cos(time*.95+bit);
   }
  },
  dispose(){
   for(const r of rows){r.mesh.geometry=r.far;r.mesh.material=r.surface;r.carved?.dispose();r.mesh.rotation.set(0,0,0);r.mesh.position.y=0;delete r.obj.userData.marl;}
   foam.dispose();disposeMarl(kit);
  }
 };
}
