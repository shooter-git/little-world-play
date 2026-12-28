// Journal specimens and the surrounding wild beds share the same artwork.
import {Mesh,MeshStandardMaterial,DoubleSide,Box3,Vector3,Group,InstancedMesh} from '../../vendor/three.module.min.js';
import {brush} from '../characters/atelier-cloth.mjs';
import {MIST} from './mist-art.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';

const species={'grotto-fern':'crozier','resource-flower':'saltglass','luminous-mushroom':'mooncap'};
export function seat(ground,normal,angle,size,kind){
 const r=kind==='mooncap'?.15:kind==='crozier'?.093:.056;
 // Sample only the root ball. Projecting the entire crown into a slope
 // would bury the uphill fronds and exaggerate the downhill lean.
 const base=new Box3(new Vector3(-r,0,-r),new Vector3(r,0,r));
 return ground.matrix(normal,angle,size,base,true,.014);
}
export async function loadMist(loader,paint,prepare){
 const source=await loadSculpture(loader,MIST,'mist.task');
 return prepareMist(source,paint,prepare);
}
export async function prepareMist(source,paint,prepare){
 const warm=new Group(),surfaces=new Set(),finishes=new Set(),catalog={};
 const instances=[];
 function dispose(){
  for(const g of surfaces)g.dispose();
  for(const m of finishes)m.dispose();
 }
 source.traverse(o=>{
  if(o.geometry)surfaces.add(o.geometry);
  if(o.material)finishes.add(o.material);
 });
 try{
  for(const [name,key] of Object.entries(species)){
   const material=brush(new MeshStandardMaterial({name,vertexColors:true,roughness:.78,side:DoubleSide}),paint,1);
   finishes.add(material);
   const pair=catalog[name]=['','-far'].map(end=>{
    const geometry=source.getObjectByName(key+end).geometry;
    const m=new Mesh(geometry,material);
    m.name=key+end;m.castShadow=m.receiveShadow=true;
    return m;
   });
   warm.add(pair[0]);
   if(key!=='saltglass'){
    const patch=new InstancedMesh(pair[1].geometry,material,1);
    patch.receiveShadow=true;
    instances.push(patch);warm.add(patch);
   }
  }
  await prepare(warm);
 }catch(e){dispose();throw e;}
 finally{for(const m of instances)m.dispose();}
 const placed=[];
 function install(sites,ground,grove){
  for(const item of sites){
   const {poi,obj}=item,[close,far]=catalog[poi.model];
   const stem=close.clone();
   obj.clear().add(stem);
   obj.matrix.copy(seat(ground,poi.normal,poi.yaw||0,poi.scale||1,close.name));
   obj.matrixWorldNeedsUpdate=true;
   obj.userData.florilegium=true;
   item.casters=[];item.shadowed=undefined;
   placed.push({item,stem,close,far});
  }
  grove.plantBeds(catalog,ground,seat);
 }
 function update(pos,clock,quiet){
  const pulse=quiet?.5:.5+.5*Math.sin(clock*1.65);
  catalog['luminous-mushroom'][0].material.emissive.setRGB(.025,.16,.115).multiplyScalar(.63+.74*pulse);
  for(const {item,stem,close,far} of placed){
   if(!item.obj.visible)continue;
   const range=pos.distanceToSquared(item.position);
   const distant=range>(stem.geometry===far.geometry?100:144);
   const model=distant?far:close;
   if(stem.geometry!==model.geometry){
    stem.geometry=model.geometry;stem.name=model.name;
   }
   const flex=quiet||distant?0:Math.sin(clock*1.4)*.027*(1-Math.min(1,range/110));
   if(close.name==='mooncap')stem.scale.y=1+(quiet?0:.017*(pulse-.5));
   else stem.rotation.z=flex;
  }
 }
 return {install,update,dispose};
}
