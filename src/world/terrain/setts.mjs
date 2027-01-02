import * as T from '../../../vendor/three.module.min.js';
import {BIOMES,tangentBasis} from '../world-data.mjs';
import {PAVING} from './setts-art.mjs';

export function layPaving(art,paint,ground){
 const n=BIOMES[0].normal,{right,forward}=tangentBasis(n);
 const near=art.getObjectByName('setts').geometry,far=art.getObjectByName('setts-far').geometry;
 paint.flipY=false;paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=4;
 const surface=new T.MeshStandardMaterial({map:paint,vertexColors:true,roughness:.9});
 const mesh=new T.Mesh(near,surface);
 mesh.name='Fernwood paving';mesh.receiveShadow=true;
 mesh.matrixAutoUpdate=false;
 mesh.position.fromArray(n).multiplyScalar(ground.radiusAt(n));
 mesh.matrix.makeBasis(new T.Vector3(...right),new T.Vector3(...n),new T.Vector3(...forward).negate()).setPosition(mesh.position);
 return {mesh,update(eye,wet){
  const d=eye.distanceToSquared(mesh.position);
  mesh.visible=d<62*62;
  if(!mesh.visible)return;
  mesh.geometry=d<(mesh.geometry===near?32*32:29*29)?near:far;
  surface.color.setRGB(1-.27*wet,1-.18*wet,1-.1*wet);
  surface.roughness=.92-.36*wet;
 },dispose(){
  mesh.removeFromParent();near.dispose();far.dispose();surface.dispose();paint.dispose();
 }};
}

// The painted terrain remains walkable when streaming is unavailable.
export async function loadPaving(loader,ground){
 const base='./assets/stream/';
 async function models(){
  const [r,{MeshoptDecoder}]=await Promise.all([fetch(base+PAVING.stone+'.task'),import('../../../vendor/meshopt_decoder.mjs')]);
  if(!r.ok||!r.body)throw Error('Missing paving');
  const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await MeshoptDecoder.ready;
  return (await loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,base)).scene;
 }
 const [kit,paint]=await Promise.allSettled([models(),new T.TextureLoader().loadAsync(base+PAVING.glaze+'.webp')]);
 if(kit.status==='fulfilled'&&paint.status==='fulfilled'){
  try{return layPaving(kit.value,paint.value,ground)}catch(e){
   kit.value.traverse(m=>m.geometry?.dispose());paint.value.dispose();throw e;
  }
 }
 kit.value?.traverse(m=>m.geometry?.dispose());paint.value?.dispose();
 throw kit.reason||paint.reason;
}
