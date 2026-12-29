// Scene 09. All distances in keeper space. No gameplay or camera state survives the conversation.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {DAYGLASS} from './dayglass-art.mjs';
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const v=()=>new T.Vector3();
const down=v().set(0,-1,0);
function grips(m){
 const original=m.geometry,geo=original.clone(),p=geo.attributes.position;
 const weights=m.morphTargetInfluences,slot=weights.length,{regions:r,splitStart,parents}=m.userData;
 for(const narrow of [false,true]){
  const turn=new T.Float32BufferAttribute(new Float32Array(3*p.count),3);
  turn.name=narrow?'pencil':'glass';
  for(let i=0;i<p.count;i++){
   const k=i<splitStart?i:parents[i-splitStart];
   if(k<r.finger0)continue;
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(k<r.thumb){
    const d=Math.floor((k-r.finger0)/24),j=Math.floor((k-r.finger0)%24/6);
    if(!j)continue;
    const a=([0,.81,1.83,2.09][j]-(j>1?[.12,0,.11,.36][d]:0))*(narrow?1.53:1);
    const rad=(narrow?.022:d===1?.0509:.050)-(z-[.006,.008,.016,.02][j]);
    const dx=x-[0,.004,.008,.009][j]*(1-.67*d);
    turn.setXYZ(i,dx-x,-.398-rad*Math.sin(a)-y,(narrow?.032:.059)-rad*Math.cos(a)-z);
   }else{
    // Six rings of seven vertices, not the finger's four rings of six.
    const j=Math.floor((k-r.thumb)/7);
    const dz=[0,0,.015,.041,.056,.066][j]*(narrow?.39:1);
    turn.setXYZ(i,[0,0,-.008,-.02,-.039,-.056][j],narrow?.009*Math.min(1,j/3):[0,.012,.029,.046,.048,.039][j],dz);
   }
  }
  geo.morphAttributes.position.push(turn);
  weights.push(0);
 }
 m.geometry=geo;m.updateMorphTargets();m.morphTargetInfluences=weights;
 return ()=>{m.geometry=original;weights.length=slot;m.updateMorphTargets();m.morphTargetInfluences=weights;geo.dispose()};
}
export async function dayglass(obj,loader,keep,dead){
 const asset=await loadSculpture(loader,DAYGLASS,'dayglass.task');
 asset.traverse(m=>{if(m.isMesh){m.material.dispose();if(dead())m.geometry.dispose();else keep(m.geometry)}});
 if(!dead())return stageGlass(obj,asset,keep);
}
export function stageGlass(obj,asset,keep){
 const pivot=obj.getObjectByName('keeper-pivot'),base=new T.Group();
 base.name='Safa’s dayglass';base.visible=false;pivot.add(base);
 const glove=obj.getObjectByName('trade-sunstone-elbow-R');
 const barrel=glove.morphTargetInfluences.length,writingGrip=barrel+1;
 const reset=grips(glove);
 const palm=glove.parent;
 const brass=keep(new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.44,side:T.DoubleSide}));
 const bank=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide}));
 const stone=new T.Group(),tube=new T.Group(),neck=new T.Group();
 base.add(stone);stone.add(neck);
 neck.position.set(.053,.046,0);
 stone.position.set(0,6,0);
 palm.add(tube);
 tube.position.set(0,-.4,.062);
 function attach(name,to=tube){
  const mesh=asset.getObjectByName(name);to.add(mesh);
  mesh.material=to===tube?brass:bank;
  return mesh;
 }
 attach('plumage');
 const first=attach('draw0'),second=attach('draw1'),third=attach('day-eye');
 const pencil=attach('graphite',palm);pencil.position.set(0,-.401,.03);pencil.rotation.z=.025;
 tube.visible=pencil.visible=false;
 attach('sun-stone',stone);attach('skink',stone);
 attach('sunblink',neck).position.copy(neck.position).negate();
 const target=v(),tmp=v(),goal=v(),axis=v(),bend=v(),el=v(),reach=v(),q=new T.Quaternion();
 const twist=new T.Quaternion(),e=new T.Euler();
 // Solve the free arm against the eye cup, then against the graphite point.
 function support(g,distance,roll){
  const upper=g['arm-L'],lower=g['elbow-L'],a=-lower.position.y;
  const b=distance;
  reach.subVectors(goal,upper.position);
  const d=Math.min(a+b-.001,Math.max(.16,reach.length()));
  reach.normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  bend.set(-.77,-1,-.48);bend.addScaledVector(reach,-bend.dot(reach)).normalize();
  el.copy(reach).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  upper.quaternion.setFromUnitVectors(down,tmp.copy(el).normalize());
  lower.quaternion.setFromUnitVectors(down,tmp.copy(reach).multiplyScalar(d).sub(el).normalize())
   .multiply(twist.setFromAxisAngle(down,roll)).premultiply(q.copy(upper.quaternion).invert());
 }
 let held=false;
 function draw(w,camera,reduced){
  const g=obj.userData.guideRig;
  base.visible=!!(g?.pivot&&w?.dayglass&&w.mode==='talk');
  if(!base.visible){
   if(held){
    g.right[barrel]=g.right[writingGrip]=0;g['elbow-R'].rotation.y=g['elbow-L'].rotation.y=0;
    tube.visible=pencil.visible=held=false;
   }
   return false;
  }
  if(!w.lensReady){w.lensReady=true;w.paint()}
  held=true;
  const i=w.page,t=reduced?4:w.clock,u=reduced?0:w.time;
  const wipe=i?0:Math.sin(Math.PI*ease((t-.38)/.59));
  const offer=i?1:ease((t-.98)/.58);
  const writing=i>=3&&i<7;
  const tap=i===3?Math.sin(Math.PI*ease((t-.08)/.78))**2:0;
  const fall=i===3?ease((t-.52)/.73):i>3?1:0;
  const stand=i===5?ease(t/.76):i===6?1:0;
  const raise=i===2?Math.sin(Math.PI*ease(t/1.43)):0;
  const arm=g['arm-R'],elbow=g['elbow-R'];
  tube.visible=i<3;pencil.visible=writing;stone.visible=i===7;
  first.position.x=.086;
  second.position.x=.09+.078*(i?1:ease(t/.33));
  third.position.x=second.position.x+.005+.078*(i?1:ease((t-.11)/.35));
  if(!i&&!w.clicked&&t>=.44){w.clicked=true;w.chime?.('observatory-fit')}
  if(i===3&&!w.tapped&&t>=.465){w.tapped=true;w.chime?.('reef-vane')}
  g.right.fill(0);g.left.fill(0);
  g.right[barrel]=+tube.visible;g.right[writingGrip]=+writing;
  const hold=writing?0:offer;
  arm.rotation.set(-.34-.63*hold+.08*fall+.185*stand,0,.026+.067*hold+.147*stand);
  q.setFromEuler(e.set(-1.82+.26*hold+.15*fall-.064*wipe+.09*tap+1.27*stand,-.65+.18*hold+.51*stand,.018-.07*wipe,'YXZ'));
  elbow.quaternion.copy(arm.quaternion).invert().multiply(q);
  goal.copy(writing?pencil.position:tube.position).applyQuaternion(q)
   .add(tmp.copy(elbow.position).applyQuaternion(arm.quaternion)).add(arm.position);
  axis.set(1,0,0).applyQuaternion(q);
  if(writing){
   // Turn the free palm to the point so the shaft clears the little finger.
   goal.addScaledVector(axis,-.097).add(tmp.set(-.031-.055*(1-tap),-.008-.08*fall+.003*tap,.012));
   support(g,.395,-1.48-.18*tap);
   if(stand){
    g['arm-L'].quaternion.slerp(q.setFromEuler(e.set(-.19,0,-.38)),stand);
    g['elbow-L'].quaternion.slerp(q.setFromEuler(e.set(-1.48,0,-.75)),stand);
   }
  }else{
   goal.addScaledVector(axis,-.256+.0015*wipe-.153*Math.sin(Math.PI*Math.sqrt(offer))).add(tmp.set(-.05*offer,-.001+.034*wipe-.44*offer,.002-.37*offer));
   support(g,.216,-1.14);
   g.left[0]=offer;
  }
  g.head.rotation.set(.55-.51*offer+.32*(+writing-fall)-.28*raise+.02*Math.sin(u*2),.13-.22*offer-.22*fall-.41*stand,-.08+.21*raise+.11*fall);
  const face=g.face.morphTargetInfluences,eyes=g.eyes.morphTargetInfluences;
  face[1]=.69-.98*(+writing);face[2]=.37-1.05*fall+.7*raise;
  eyes[0]=.33-.36*offer-.57*fall;
  if(i===3&&!reduced)eyes[1]=Math.max(eyes[1],ease(1-Math.abs(t-.81)/.13));
  neck.rotation.z=.055*Math.sin(u*3)+.11*ease((t-.94)/.4);
  neck.rotation.y=-.49*ease((t-.7)/.4);
  pivot.updateMatrixWorld(true);
  const m=pivot.matrixWorld,aspect=camera.aspect,k=Math.tan(camera.fov*Math.PI/360),side=w.side;
  function frame(x,y,z,yaw,pitch,radius,min){
   const span=Math.max(min,radius/(aspect*(side?.51:1)));
   const cx=side?span*aspect*(i===7?.51:.49):0;
   target.set(x+cx*Math.cos(yaw),y-(side?0:span*w.shift),z-cx*Math.sin(yaw));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(span/k).add(target).applyMatrix4(m);
   camera.up.set(0,1,0).transformDirection(m);
   camera.lookAt(target.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(i===7){
   const zoom=ease(t/.45),style=w.mask.style;
   const center=side?'24.5% 50%':'50% '+(50-50*w.shift)+'%';
   const r=side?Math.min(43,22*Math.max(1,aspect)):44;
   const mask='radial-gradient(circle at '+center+', transparent '+(r-8)+'vmin,#12494e55 '+(r-2)+'vmin,#031722ef '+r+'vmin,#ca8034 '+(r+.3)+'vmin,#041d26 '+(r+1)+'vmin)';
   if(w.rim!==mask||!style.background){w.rim=mask;style.background=mask}
   frame(-.03,6.039,0,.23,.158,.359+.32*(1-zoom),.29+.27*(1-zoom));
  }else if(i===8)frame(0,6,0,0,-.25-.69*ease(t/.85),.36,.34);
  else if(!i)frame(.115,1.35+.038*offer,.446+.165*offer,.33,.21,.39,.61);
  else if(i===3&&t<.72)frame(.01,1.34,.41,.14,.24,.375,.605);
  else if(i>4)frame(-.19,1.325,.12,-.31,.09,.642,.778);
  else frame(.01,1.45,.22,.24,.09,.51,.72);
  return true;
 }
 return {draw,dispose(){tube.removeFromParent();pencil.removeFromParent();base.removeFromParent();reset()}};
}
