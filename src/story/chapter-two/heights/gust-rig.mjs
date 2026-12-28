// Aven • suspended Kestrel and Trailjet. The two fixtures are bolted to
// independent models. Keep the models in their own hierarchies for disposal.
import {Vector3,Quaternion,Group,DoubleSide} from '../../../../vendor/three.module.min.js';
const up=new Vector3(0,1,0),swivel=new Quaternion();
export function mountGust(root){
 const nose=new Group(),pack=new Group(),r={nose,pack,root};
 for(const mesh of [...root.children]){
  const name=mesh.name;
  r[name]=mesh;
  (['saddle','release','bolt'].includes(name)?pack:nose).add(mesh);
  mesh.material.side=DoubleSide;
  mesh.material.metalness=.16;
  mesh.receiveShadow=false;
 }
 root.add(nose,pack);
 pack.matrixAutoUpdate=nose.matrixAutoUpdate=false;
 r.windmill.position.set(0,.38,.654);
 r.release.position.set(0,.397,.18);
 root.gust=r;
 return r;
}
export function fitGust(r,nose,jet,b,near,t,reduced=false,g=null){
 if(!r)return;
 r.root.visible=near;
 if(!near){r.last=0;return}
 r.airframe=nose;r.harness=jet;
 r.nose.visible=!!nose;r.pack.visible=!!jet;
 if(nose){r.nose.matrix.copy(nose.matrix);r.nose.matrixWorldNeedsUpdate=true}
 if(jet){r.pack.matrix.copy(jet.matrix);r.pack.matrixWorldNeedsUpdate=true}
 const dt=Math.min(.12,Math.max(0,t-(r.last||t)));
 const gain=reduced||!r.last||dt===0?1:1-Math.exp(-dt*17);
 r.last=t;
 const value=k=>(g?.k===k||k==='jet'&&g?.k==='otherJet')&&g.moved?g.step:b[k];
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
 if(r.cached!==jet){
  r.cached=jet;
  r.arms=['left','right'].map(s=>jet.getObjectByName(s+'-hinge'));
  r.pods=r.arms.map(h=>h.getObjectByName(h.name+'-carrier'));
 }
 const latch=r.proved&&g?.released?0:value('latch');
 move(r.bolt,'latch',0,.257-.052*latch,.172);
 const fold=latch<=2?latch*.17:.34+.76*Math.min(1,latch-2);
 const lean=(value('jet')-2)*.128;
 const ease=g?.moved?1:gain;
 r.fold=r.fold===undefined?fold:r.fold+(fold-r.fold)*ease;
 r.lean=r.lean===undefined?lean:r.lean+(lean-r.lean)*ease;
 for(let i=0;i<2;i++){
  const s=i?1:-1,h=r.arms[i],pod=r.pods[i];
  h.rotation.z=-s*r.fold;
  // Match the wearable's upright swivel. Only the test rack adds imbalance.
  swivel.setFromAxisAngle(up,s*r.fold*.87);
  pod.quaternion.copy(h.quaternion).invert().multiply(swivel);
  pod.rotateZ(r.lean);
 }
}
