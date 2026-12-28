import * as T from '../../../../vendor/three.module.min.js';
import {environment} from '../flight/departure-flight.mjs';
const axis=new T.Vector3(0,1,0),tmp=new T.Object3D(),tone=new T.Color();
function rig(root,library){
 const cloth=new T.Group(),near=library.getObjectByName('silk').clone(),far=library.getObjectByName('silk-far').clone();
 cloth.add(near,far);cloth.position.y=3.06;
 for(const part of cloth.children){
  part.geometry=part.geometry.clone();
  part.geometry.computeBoundingSphere();
  part.geometry.boundingSphere.radius+=2;
 }
 const source=library.getObjectByName('puff');
 const steam=new T.InstancedMesh(source.geometry,new T.MeshBasicMaterial(),32);
 steam.frustumCulled=false;
 root.add(steam,cloth);
 return {cloth,near,far,steam,amount:0,steamAt:-10,last:-1,release(){steam.dispose();steam.material.dispose();for(const part of cloth.children)part.geometry.dispose();root.remove(steam,cloth)}};
}
function unfurl(part,base,k,sway){
 const src=base.geometry.attributes.position,dst=part.geometry.attributes.position;
 for(let i=0;i<src.count;i++){
  const y=src.getY(i),x=src.getX(i),z=src.getZ(i),r=Math.hypot(x,z);
  // Fold the skirt in towards the vent while the four pairs of bridles stay seated.
  const scale=k+(1-k)*Math.min(1,1.06/r);
  dst.setXYZ(i,x*scale+sway*y,y*(.43+.57*k),z*scale);
 }
 dst.needsUpdate=true;
}
function clouds(s,time,fire,steady){
 if(fire)s.steamAt=time;
 const age=time-s.steamAt,m=s.steam;
 m.visible=age<.84&&age>=0;
 if(!m.visible)return;
 let n=0;
 for(let i=0;i<(steady?12:32);i++){
  const t=((steady?0:time/.84)+i*.381966)%1;
  if(t<age/.84)continue;
  const side=i%2?1:-1,arc=i*2.414;
  const scale=.075+Math.sin(t*Math.PI)*(.24+.09*Math.cos(arc*3));
  tmp.position.set(side*(1.7+t*(1.8+1.2*Math.cos(arc))),.09+scale*.54+t*t*.42,Math.sin(arc)*t*2.3);
  tmp.rotation.set(0,arc,.18*Math.sin(arc));
  tmp.scale.set(scale*1.55,scale,scale);tmp.updateMatrix();
  tone.set(t<.22?0xb9fcff:t<.52?0xffebc3:0xb1d1e0).multiplyScalar(1.4-t*.75);
  m.setMatrixAt(n,tmp.matrix);m.setColorAt(n++,tone);
 }
 m.count=n;m.instanceMatrix.needsUpdate=true;
 if(m.instanceColor)m.instanceColor.needsUpdate=true;
}
export function update(model,p,time,steady,distance,library){
 if(!model.silk&&p.mode!=='pod'&&!(p.mode==='landed'&&p.thrust))return;
 const s=model.silk??=rig(model.root,library),dt=Math.max(0,Math.min(.1,time-s.last));s.last=time;
 const open=p.mode==='pod'&&p.world==='little-world'&&environment(p.position).density>.09;
 const target=open?1:0;
 s.amount=steady||!open?target:Math.min(1,s.amount+dt*1.85);
 s.cloth.visible=s.amount>0;
 if(open){
  const far=distance>36;
  s.near.visible=!far;s.far.visible=far;
  const part=far?s.far:s.near,k=s.amount;
  if(!steady||s.steady!==part)unfurl(part,library.getObjectByName(part.name),k*k*(3-2*k),steady?0:.044*Math.sin(time*1.83)*k);
  s.steady=steady?part:null;
  model.root.quaternion.setFromUnitVectors(axis,tmp.position.fromArray(p.position).normalize());
 }
 if(p.mode!=='landed'||distance>43){s.steam.visible=false;s.steamAt=-10;return}
 clouds(s,time,p.thrust>0,steady);
}
