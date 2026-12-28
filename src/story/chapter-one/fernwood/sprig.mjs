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
// Before Mira hands it over, the ends are tucked into the collar instead
// of the loop at the back of the bedroll.
export function collar(rig){
 for(const chain of rig.ties||[])chain[0].position.z=-.135;
}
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
 head.rotation.x=.36-.26*crouch+.41*load-.1*read;
 head.rotation.y=.045*Math.sin(read*Math.PI);
 collar(rig);
 for(const chain of rig.ties){
  chain[0].rotation.set(.32,.19,-.12);
  chain[1].rotation.x=-.21;
  chain[2].rotation.x=-.14;
  chain[3].rotation.x=.055*weight;
 }
 rig.wrap?.(head.rotation.x);
 blink(rig.eyes,t,1.22,reduced);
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
  reach(shoulder,target,pole.set(.52*s,-.79,-.63),l.arm,l.elbow,.32,.32);
  q.copy(l.arm.quaternion);l.arm.quaternion.premultiply(inv.copy(chest.quaternion).invert());
  l.hand.quaternion.copy(q).multiply(l.elbow.quaternion).invert().multiply(palm);
  const curl=.69-.86*ease((t-.4)/.29);
  l.knuckle.rotation.z=s*curl;l.tip.rotation.z=s*curl*1.26;
 }
 return read;
}
function cutFlap(pack,hinge){
 const g=pack.geometry,src=g.index.array,body=[],cover=[];
 const {parents,splitStart}=pack.userData;
 for(let j=13314;j<src.length;j+=3){
  const a=src[j],k=a<splitStart?a:parents[a-splitStart];
  const flap=k>=2475&&k<2922||k>=3153&&k<3442||k>=3673&&k<4337;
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
 for(let i=0;i<full.count;i+=3){
  const joint=bones[ids.getX(full.getX(i))];
  if(actor.rig.sides.some(l=>joint===l.hand||joint===l.knuckle||joint===l.tip||joint===l.thumb||joint===l.elbow)){
   gripIndices.push(full.getX(i),full.getX(i+1),full.getX(i+2));
  }
 }
 const hands=g.clone().setIndex(gripIndices);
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
 let added=false,lid,coat,session;
 function reset(){
  reader.visible=false;shelf.position.set(.865,-.012,.023);shelf.rotation.x=hinge.rotation.x=0;
 }
 function page(dialog,i,lines){
  if(!added){
   lines.push('Heavier than it looks. The weight settles evenly between your hands.',
    'A hand-stitched journal, half blank. A brass survey pin. One dry pinecone.');
   added=true;session.paint();return;
  }
  if(session.page===6&&session.inspected)session.clock=2.54;
  session.inspected=i===7;
  const here=session.intro&&session.mode==='talk'&&i>=6;
  const next=dialog.querySelector('[data-next]');
  if(session.intro&&i===5)next.textContent='Lift Rowan’s pack';
  if(here&&i===6)next.textContent='Open the flap';
  dialog.querySelector('#keeper-name').textContent=here?'Rowan’s pack':'Mira';
  dialog.querySelector('small').textContent=here?(i===6?'In your hands':'Under the flap'):'Forest keeper';
  session.lifting=here;
 }
 return {actor,reset,draw(w,camera,pack,reduced){
  if(!lid){
   const scarf=actor.rig.scarf;
   pack.userData=scarf.userData;
   lid=cutFlap(pack,hinge);
   coat=scarf.geometry.clone();coat.setDrawRange(0,13314);scarf.geometry=coat;
  }
  if(session!==w){
   session=w;added=false;w.pack=page;w.paint?.();
  }
  if(!w.lifting){reset();return false}
  const over=w.page===7,t=w.clock;
  reader.visible=true;
  for(const o of hide)o.visible=!over;
  actor.trim.geometry=over?hands:g;
  gather(actor,shelf,t,over||reduced);
  hinge.rotation.x=over?-2.84*(reduced?1:ease(t/.84)):0;
  // Hand off from the profile to an insert along the pouch normal.
  const side=w.side,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const mat=over?shelf:reader;mat.updateWorldMatrix(true,false);
  const span=over?Math.max(side?.485:.55,.426/(aspect*(side?.46:1)))
   :Math.max(side?1.21:w.shift>.2?1.84:1.52,.765/(aspect*(side?.52:1)));
  const x=side?span*aspect*.51:0;
  if(over){
   eye.set(x*.42,.281,.18+span/tan);
   target.set(x,.281-(side?0:Math.min(.16,w.shift)*span),.18);
  }else{
   const h=.6+.23*(reduced?1:ease((t-.8)/1.06)),d=span/tan;
   eye.set(d*.96-x*.28,h+.39,.28-d*.28-x*.96);
   target.set(-x*.28,h-(side?0:Math.min(.115,w.shift)*span),.28-x*.96);
  }
  camera.up.copy(up).transformDirection(mat.matrixWorld);
  camera.position.copy(eye).applyMatrix4(mat.matrixWorld);
  camera.lookAt(target.applyMatrix4(mat.matrixWorld));camera.updateMatrixWorld(true);
  return true;
 },dispose(){
  actor.trim.geometry=g;hands.dispose();disposeExplorerSkin(actor);coat?.dispose();reader.removeFromParent();material.dispose();
 }};
}
