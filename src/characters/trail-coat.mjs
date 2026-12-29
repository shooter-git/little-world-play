import {Mesh,Group} from '../../vendor/three.module.min.js';

// Cut the loaned gear from all coat LODs before the first frame, even offline.
// Only the ceremony needs the full garden, the keeper and the animated lift.
export function trailCoat(actors){
 const shelf=new Group(),saved=new Map();
 let pack;
 function release(mesh,entry){
  if(mesh.geometry===entry.fit)mesh.geometry=entry.geo;
  if(entry.trim)entry.trim.setDrawRange(0,entry.tucked);
  delete mesh.worn;entry.fit.dispose();saved.delete(mesh);
 }
 function unpack(){
  for(const record of saved.values())record.live=false;
  for(const actor of actors.values()){
   const o=actor.rig?.scarf;
   if(!o)continue;
   if(!saved.has(o)){
    const suit=actor.partySuit;
    const source=suit?.medium?.find(m=>m.part===o)?.original;
    const geo=source||o.geometry;
    // Read the original cage indices even at UV splits. The number of
    // triangles in the clothing changes independently of the loaned pack.
    const {regions:r,splitStart,parents}=o.userData;
    if(!r?.endPouch)continue;
    const first=geo.index.array.findIndex(i=>(i<splitStart?i:parents[i-splitStart])>=r.endPouch);
    if(first<=0||first%3)throw Error('Missing pack seam');
    if(!pack){
     const bag=geo.clone();bag.setDrawRange(first,geo.index.count-first);
     pack=new Mesh(bag,o.material);pack.rotation.y=Math.PI;pack.position.set(0,-.995,-.26);
     pack.castShadow=pack.receiveShadow=true;shelf.add(pack);
    }
    // The shoulder loops on the coat would end in midair without the pack.
    // Keep the shirt buttons, diagonal satchel, kerchief and waist belt.
    const trim=[];
    for(let i=0;i<first;i+=3){
     const a=geo.index.array[i],k=a<splitStart?a:parents[a-splitStart];
     if(k>=r.strapL&&k<r.shirtL||k>=r.strapR&&k<r.shirtR)continue;
     trim.push(a,geo.index.array[i+1],geo.index.array[i+2]);
    }
    const fit=geo.clone().setIndex(trim);fit.setDrawRange(0,trim.length);
    o.worn=geo;
    const detail=actor.trim?.geometry;
    saved.set(o,{geo:o.geometry,fit,trim:detail,tucked:detail?.drawRange.count});
    detail?.setDrawRange(0,detail.index.count);
   }
   const coat=saved.get(o);coat.live=true;
   if(o.geometry!==coat.fit){
    coat.geo=o.geometry;o.geometry=coat.fit;
   }
   const suit=actor.partySuit;
   if(suit?.bag&&!saved.has(suit.low)){
    const [start,n]=suit.bag,geo=suit.low.geometry,idx=Array.from(geo.index.array);
    idx.splice(start,n);const fit=geo.clone().setIndex(idx);
    fit.setDrawRange(0,idx.length);saved.set(suit.low,{geo,fit});suit.low.geometry=fit;
   }
   if(suit?.bag)saved.get(suit.low).live=true;
  }
  for(const [mesh,entry] of saved)if(!entry.live)release(mesh,entry);
 }
 return {shelf,unpack,get pack(){return pack},clear(){
  for(const [mesh,entry] of saved)release(mesh,entry);
 },dispose(){this.clear();pack?.geometry.dispose();shelf.removeFromParent()}};
}
