import {speakLine} from '../../../characters/atelier-motion.mjs';
// Orchard cutaway. The interaction anchor remains on the shared trail.
// All positions below are in the existing gate's metre frame.
import * as T from '../../../../vendor/three.module.min.js';
import {PIPPIN,PLATE,VISTA} from './pippin-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {prepareHand,rustle} from '../../vellum.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';
import {hingeSound} from '../../chapter-one/clover/wicket.mjs';
import {ROUTE_DATE} from './coastal-investigation-layout.mjs';
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const v=()=>new T.Vector3();
function write(image,full){
 const page=document.createElement('canvas');
 page.width=image.width;page.height=image.height;
 const ctx=page.getContext('2d');
 ctx.drawImage(image,0,0);
 ctx.scale(page.width/1536,page.height/1024);
 ctx.fillStyle='#874126';ctx.textAlign='center';ctx.font='italic 72px Georgia,serif';
 ctx.fillText(ROUTE_DATE,1152,147);
 ctx.lineWidth=3;ctx.strokeStyle='#af7648';
 ctx.beginPath();ctx.moveTo(898,182);ctx.quadraticCurveTo(1110,174,1408,181);ctx.stroke();
 for(const [i,time,name] of [[0,'08:00','Fernwood'],[1,'09:05','High ridge · Jun'],[2,'09:40','Far shelter'],[3,'10:20','Road clears']]){
  const y=295+154*i;
  ctx.fillStyle=i===1?'#a13c23':'#35343c';
  ctx.font='bold 61px Georgia,serif';ctx.textAlign='left';
  if(i!==1||full){
   ctx.fillText(time,844,y);
   ctx.font='italic 55px Georgia,serif';
   ctx.fillText(name,1032,y,438);
  }
  ctx.strokeStyle=i===1&&full?'#b6512b':'#94704466';
  ctx.beginPath();ctx.moveTo(838,y+22);ctx.quadraticCurveTo(1110,y+33,1460,y+19);ctx.stroke();
 }
 const map=new T.CanvasTexture(page);
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 return map;
}
export function pencil(rate){
 const out=new Float32Array(Math.ceil(.57*rate));
 let air=0,seed=4532;
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  seed=Math.imul(seed,1664525)+1013904223|0;
  const prev=air;air+=.48*(seed/2147483648-air);
  out[i]=(air-prev)*.44*Math.sin(31*t)**4*Math.sin(Math.PI*t/.57);
 }
 return out;
}
export async function openMargin({loader,ground,gate,pivot}){
 const model=await loadSculpture(loader,PIPPIN,'pippin.task');
 const pages=[];
 try{
  const image=await new T.ImageLoader().loadAsync('./assets/stream/'+PLATE+'.webp');
  pages.push(write(image,false),write(image,true));
  const stage=atGate(gate.art,pivot,model,pages,ground);
  // Optional scenic insert. A delayed texture must never hold up a visit.
  new T.TextureLoader().load('./assets/stream/'+VISTA+'.webp',stage.setSea,undefined,()=>{});
  return stage;
 }catch(e){
  model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  for(const page of pages)page.dispose();
  throw e;
 }
}
function bind(w){
 const dialog=document.querySelector('#reef-winch');
 dialog.classList.add('survey');
 const hit=document.createElement('button');
 hit.dataset.scrap='';hit.style.cursor='pointer';dialog.append(hit);
 const next=dialog.querySelector('[data-next]');
 let pointer=null,start=0;
 const cancel=()=>{pointer=null;w.stroke=0};
 hit.onpointerdown=e=>{
  if(w.page!==7||pointer!==null||e.button!==0)return;
  pointer=e.pointerId;hit.setPointerCapture(pointer);start=e.clientY;
 };
 hit.onpointermove=e=>{
  if(e.pointerId===pointer)w.stroke=Math.min(1,Math.max(0,(e.clientY-start)/Math.max(46,hit.offsetWidth*.52)));
 };
 hit.onpointercancel=hit.onlostpointercapture=cancel;
 hit.onpointerup=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;w.traced=w.stroke>.25?w.stroke:0;
  next.click();
 };
 hit.onclick=()=>{if(!hit.hidden)next.click()};
 window.addEventListener('blur',cancel);
 w.sheet={hit,layout(i){
  if(i===7)w.traced=0;
  hit.hidden=i!==0&&i!==4&&i!==5&&i!==6&&i!==7;
  hit.style.cursor=i===7?'grab':'pointer';
  if(i!==7){pointer=null;w.stroke=0}
  hit.ariaLabel=next.textContent;
 },dispose(){window.removeEventListener('blur',cancel);hit.remove()}};
 w.paint();
}
export function atGate(gate,pivot,book,pages,ground){
 const wood=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68});
 const inks=pages.map(map=>new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false}));
 const pieces=book.children.slice();
 for(const piece of pieces){piece.material.dispose();piece.material=wood}
 const left=new T.Group(),west=book.getObjectByName('Ridge'),east=book.getObjectByName('Margin');
 west.material=inks[0];east.material=inks[1];
 left.add(west,book.getObjectByName('West'));book.add(left);
 const glove=new T.Group();
 for(const name of ['glove-reader','gauntlet-reader','reading-sleeve']){
  const part=book.getObjectByName(name);glove.add(part);
  if(name!=='glove-reader')part.position.y=.32;
 }
 const other=glove.clone(true);
 other.scale.z=-1;
 // Independently articulate the thumb over the edge of the closing book.
 const thumb=other.getObjectByName('glove-reader');
 const leather=thumb.geometry=thumb.geometry.clone(),pos=leather.attributes.position;
 const raise=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3);
 const retreat=raise.clone();
 const pointOnGlove=v();
 for(let i=0;i<pos.count;i++){
  pointOnGlove.fromBufferAttribute(pos,i);
  const lift=ease((pointOnGlove.x-.033)/.033)*ease((pointOnGlove.z-.036)/.045);
  raise.setXYZ(i,.059*lift,0,0);
  retreat.setXYZ(i,.019*lift,0,-.079*lift);
 }
 leather.morphTargetsRelative=true;leather.morphAttributes.position=[raise,retreat];thumb.updateMorphTargets();
 book.add(glove,other);
 const verge=book.getObjectByName('Wind_verge');
 if(verge){verge.removeFromParent();verge.position.z=.126;verge.scale.set(1.12,1.25,1)}
 const jun=new T.Group(),stage=new T.Group(),leaf=gate.getObjectByName('wicket-leaf');
 // Share clothing, eyes and textures. Exclude the separate harvest props.
 for(const child of pivot.children){
  if(child.name.startsWith('npc-clover-')||child.name==='costume-clover')jun.add(child.clone(true));
 }
 const part=name=>jun.getObjectByName(name);
 part('oat-ear')?.removeFromParent();
 const head=part('npc-clover-head'),eyes=part('blink'),face=part('face-clover');
 const arm=part('npc-clover-arm-R'),fore=part('npc-clover-elbow-R');
 const sleeve=part('trade-clover-elbow-R'),palm=prepareHand(sleeve);
 const spare=part('trade-clover-elbow-L');
 stage.name='Orchard exchange';jun.name='Gatekeeper';book.name='Pocket journal';
 stage.add(jun,book);if(verge)stage.add(verge);gate.add(stage);stage.visible=false;
 const up=v(),axis=v(),target=v(),across=v(),aim=v(),eye=v(),pole=v().set(-.4,-.82,.77);
 const frame=new T.Matrix4(),orient=new T.Quaternion(),inverse=new T.Quaternion();
 jun.position.set(1.18,0,.58);jun.rotation.y=.81;
 const point=v().copy(jun.position).applyMatrix4(gate.matrix).normalize();
 if(ground)jun.position.y=point.multiplyScalar(ground.radiusAt(point.toArray())).applyMatrix4(frame.copy(gate.matrix).invert()).y;
 jun.updateMatrix();
 const relative=jun.matrix.clone().invert(),yaw=jun.quaternion.clone().invert();
 const normal=new T.Quaternion().setFromAxisAngle(axis.set(1,0,0),Math.PI/2);
 const grip=new T.Quaternion().setFromRotationMatrix(frame.makeBasis(axis.set(0,1,0),up.set(0,0,1),across.set(1,0,0)));
 // The painted recollection only exists behind the real swinging leaf.
 const vista=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({fog:false,toneMapped:false}));
 vista.visible=false;stage.add(vista);
 let active,last=-1,angle=0,dead=false;
 const inverseGate=new T.Matrix4(),qGate=new T.Quaternion();
 function setSea(map){
  if(dead){map.dispose();return}
  map.colorSpace=T.SRGBColorSpace;
  vista.material.map=map;
  vista.material.needsUpdate=true;
 }
 function hide(){
  if(!stage.visible)return;
  pivot.visible=true;stage.visible=false;
  leaf.rotation.y=angle;active=null;last=-1;
 }
 function draw(w,camera,quiet,knock,day=1){
  if(!w.sheet&&w.paint)bind(w);
  if(active!==w){active=w;last=-1;angle=leaf.rotation.y}
  stage.visible=true;pivot.visible=false;
  const i=w.page,t=quiet?3:w.clock,sway=quiet?0:Math.sin(3*w.time);
  const push=i===6?ease((t-.48)/1.27):i>6?1:0;
  const turn=i===8?ease((t-1.35)/.84):0;
  if(last!==i){
   if(i===6)knock?.(hingeSound,.84,'orchard-hinge');
   if(i===5)knock?.(pencil,1,'pippin-pencil');
   if(i===0||i===8)knock?.(rustle,1.06,'vellum');
   last=i;
  }
  leaf.rotation.y=push*1.573;
  const blink=quiet?0:Math.max(0,1-Math.abs((w.time+1.67)%4.09-2.5)*10);
  const squint=i===1?.57:i===2?.39:.11;
  head.rotation.set((i===0?.28:i===3?.31:i===6?.15:.026)+.018*sway,
    -.92+(i===1?-.29:i===3?.42:i===6?-.54:0),i===1?-.09:.04);
  speakLine(face,w.speech,t,quiet);
  face.morphTargetInfluences[0]=squint;
  face.morphTargetInfluences[1]=i===3?.53:-.14;
  face.morphTargetInfluences[2]=i===4?-.68:i===1?.73:.29;
  eyes.morphTargetInfluences[0]=i===3?.48:-.38;
  eyes.morphTargetInfluences[1]=Math.max(blink,squint*.59);
  eyes.scale.y=1-blink*.93;
  part('npc-clover-arm-L').rotation.set(-.12-.23*squint,.48,-.22);
  part('npc-clover-elbow-L').rotation.set(-.57,.19,.79);
  spare.morphTargetInfluences.fill(0);spare.morphTargetInfluences[0]=1;
  // Lift clear of the pin, then press the outer diagonal brace while it swings away.
  const transfer=i===6?ease(t/.48):0,withdraw=ease((push-.017)/.26);
  const over=ease(transfer*1.5),land=ease((transfer-.38)/.62);
  target.set(1.856-.56*over-.15*withdraw,1.299+.124*Math.sin(transfer*Math.PI)-.121*land-.144*withdraw,
    .437-.2975*land-.132*Math.min(1,push/.029)+.541*withdraw);
  if(i>=7)target.set(1.146,1.034,.549);
  target.applyMatrix4(relative);
  reach(arm.position,target,pole,arm,fore,.32,.32);
  up.set(0,1,0).applyQuaternion(fore.quaternion).applyQuaternion(arm.quaternion);
  across.crossVectors(up,axis.set(0,-1,0)).normalize();axis.crossVectors(across,up);
  palm.local.setFromRotationMatrix(frame.makeBasis(across,up,axis));
  fore.quaternion.copy(inverse.copy(arm.quaternion).invert()).multiply(palm.local);
  sleeve.morphTargetInfluences.fill(0);
  orient.copy(yaw).multiply(normal).slerp(palm.local,withdraw);
  palm.aim(orient,0,-.92*(1-transfer));
  const reading=i===0||i===5||i>=7;
  book.visible=reading;
  const from=w.traced||0;
  const trace=i===8?from+(1-from)*ease((t-.09)/.98):i===7?w.stroke||0:0;
  left.rotation.z=-3.084*turn;
  // Support the binding with one hand while the other follows the drawing.
  // Release the edge before the cover swings through the thumb.
  const release=i===8?ease((t-1.08)/.27):0;
  const clear=i===8?ease((t-1.1)/.22):0;
  other.quaternion.copy(grip);
  // Slide the thumb around the fore edge before the cover reaches it.
  // Keep the finger pads beneath the boards throughout.
  other.position.set(.321,-.052,.143);
  const settle=i===8?ease((t-2.19)/.235):0;
  thumb.morphTargetInfluences[0]=clear-.171*settle;
  thumb.morphTargetInfluences[1]=clear-settle;

  glove.quaternion.copy(grip);
  glove.position.set(-.322+.004*trace-.24*release,-.052-.18*ease((release-.38)/.62),.018+.125*trace+.24*release);
  book.position.set(.83,1.22,1.56);book.rotation.set(.677,0,-.044+.01*sway);
  east.material=i===0?inks[0]:inks[1];
  gate.updateMatrixWorld(true);
  const m=gate.matrixWorld,side=w.side,aspect=camera.aspect,k=Math.tan(camera.fov*Math.PI/360);
  function view(x,y,z,pitch,width,min,rot=0){
   const span=Math.max(min,width/(aspect*(side?.48:1)));
   aim.set(x,y,z);
   across.set(Math.cos(rot),0,-Math.sin(rot));
   camera.up.set(-Math.sin(pitch)*Math.sin(rot),Math.cos(pitch),-Math.sin(pitch)*Math.cos(rot));
   if(side)aim.addScaledVector(across,span*aspect*.492);
   else aim.addScaledVector(camera.up,-span*(innerHeight<700?.18:.098));
   eye.set(Math.cos(pitch)*Math.sin(rot),Math.sin(pitch),Math.cos(pitch)*Math.cos(rot));
   camera.position.copy(aim).addScaledVector(eye,span/k).applyMatrix4(m);
   camera.up.transformDirection(m);camera.lookAt(aim.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(reading)view(.83+.093*turn,1.22,1.56,.88,.307,side?.218:.368);
  else if(i===3)view(1.79,1.18,.28,.27,.207,.226,.32);
  else if(i===6)view(.31,1.15,.1,.14,1.56,1.28,-.18);
  else if(i===1)view(1.25,1.658,.58,.024,.375,.439,.04);
  else view(1.413,1.467,.451,.072,.608,.549,.08);
  vista.visible=i===6&&!!vista.material.map;
  if(verge)verge.visible=vista.visible;
  if(vista.visible){
   const depth=aim.distanceTo(camera.position)+1.36;
   const height=2*depth*k;
   // Keep the cliff in the opening on tall handsets and wide displays.
   const scale=Math.max(1.02,aspect/(side?1.215:1.47));
   vista.scale.set(height*scale*1.5,height*scale,1);
   vista.position.set(height*(side?-.095*aspect:.115),height*.005,-depth)
    .applyMatrix4(camera.matrixWorld).applyMatrix4(inverseGate.copy(m).invert());
   vista.quaternion.setFromRotationMatrix(frame.extractRotation(m)).invert()
    .multiply(qGate.setFromRotationMatrix(camera.matrixWorld));
   vista.material.color.setRGB(.15+.85*day,.235+.765*day,.48+.52*day);
   vista.updateMatrixWorld(true);
  }
  const hit=w.sheet?.hit;
  if(hit&&!hit.hidden){
   if(reading)aim.set(i===7?-.127:.118,.005,0).applyMatrix4(book.matrixWorld);
   else aim.set(i===6?.3:1.804,1.2,.3).applyMatrix4(m);
   aim.project(camera);
   hit.style.left=(aim.x+1)*50+'%';hit.style.top=(1-aim.y)*50+'%';
   hit.style.width=Math.max(50,Math.min(innerWidth*(side?.19:.37),innerHeight*.37))+'px';
  }
 }
 return {draw,stage,hide,setSea,dispose(){
  dead=true;leather.dispose();vista.material.map?.dispose();vista.material.dispose();vista.geometry.dispose();
  hide();palm.dispose();stage.removeFromParent();
  for(const mesh of pieces)mesh.geometry.dispose();
  for(const resource of [wood,...pages,...inks])resource.dispose();
 }};
}
