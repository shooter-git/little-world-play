// The expedition has already recorded the sheet. Its position and gesture are local.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';
import {prepareHand,rustle} from '../../vellum.mjs';
import {SLIP} from './slip-art.mjs';
const v=()=>new T.Vector3(),ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export async function mount(obj,loader,glow){
 const src=await loadSculpture(loader,SLIP,'slip.task');
 let paint;
 try{paint=await new T.TextureLoader().loadAsync('./assets/whisperfall-route-sketch.webp')}
 catch(e){src.traverse(m=>{if(m.isMesh){m.material.dispose();m.geometry.dispose()}});throw e}

 paint.flipY=false;paint.colorSpace=T.SRGBColorSpace;
 return dress(obj,src,paint,glow,loader);
}
function gesture(w){
 const dialog=document.querySelector('#reef-winch');
 const hit=document.createElement('button');
 hit.dataset.scrap='';hit.ariaLabel=w.overlay?'Lay the rubbing over the sketch':'Turn the paper';hit.hidden=true;
 hit.setAttribute('data-pointer-release','');dialog.append(hit);
 let held=null,x=0,y=0,moved=false;
 function clear(){held=null;w.turn=0}
 function drag(e){
  if(e.pointerId!==held)return;
  const d=w.overlay?Math.max(0,e.clientY-y):Math.hypot(e.clientX-x,e.clientY-y);
  if(Math.hypot(e.clientX-x,e.clientY-y)>5)moved=true;
  w.turn=Math.min(.99,d/(hit.offsetWidth*.63));
 }
 hit.onpointerdown=e=>{
  if(held!==null||e.button!==0)return;
  held=e.pointerId;x=e.clientX;y=e.clientY;moved=false;
  hit.setPointerCapture(held);
 };
 hit.onpointermove=drag;
 hit.onpointerup=e=>{
  if(e.pointerId!==held)return;
  drag(e);held=null;
  if(!moved||w.turn>.62){w.release=w.turn;w.finishTurn();}
  else clear();
 };
 hit.onpointercancel=hit.onlostpointercapture=e=>{if(e.pointerId===held)clear()};
 hit.onclick=e=>{if(!e.detail&&!e.pointerType)w.finishTurn()};
 window.addEventListener('blur',clear);
 w.sheet={hit,layout(i,last){
  if(w.overlay&&i===0&&hit.hidden)w.release=0;
  hit.hidden=i!==last-1;
  if(i!==last||w.overlay&&hit.hidden)clear();
 },dispose(){clear();window.removeEventListener('blur',clear);hit.remove()}};
 w.paint();
}
export function dress(obj,src,paint,glow,loader){
 const pivot=obj.getObjectByName('keeper-pivot'),arm=obj.getObjectByName('keeper-elbow-R');
 const hand=prepareHand(arm);
 let g,shoulder,elbow;
 const wood=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8});
 const leaf=new T.MeshBasicMaterial({map:paint,vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const contact=new T.MeshBasicMaterial({color:0x280e14,map:glow,transparent:true,opacity:.78,depthWrite:false});
 src.traverse(m=>{if(m.isMesh){m.material.dispose();m.material=wood}});
 const paper=src.getObjectByName('survey'),soil=src.getObjectByName('crumbs');
 const shade=new T.PlaneGeometry(1,1);
 for(const [u,z,k] of [[-.56,.44,.43],[-.36,.634,.335],[.55,.414,.406],[.08,.512,.568]]){
  const m=new T.Mesh(shade,contact);
  m.rotation.x=-Math.PI/2;m.position.set(u,.99025,z);m.scale.setScalar(k);src.add(m);
 }
 const cast=new T.Mesh(shade,contact);cast.rotation.x=-Math.PI/2;cast.scale.set(.22,.29,1);src.add(cast);
 paper.material=leaf;src.name='Cedar table';src.visible=false;pivot.add(src);
 const reader=new T.Group(),pad=v().set(-.008,-.182,.053),target=v(),tip=v();
 reader.name='Turning hand';src.add(reader);
 for(const name of ['gauntlet-reader','reading-sleeve','glove-reader']){
  const part=src.getObjectByName(name);
  if(part){reader.add(part);if(name!=='glove-reader')part.position.y=.32}
 }
 const pole=v().set(.92,-.65,-.42);
 const wrist=v(),dir=v(),x=v(),z=v(),aim=v(),projected=v();
 const mat=new T.Matrix4(),orient=new T.Quaternion(),euler=new T.Euler(),inv=new T.Quaternion();
 let active=false,overlay,joining,disposed=false,reading;
 const tilt=new T.Quaternion(),axis=v().set(0,1,0);
 function applyOverlay(scene,print){
  const page=scene.getObjectByName('vellum'),nail=scene.getObjectByName('thumbnail');
  page.material.dispose();nail.material.dispose();
  page.material=new T.MeshBasicMaterial({map:print,side:T.DoubleSide,toneMapped:false,vertexColors:true});
  nail.material=wood;
  if(disposed){page.geometry.dispose();nail.geometry.dispose();page.material.dispose();print.dispose();return}
  src.add(scene);overlay={scene,page,nail,print};
  scene.visible=false;
 }
 function assemble(loader){
  if(joining||disposed)return;
  joining=import('./tissue-art.mjs').then(({TISSUE})=>loadSculpture(loader,TISSUE,'tissue.task')).then(async scene=>{
   try{
    const print=await new T.TextureLoader().loadAsync('./assets/whisperfall-route-rubbing.webp');
    print.flipY=false;print.colorSpace=T.SRGBColorSpace;
    applyOverlay(scene,print);
   }catch(e){
    scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
    throw e;
   }
  }).catch(()=>{joining=null;if(reading){reading.noSheet=true;reading.paint?.()}});
 }
 function pose(u,y,f,angle,point,roll=0,curl=0){
  wrist.set(u,y,f);
  reach(shoulder.position,wrist,pole,shoulder,elbow,.32,.32);
  dir.set(0,1,0).applyQuaternion(elbow.quaternion).applyQuaternion(shoulder.quaternion);
  x.crossVectors(dir,z.set(0,-1,0)).normalize();z.crossVectors(x,dir);
  hand.local.setFromRotationMatrix(mat.makeBasis(x,dir,z));
  elbow.quaternion.copy(inv.copy(shoulder.quaternion).invert()).multiply(hand.local);
  g.right.fill(0);
  orient.setFromEuler(euler.set(Math.PI/2+angle,-.08,Math.PI,'YXZ'));
  if(roll)orient.multiply(tilt.setFromAxisAngle(axis,roll));
  hand.aim(orient,point,curl);
  cast.position.set(u-.01,u>.265?.9905:1.0015,f+.125);
 }
 function reset(){hand.reset();elbow.rotation.y=0;active=false}
 function draw(w,camera,still){
  reading=w?.overlay?w:null;
  if(overlay)overlay.scene.visible=!!reading;
  src.visible=!!(w?.slip&&w.mode==='talk'&&obj.userData.guideRig);
  if(!src.visible){if(active)reset();return false}
  g=obj.userData.guideRig;shoulder=g['arm-R'];elbow=g['elbow-R'];
  if(reading&&!overlay&&!w.noSheet){
   assemble(loader);
   src.visible=false;
   return false;
  }
  if(!w.sheet&&w.paint&&(!reading||overlay))gesture(w);
  active=true;
  const i=w.page,t=still?5:w.clock;
  if(!reading){
   const sweep=i?1:ease((t-.12)/.7),slide=i>1?1:i===1?ease((t-.4)/.7):0;
   const tap=i===3?ease((t-.08)/.38):i>3?1:0;
   const fold=i<8?0:i===8?(w.turn||0):still?1:(w.turn||0)+(1-(w.turn||0))*ease(t/.53);
   paper.rotation.y=Math.PI/2*(1-fold);
   paper.position.set(.082,.9908+.015*Math.sin(fold*Math.PI),.436+.104*slide);
   soil.position.set(.096+.236*sweep,sweep>.78?.991:.997,.456);
   cast.scale.set(.22,.29,1);
   if(i===0&&!w.swept){w.chime?.('vellum',rustle);w.swept=true}
   if(i===1&&t>.32&&!w.slid){w.chime?.('vellum',rustle);w.slid=true}
   if(i===9&&!w.caught){w.chime?.('vellum',rustle);w.caught=true}
   const gather=i===1?ease(t/.38):i>1?1:0;
   const raise=i===1?.078*Math.sin(gather*Math.PI):0;
   const lift=i===3?.047*Math.sin(tap*Math.PI):0;
   const away=i>=8?1:0;
   const u=.112+.209*sweep-.19*gather-.025*tap+.285*away;
   const f=.305+.104*slide+.024*tap-.224*away;
   pose(u,1.0576+raise+lift+.073*away-.003*tap,f,.206+.14*away,tap);
   reader.visible=i>=8;
   if(reader.visible){
    const retreat=i===9?ease((t-.57)/.53):0;
    reader.visible=retreat<1;
    const arrive=i===8&&!fold?1-ease((t-.03)/.38):0;
    const lifted=retreat+arrive;
    dir.set(.48,.81,.345+.5*fold).normalize();
    x.crossVectors(dir,z.set(-.61,0,.8)).normalize();z.crossVectors(x,dir);
    reader.quaternion.setFromRotationMatrix(mat.makeBasis(x,dir,z));
    target.set(-.02,.0057,.131).applyQuaternion(paper.quaternion).add(paper.position);
    target.x+=lifted*.195;target.z+=lifted*.26;target.y+=lifted*.071;
    reader.position.copy(target).sub(tip.copy(pad).applyQuaternion(reader.quaternion));
   }
  }else{
   soil.position.set(.362,.991,.456);
   paper.position.set(.046,.9908,.536);paper.rotation.y=0;
   const released=w.release||0;
   const lay=i===0?(w.turn||0):i===1?released+(1-released)*ease(t/.57):1;
   const arc=Math.sin(Math.PI*lay);
   const stroke=i===1?ease((t-.79)/1.14):i>1?1:0;
   const press=i===1?ease((t-.46)/.32)*(1-ease((t-1.99)/.38)):0;
   const back=i===1?ease((t-2.1)/.56):i>1?1:0;
   if(i===0&&!w.turn)w.release=0;
   if(i===1&&!w.laid){w.chime?.('vellum',rustle);w.laid=true}
   if(i===0)w.laid=false;
   const a=-.072+.098*stroke,b=.576-.093*stroke+.009*Math.sin(6.28*stroke-1.95);
   const u=a+.041+.386*(1-lay)+.275*back;
   const f=b-.095-.246*(1-lay)-.192*back;
   pose(u,1.086+.064*(1-press)+.04*arc-.0012*Math.sin(stroke*Math.PI),f,.145,1,-1.06,.39+.56*press);
   reader.visible=false;
   if(overlay){
    const {page,nail}=overlay;
    nail.quaternion.copy(orient);nail.position.copy(wrist);
    page.position.set(.016*(1-lay),1.001+.015*(1-lay)+.018*arc,-.159*(1-lay));
    page.rotation.x=-.018*arc;
    const away=i?still?1:ease((t-.55)/.48):0;
    reader.visible=away<1;
    if(reader.visible){
     dir.set(.39,.85,.78).normalize();
     x.crossVectors(dir,z.set(-.61,0,.8)).normalize();z.crossVectors(x,dir);
     reader.quaternion.setFromRotationMatrix(mat.makeBasis(x,dir,z));
     target.set(.221,.003,.63).applyQuaternion(page.quaternion).add(page.position);
     target.x+=away*.132;target.z+=away*.28;target.y+=away*.063;
     reader.position.copy(target).sub(tip.copy(pad).applyQuaternion(reader.quaternion));
    }
   }
   cast.position.set(u-.037,1.006,f+.09);
   cast.scale.set(.20,.16,1);
  }
  g.left[0]=1;
  g['arm-L'].rotation.set(-.042,0,-.213);g['elbow-L'].rotation.set(-.11,0,-.03);
  const look=reading?(i===2?ease(t/.48):0):i===2||i===6?1:0;
  const breath=still?0:Math.sin(w.time*2)*.012;
  const linger=reading?(i===2?1:0):i===5||i===6?1:0;
  const inhale=still?0:Math.sin(Math.PI*ease(t/.84));
  g.head.rotation.set(.394-.29*look+breath+.044*inhale,.033-.09*look,-.071+.058*look);
  if(linger&&!still)g.eyes.morphTargetInfluences[1]=Math.max(g.eyes.morphTargetInfluences[1],1-ease(Math.abs(t-.37)/.15));
  g.face.morphTargetInfluences[1]=-.24+.7*linger+.2*inhale;g.face.morphTargetInfluences[2]=-1.35-.59*linger;
  g.eyes.morphTargetInfluences[0]=-.26+.31*look;
  pivot.updateMatrixWorld(true);
  const m=pivot.matrixWorld,side=w.side,k=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  function frame(a,b,c,yaw,pitch,width,min){
   const span=Math.max(min,width/(aspect*(side?.48:1))),offset=side?span*aspect*.495:0;
   aim.set(a+offset*Math.cos(yaw),b,c-offset*Math.sin(yaw));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
   camera.up.set(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch));
   // Short desktop windows use a vertical caption stack with the title above the work.
   if(!side)aim.addScaledVector(camera.up,-span*(reading&&aspect>1&&i!==2?.11:w.shift));
   camera.position.multiplyScalar(span/k).add(aim).applyMatrix4(m);
   camera.up.transformDirection(m);camera.lookAt(aim.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(reading){
   if(i===2)frame(0,1.566,.064,-.25,.03,.339,.37);
   else if(i===1)frame(.068,1,.506,-.04,1.39,.302,side?.265:.378);
   else frame(.109,1,.451,0,1.54,.305,side?.334:.419);
   if(w.sheet?.hit&&i===0){
    projected.set(.169,1,.416).applyMatrix4(m).project(camera);
    const style=w.sheet.hit.style;
    if(w.sheet.width!==aspect||w.sheet.side!==side||w.sheet.shift!==w.shift){
     Object.assign(w.sheet,{width:aspect,side,shift:w.shift});
     style.left=(projected.x+1)*50+'%';style.top=(1-projected.y)*50+'%';
     style.width=100*.37/(2*Math.max(side?.334:.419,.305/(aspect*(side?.48:1))))+'dvh';
    }
   }
   return true;
  }
  if(i>=8)frame(.082,.994,.54,0,1.56,.249,.246);
  else if(i===1||i===3||i===4||i===7)frame(.083,.997,.54,-.09,1.14,.246,.262);
  else if(i===2||i===5||i===6)frame(0,1.575,.064,-.25,.03,.351,.374);
  else frame(.02,1.37,.21,-.21,.328,.643,.77);
  if(i===8&&w.sheet?.hit){
   projected.copy(paper.position).applyMatrix4(m).project(camera);
   const style=w.sheet.hit.style;
   if(w.sheet.width===camera.aspect&&w.sheet.side===side&&w.sheet.shift===w.shift)return true;
   Object.assign(w.sheet,{width:camera.aspect,side,shift:w.shift});
   style.left=(projected.x+1)*50+'%';style.top=(1-projected.y)*50+'%';
   style.width=100*.32/(2*Math.max(.246,.249/(aspect*(side?.48:1))))+'dvh';
  }
  return true;
 }
 return {draw,src,applyOverlay,dispose(){
  disposed=true;reading=null;
  overlay?.page.material.dispose();overlay?.print.dispose();
  if(active)reset();
  hand.dispose();src.removeFromParent();
  src.traverse(m=>{if(m.isMesh&&m.geometry!==shade)m.geometry.dispose()});
  shade.dispose();contact.dispose();wood.dispose();leaf.dispose();paint.dispose();
 }};
}
