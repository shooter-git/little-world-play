// Half a degree • Scene 09. The practical demonstration has no work ID,
// collision, progression or network actions. Share the real Sunstone kit.
import * as T from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const axis=new T.Vector3(0,1,0);
const down=new T.Vector3(0,-1,0);
const contact=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(.848,.502,-.166).normalize())
 .multiply(new T.Quaternion().setFromAxisAngle(axis,2.87));

// Bend the last three fingers around the palm, preserving the index pad.
// The thumb is on the positive X side of this particular Blender hand.
function glove(mesh,point){
 const original=mesh.geometry,geo=original.clone(),p=geo.attributes.position;
 const color=geo.attributes.color,{regions:r,splitStart,parents}=mesh.userData;
 const turns=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 turns.name='measure';
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<r.skin)continue;
  const shade=color.getX(i);
  // Indigo leather, folded ochre binding and sun-bleached fingertip.
  const tip=k>=r.finger0+6&&k<r.finger1;
  if(k<r.wrist||tip)color.setXYZ(i,Math.min(1,shade*1.85),shade*1.19,shade*.31);
  else color.setXYZ(i,.044*shade,.21*shade,.39*shade);
  if(!point||k<r.finger1||k>=r.thumb)continue;
  const d=Math.floor((k-r.finger0)/24),j=Math.floor((k-r.finger0)%24/6);
  if(j<1)continue;
  const length=[0,.039,.095,.104][j]-(j>1?[0,0,.01,.029][d]:0);
  const bend=24+d*1.45,theta=bend*length;
  const old=p.getZ(i)-[.006,.008,.016,.020][j];
  const rise=p.getY(i)+.398+length;
  const y=-.398-Math.sin(theta)/bend+old*Math.sin(theta)+rise*Math.cos(theta);
  const z=.006+(1-Math.cos(theta))/bend+old*Math.cos(theta)-rise*Math.sin(theta);
  turns.setXYZ(i,0,y-p.getY(i),z-p.getZ(i));
 }
 const weights=mesh.morphTargetInfluences,slot=weights.length;
 if(point){geo.morphAttributes.position.push(turns);weights.push(0)}
 mesh.geometry=geo;mesh.updateMorphTargets();mesh.morphTargetInfluences=weights;
 return ()=>{mesh.geometry=original;weights.length=slot;mesh.updateMorphTargets();mesh.morphTargetInfluences=weights;geo.dispose()};
}

