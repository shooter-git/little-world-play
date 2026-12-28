// Local staging in the keeper's turning frame. Both bindings use the same mould.
import * as T from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {reach} from './chapter-one/fernwood/sprig.mjs';
import {SKETCH} from './chapter-one/shell/tidepage-art.mjs';
import {VELLUM,CHART} from './vellum-art.mjs';
const v=()=>new T.Vector3();
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

export function rustle(rate){
 const samples=new Float32Array(Math.ceil(rate*.69));
 let seed=249,slow=0,fast=0;
 for(let i=0;i<samples.length;i++){
  const t=i/rate,x=t-.438;
  seed=Math.imul(1664525,seed)+1013904223|0;
  fast+=(seed/2147483648-fast)*Math.min(.97,25400/rate);
  slow+=(fast-slow)*Math.min(.89,5700/rate);
  const swish=Math.sin(Math.PI*Math.min(1,t/.49))**2;
  const tap=x>0?(.15*Math.sin(806*x)+.091*Math.sin(1480*x)+fast*.26)*Math.exp(-42*x):0;
  samples[i]=((fast-slow)*swish*(.11+.083*Math.sin(39*t)**2)+tap)*Math.min(1,(.69-t)*40);
 }
 return samples;
}

// Roll the forearm about its own axis. Flex just the palm beyond the cuff
// around the anatomical wrist, preserving normals and all duplicate UV seams.
export function prepareHand(mesh){
 const original=mesh.geometry,copy=original.clone();
 const {regions:r,splitStart,parents}=mesh.userData,indices=[];
 const palm=v(),normal=v(),local=new T.Quaternion(),rotation=new T.Quaternion();
 const {position:p,normal:n}=original.attributes;
 for(let i=0;i<p.count;i++)if((i<splitStart?i:parents[i-splitStart])>=r.wrist)indices.push(i);
 const {position:out,normal:norm}=copy.attributes;
 const previous=new T.Quaternion();let changed=false;
 return {
  aim(orient,point=0,curl=0,pinch=false){
   mesh.geometry=copy;
   rotation.copy(local).invert().multiply(orient);
   if(changed&&Math.abs(rotation.dot(previous))>.999999999&&point===this.point&&curl===this.curl&&pinch===this.pinch)return;
   this.point=point;this.curl=curl;this.pinch=pinch;
   previous.copy(rotation);changed=true;
   for(const i of indices){
    palm.fromBufferAttribute(p,i);palm.y+=.32;
    // Adduct the thumb from its greeting pose into the page plane.
    const k=i<splitStart?i:parents[i-splitStart];
    if(point&&k>=r.finger1&&k<r.thumb){
     const f=ease((-palm.y-.087)/.09)*point;
     palm.z-=.024*f;palm.y+=.014*f;
    }
    if(k>=r.thumb)palm.z-=Math.min(.027,Math.max(0,(palm.x-.026)*.58));
    normal.fromBufferAttribute(n,i);
    // Curl around the first knuckle. Preserve the cuff, thumb and UV seams.
    if(curl&&k>=r.finger0&&k<r.thumb){
     const digit=Math.floor((k-r.finger0)/24);
     const bend=(.42+.22*digit)*curl*ease((-palm.y-.084)/.053);
     const c=Math.cos(bend),s=Math.sin(bend),y=palm.y+.092,z=palm.z-.01;
     palm.y=-.092+y*c-z*s;palm.z=.01+y*s+z*c;
     normal.set(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c);
    }
    if(pinch){
     // Oppose the thumb and first finger around a narrow stem.
     if(k>=r.thumb){
      const a=ease((-palm.y-.04)/.062);
      palm.x-=.047*a;palm.y-=.009*a;palm.z+=.059*a;
     }else if(k>=r.finger0&&k<r.finger1){
      const a=ease((-palm.y-.088)/.067);
      palm.x-=.013*a;palm.z+=.019*a;
     }
    }
    palm.applyQuaternion(rotation);palm.y-=.32;
    normal.applyQuaternion(rotation);
    out.setXYZ(i,palm.x,palm.y,palm.z);norm.setXYZ(i,normal.x,normal.y,normal.z);
   }
   out.needsUpdate=norm.needsUpdate=true;
  },
  local,reset(){mesh.geometry=original},dispose(){mesh.geometry=original;copy.dispose()}
 };
}

