// Aven • suspended Kestrel and Trailjet. The two fixtures are bolted to
// independent models. Keep the models in their own hierarchies for disposal.
import {Vector3,Quaternion,Group,DoubleSide} from '../../../../vendor/three.module.min.js';
const up=new Vector3(0,1,0),swivel=new Quaternion();
export function mountGust(root){
 const nose=new Group(),pack=new Group(),r={nose,pack,root,angles:[0,0],slides:[0,1]};
 for(const mesh of [...root.children]){
  const name=mesh.name;
  r[name]=mesh;
  (['sunKey','donor','spares','saddle','release','bolt','portSlide','starboardSlide','indicator','portTrim','starboardTrim'].includes(name)?pack:nose).add(mesh);
  mesh.material.side=DoubleSide;
  mesh.material.metalness=.16;
  mesh.receiveShadow=false;
 }
 root.add(nose,pack);
 pack.matrixAutoUpdate=nose.matrixAutoUpdate=false;
 r.windmill.position.set(0,.38,.654);
 for(const source of [r.donor,r.spares]){
  source.position.set(0,-.51,.216);source.visible=false;
 }
 r.sunKey.visible=false;
 r.release.position.set(0,.377,.198);
 r.indicator.position.set(0,.61,.159);
 r.grips=[r.portSlide,r.starboardSlide];
 r.trim=[r.portTrim,r.starboardTrim];
 // The stand and the cradle rotate together, independently of the viewing lens.
 r.cradle=new Group();
 for(const part of [...pack.children])r.cradle.add(part);
 pack.add(r.cradle);
 root.gust=r;
 return r;
}
export function fitGust(r,nose,jet,b,near,t,reduced=false,g=null,drive=null,wingTier=0){
 if(!r)return;
 r.root.visible=near;
 if(!near){
  if(r.cached&&r.last){
   r.frame.rotation.z=0;
   for(let i=0;i<2;i++)r.arms[i].position.x=(i?1:-1)*.18;
  }
  r.last=0;return;
 }
 r.airframe=nose;r.harness=jet;
 r.nose.visible=!!nose;r.pack.visible=!!jet;
 if(nose){nose.visible=true;r.nose.matrix.copy(nose.matrix);r.nose.matrixWorldNeedsUpdate=true}
 if(jet){r.pack.matrix.copy(jet.matrix);r.pack.matrixWorldNeedsUpdate=true}
 const dt=Math.min(.12,Math.max(0,t-(r.last||t)));
 const gain=reduced||!r.last||dt===0?1:1-Math.exp(-dt*17);
 r.last=t;
 const value=k=>g?.k===k&&g.moved?g.step:b[k];
 const move=(part,k,x,y,z)=>{
  const a=g?.k===k||reduced?1:gain;
  part.position.x+=a*(x-part.position.x);part.position.y+=a*(y-part.position.y);part.position.z=z;
 };
 move(r.swift,'collector',.241*(value('collector')-2),.916,.465);
 move(r.rudder,'yaw',-.81,-.13+.17*value('yaw'),.258);
 move(r.brake,'damping',.81,.55-.17*value('damping'),.258);
 move(r.drawbar,'reserve',0,-.314-.096*value('reserve'),.226);
 const spin=reduced?0:t*5;
 r.windmill.rotation.z=r.powered?-spin:0;
 r.release.rotation.z=r.loaded&&!r.proved?spin:0;
 if(!jet)return;
 // Restore the shared bench pose before applying local hand movements.
 // Hide the tray on pickup, including for companions watching from the trail.
 const loose=drive==='loose';
 r.donor.visible=loose&&wingTier>=2;
 r.spares.visible=loose&&!r.donor.visible;
 r.sunKey.visible=!!drive;r.release.visible=!drive;
 r.sunKey.position.set(0,loose?-.51:.377,loose?.245:.207);
 r.sunKey.rotation.z=loose?0:r.release.rotation.z;
 r.sunKey.scale.setScalar(1);
 r.reduced=reduced;
 if(r.cached!==jet){
  r.cached=jet;r.frame=jet.getObjectByName('trailjet');
  r.arms=['left','right'].map(s=>jet.getObjectByName(s+'-hinge'));
  r.pods=r.arms.map(h=>h.getObjectByName(h.name+'-carrier'));
 }
 const loaded=r.loaded&&!r.proved;
 const left=2-Math.abs(2-value('jet')),right=value('otherJet')??left;
 const active=g?.moved&&(g.k==='jet'||g.k==='otherJet');
 const latch=r.proved&&g?.released?0:left===2&&right===2?value('latch'):0;
 const spring=g?.recoil&&!reduced?Math.max(0,1-(performance.now()-g.recoil)/340):0;
 move(r.bolt,'latch',0,.218-.043*latch-.065*Math.sin(spring*Math.PI),.21);
 const fold=latch<=2?latch*.17:.34+.76*Math.min(1,latch-2);
 const ease=g?.moved?1:gain;
 r.fold=r.fold===undefined?fold:r.fold+(fold-r.fold)*ease;
 r.slides[0]+=(left-r.slides[0])*(active?1:gain);
 r.slides[1]+=(right-r.slides[1])*(active?1:gain);
 const imbalance=r.slides[1]-r.slides[0];
 const pull=loaded?imbalance:0;
 // Load acts about the clamped frame. The housing is fixed to the pivot.
 const rocking=reduced?0:pull*(.051+.014*Math.sin(t*9));
 r.cradle.rotation.z=r.frame.rotation.z=rocking;
 r.indicator.rotation.z=pull*.565;
 for(let i=0;i<2;i++){
  const s=i?1:-1,h=r.arms[i],pod=r.pods[i];
  const gap=2-r.slides[i],shift=.18+.084*gap;
  h.position.x=s*shift;
  r.grips[i].position.set(s*shift,.548,0);
  h.rotation.z=-s*r.fold;
  swivel.setFromAxisAngle(up,s*r.fold*.87);
  pod.quaternion.copy(h.quaternion).invert().multiply(swivel);
  const tilt=-s*gap*.081;
  pod.rotateZ(tilt);
  r.angles[i]=tilt+rocking;
  // Match the original carrier in local space. Never parent borrowed metal to the wearable.
  const trim=r.trim[i];
  trim.quaternion.copy(h.quaternion).multiply(pod.quaternion);
  trim.position.set(s*.227,0,-.067).applyQuaternion(trim.quaternion).add(h.position);
 }
}
