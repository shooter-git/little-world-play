// Scene 01, from the ground to the reader's hands. The double uses the
// original explorer kit, so the network actor and all travel joints stay live.
import {Group,Vector3,Quaternion,Mesh,DoubleSide,MeshStandardMaterial} from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SPRIG} from './sprig-art.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0),right=new Vector3(1,0,0);
const joint=new Vector3(),dir=new Vector3(),target=new Vector3(),tip=new Vector3();
const q=new Quaternion(),inv=new Quaternion(),palm=new Quaternion();
const grip=new Quaternion().setFromAxisAngle(right,-Math.PI/2);
// In the actor's local frame, solve the nearer joint and then the distal one.
// Both hands and both soles keep their own world orientations.
export function reach(start,end,pole,upper,lower,a,b){
 const d=dir.subVectors(end,start).length();
 dir.normalize();
 const along=(a*a-b*b+d*d)/(2*d);
 joint.copy(pole).addScaledVector(dir,-dir.dot(pole)).normalize()
  .multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(dir,along);
 upper.quaternion.setFromUnitVectors(down,joint.normalize());
 tip.copy(end).sub(start).addScaledVector(joint,-a).normalize();
 lower.quaternion.setFromUnitVectors(down,tip).premultiply(inv.copy(upper.quaternion).invert());
}
const pole=new Vector3(),shoulder=new Vector3(),eye=new Vector3();
export function gather(actor,shelf,clock,reduced){
 const {root,rig}=actor,{chest,head}=rig;
 const t=reduced?4:clock;
 const crouch=ease(t/.64),load=ease((t-.68)/1.18),lean=ease((t-.62)/1.05),settle=ease((t-1.6)/.53);
 const weight=Math.sin(Math.PI*ease((t-.65)/.32));
 const read=ease((t-1.81)/.73);
 const y=.721-.25*crouch+.415*load-.035*weight-.023*settle;
 const z=.67+.042*crouch-.083*load;
 const tilt=.49+.54*crouch-.84*lean+.052*weight;
 root.position.set(0,y-.92,z);chest.rotation.x=tilt;
 const glance=reduced?0:Math.sin(Math.PI*ease((t-1.34)/1.28));
 head.rotation.x=.36-.26*crouch+.41*load-.1*read-.29*glance;
 head.rotation.y=.045*Math.sin(read*Math.PI)+.48*glance;
 for(const chain of rig.ties){
  chain[0].rotation.set(.32,.19,-.12);
  chain[1].rotation.x=-.21;
  chain[2].rotation.x=-.14;
  chain[3].rotation.x=.055*weight;
 }
 rig.wrap?.(head.rotation.x);
 blink(rig.eyes,t,1.22,reduced);
 // He checks the weight, looks up to Mira before his head turns, then
 // follows the flap down. The scene double is reused on a second visit.
 if(rig.face?.morphTargetDictionary?.breath===5){
  const face=rig.face.morphTargetInfluences,eyes=rig.eyes.morphTargetInfluences;
  const meet=reduced?0:Math.sin(Math.PI*ease((t-1.23)/1.19));
  eyes[0]=.82*meet;
  eyes[1]+=(1-eyes[1])*(reduced?0:.26*weight+.085*read);
  face[1]=.61*meet-.45*weight;
  face[2]=.81*glance-.59*weight;
  face[5]=.28*weight+.41*meet;
 }
 shelf.position.y=-.012+.877*load-.031*settle;
 shelf.position.z=.023+.137*load;
 shelf.rotation.x=-.052*load-.47*read;
 for(const l of rig.sides){
  const s=Math.sign(l.arm.position.x);
  const base=l.leg.position;
  target.set(base.x+s*.078,-l.soleFloor-root.position.y,z-.64+s*.092);
  reach(base,target,pole.set(.28*s,0,1),l.leg,l.knee,.39,.4);
  l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert();
  shoulder.copy(l.arm.position).applyQuaternion(chest.quaternion).add(chest.position);
  target.set(-s*.37,.222,.087).applyQuaternion(shelf.quaternion);
  target.set(-target.x,target.y+shelf.position.y+.009-root.position.y,z-target.z-shelf.position.z+.023);
  palm.setFromAxisAngle(right,-shelf.rotation.x).multiply(grip);
  target.add(tip.set(0,.046,0).applyQuaternion(palm));
  const approach=1-ease(t/.61);
  target.x+=s*.102*approach;target.y+=.442*approach;target.z-=.062*approach;
  // Arc the right glove around the bound spar, then close onto the handle.
  if(s>0)target.x+=.061*ease(t/.23)*ease((.56-t)/.26);
  reach(shoulder,target,pole.set((.52+1.25*read)*s,-.79-1.34*read,-.63+.12*read),l.arm,l.elbow,.32,.32);
  q.copy(l.arm.quaternion);l.arm.quaternion.premultiply(inv.copy(chest.quaternion).invert());
  l.hand.quaternion.copy(q).multiply(l.elbow.quaternion).invert().multiply(palm);
  const curl=.69-.86*ease((t-.4)/.29);
  l.knuckle.rotation.z=s*curl;l.tip.rotation.z=s*curl*1.26;
 }
 return read;
}
function cutFlap(pack,hinge){
 const g=pack.geometry,src=g.index.array,body=[],cover=[];
 const {parents,splitStart,regions:r}=pack.userData;
 for(let j=g.drawRange.start;j<src.length;j+=3){
  const a=src[j],k=a<splitStart?a:parents[a-splitStart];
  const flap=k>=r.lid&&k<r.pocketL||k>=r.threadL&&k<r.pocketR||k>=r.threadR&&k<r.roll;
  (flap?cover:body).push(a,src[j+1],src[j+2]);
 }
 const lid=pack.clone();
 lid.geometry=g.clone().setIndex(cover);lid.geometry.setDrawRange(0,cover.length);
 // Thin the old solid panel into a flexible cover and stop both lower
 // straps at its seam. Leave the case and the bedroll untouched.
 const p=lid.geometry.attributes.position;
 for(const a of new Set(cover)){
  p.setY(a,.995+Math.max(.081,Math.min(.346,p.getY(a)-.995)));
  p.setZ(a,-.26-.267-(-p.getZ(a)-.325)*.48);
 }
 lid.geometry.computeBoundingSphere();
 lid.position.sub(hinge.position);
 hinge.add(lid);
 g.setIndex(body);g.setDrawRange(0,body.length);
 return lid;
}
export async function unfold(kit,field,shelf,loader){
 const model=await loadSculpture(loader,SPRIG,'sprig.task');
 const root=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root});
 for(const child of root.children)if(/glider|motor/.test(child.name))child.visible=false;
 // In the reader's view keep the actual gripping hands and forearms.
 // Hide only the parts that come between the player and the opening.
 const hide=root.children.filter(o=>o.visible&&o!==actor.trim&&!o.name.includes('-arm-'));
 const g=actor.trim.geometry,ids=g.attributes.skinIndex,bones=actor.trim.skeleton.bones;
 const full=g.index,gripIndices=[];
 g.setDrawRange(0,full.count); // The reader has yet to put the pack on.
 for(let i=0;i<full.count;i+=3){
  const joint=bones[ids.getX(full.getX(i))];
  if(actor.rig.sides.some(l=>joint===l.hand||joint===l.knuckle||joint===l.tip||joint===l.thumb||joint===l.elbow)){
   gripIndices.push(full.getX(i),full.getX(i+1),full.getX(i+2));
  }
 }
 const hands=g.clone().setIndex(gripIndices);hands.setDrawRange(0,gripIndices.length);
 const reader=new Group();reader.name='Rowan-reader';reader.position.set(.865,-.009,.023);
 reader.visible=false;reader.add(root);field.add(reader);root.rotation.y=Math.PI;
 const hinge=new Group();hinge.name='Satchel-hinge';hinge.position.set(0,.337,.264);shelf.add(hinge);
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.78,side:DoubleSide});
 const lining=model.getObjectByName('sun-lining');
 for(const part of [...model.children]){
  part.material.dispose();part.material=material;part.castShadow=part.receiveShadow=true;
  if(part===lining){part.rotation.x=Math.PI;hinge.add(part)}
  else shelf.add(part);
 }
 let lid,coat,session;
 // Pivot around the held object. Projection uses the gameplay camera, so
 // zoom, safe orientation changes and the side layout share one transform.
 const anchors=[new Vector3(-.044,.214,.2),new Vector3(.117,.274,.19),new Vector3(.132,.164,.221),new Vector3(-.255,.554,.285)];
 const focus=new Vector3(),sample=new Vector3(),closeEye=new Vector3(),closeAim=new Vector3();
 let zoom=0,previous=0,selected=0;
 function reset(){
  zoom=0;reader.visible=false;shelf.position.set(.865,-.012,.023);shelf.rotation.x=hinge.rotation.x=0;
 }
 function page(){
  if(session.page===6&&session.inspected)session.clock=2.54;
  session.inspected=session.page===7;
 }
 return {actor,reset,draw(w,camera,pack,reduced){
  if(!lid){
   const scarf=actor.rig.scarf;
   pack.userData=scarf.userData;
   const seam=pack.geometry.drawRange.start;
   lid=cutFlap(pack,hinge);
   coat=scarf.geometry.clone();coat.setDrawRange(0,seam);scarf.geometry=coat;
  }
  if(session!==w){
   session=w;previous=w.time||0;zoom=0;w.pack=page;w.paint?.();
  }
  if(!w.lifting){reset();return false}
  const over=w.page===7,t=w.clock;
  const elapsed=Math.max(0,Math.min(.1,(w.time||0)-previous));previous=w.time||0;
  if(!over)zoom=0;
  else if(reduced)zoom=w.detail==null?0:1;
  else zoom=Math.max(0,Math.min(1,zoom+elapsed*(w.detail==null?-4:3.4)));
  reader.visible=true;
  for(const o of hide)o.visible=!over;
  actor.trim.geometry=over?hands:g;
  gather(actor,shelf,t,over||reduced);
  hinge.rotation.x=over?-2.84*(reduced?1:ease(t/.84)):0;
  // Hand off from the profile to an insert along the pouch normal.
  const side=w.side,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const mat=over?shelf:reader;mat.updateWorldMatrix(true,false);
  const span=over?Math.max(side?.578:.48,.368/(aspect*(side?.46:1)))
   :Math.max(side?1.45:w.shift>.2?1.84:1.52,.923/(aspect*(side?.52:1)));
  const x=side?span*aspect*.51:0;
  if(over){
   eye.set(x*.13,side?.54:.47,.18+span/tan);
   target.set(side?x*.816:x,.273-(side?0:Math.min(.16,w.shift)*span),.18);
   if(zoom>0){
    if(w.detail!=null)selected=w.detail;
    focus.copy(anchors[selected]);
    if(selected===3)focus.y-=.061;
    const radius=selected===0?.151:selected===3?.115:.092;
    const half=Math.max(radius*(side?1.43:1.76),radius/(aspect*(side?.45:1)));
    const offset=side?.51*half*aspect:0;
    const rise=side?0:half*.11;
    closeAim.set(focus.x+offset,focus.y-rise,focus.z);
    closeEye.copy(closeAim);closeEye.z+=half/tan;
    eye.lerp(closeEye,ease(zoom));target.lerp(closeAim,ease(zoom));
   }
  }else{
   // Ease around the bag as it rises. Keep the stump clear at ground level
   // and frame Mira beside the roll when the visitor looks inside.
   const lift=reduced?1:ease((t-.85)/1.28);
   const h=.69+.18*lift,d=span/tan;
   const angle=.215+.656*lift-(side?Math.atan2(x,d)*.93:0);
   const a=Math.cos(angle),b=Math.sin(angle);
   const centre=side?-.196:-.222,depth=.29;
   eye.set(d*a+centre-x*b,h+.43,depth-d*b-x*a);
   target.set(centre-x*b,h-(side?0:Math.min(.115,w.shift)*span),depth-x*a);
  }
  camera.up.copy(up).transformDirection(mat.matrixWorld);
  camera.position.copy(eye).applyMatrix4(mat.matrixWorld);
  camera.lookAt(target.applyMatrix4(mat.matrixWorld));camera.updateMatrixWorld(true);
  if(over&&w.locate){
   for(let i=0;i<anchors.length;i++){
    if(zoom>0||w.detail!=null||(!reduced&&t<.84)){w.locate(i,null);continue}
    sample.copy(anchors[i]).applyMatrix4(shelf.matrixWorld).project(camera);
    w.locate(i,50*(1+sample.x),50*(1-sample.y));
   }
  }
  return true;
 },dispose(){
  actor.trim.geometry=g;hands.dispose();disposeExplorerSkin(actor);coat?.dispose();reader.removeFromParent();material.dispose();
 }};
}