export async function mount(obj,loader,keep,dead){
 const pivot=obj.getObjectByName('keeper-pivot'),arm=obj.getObjectByName('trade-northlight-elbow-R');
 if(!arm?.morphTargetInfluences||!pivot)return;
 const load=async id=>{
  const map=await new T.TextureLoader().loadAsync('./assets/stream/'+id+'.webp');
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  if(dead()){map.dispose();return}
  return keep(new T.MeshBasicMaterial({map:keep(map),vertexColors:true,side:T.DoubleSide,toneMapped:false}));
 };
 const [paper,sketch]=await Promise.all([load(CHART),load(SKETCH)]);
 if(dead())return;
 const source=await loadSculpture(loader,VELLUM,'vellum.task');
 source.traverse(m=>{if(m.isMesh){m.material.dispose();if(dead())m.geometry.dispose();else keep(m.geometry)}});
 if(dead())return;
 return stageDesk(obj,source,paper,sketch,keep);
}

export function stageDesk(obj,source,paper,sketch,keep){
 const pivot=obj.getObjectByName('keeper-pivot'),arm=obj.getObjectByName('trade-northlight-elbow-R');
 const hand=prepareHand(arm);
 const leather=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76}));
 const brass=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.17}));
 const base=new T.Group();base.name='Winter desk';base.visible=false;pivot.add(base);
 const desk=source.getObjectByName('meridian');desk.material=brass;desk.position.z=.618;base.add(desk);
 function bind(name,paint,x,z){
  const book=new T.Group(),hinge=new T.Group();
  book.name=name;hinge.name=name+' hinge';book.add(hinge);base.add(book);
  for(const part of ['spine','flyleaf','west','east']){
   const m=source.getObjectByName(part).clone();
   m.material=part==='west'||part==='east'?paint:leather;
   (part==='west'||part==='flyleaf'?hinge:book).add(m);
  }
  book.rotation.x=-Math.PI/2;book.position.set(x,1.004,z);
  return {book,hinge};
 }
 const atlas=bind('Folio',paper,.143,.521),journal=bind('Diary',sketch,-.194,.521);
 // Insert seen from the traveller's eyes. The index pad and the other
 // three wrapped fingers are formed in the same pattern as the walking mitt.
 const reader=new T.Group(),finger=source.getObjectByName('glove-reader');
 reader.name='Reading arm';base.add(reader);
 for(const name of ['gauntlet-reader','reading-sleeve','glove-reader']){
  const part=source.getObjectByName(name);
  part.material=leather;reader.add(part);
  if(part!==finger)part.position.y=.32;
 }
 const pad=v().set(-.008,-.182,.053),tip=v();
 const pole=v().set(.96,-.46,-.32),wrist=v(),dir=v(),x=v(),z=v(),target=v();
 const mat=new T.Matrix4(),orient=new T.Quaternion(),euler=new T.Euler(),inv=new T.Quaternion();
 let active=false;
 function pose(g,u,y,f,yaw,pitch){
  const shoulder=g['arm-R'],elbow=g['elbow-R'];
  wrist.set(u,y,f);
  reach(shoulder.position,wrist,pole,shoulder,elbow,.32,.32);
  // Twist the wrist so the thumb is medial and the back of the hand faces up.
  dir.set(0,1,0).applyQuaternion(elbow.quaternion).applyQuaternion(shoulder.quaternion);
  x.crossVectors(dir,z.set(0,-1,0)).normalize();z.crossVectors(x,dir);
  hand.local.setFromRotationMatrix(mat.makeBasis(x,dir,z));
  elbow.quaternion.copy(inv.copy(shoulder.quaternion).invert()).multiply(hand.local);
  g.right.fill(0);
  orient.setFromEuler(euler.set(Math.PI/2+pitch,yaw,Math.PI,'YXZ'));
  hand.aim(orient);
 }
 function draw(w,camera,reduced,day){
  const g=obj.userData.guideRig;
  base.visible=!!(g?.pivot&&w?.vellum&&w.mode==='talk');
  if(!base.visible){
   if(active){hand.reset();g['elbow-R'].rotation.y=0;active=false}
   return false;
  }
  active=true;
  const first=w.vellum==='first',i=w.page,t=reduced?5:w.clock,a=reduced?0:w.time;
  const open=first?0:i===0?ease((t-.27)/.66):i<6?1:i===6?1-ease((t-.17)/.61):0;
  const slide=first||i<6?0:i>6?1:ease((t-.94)/.67);
  const turn=Math.sin(Math.PI*open);
  const ending=!first&&i===7;
  reader.visible=ending;
  if(ending){
   const arrive=ease((t-.08)/.76);
   atlas.book.position.set(.143,1.004,.68);
   dir.set(.48,.81,.345).normalize();
   x.crossVectors(dir,z.set(-.61,0,.8)).normalize();z.crossVectors(x,dir);
   reader.quaternion.setFromRotationMatrix(mat.makeBasis(x,dir,z));
   reader.position.set(.186+.092*(1-arrive),1.012+.115*(1-arrive),.739+.103*(1-arrive));
   reader.position.sub(tip.copy(pad).applyQuaternion(reader.quaternion));
  }else atlas.book.position.z=.521+.117*slide;
  const listen=!first&&i===3;
  const look=first?(i===0?1-ease(t/.79):i===3?1:.12):i<2||i===6?0:i===4?1.17:i===5?1.78:1;
  const breathe=.012*Math.sin(a*2.4);
  atlas.hinge.rotation.y=ending?.014:Math.PI*(1-open);
  journal.book.visible=!first;journal.hinge.rotation.y=.024;
  // Follow the top corner of the moving cover. The index leads and
  // the little finger clears the fore-edge as it passes the spine.
  const moving=first?0:i===0?ease(t/.27)*(1-ease((t-.93)/.37)):i===6?ease(t/.17)*(1-ease((t-.78)/.16)):0;
  const angle=Math.PI*open;
  const corner=.143+.151*Math.cos(angle);
  const tipY=1.018+.145*turn-.009*open+.003*turn;
  const pitch=.49-.21*turn,yaw=-.38-.28*open;
  const palmX=corner+.018-.155*Math.sin(yaw)*Math.cos(pitch);
  const palmY=tipY+.177*Math.sin(pitch)+.023;
  const palmZ=.435-.168*Math.cos(pitch)*Math.cos(yaw);
  const mix=(a,b,t)=>a+(b-a)*t;
  const restX=.227+.079*open,restY=1.049+.066*open,restZ=.439-.159*open+.117*slide;
  if(!ending)pose(g,mix(restX,palmX,moving),mix(restY,palmY,moving),mix(restZ,palmZ,moving),
   mix(-.046-.19*open,yaw,moving),mix(.037+.445*open,pitch,moving));
  else pose(g,.367,1.217,.236,-.336,.357);
  g.left[0]=1;g['arm-L'].rotation.set(-.066+breathe,0,-.19);
  g['elbow-L'].rotation.set(-.18,0,-.037);
  g.head.rotation.set(.446-.45*look+breathe,.15-.17*look+.63*(i===5?1:0),.062-.098*look);
  const face=g.face.morphTargetInfluences;
  face[1]=listen?-.76:.18+.12*look;face[2]=listen?-1.42:.15;
  if(listen&&!reduced)g.eyes.morphTargetInfluences[1]=Math.max(g.eyes.morphTargetInfluences[1],1-ease(Math.abs(t-.366)/.162));
  g.eyes.morphTargetInfluences[0]=-.31+.39*look;
  if(!first&&i===0&&t>=.47&&!w.turned){w.turned=true;w.chime?.('vellum',rustle)}
  if(!first&&i===6&&t>=.33&&!w.folded){w.folded=true;w.chime?.('vellum',rustle)}
  pivot.updateMatrixWorld(true);
  const m=pivot.matrixWorld,side=w.side,k=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  function frame(x,y,z,yaw,pitch,width,min){
   const span=Math.max(min,width/(aspect*(side?.51:1))),offset=side?span*aspect*.45:0;
   target.set(x+offset*Math.cos(yaw),y,z-offset*Math.sin(yaw));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
   camera.up.set(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch));
   if(!side)target.addScaledVector(camera.up,-span*w.shift);
   camera.position.multiplyScalar(span/k).add(target).applyMatrix4(m);
   camera.up.transformDirection(m);camera.lookAt(target.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(ending)frame(.15,1.032,.69,-.47,1.14,.229,.216);
  else if(first&&i===1)frame(.205,1.047,.52,-.4,1.01,.205,.217);
  else if(!first&&i===1)frame(.001,1.032,.516,-.024,1.27,.422,.312);
  else if(!first&&i===3)frame(0,1.636,.08,-.106,.06,.35,.325);
  else if(!first&&i===6)frame(.09,1.092,.49,-.41,.76,.418,.367);
  else frame(.01,1.437,.209,-.242,.196,.546,.692);
  return true;
 }
 return {draw,base,dispose(){hand.dispose();base.removeFromParent()}};
}
