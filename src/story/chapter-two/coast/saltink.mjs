import {speakLine} from '../../../characters/atelier-motion.mjs';
// The chart table is local staging. The simulation owns the conversation.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SALTINK,PLATE} from './saltink-art.mjs';
import {prepareHand,rustle} from '../../vellum.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const vec=()=>new T.Vector3();
export async function openChart(g,loader){
 const model=await loadSculpture(loader,SALTINK,'saltink.task');
 const paint=new T.TextureLoader(),maps=[];
 try{
  for(const file of ['stream/'+PLATE,'whisperfall-route-rubbing']){
   const map=await paint.loadAsync('./assets/'+file+'.webp');
   map.flipY=false;map.colorSpace=T.SRGBColorSpace;maps.push(map);
  }
  return chartTable(g,model,...maps);
 }catch(err){
  for(const m of maps)m.dispose();
  model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  throw err;
 }
}
function brass(rate){
 const data=new Float32Array(Math.floor(rate*.21));
 for(let i=0;i<data.length;i++){
  const t=i/rate;
  data[i]=(.28*Math.sin(t*1667)+.15*Math.sin(t*6800))*Math.exp(-89*t)+.075*Math.sin(15200*t)*Math.exp(-31*t);
 }
 return data;
}
function bind(w){
 const dialog=document.querySelector('#reef-winch');
 dialog.classList.add('survey');
 const hit=document.createElement('button'),next=dialog.querySelector('[data-next]');
 hit.dataset.scrap='';hit.style.cursor='pointer';dialog.append(hit);
 hit.onclick=()=>{if(!hit.hidden)next.click()};
 w.sheet={hit,layout(i){
  hit.hidden=i>1&&i!==4;
  hit.ariaLabel=next.textContent;
 },dispose(){hit.remove()}};
 w.paint();
}
export function chartTable(g,root,plate,print){
 const timber=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide});
 const brassware=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.18,side:T.DoubleSide});
 const maps=[plate,print].map(map=>new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false}));
 const part=name=>root.getObjectByName(name);
 const spread=part('Rain_book'),paper=part('Folded_charcoal'),divider=part('Divider'),cloth=part('Streamer');
 const originals=[...root.children];
 for(const o of originals){
  o.material.dispose();
  o.material=o===spread?maps[0]:o===paper?maps[1]:o===divider?brassware:timber;
 }
 root.name='Chart table';root.visible=false;g.pivot.add(root);
 const leaf=part('Leaf'),leaves=[leaf];
 // Object-space offsets taper to zero at the binding and the knot.
 // Six leaves share one vertex stream and vary only the bend weight.
 function flex(mesh,tail){
  const geometry=mesh.geometry,p=geometry.attributes.position;
  const by=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   if(tail){
    const u=smooth((-y-.022)/.195);
    by.setXYZ(j,.052*u,.006*u,.033*u*Math.sin(7*y));
   }else{
    const u=Math.min(1,x/.234);
    by.setXYZ(j,-.007*u*u,.033*u*u*(.63+z*2),.002*u*u);
   }
  }
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=[by];mesh.updateMorphTargets();
 }
 flex(leaf,false);flex(cloth,true);
 for(let i=1;i<6;i++){const l=leaf.clone();root.add(l);leaves.push(l)}
 const glove=new T.Group();root.add(glove);
 glove.name='Pointing hand';
 for(const k of ['glove-reader','gauntlet-reader','reading-sleeve']){
  const o=part(k);glove.add(o);if(k!=='glove-reader')o.position.y=.32;
 }
 const arm=g['arm-R'],elbow=g['elbow-R'],hand=prepareHand(elbow.getObjectByName('trade-shell-elbow-R'));
 const other=prepareHand(g['elbow-L'].getObjectByName('trade-shell-elbow-L'));
 const leftPole=vec().set(-.93,-.31,-.38);
 const pole=vec().set(.89,-.65,-.28),wrist=vec(),dir=vec(),x=vec(),z=vec(),frame=new T.Matrix4();
 const inv=new T.Quaternion(),orient=new T.Quaternion(),euler=new T.Euler(),aim=vec(),pad=vec().set(-.008,-.182,.053);
 function grasp(a,b,c,yaw,curl,left=false){
  const upper=left?g['arm-L']:arm,fore=left?g['elbow-L']:elbow,palm=left?other:hand;
  wrist.set(a,b,c);
  reach(upper.position,wrist,left?leftPole:pole,upper,fore,.32,.32);
  dir.set(0,1,0).applyQuaternion(fore.quaternion).applyQuaternion(upper.quaternion);
  x.crossVectors(dir,z.set(0,-1,0)).normalize();z.crossVectors(x,dir);
  palm.local.setFromRotationMatrix(frame.makeBasis(x,dir,z));
  fore.quaternion.copy(inv.copy(upper.quaternion).invert()).multiply(palm.local);
  (left?g.left:g.right).fill(0);
  orient.setFromEuler(euler.set(Math.PI/2+.21,yaw,Math.PI,'YXZ'));
  palm.aim(orient,0,-curl,curl>1);
 }
 function hide(){
  if(!root.visible)return;
  root.visible=false;active=null;hand.reset();other.reset();elbow.rotation.y=g['elbow-L'].rotation.y=0;
 }
 let active,start=0;
 function pose(w,camera,quiet){
  if(!w.sheet&&w.paint)bind(w);
  root.visible=true;
  if(w!==active){active=w;start=w.clock}
  if(w.page!==0)start=0;
  const i=w.page,t=quiet?6:Math.max(0,w.clock-start);
  const flip=i===0?smooth(t/.52):1;
  const read=i===1||i===2;
  const show=i===4||i===5;
  const gaze=i===3?smooth(t/.45):0;
  const bob=quiet?0:Math.sin(3*w.time)*.011;
  const peek=i===3&&!quiet?Math.sin(Math.PI*smooth(t/.71)):0;
  g.head.rotation.set(.47-.394*gaze+bob,.08-.13*gaze,-.08+.135*peek);
  speakLine(g.face,w.speech,t,quiet);
  g.face.morphTargetInfluences[1]=-.31+.76*gaze;
  g.face.morphTargetInfluences[2]=-.95-1.23*gaze;
  g.eyes.morphTargetInfluences[0]=-.22+.29*gaze;
  g.eyes.morphTargetInfluences[1]=Math.max(g.eyes.morphTargetInfluences[1],.34*peek);
  const settle=i===0?smooth((t-.66)/.67):1;
  const left=1-settle;
  paper.position.set(-.118*left,.001+.064*left,-.018*left);
  grasp(-.396-.118*left,1.099+.064*left,.292-.018*left,.06,.055,true);
  for(let j=0;j<6;j++){
   const leaf=leaves[j],k=i===0?smooth((t-j*.089)/.51):1;
   leaf.visible=k<1;
   if(leaf.visible){
    leaf.position.set(-.244,1.031+.00065*(5-j)+.0012*Math.sin(Math.PI*k),.511);
    leaf.rotation.z=Math.PI*k;
    leaf.morphTargetInfluences[0]=-Math.sin(Math.PI*k);
   }
  }
  const tap=read?smooth(t/.47):0;
  const away=read?smooth((t-.48)/.49):0;
  const dip=read?Math.sin(Math.PI*smooth((t-.28)/.29)):0;
  if(w.lastPage!==i){
   w.lastPage=i;w.tapped=false;
   if(i===0||i===5)w.chime?.('vellum',rustle);
  }
  if(read&&t>.42&&!w.tapped){w.tapped=true;w.chime?.('chart-tap',brass)}
  divider.visible=read;
  const take=i>5?1:i===5?smooth(t/.83):0;
  cloth.visible=i<6;
  cloth.position.set(.432-.249*take,1.244+.081*Math.sin(Math.PI*take)+.026*take,.304+.285*take);
  cloth.rotation.set(-.08-.39*take,.11+.33*take,bob*5-.19*take);
  const trail=i===5?Math.sin(Math.PI*Math.min(1,t/1.39))*Math.sin(5.79*t):0;
  cloth.morphTargetInfluences[0]=quiet?0:.84*trail+.18*Math.sin(w.time*4.6);
  if(divider.visible){
   const a=(i===1?-.12:.145)+.075*(1-tap)+.156*away;
   const b=1.075+.046*(1-tap)-.0465*dip+.045*away;
   divider.position.set(a,b,.612-.095*(1-tap)-.225*away);
   divider.rotation.y=-.27;
   grasp(a+.082,b+.226,divider.position.z-.18,-.43,1.42);
  }else if(show){
   grasp(cloth.position.x+.016,cloth.position.y+.105,cloth.position.z-.1,-.09,1.48);
  }else if(i===0){
   const arch=Math.sin(flip*Math.PI),release=smooth((t-.29)/.47);
   // Lift the first edge, then let the remaining pages fan across the binding.
   grasp(-.049-.165*(1-Math.cos(Math.PI*flip))+.239*release,
    1.112+.226*arch+.081*release,.267-.065*release,-.085,.11);
  }else grasp(.152,1.17,.218,-.46,.22);
  glove.visible=i===6;
  if(glove.visible){
   const back=1-smooth(t/.63);
   dir.set(.34,.81,.916).normalize();
   x.crossVectors(dir,z.set(-.61,0,.8)).normalize();z.crossVectors(x,dir);
   glove.quaternion.setFromRotationMatrix(frame.makeBasis(x,dir,z));
   glove.position.set(.221+.19*back,1.031+.067*back,.621+.24*back).sub(aim.copy(pad).applyQuaternion(glove.quaternion));
  }
  g.pivot.updateMatrixWorld(true);
  const m=g.pivot.matrixWorld,side=w.side,k=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  function view(a,b,c,pitch,width,min){
   const span=Math.max(min,width/(aspect*(side?.48:1))),dx=side?span*aspect*.49:0;
   aim.set(a+dx,b,c);
   camera.up.set(0,Math.cos(pitch),-Math.sin(pitch));
   if(!side)aim.addScaledVector(camera.up,-span*(aspect>1?.095:.106));
   camera.position.set(0,Math.sin(pitch),Math.cos(pitch)).multiplyScalar(span/k).add(aim).applyMatrix4(m);
   camera.up.transformDirection(m);camera.lookAt(aim.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(i===0)view(-.124,1.03,.495,1.31,.427,side?.32:.405);
  else if(i===3)view(0,1.61,.08,.042,.331,.371);
  else if(show){
   // Leave room for the nameplate above the face on stacked tablet layouts.
   const stacked=!side&&aspect>.86;
   view(.211,stacked?1.42:1.298,.421,.24,.423,stacked?.65:.402);
  }
  else view(.015,1.035,.506,1.512,.31,side?.243:.397);
  const hit=w.sheet?.hit;
  if(hit&&!hit.hidden){
   const dims=hit.style;
   if(i===4)aim.copy(cloth.position).y-=.077;
   else aim.set(i?.154:-.125,1.036,.513);
   aim.applyMatrix4(m).project(camera);
   if(w.sheet.aspect===aspect&&w.sheet.side===side&&w.sheet.page===i&&w.sheet.h===innerHeight)return;
   Object.assign(w.sheet,{aspect,side,page:i,h:innerHeight});
   dims.left=(aim.x+1)*50+'%';dims.top=(1-aim.y)*50+'%';
   dims.width=Math.max(52,Math.min(innerWidth*(side?.164:.31),innerHeight*.39))+'px';
  }
 }
 return {root,pose,hide,dispose(){
  hide();hand.dispose();other.dispose();root.removeFromParent();
  for(const m of originals)m.geometry.dispose();
  for(const m of [plate,print,timber,brassware,...maps])m.dispose();
 }};
}
