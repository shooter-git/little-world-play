// A close scene with two dressed doubles. No changes to the quest or the free-roaming actors.
import {Group,Mesh,PlaneGeometry,MeshBasicMaterial,MeshStandardMaterial,DoubleSide,Vector3,Quaternion,Matrix4,TextureLoader,SRGBColorSpace} from '../../../../vendor/three.module.min.js';
import {animateGuide} from '../../../characters/actor-art.mjs';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {reach} from './sprig.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {INK,PAPER} from './ink-art.mjs';

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const v=new Vector3(),u=new Vector3(),point=new Vector3(),pole=new Vector3(),a=new Vector3(),b=new Vector3();
const palm=new Quaternion(),q=new Quaternion(),frame=new Matrix4();
// Neutral middle fingertip in the keeper forearm mesh, including the pad offset.
const tip=new Vector3(.015,-.499,.026);
const correction=new Quaternion().setFromUnitVectors(tip.clone().normalize(),new Vector3(0,-1,0));
const down=new Vector3(0,-1,0),right=new Vector3(1,0,0);
function tap(g,f,drop){
 const upper=g['arm-R'],fore=g['elbow-R'];
 upper.position.y=g['arm-L'].position.y=1.36-drop;
 g['arm-L'].rotation.set(-.12,0,-.14);g['elbow-L'].rotation.set(-.22,0,.04);
 g.left.fill(0);g.left[0]=1;g.right.fill(0);
 // In the keeper's own frame. Roll the thumb away from the journal.
 point.set(.378,.6,.24).lerp(v.set(.074,1.286,.709),f);
 point.z+=.055*Math.sin(Math.PI*f);
 const axis=a.subVectors(point,upper.position),d=axis.length();
 axis.normalize();
 const length=tip.length();
 const k=(d*d+.32*.32-length*length)/(2*d);
 pole.set(.54,-1,-.25).addScaledVector(axis,-pole.dot(axis)).normalize()
  .multiplyScalar(Math.sqrt(Math.max(0,.32*.32-k*k))).addScaledVector(axis,k);
 upper.quaternion.setFromUnitVectors(down,v.copy(pole).normalize());
 b.copy(upper.position).add(pole).sub(point).normalize();
 u.set(1,0,0).lerp(v.set(0,1,.02),f);
 v.crossVectors(u,b).normalize();u.crossVectors(b,v);
 fore.quaternion.setFromRotationMatrix(frame.makeBasis(u,b,v)).multiply(correction).premultiply(q.copy(upper.quaternion).invert());
}

// Distance to the wrist as the flyleaf rolls from the fingertips to the thumb.
const keys=[.227,.225,.224,.217,.206,.194,.199,.193,.199,.2,.204,.209,.206,.201,.203,.204,.209,.199,.207,.211,.207];
function edge(open){
 const last=keys.length-1,k=open*last,i=Math.min(last-1,Math.floor(k));
 return keys[i]+(keys[i+1]-keys[i])*(k-i);
}
export function hold(actor,book,angle,open){
 const rig=actor.rig;
 book.position.set(-.01*(1-open),1.17,.33);
 book.rotation.set(Math.PI*.5-angle,Math.PI,0,'XYZ');
 for(const l of rig.sides){
  const s=Math.sign(l.arm.position.x);
  // Keep the spine-side thumb clear until the flyleaf swings past.
  // Then close each pinch with the index under the cover and thumb above.
  const pinch=s<0?ease((open-.08)/.18):ease((open-.83)/.17);
  const x=s<0?.249-.041*pinch*pinch:-edge(open);
  point.set(x,s>0?.065-.12*open:-.082,-.027);
  if(s>0)point.applyAxisAngle(v.set(0,1,0),(1-open)*Math.PI);
  if(s>0)point.z+=.038*(1-open)**2;
  point.applyQuaternion(book.quaternion).add(book.position);
  palm.setFromAxisAngle(right,-Math.PI/2-angle);
  point.add(v.set(0,.046,0).applyQuaternion(palm));
  a.copy(l.arm.position).add(rig.chest.position);
  reach(a,point,pole.set(.56*s,-.93,-.23),l.arm,l.elbow,.32,.32);
  l.hand.quaternion.copy(l.arm.quaternion).multiply(l.elbow.quaternion).invert().multiply(palm);
  l.knuckle.rotation.z=s*.11;l.tip.rotation.z=s*.28;
  l.knuckle.rotation.y=-s*.57*pinch;
  l.thumb.rotation.y=s*pinch*(s<0?.18:.234);
 }
}

