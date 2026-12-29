import {speakLine} from '../characters/atelier-motion.mjs';
import {Group,Vector3,MeshBasicMaterial,DoubleSide,Sprite,SpriteMaterial,AdditiveBlending,Color} from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {trailCoat} from '../characters/trail-coat.mjs';
import {MOTH} from '../art/window-art.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const local=new Vector3(),palm=new Vector3(),aim=new Vector3();
const colors={fernwood:0xffda57,clover:0xff96b9,sunstone:0xff8938,shell:0x4cf6b7,tideglass:0x68acff,ember:0xf54925,northlight:0xc599ff};

export function poseKeeper(g,w,reduced){
 const u=reduced?1:ease(w.time/.52),t=w.clock;
 const raised=w.mode==='talk'?(w.lower&&!reduced?1-ease((w.time-w.lower)/.4):0):reduced?1:ease((w.repeat?1:t)/.64);
 const nod=reduced?0:Math.sin(Math.min(1,t/.88)*Math.PI);
 const blink=w.beat>=0?1:0;
 const arm=g['arm-R'].rotation,elbow=g['elbow-R'].rotation;
 const weight=u*(w.mode==='visit'?1-.67*ease((t-.52)/.78):1);
 const mix=(a,b)=>a+(b-a)*weight;
 arm.x=mix(arm.x,-.19-.30*raised);
 arm.y=mix(arm.y,-.035);
 arm.z=mix(arm.z,.17+.14*raised);
 elbow.x=mix(elbow.x,-.27-1.38*raised);
 elbow.z=mix(elbow.z,-.12+.13*raised);
 if(g.right){g.right[0]=mix(g.right[0],1-raised);g.right[1]*=1-u;g.right[2]*=1-u;}
 const study=w.mode==='talk'?0:w.mode==='visit'?1-ease(t/.9):1;
 g.head.rotation.y=mix(g.head.rotation.y,.51*study);
 g.head.rotation.x+=weight*(.44*study+nod*g.dip);
 g.head.rotation.z+=weight*g.tilt*(.68+nod);
 const face=g.face?.morphTargetInfluences;
 if(face){
  speakLine(g.face,w.speech,t,reduced);
  face[0]+=weight*(blink*.38+.12);
  face[1]=mix(face[1],w.mode==='visit'?.8:.32+.18*nod);
  face[2]=mix(face[2],w.mode==='visit'?.97:.44+.18*nod);
 }
 if(g.eyes?.morphTargetInfluences)g.eyes.morphTargetInfluences[0]=mix(g.eyes.morphTargetInfluences[0],.52*study);
}

// Share a factory, never a renderer, actor or expedition.
let openNursery;
export async function prepareNursery(){
 try{openNursery=(await import('./chapter-one/fernwood/loam.mjs')).opening;}catch{}
}

