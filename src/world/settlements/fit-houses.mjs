import {loadSculpture} from '../../rendering/packed-sculpture.mjs';

// The building owns the material, culling, collision and near/far choice.
// A late fetch must never reparent a roof onto a disposed house.
export async function fitHouses(loader,buildings,closed,id,file,region,station,lodge){
 const model=await loadSculpture(loader,id,file);
 const mounts=[];
 for(const item of buildings){
  if(item.poi?.region!==region||item.poi.kind!=='building')continue;
  const name=item.poi.id.endsWith('-2')?lodge:station;
  for(const far of [false,true]){
   const part=model.getObjectByName(name+(far?'-bank':''));
   const base=item.obj.getObjectByName(far?'hearth-far':'hearth-shell');
   if(base&&part?.geometry&&!base.getObjectByName(part.name))mounts.push({item,base,part,far});
  }
 }
 const ready=mounts.length===4&&!closed();
 model.traverse(o=>{
  o.material?.dispose();
  if(!ready)o.geometry?.dispose();
 });
 if(!ready){
  if(!closed())throw Error('Incomplete fittings in '+region);
  return;
 }
 for(const {item,base,part,far} of mounts){
  part.material=base.material;
  part.receiveShadow=base.receiveShadow;
  part.castShadow=base.castShadow;
  if(!far&&item.shadowed!==undefined)item.casters.push(part);
  part.userData.noSight=true;
  part.matrixAutoUpdate=false;
  base.add(part);
  part.updateMatrixWorld(true);
 }
}
