// Scene 03. Local shot inside Copperwind. Keep both gameplay actors in place.
import * as T from '../../../../vendor/three.module.min.js';
import {animateGuide} from '../../../characters/actor-art.mjs';
import {express} from '../../../characters/atelier-motion.mjs';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {reach} from '../fernwood/sprig.mjs';
const v=()=>new T.Vector3(),ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const eye=v(),look=v(),pole=v(),target=v(),elbow=v(),back=v(),side=v(),normal=v();
const down=new T.Vector3(0,-1,0),frame=new T.Matrix4(),q=new T.Quaternion(),inv=q.clone();
// Top face of the cuprum-tower boards in mill space.
const floor=.032;
function flex(mesh,name,offset){
 const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
 const delta=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 const {parents,splitStart,regions}=mesh.userData;
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  offset(delta,i,k,regions,p.getX(i),p.getY(i),p.getZ(i));
 }
 delta.name=name;
 geo.morphAttributes.position.push(delta);
 mesh.morphTargetInfluences.push(0);
 return geo;
}
// Replace the two wave channels on this copy only. Extend the thumb
// parallel with the wall, then bend the entire hand around the cuff.
function fit(mesh){
 const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
 const {parents,splitStart,regions:r}=mesh.userData;
 const [,sine,radius]=geo.morphAttributes.position;
 const n=geo.attributes.normal;
 const a=new T.Float32BufferAttribute(new Float32Array(p.count*3),3),b=a.clone();
 geo.morphAttributes.normal=geo.morphAttributes.position.map((_,i)=>i===1?a:i===2?b:a.clone());
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<r.wrist)continue;
  if(k>=r.thumb)p.setZ(i,p.getZ(i)-.023*ease((k-r.thumb)/35));
  const y=p.getY(i)+.32,z=p.getZ(i);
  sine.setXYZ(i,0,-z,y);radius.setXYZ(i,0,-y,-z);
  a.setXYZ(i,0,-n.getZ(i),n.getY(i));b.setXYZ(i,0,-n.getY(i),-n.getZ(i));
 }
 return geo;
}
function brace(g,root){
 const upper=g['arm-R'],fore=g['elbow-R'];
 // Solve in the tilted shoulder frame, with the forearm pointing up the jamb.
 target.set(1.2185,1.606,1.325).sub(root.position).applyQuaternion(inv.copy(root.quaternion).invert());
 normal.set(1,0,0).applyQuaternion(inv);
 reach(upper.position,target,pole.set(0,-1,1.3),upper,fore,.32,.32);
 elbow.set(0,-.32,0).applyQuaternion(upper.quaternion).add(upper.position);
 back.subVectors(elbow,target).normalize();
 side.crossVectors(back,normal).normalize();
 const pitch=-Math.asin(T.MathUtils.clamp(back.dot(normal),-1,1));
 normal.crossVectors(side,back);
 fore.quaternion.setFromRotationMatrix(frame.makeBasis(side,back,normal))
  .premultiply(inv.copy(upper.quaternion).invert());
 g.right[0]=0;g.right[1]=Math.sin(pitch);g.right[2]=1-Math.cos(pitch);
}
function visitor(actor,t,laugh,reply,quiet){
 const {root,rig}=actor;
 const listen=ease((t-.22)/.82),nod=quiet?0:Math.sin(6*(t-1.32))*ease((t-1.32)/.35)*(1-ease((t-1.87)/.53));
 root.position.set(-.56,floor-.045-.012*nod,1.23);
 root.rotation.y=1.27;
 rig.head.rotation.set(-.57+.56*listen+.115*nod,-.64+.9*listen,-.04*listen);
 rig.chest.rotation.set(-.046+.13*listen+.032*nod,.078*listen,.02);
 rig.wrap?.(rig.head.rotation.x);
 rig.eyes.morphTargetInfluences[0]=0;
 rig.eyes.morphTargetInfluences[1]=.8125*(quiet?0:Math.max(0,1-Math.abs(t-.86)*12));
 express(rig,t,reply,.28,0,0,0,quiet);
 rig.face.morphTargetInfluences[2]=.17+.66*listen;
 for(const chain of rig.ties)for(let j=0;j<chain.length;j++)
  chain[j].rotation.set((j===0?.13:.035)+(quiet?0:.045*Math.sin(5*t-j*.8)),0,-.045);
 for(const l of rig.sides){
  const s=Math.sign(l.arm.position.x);
  target.set(l.leg.position.x+s*.04,floor-root.position.y-l.soleFloor,.065*s);
  reach(l.leg.position,target,pole.set(.2*s,0,1),l.leg,l.knee,.39,.4);
  l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert();
  l.arm.rotation.set(.125-.08*listen,.06*s,s*.18);
  l.elbow.rotation.set(-.29-.11*listen-.05*laugh,0,-s*.075);
  l.hand.rotation.set(.07,0,0);
  l.knuckle.rotation.z=-.29*s;l.tip.rotation.z=-.44*s;l.thumb.rotation.z=.16*s;
 }
}
export function millDoor(kit,tower){
 const jun=kit.getObjectByName('npc-clover').clone(true);
 const root=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root}),original=actor.coat.material;
 for(const child of root.children)if(/glider|motor/.test(child.name))child.visible=false;
 const group=new T.Group();
 group.name='Copperwind welcome';group.add(jun,root);group.visible=false;
 jun.position.set(.43,floor+.013,1.02);jun.rotation.y=-.46;
 animateGuide(jun,0,eye.set(0,1,3),0,true,true);
 const g=jun.userData.guideRig;
 const body=jun.getObjectByName('costume-clover');
 const leanIndex=body.morphTargetInfluences.length;
 const coat=flex(body,'lean',(a,i,k,r,x,y)=>a.setX(i,ease((y-.38)/.98)*.19));
 const mouth=flex(g.face,'laugh',(a,i,k,r,x,y)=>{
  if(k>=r.smile&&k<r.locks){
   const strength=Math.max(0,1-(x/.055)**2);
   // Widen the mouth and drop the lip with the exhale.
   const row=Math.floor((k-r.smile)/17);
   const drop=row<4?-.012:row<6?-.002:.003;
   a.setXYZ(i,.08*x,drop*strength,.004*strength);
  }else if(k>=r.jawBeard&&k<r.endJawBeard){
   a.setY(i,-.008*Math.max(0,Math.min(1,(-.04-y)/.045)));
  }
 });
 const palm=fit(jun.getObjectByName('trade-clover-elbow-R'));
 // The timber floor is flat. A pair of soft pools keeps both casts
 // grounded on tiers that skip the real-time shadow map.
 const spots=new T.InstancedMesh(new T.PlaneGeometry(1.07,.74),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.11,.039,.09,.62*(1.-smoothstep(.008,.24,dot(p,p))));}'
 }),2);
 for(const [i,x,z,yaw] of [[0,.43,1.05,-.46],[1,-.52,1.23,1.27]]){
  spots.setMatrixAt(i,frame.makeRotationY(yaw).multiply(new T.Matrix4().makeRotationX(-Math.PI/2)).setPosition(x,floor+.002,z));
 }
 group.add(spots);
 const pose=(t,quiet,local)=>{
  if(!group.visible){
   for(const part of [actor.coat,...actor.skinMeshes])
    if(part.material.name==='actor-cloth')part.material=local?.coat?.material||original;
   group.visible=true;
  }
  if(quiet)t=2.75;
  const intake=ease(t/.31),release=ease((t-.39)/.32),reply=ease((t-.82)/.82);
  const laugh=Math.sin(Math.PI*ease((t-.23)/.64))+.28*Math.sin(Math.PI*ease((t-.78)/.37));
  const breath=quiet?0:Math.sin(3*t)*.024;
  const lean=.32+.29*intake+.33*release-.1*reply+breath;
  g.soles[leanIndex]=lean;
  for(const key of ['L','R'])g['arm-'+key].position.x=(key==='L'?-.273:.273)+.19*lean;
  g.head.position.x=.19*lean+.021*release;
  g.head.rotation.set(-.59+.25*intake-.19*laugh+.4*reply+breath,-.21-.66*reply,.06-.14*laugh-.13*release);
  g.eyes.morphTargetInfluences[0]=0;
  g.eyes.morphTargetInfluences[1]=.948*ease((laugh-.35)*1.55);
  express(g,t,intake,-.42*reply,0,0,0,quiet);
  g.face.morphTargetInfluences[2]=.27+.73*intake;
  g.face.morphTargetInfluences[5]=laugh;
  g['arm-L'].rotation.set(-.13-.27*laugh,-.14,-.205-.18*intake);
  g['elbow-L'].rotation.set(-.36-.83*intake+.51*reply,.28,-.12);
  g.left[0]=.81-.56*intake;
  brace(g,jun);
  visitor(actor,t,laugh,reply,quiet);
  group.updateMatrixWorld(true);
 };
 function camera(cam){
  const a=cam.aspect,f=Math.tan(cam.fov*Math.PI/360);
  const distance=Math.max(1.49,1.54/a)/f;
  const wide=a>1.04;
  look.set(.10,wide?1.11:.86,1.23);
  eye.set(-.38,1.35,1.23+distance);
  cam.position.copy(eye.applyMatrix4(tower.matrix));cam.up.set(0,1,0).transformDirection(tower.matrix);
  cam.lookAt(look.applyMatrix4(tower.matrix));cam.updateMatrixWorld();
 }
 tower.add(group);
 return {group,jun,actor,pose,camera,dispose(){
  group.removeFromParent();disposeExplorerSkin(actor);spots.dispose();spots.geometry.dispose();spots.material.dispose();coat.dispose();palm.dispose();mouth.dispose();
 }};
}
