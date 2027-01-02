import {TextureLoader,SRGBColorSpace} from '../../../vendor/three.module.min.js';
import {GLTFLoader} from '../../../vendor/GLTFLoader.mjs';
import {SILK} from './silkbank-art.mjs';

const base='./assets/stream/';
async function shapes(){
 const loader=new GLTFLoader();
 try{
  const [r,{MeshoptDecoder}]=await Promise.all([fetch(base+SILK.kit+'.task'),import('../../../vendor/meshopt_decoder.mjs')]);
  if(!r.ok||!r.body)throw Error('Missing pass stream');
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await MeshoptDecoder.ready;
  return await loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(data,base);
 }catch{
  return loader.loadAsync('./assets/silkbank.task');
 }
}

export async function outerBanks(){
 const [model,texture]=await Promise.allSettled([shapes(),new TextureLoader().loadAsync(base+SILK.cloth+'.webp')]);
 const kit=model.value?.scene,sheet=texture.value;
 if(kit)kit.traverse(m=>m.material?.dispose());
 if(!kit||!sheet||!['cotton','spear','trumpet','ember'].every(k=>['','-bank','-seed'].every(s=>kit.getObjectByName('gale-'+k+s)?.geometry))){
  kit?.traverse(m=>m.geometry?.dispose());sheet?.dispose();
  throw Error('Outer flowers unavailable');
 }
 sheet.flipY=false;sheet.colorSpace=SRGBColorSpace;
 return {kit,sheet};
}
