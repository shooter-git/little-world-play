import {LOFT} from './loft-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

// These fittings sit above the walkable opening and reuse the roof's paint.
// Share the near/far choice with the house even on map and quality changes.
export const loadOrchard=loader=>loadSculpture(loader,LOFT,'loft.task');
export async function fitOrchard(loader,buildings,closed){
 mountOrchard(await loadOrchard(loader),buildings,closed);
}
export function mountOrchard(kit,buildings,closed){
 const dry=kit.getObjectByName('orchard-dryer');
 const hood=kit.getObjectByName('trail-shelter');
 const parts=[dry,hood,kit.getObjectByName('orchard-dryer-bank'),kit.getObjectByName('trail-shelter-bank')];
 const ready=parts.every(o=>o?.geometry);
 kit.traverse(o=>{
  o.material?.dispose();
  if(!ready||closed())o.geometry?.dispose();
 });
 if(!ready)throw Error('Missing cottage fittings');
 if(closed())return;
 for(const {obj,poi} of buildings){
  if(poi?.region!=='clover'||poi.kind!=='building')continue;
  const model=poi.id.endsWith('-2')?hood:dry;
  for(const far of [false,true]){
   const base=obj.getObjectByName(far?'hearth-far':'hearth-shell');
   const part=far?kit.getObjectByName(model.name+'-bank'):model;
   part.material=base.material;part.receiveShadow=base.receiveShadow;
   part.castShadow=base.castShadow;part.userData.noSight=true;
   part.matrixAutoUpdate=false;
   base.add(part);
  }
 }
}
