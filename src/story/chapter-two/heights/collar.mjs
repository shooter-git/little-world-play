// Copperwind optics. The fixed cup is part of the dial. Its sleeve and
// glass share a travel axis, but only the sleeve turns to free the lugs.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {carriesSight} from './heights-layout.mjs';
import {COLLAR} from './collar-art.mjs';
const ease=t=>t*t*(3-2*t);
const ramp=t=>ease(Math.max(0,Math.min(1,t)));
export async function loadEyepiece(loader,prepare){
 const root=await loadSculpture(loader,COLLAR,'collar.task');
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.14,side:T.DoubleSide});
 const pieces=[],geometry=new Set();
 function dispose(){
  root.removeFromParent();
  for(const g of geometry)g.dispose();
  paint.dispose();
 }
 let ring,head;
 try{
  root.position.y=1.8;
  root.traverse(o=>{
   if(!o.isMesh)return;
   geometry.add(o.geometry);o.material.dispose();o.material=paint;
  });
  for(const key of ['socket','ring','head']){
   const piece=root.getObjectByName('pinion-'+key);
   const proxy=root.getObjectByName('pinion-'+key+'-far');
   proxy.removeFromParent();
   pieces.push({piece,close:piece.geometry,far:proxy.geometry});
  }
  [,ring,head]=pieces.map(n=>n.piece);
  await prepare(root);
 }catch(e){dispose();throw e}
 let packed,started=null,close=true,origin=0;
 return {root,dispose,update(h,field,quiet,distance,now=performance.now()){
  const done=h.bearing&&carriesSight(h);
  const detail=distance<(close?13:11)**2;
  if(detail!==close){
   close=detail;
   for(const n of pieces)n.piece.geometry=close?n.close:n.far;
  }
  if(packed!==done){
   // A manually turned ring is already at its stop. Only turn the
   // remaining arc for a tap, an assisted action or a remote release.
   origin=ring.rotation.z/(Math.PI*.5);
   started=done&&packed===false&&!quiet&&close?now:null;
   packed=done;
  }
  if(quiet||!close)started=null;
  const t=started===null?2:(now-started)/1000;
  const lift=done?ramp((t-.26)/.42):0,away=done?ramp((t-.68)/.44):0;
  const angle=done?origin+(1-origin)*ramp(t/.26):field?.collarTurn||0;
  ring.rotation.z=Math.PI*.5*angle;
  ring.visible=head.visible=away<1;
  ring.position.set(.29*away,.14*lift+.64*away,.22*lift+.09*away);
  head.position.copy(ring.position);
 }};
}