export function stageBook(kit,model,paper,glow){
 const scene=new Group(),reader=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root:reader}),rig=actor.rig;
 const mira=kit.getObjectByName('npc-fernwood').clone(true);
 for(const o of reader.children)if(/glider|motor/.test(o.name))o.visible=false;
 scene.name='In the doorway';scene.add(mira,reader);
 mira.position.set(-.56,.013,-.21);reader.position.set(.57,0,.11);
 mira.rotation.set(0,1.09,0);reader.rotation.set(0,1.08,0);
 animateGuide(mira,0,v.set(1,1,1),0,true,true);
 const g=mira.userData.guideRig;
 const leather=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.77});
 const paint=new MeshBasicMaterial({map:paper,toneMapped:false,side:DoubleSide});
 const hide=reader.children.filter(o=>o.visible&&o!==actor.trim&&!o.name.includes('-arm-'));
 const full=actor.trim.geometry,ids=full.attributes.skinIndex,bones=actor.trim.skeleton.bones;
 const indices=[];
 for(let i=0;i<full.index.count;i+=3){
  const joint=bones[ids.getX(full.index.getX(i))];
  if(rig.sides.some(l=>joint===l.hand||joint===l.knuckle||joint===l.tip||joint===l.thumb||joint===l.elbow)){
   indices.push(full.index.getX(i),full.index.getX(i+1),full.index.getX(i+2));
  }
 }
 const hands=full.clone().setIndex(indices);
 function cutaway(yes){
  for(const o of hide)o.visible=!yes;
  actor.trim.geometry=yes?hands:full;
 }
 const hinge=new Group(),page=model.getObjectByName('rowan'),cover=model.getObjectByName('flyleaf');
 model.traverse(o=>{if(o.isMesh){o.material.dispose();o.material=o===page?paint:leather;}});
 hinge.add(page,cover);model.add(hinge);reader.add(model);
 let shade;
 if(glow){
  shade=new Mesh(new PlaneGeometry(1.04,.72),new MeshBasicMaterial({map:glow,opacity:.68,color:0x3a1c1b,transparent:true,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;
  for(const person of [mira,reader]){
   const foot=shade.clone();foot.position.copy(person.position);foot.position.y=.007;scene.add(foot);
  }
 }
 function pose(i,t,reduced){
  cutaway(false);
  const read=i>=5,at=i===1;
  const relief=i>0||reduced?1:ease(t/.94),stone=i===4?(reduced?1:ease(t/.8)):0;
  const contact=at?(reduced?1:ease(t/.58)*(1-ease((t-.78)/.63))):0;
  const look=i===6?(reduced?1:ease(t/.94)):0;
  const open=i===5?(reduced?1:.54+.46*ease(t/.62)):i===6&&!reduced?1-ease((t-1.1)/1.16):0;
  g.pivot.rotation.set(0,0,0);g.soles.fill(0);
  g.head.rotation.set(-.49+.49*relief+.39*contact-.12*stone,.45-.51*contact-1.15*stone,-.045*relief);
  g.head.position.y=1.64-.013*relief;
  g.face.morphTargetInfluences[2]=.36+.41*relief;
  blink(g.eyes,t,1.31,reduced);
  tap(g,contact,.013*relief);
  rig.head.rotation.set(read?.54-.98*look:-.04+.07*contact,read?.59*look:-1.06,.03);
  blink(rig.eyes,t,1.53,reduced);rig.wrap?.(rig.head.rotation.x);
  for(const chain of rig.ties){
   chain[0].rotation.x=.24;chain[1].rotation.x=-.19;
   chain[2].rotation.x=-.08;chain[3].rotation.x=.08*look;
  }
  if(read)hold(actor,model,.57-.36*look,open);
  else{
   model.position.set(-.163,1.26,-.406);model.rotation.set(0,0,0);
   for(const l of rig.sides){
    const s=Math.sign(l.arm.position.x);
    l.arm.rotation.set(-.084,0,s*.15);l.elbow.rotation.set(-.25,0,-s*.08);
    l.hand.rotation.set(0,0,0);l.knuckle.rotation.y=l.thumb.rotation.y=0;
    l.knuckle.rotation.z=.47*s;l.tip.rotation.z=.38*s;
   }
  }
  hinge.rotation.y=(1-open)*Math.PI;
  scene.updateWorldMatrix(true,true);
  return {contact,open,look};
 }
 const cameraAt=(camera,w)=>{
  const side=w.side,aspect=camera.aspect,tan=Math.tan(camera.fov*Math.PI/360);
  const item=w.page===5,touch=w.page===1;
  const span=item?Math.max(.2,.192/(aspect*(side?.54:1))):Math.max(.94,(w.page===6?1.105:.975)/(aspect*(side?.55:1)));
  const d=span/tan;let offset=side?span*aspect*.44:0;
  const m=item?model.matrixWorld:scene.matrixWorld;
  cutaway(item);
  if(item){
   v.set(offset,.01,d);u.set(offset,side?0:-.13*span,0);
  }else{
   if(w.page===6)offset+=.112;
   const h=touch?1.28:1.16;
   v.set(offset,h+.08,d);u.set(offset,h-(side?0:.17*span),0);
  }
  camera.up.set(0,1,0).transformDirection(m);
  camera.position.copy(v).applyMatrix4(m);camera.lookAt(u.applyMatrix4(m));camera.updateMatrixWorld();
 };
 return {scene,pose,cameraAt,mira,actor,book:model,dispose(){
  cutaway(false);hands.dispose();scene.removeFromParent();disposeExplorerSkin(actor);
  model.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
  shade?.geometry.dispose();shade?.material.dispose();leather.dispose();paint.dispose();paper.dispose();
 }};
}
export async function doorway(kit,site,loader,glow){
 const [model,paper]=await Promise.all([loadSculpture(loader,INK,'ink.task'),new TextureLoader().loadAsync('./assets/stream/'+PAPER+'.webp')]);
 paper.colorSpace=SRGBColorSpace;paper.flipY=false;
 const stage=stageBook(kit,model,paper,glow);
 stage.scene.position.set(0,.068,2.77);site.obj.add(stage.scene);
 stage.scene.visible=false;
 return {show(w){
  const live=!!w?.returnBook&&w.mode==='talk';
  stage.scene.visible=live;
  if(live){
   site.obj.visible=true;site.garden?.(0,'high',0);
   if(!w.inkReady){w.inkReady=true;w.paint()}
  }
 },draw(w,camera,reduced){
  if(!stage.scene.visible)return false;
  stage.pose(w.page,w.clock,reduced);
  stage.cameraAt(camera,w);
  return true;
 },dispose:stage.dispose};
}