export function createVisits(objects,scene,loader,glow,kit){
 let art,dead=false,first,coat,loading;
 const site=objects.find(a=>a.poi?.id==='fernwood-landmark');
 let slip,slipLoad,slipRetry=0,request;
 let basin,budding,retry=0,returning,folio;
 function opening(q,actors,options,pos,bringPaper,preview=false){
  if(!q||options.reel?.intro)coat??=trailCoat(actors);
  if(!first&&coat){
   if(q&&!(options.reel?.intro&&options.reel.mode==='talk'))coat.clear();else coat.unpack();
  }
  if(preview)return;
  const w=options.reel;
  const distance=site?site.position.distanceTo(pos):Infinity;
  request=w?.slip?w:null;
  if(!slipLoad&&(w?.slip&&!w.noSheet||q===4&&bringPaper&&distance<36&&performance.now()>slipRetry)){
   const entry=guides.get('fernwood-npc');
   slipLoad=import('./chapter-two/whisperfall/slip.mjs').then(m=>dead?null:m.mount(entry.obj,loader,glow)).then(stage=>{
    if(dead)stage?.dispose();else slip=stage;
   }).catch(e=>{console.warn('Paper unavailable',e);if(request){request.noSheet=true;request.paint()}slipRetry=performance.now()+30000;slipLoad=null});
  }
  if(!basin&&!budding&&distance<45&&performance.now()>retry){
   budding=import('./chapter-one/fernwood/sap.mjs').then(m=>m.createBasin(site.obj,objects,loader)).then(art=>{
    if(dead)art.dispose();else basin=art;
   }).catch(()=>{retry=performance.now()+5000;budding=null;});
  }
  options.basin=basin;
  basin?.set(q,distance,options.map,w);

  if(!first&&!loading&&(!q||w?.intro)){
   const mount=()=>{
    const guide=guides.get('fernwood-npc');
    if(!dead&&guide&&openNursery)first=openNursery(guide.obj,actors,loader,glow,kit,coat);
   };
   if(openNursery)mount();
   else loading=prepareNursery().then(mount);
  }
  first?.set(q,w);
  if((q===3||w?.returnBook)&&distance<50&&!returning&&site){
   returning=import('./chapter-one/fernwood/ink.mjs').then(m=>dead?null:m.doorway(kit,site,loader,glow)).then(stage=>{
    if(dead)stage?.dispose();else folio=stage;
   }).catch(()=>{});
  }
  folio?.show(w);
 }
 const moth=new Group(),offset=new Vector3(),wing=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
 const body=wing.clone(),halo=new Sprite(new SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:AdditiveBlending}));
 const tone=new Color();
 const guides=new Map(objects.filter(x=>x.poi?.kind==='npc').map(x=>[x.poi.id,x]));
 let left,right,origin;
 function prepare(){
  return art??=loadSculpture(loader,MOTH,'window.task').then(model=>{
   model.traverse(o=>{if(o.isMesh){o.material.dispose();if(dead)o.geometry.dispose();}});
   if(dead)return;
   right=model.getObjectByName('window-wing');right.material=wing;
   origin=right.geometry.attributes.color.array.slice();
   left=right.clone();left.scale.x=-1;
   const bug=model.getObjectByName('window-body');bug.material=body;
   moth.add(bug,left,right,halo);scene.add(moth);
  });
 }
 function colorWing(region){
  const c=right.geometry.attributes.color;
  tone.set(colors[region]);
  for(let i=0;i<c.count;i++){
   const k=i*c.itemSize,r=origin[k],g=origin[k+1],b=origin[k+2];
   if(r>74&&g>40&&b<90)c.setXYZ(i,tone.r*r/255,tone.g*r/255,tone.b*r/255);
  }
  c.needsUpdate=true;
 }
 function update(w,camera,reduced,time){
  moth.visible=false;
  if(slip?.draw(w,camera,reduced))return true;
  if(w?.basin&&basin)return basin.draw(w,camera,reduced);
  const kneel=first?.draw(w,camera,reduced,time);
  if(!w?.keeper)return;
  const item=guides.get(w.id),g=item?.obj.userData.guideRig;
  if(!g?.pivot){w.offline=true;return;}
  if(!w.slip&&!w.margin&&!w.loaded){
   w.loaded=prepare().then(()=>{if(!dead){w.ready=true;colorWing(item.poi.region);}}).catch(()=>w.offline=true);
  }
  if(kneel||folio?.draw(w,camera,reduced))return;
  poseKeeper(g,w,reduced);
  // The keeper can be approached before its first draw. Refresh the whole arm chain.
  g.pivot.updateMatrixWorld(true);
  const matrix=g.pivot.matrixWorld,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const side=w.side,span=Math.max((side?.91:.68),.69/(aspect*(side?.49:1)));
  const z=span/tan;
  camera.up.set(0,1,0).transformDirection(matrix);
  camera.position.set(.204,1.63,z).applyMatrix4(matrix);
  const x=side?.204+span*aspect*.46:.204;
  camera.lookAt(aim.set(x,side?1.48:1.51-span*w.shift,0).applyMatrix4(matrix));
  camera.updateMatrixWorld(true);
  if(!w.ready||w.mode==='talk')return;
  const t=w.clock,fly=w.mode==='visit'?ease(t/1.26):0;
  const arriving=w.mode==='watch'&&!w.repeat?1-ease(t/.93):0;
  const lift=reduced?0:arriving+fly,arc=Math.sin(Math.PI*lift);
  const pulse=w.glowing||w.beat>=0||w.pulse>0;
  const a=reduced?0:w.time;
  palm.set(.013,-.408,.049).applyMatrix4(g['elbow-R'].matrixWorld);
  local.set(.26+.041*Math.cos(3*a),1.56+.033*Math.sin(4*a),.48*z).applyMatrix4(matrix);
  moth.position.copy(palm).lerp(local,fly);
  offset.set(.38*arriving-.27*arc,.48*arriving+.28*arc,.12*arc).applyQuaternion(g.pivot.getWorldQuaternion(moth.quaternion));
  moth.position.add(offset);
  moth.rotateX(.55+.25*fly);moth.rotateY(-.28+.49*arc);
  const flap=reduced?.42:.51+.32*Math.sin(5*a)+lift*(.31+.66*Math.sin(31*a));
  left.rotation.z=-flap;right.rotation.z=flap;
  const intensity=w.glowing?1.45:pulse?1:.08;
  wing.color.setScalar(.98+intensity*.36);
  halo.scale.setScalar(.11+.18*intensity);halo.material.color.copy(tone);
  halo.material.opacity=.10+.37*intensity;halo.position.set(0,.006,-.045);
  moth.visible=true;
 }
 return {opening,update,dispose(){
  slip?.dispose();folio?.dispose();basin?.dispose();if(first)first.dispose();else coat?.dispose();
  dead=true;moth.removeFromParent();right?.geometry.dispose();moth.getObjectByName('window-body')?.geometry.dispose();
  wing.dispose();body.dispose();halo.material.dispose();
 }};
}