export function demonstration(obj,attach,kit){
 const base=new T.Group(),mount=new T.Group(),pivot=obj.getObjectByName('keeper-pivot');
 base.name='Safa’s demonstration';base.visible=false;pivot.add(base);base.add(mount);
 mount.position.set(1.479,0,.068);
 const channel=attach({obj:mount,goal:3,lesson:true});
 const right=obj.getObjectByName('trade-sunstone-elbow-R');
 const point=right.morphTargetInfluences.length;
 const reset=glove(right,true),restore=glove(obj.getObjectByName('trade-sunstone-elbow-L'),false);
 const reader=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root:reader});
 for(const m of reader.children)if(/glider|motor/.test(m.name))m.visible=false;
 reader.position.set(-.75,0,.97);reader.rotation.y=2.99;
 base.add(reader);
 const target=new T.Vector3(),inv=new T.Quaternion(),temp=new T.Quaternion(),orientation=new T.Euler();
 const work={complete:false,angle:0},demo={started:true,aligned:false,latched:0};
 let current;
 function draw(w,camera,reduced,day){
  const g=obj.userData.guideRig;
  base.visible=!!(g?.pivot&&w?.bezel&&w.mode==='talk');
  if(!base.visible){
   if(current){g.right[point]=0;g['elbow-R'].rotation.y=0;current=null}
   return false;
  }
  current=w;
  const page=w.page,t=reduced?3:w.clock,a=reduced?0:w.time;
  const travel=page>1?1:page?ease((t-.12)/.54):0;
  // The engraved stops are 1.22 m apart. Let the reflection cover 3 m.
  const start=3-3/1.22;
  demo.beam=start+(3-start)*travel+(1-travel)*.046*Math.sin(13*a);
  work.complete=demo.aligned=travel===1;
  const nudge=page?1:ease((t-.91)/.21);
  work.angle=(1-nudge)*Math.PI/360;
  channel(demo,work,camera,0,a,Math.max(.68,day),0,false);
  if(!w.caught&&work.complete){w.caught=true;if(page===1)w.catchLight?.()}
  const press=page?1:ease((t-.18)/.55);
  const release=page<2?0:page===2?ease((t-.07)/.74):1;
  const scan=page<2?0:page===2?ease((t-.08)/.64):1;
  const show=page<4?0:page===4?ease(t/.79):1;
  const sigh=page===3&&!reduced?Math.sin(Math.min(1,t/1.14)*Math.PI)**2:0;
  const hand=g['arm-R'],elbow=g['elbow-R'];
  const rise=1-release;
  hand.rotation.set(-.14-.57*rise+.28*(1-press)-.41*show,0,.147+.313*rise+.28*show);
  inv.copy(hand.quaternion).invert();
  temp.setFromEuler(orientation.set(-.31-1.07*show,0,.05+.64*show));
  elbow.quaternion.copy(contact).premultiply(inv).slerp(temp,release);
  g.right.fill(0);g.right[0]=release*(1-show);g.right[point]=rise;
  g.left.fill(0);g.left[0]=1;
  g['arm-L'].rotation.set(-.13-.08*sigh,0,-.138-.13*sigh);
  g['elbow-L'].rotation.set(-.23-.4*sigh,0,.032);
  const guard=page===2?scan:page===3?1-ease(t/.84):0;
  const gaze=page===2?ease((t-.97)/.46):page>2?1:0;
  g.head.rotation.set(.175+.208*scan-.34*gaze+.15*sigh+.08*show,1.19-1.62*scan+.21*gaze+1.21*show,-.062+.108*guard-.088*show);
  const face=g.face.morphTargetInfluences,eyes=g.eyes.morphTargetInfluences;
  face[1]=.56-1.25*guard+.28*sigh;face[2]=.27-1.39*guard-.65*sigh;
  eyes[0]=.86-1.76*scan+.57*gaze+1.12*show;
  if(page===2&&!reduced)eyes[1]=Math.max(eyes[1],ease(1-Math.abs(t-.32)/.113));
  reader.visible=page===2||page===3;
  if(reader.visible){
   actor.rig.head.rotation.set(.093-.067*gaze,-.15,.043);
   blink(actor.rig.eyes,a,.1,reduced);
  }
  pivot.updateMatrixWorld(true);
  const m=pivot.matrixWorld,aspect=camera.aspect,k=Math.tan(camera.fov*Math.PI/360);
  const side=w.side;
  function frame(x,y,z,yaw,pitch,radius,min){
   const span=Math.max(min,radius/(aspect*(side?.51:1)));
   // Put both faces in the clear area of the widescreen gradient.
   const cx=side?span*aspect*.45:0;
   target.set(x+cx*Math.cos(yaw),y-(side?0:span*w.shift),z-cx*Math.sin(yaw));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(span/k).add(target).applyMatrix4(m);
   camera.up.set(0,1,0).transformDirection(m);
   camera.lookAt(target.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(!page)frame(.463,1.49,.102,.06,.092,.695,.633);
  else if(page<2)frame(side?1.98:1.61,.68,-2.06,-.38,.91,2.42,3.74);
  else if(page<4)frame(side?-.59:-.418,1.414,.49,side?-.22:-.01,.05,1.015,.88);
  else frame(.51,1.33,.02,-.24,.138,1.16,1.04);
  return true;
 }
 return {draw,base,dispose(){base.removeFromParent();reset();restore();disposeExplorerSkin(actor)}};
}
