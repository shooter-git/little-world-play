// One sheet for the lane, pasture, folded leaflets and strawberry florets.
import * as T from '../../../../vendor/three.module.min.js';
import {LEA} from './trefoil-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
export async function trefoil(loader){
 const [body,paint]=await Promise.allSettled([
  loadSculpture(loader,LEA.flower,'trefoil.task'),
  new T.TextureLoader().loadAsync('./assets/stream/'+LEA.paint+'.webp')
 ]);
 const kit=body.value,sheet=paint.value;
 function dispose(){
  sheet?.dispose();
  kit?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 }
 if(!sheet||!kit?.getObjectByName('trefoil')||!kit.getObjectByName('trefoil-bank')){
  dispose();throw Error('Incomplete clover bank');
 }
 sheet.flipY=false;sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=2;
 sheet.name='Clover Fields · pasture, lane, leaf and flower';
 return {sheet,kit,dispose};
}
