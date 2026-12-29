// Iona's Reef Siphon. Presentation only. The NPC command owns the award.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {loadRail} from '../shell/cowrie.mjs';
import {makeBreath} from './drawbreath.mjs';
import {makeUndertow} from './undertow.mjs';
import {PEARL} from './pearl-art.mjs';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {reach} from '../fernwood/sprig.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const V=T.Vector3,Q=T.Quaternion;
const hold=new V(.041,-.461,.041);
const down=new V(0,-1,0);
const correction=new Q().setFromUnitVectors(hold.clone().normalize(),down);
const belt=new V(.121,.938,.219),gift=new V(.455,1.134,.506);
const clasp=new V(0,.058,0);
const collar=new V(-.073,.205,.22),fast=new Q().setFromEuler(new T.Euler(-.13,-.28,-.08));
const flat=new Q().setFromEuler(new T.Euler(-Math.PI/2,.62,0,'YXZ'));

// Add a grip to this one sleeve only. Preserve authoring loops
// across the UV seam. Leave all the other keepers' waves and grips alone.
function pinch(mesh){
 const src=mesh.geometry,d=src.clone(),{regions:r,splitStart,parents}=mesh.userData;
 const p=d.attributes.position,grip=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
 const original=mesh.morphTargetInfluences,slot=original.length;
 const tips=[[.036,-.398,.006],[.041,-.437,.008],[.0465,-.48,.016],[.0465,-.489,.020]];
 const hook=[[.036,-.398,.006],[.033,-.431,.019],[.020,-.452,.028],[.022,-.461,.039]];
 const thumb=[[.012,-.342,0],[.027,-.369,.009],[.05,-.385,.023],[.064,-.399,.033],[.071,-.412,.039],[.073,-.418,.043]];
 const wrap=[[.012,-.342,0],[.029,-.371,.01],[.053,-.395,.021],[.062,-.422,.029],[.063,-.45,.036],[.058,-.461,.041]];
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<r.finger0)continue;
  if(k>=r.thumb||k<r.finger1){
   const isThumb=k>=r.thumb,j=isThumb?Math.floor((k-r.thumb)/7):Math.floor((k-r.finger0)/6);
   const from=(isThumb?thumb:tips)[j],to=(isThumb?wrap:hook)[j];
   if(from)grip.setXYZ(i,to[0]-from[0],to[1]-from[1],to[2]-from[2]);
  }else{
   const t=ease((-p.getY(i)-.401)/.099);
   grip.setXYZ(i,-.011*t,.055*t,.012*t);
  }
 }
 grip.name='pearl';d.morphAttributes.position.push(grip);
 mesh.geometry=d;mesh.updateMorphTargets();mesh.morphTargetInfluences=original;original.push(0);
 return ()=>{mesh.geometry=src;original.length=slot;mesh.updateMorphTargets();mesh.morphTargetInfluences=original;d.dispose()};
}

export async function loadPearl(loader,kit,site,ground){
 const model=await loadSculpture(loader,PEARL,'pearl.task');
 return mountPearl(kit,site,ground,model.getObjectByName('split-nautilus'),loader);
}
export function mountPearl(kit,site,ground,shell,loader){
 const guide=site.obj,pivot=guide.getObjectByName('keeper-pivot');
 const sleeve=guide.getObjectByName('trade-tideglass-elbow-R');

 const tab=shell.parent?.getObjectByName('tide-tab'),pin=shell.parent?.getObjectByName('reef-pin');
 if(!tab||!pin)throw Error('Missing siphon fittings');
 const grasp=sleeve.morphTargetInfluences.length;
 const reset=pinch(sleeve);let breath;
 shell.material.dispose();
 shell.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.19,side:T.DoubleSide});
 tab.material.dispose();pin.material.dispose();tab.material=pin.material=shell.material;
 tab.position.copy(belt).add(clasp);pin.position.copy(belt);
 shell.position.copy(belt);pivot.add(shell,tab,pin);
 const worn=new Map();
 const palm=new Q(),pull=new Q(),from=new V(),to=new V(),grip=new V(),wrist=new V();
 const pick=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new V(0,-1,0),new V(-.8,0,-.6),new V(.6,0,-.8)));
 const press=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new V(0,0,-1),new V(-.78,-.62578,0),new V(-.62578,.78,0)));
 function fit(t){
  const [left,right]=rig.sides;
  const approach=ease(t/.82),catching=ease((t-.72)/.18);
  const lift=ease((t-.91)/1.03),seated=ease((t-1.95)/.15);
  const settle=ease((t-2.06)/.83),lower=ease((t-1.17)/.97);
  const rise=Math.sin(Math.PI*lift);
  from.copy(shell.position).sub(reader.position).applyQuaternion(spin);
  palm.copy(spin).multiply(shell.quaternion);
  from.add(u.copy(clasp).applyQuaternion(palm));
  to.copy(rig.chest.position).add(collar).add(u.copy(clasp).applyQuaternion(fast));
  grip.copy(from).lerp(to,lift);
  grip.y+=.107*rise;
  grip.z+=.104*rise;
  palm.slerp(fast,ease((t-1.01)/.88));
  shell.position.copy(grip).sub(u.copy(clasp).applyQuaternion(palm)).applyQuaternion(reader.quaternion).add(reader.position);
  shell.quaternion.copy(reader.quaternion).multiply(palm);
  pull.copy(pick).slerp(press,lift);
  wrist.copy(grip).sub(u.set(.049,-.077,.029).applyQuaternion(pull));
  wrist.x-=.052*Math.sin(Math.PI*approach);
  wrist.y+=.152*Math.sin(Math.PI*approach);
  wrist.z+=.123*Math.sin(Math.PI*settle);
  const fade=approach*(1-settle);
  left.arm.rotation.set(-.14,0,-.17);left.elbow.rotation.set(-.17,0,.04);
  left.hand.quaternion.identity();
  // Oppose the clasp only after clearing the supporting glove.
  // Roll with the shell, then open before withdrawing from the coat.
  const pinch=catching-seated,turn=ease((t-.95)/.44);
  left.thumb.rotation.set(0,
   ((.039-.134*turn)*pinch-.42*seated)*fade,
   ((-.101-.044*turn+.021*ease((t-1.55)/.35))*pinch+.046*seated)*fade);
  // Ease the knuckle back as the clasp rolls across the finger pads.
  const roll=.014*ease((t-1.17)/.17)*(1-ease((t-1.38)/.13));
  left.knuckle.rotation.z=-.46*(1-fade)-(.058-roll+.102*(1-pinch))*fade;
  left.tip.rotation.z=-.44*(1-fade)-(.058+.102*(1-pinch))*fade;
  if(fade>0){
   u.copy(left.arm.position).add(rig.chest.position);
   // Interpolate the resting joint angles too, keeping the cuff continuous.
   wrist.lerp(v.set(-.35,.78,.16),1-fade);
   const blend=ease(fade/.71);
   restArm.copy(left.arm.quaternion);restElbow.copy(left.elbow.quaternion);
   reach(u,wrist,pole.set(-.71,-1,-.44),left.arm,left.elbow,.32,.32);
   left.hand.quaternion.copy(left.arm.quaternion).multiply(left.elbow.quaternion).invert().multiply(pull);
   left.arm.quaternion.slerp(restArm,1-blend);
   left.elbow.quaternion.slerp(restElbow,1-blend);
   left.hand.quaternion.slerp(q.identity(),1-fade);
  }
  right.arm.quaternion.slerp(q.setFromEuler(neutralArm),lower);
  right.elbow.quaternion.slerp(q.setFromEuler(neutralElbow),lower);
  right.hand.quaternion.slerp(q.identity(),lower);
  right.knuckle.rotation.z-=.25*lower;right.tip.rotation.z-=.53*lower;
  right.thumb.rotation.y*=1-lower;
  rig.head.rotation.x+=.265*approach*(1-settle);
  rig.head.rotation.y-=.52*approach*(1-settle);
  rig.wrap?.(rig.head.rotation.x);
 }
 const restArm=new Q(),restElbow=new Q();
 const neutralArm=new T.Euler(-.14,0,.17),neutralElbow=new T.Euler(-.17,0,-.04);
 function dress(actors,players,localId,owned){
  for(const [id,copy] of worn)if(!owned||!actors.has(id)||copy.parent!==actors.get(id).rig?.chest){
   copy.removeFromParent();worn.delete(id);
  }
  if(!owned)return;
  const local=players[localId];
  if(!local)return;
  for(const [id,model] of actors){
   const p=players[id],chest=model.rig?.chest;
   if(!p||!chest)continue;
   let copy=worn.get(id);
   if(!copy){
    copy=pin.clone();copy.name='Reef Siphon';
    copy.position.copy(collar);copy.quaternion.copy(fast);
    chest.add(copy);worn.set(id,copy);
   }
   const a=p.position,b=local.position;
   copy.visible=!p.departureCabin&&(id===localId||(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2<11**2);
  }
 }
 const q=new Q(),u=new V(),v=new V(),axis=new V(),pole=new V(),end=new V(),aim=new V();
 const back=new V(),out=new V(),front=new V(),frame=new T.Matrix4();
 let actor,reader,rig,direction,spin,upHand,active,last;
 function prepare(){
  reader=kit.getObjectByName('explorer').clone(true);
  actor=installExplorerSkin({root:reader});rig=actor.rig;
  for(const o of reader.children)if(/glider|motor/.test(o.name))o.visible=false;
  pivot.add(reader);reader.rotation.y=-2.05;
  spin=reader.quaternion.clone().invert();
  direction=new V(0,0,1).applyQuaternion(reader.quaternion);
  upHand=new Q().setFromRotationMatrix(frame.makeBasis(down,new V(0,0,-1),new V(1,0,0)));
  const idle=rig.sides[0];
  idle.arm.rotation.set(-.14,0,-.17);idle.elbow.rotation.set(-.17,0,.04);
  idle.knuckle.rotation.z=-.46;idle.tip.rotation.z=-.44;
 }
 function boots(){
  reader.position.set(.943,0,.539);
  pivot.updateWorldMatrix(true,false);
  u.copy(reader.position).applyMatrix4(pivot.matrixWorld);
  const radius=u.length();
  reader.position.y=ground.radiusAt(u.normalize().toArray())-radius;
 }
 function pose(g,w,camera,reduced){
  if(!actor)prepare();
  if(active!==w){boots();active=w;}
  reader.visible=shell.visible=true;
  // Going back through the lines never repeats the award or the unclip.
  if(w.page>0)w.received=true;
  const t=reduced||w.received?3.12:w.clock;
  const unclip=ease((t-.46)/.39),across=ease((t-.8)/.82),seat=ease((t-1.56)/.29);
  const release=ease((t-1.84)/.19),withdraw=ease((t-2.02)/.74);
  const raised=ease((t-2.27)/.71),waiting=ease((t-.21)/1.13);
  const take=ease(t/.47)*(1-withdraw);
  const reachIn=ease((t-.23)/.21)*(1-ease((t-1.92)/.2));
  // Start on the visible hook at the belt, rise clear of the pouch, and
  // rotate on the way out. Settle before the pinching fingers part.
  shell.position.copy(belt).lerp(gift,across);
  shell.position.y+=.066*unclip*(1-seat)+.034*Math.sin(Math.PI*across);
  shell.position.z+=.092*unclip*(1-across);
  shell.quaternion.identity().slerp(flat,across);
  shell.rotateX(-.21*seat);
  shell.position.addScaledVector(direction,-.085*raised);
  shell.position.y+=.087*raised;
  const arm=g['arm-R'],fore=g['elbow-R'];
  end.copy(clasp).applyQuaternion(shell.quaternion).add(shell.position);
  // Come down on the clasp from above so the index clears the enamel.
  const approach=Math.sin(Math.PI*take);
  end.y+=.162*release+.115*approach*(1-release);
  end.x-=.115*release*take;
  end.z-=.175*Math.sin(Math.PI*withdraw);
  end.z+=(.139-.074*release)*approach;
  end.lerp(u.set(.338,.634,.124),1-take);
  // Analytic elbow pole with independent axial roll about the contact line.
  axis.subVectors(end,arm.position);
  const dist=axis.length();axis.normalize();
  const len=hold.length(),h=(dist*dist+.32*.32-len*len)/(2*dist);
  pole.set(.97,-.54,-.42);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,.32*.32-h*h))).addScaledVector(axis,h);
  arm.quaternion.setFromUnitVectors(down,u.copy(pole).normalize());
  back.copy(arm.position).add(pole).sub(end).normalize();
  front.set(-.94*(1-take),-.75*across*take,-.24-.76*take);
  out.crossVectors(back,front).normalize();front.crossVectors(out,back);
  fore.quaternion.setFromRotationMatrix(frame.makeBasis(out,back,front)).multiply(correction).premultiply(q.copy(arm.quaternion).invert());
  g.right.fill(0);g.right[grasp]=reachIn;
  g.head.rotation.set(.38-.29*withdraw,.22+.54*across,-.045-.054*withdraw);
  // Iona looks away toward the drop on the memory of Rowan.
  const seaward=w.page>=4?(reduced?1:ease((w.page===4?w.clock:1)/.92)):0;
  const regret=w.page>=6?(reduced?1:ease(w.clock/.68)):0;
  g.head.rotation.y-=1.22*seaward-.38*regret;
  g.head.rotation.x+=.13*seaward+.17*regret;
  g.head.rotation.z+=.09*regret;
  const expression=g.face?.morphTargetInfluences;
  if(expression){
   expression[1]=.32+.38*across-.46*seaward;
   expression[2]=.24+.55*withdraw-.66*seaward;
  }
  if(rail&&w.page>=5){
   // A moment of hesitation before looking back at the explorer.
   const lift=regret*(reduced?1:ease((w.clock-1.12)/1.22));
   g.head.rotation.y+=.54*lift;
   g.head.rotation.x-=.19*lift;
   if(expression){expression[2]=-.87*seaward+.64*lift;expression[1]=.42*seaward+.31*lift}
   const eyes=g.eyes?.morphTargetInfluences;
   if(eyes){
    eyes[0]=-.55*seaward+1.47*lift;
    if(!reduced&&w.page===6)eyes[1]=Math.max(eyes[1],ease((w.clock-.9)/.18)*(1-ease((w.clock-1.16)/.25)));
   }
  }
  // Once the clasp seats, reading an earlier line leaves it on the coat.
  if(w.page!==6&&w.seated)w.pinned=true;
  if(reduced&&w.page===6)w.pinned=true;
  const button=w.pinned?3:w.page===6?Math.max(0,w.clock-2.51):0;
  if(button>=1.94)w.seated=true;
  const l=rig.sides[1];
  rig.head.rotation.set(.16+.27*waiting-.29*raised,.24,-.035);
  rig.head.rotation.y+=.29*seaward;
  rig.wrap?.(rig.head.rotation.x);blink(rig.eyes,w.time,.68,reduced);
  end.copy(gift).sub(reader.position).applyQuaternion(spin);
  end.z-=.085*raised;end.y+=.087*raised;
  // The local -X side of the dressed right glove is the palm.
  end.add(u.set(-.0305,.066,0).applyQuaternion(upHand));
  end.lerp(u.set(.36,.868,.23),1-waiting);
  // Slide the supporting glove to the rim to expose the clasp.
  const slide=ease(button/.64);
  // Roll the weight from the padded heel onto the fingertips as the
  // other thumb takes the clasp. Both arcs settle before the lift.
  const roll=.002*Math.sin(Math.PI*slide)+.0019*Math.sin(Math.PI*Math.min(1,button/.28));
  end.add(u.set(-.002*slide,-.11*slide,roll).applyQuaternion(shell.quaternion).applyQuaternion(spin));
  u.copy(l.arm.position).add(rig.chest.position);
  reach(u,end,pole.set(.75,-1,-.32),l.arm,l.elbow,.32,.32);
  l.hand.quaternion.copy(l.arm.quaternion).multiply(l.elbow.quaternion).invert().multiply(upHand);
  l.knuckle.rotation.z=.79-.02*raised;l.tip.rotation.z=1.28-.08*raised;
  l.thumb.rotation.y=1.13-.06*raised;
  fit(button);
  pivot.updateMatrixWorld(true);
  const side=w.side;
  const insert=w.page===1&&!w.pinned?.965:reduced?0:(.91*ease((t-.44)/.83)*(1-ease((t-2.19)/.81)));
  // Cut to the pressure on the wood during the pause, then settle
  // on Iona's face for her admission. Use a still two-shot for reduced motion.
  const memory=rail&&!reduced&&w.page===6;
  const closeup=memory?1-ease((w.clock-.94)/1.04):0;
  const base=Math.max(.65,.94/(camera.aspect*(side?.5:1)))*(1-.85*insert);
  const span=memory?(.70+.13/Math.max(.42,camera.aspect))*(1-closeup)+.208*closeup/Math.min(1,camera.aspect*(side?.5:1)):base;
  const x=.478+span*camera.aspect*(side?.46:0);
  aim.set(x,1.31-(side?0:span*(w.shift+.024)),.34);
  aim.lerp(v.copy(shell.position).add(u.set(x-.478,side?0:-.12*span,0)),insert);
  if(memory){
   aim.set((side?.41*span*camera.aspect:0)-.30*closeup,1.48-.51*closeup-(side?0:span*(w.shift+.024)),.05+.35*closeup);
  }
  camera.up.set(0,1,0).transformDirection(pivot.matrixWorld);
  if(memory)camera.position.set(-.37,.13+.27*closeup,1);
  else camera.position.set(-.12-.49*insert,.18+insert*2.87,1);
  camera.position.normalize().multiplyScalar(span/Math.tan(camera.fov*Math.PI/360)).add(aim).applyMatrix4(pivot.matrixWorld);
  if(button>0&&!reduced&&w.page===6){
   const wide=side?.49:1;
   const distance=Math.max(.49,.43/(camera.aspect*wide));
   const retreat=ease((button-2.08)/.8);
   const depth=distance*(1+.32*retreat);
   const half=depth*camera.aspect;
   aim.set(side?half*.46:0,1.345-(side?0:depth*w.shift),.25);
   camera.position.set(.64,.25,1).normalize().multiplyScalar(depth/Math.tan(camera.fov*Math.PI/360)).add(aim).applyMatrix4(reader.matrixWorld);
   aim.applyMatrix4(reader.matrixWorld);
  }else aim.applyMatrix4(pivot.matrixWorld);
  camera.lookAt(aim);camera.updateMatrixWorld();
 }
 let rail,watch,disposed=false,retry=0;
 function streamRail(){
  retry=Infinity;
  loadRail(loader,guide).then(r=>{
   if(disposed)r.dispose();else rail=r;
  }).catch(()=>{retry=5});
 }
 return {shell,dress,pose,get watch(){return watch},get breath(){return breath},water(scene,actor,p,camera,dt,time,day,options,small,hidden){
  if(!breath&&(p.mode==='swim'||p.mode==='dive')&&!hidden)breath=makeBreath(scene,loader);
  if(breath){
   watch??=makeUndertow(scene,loader,ground);
   watch.update(p,camera,dt,day,small,hidden);
  }
  return breath?.update(actor,p,camera,dt,time,day,options,small,hidden);
 },get rail(){return rail},
 draw(w,camera,reduced,earned,dt=1/60){
  const g=guide.userData.guideRig;
  const range=site.position.distanceTo(camera.position);
  if(!rail&&loader&&range<34){
   if(retry<=0)streamRail();else retry-=dt;
  }
  if(rail&&guide.visible)rail.draw(g,w,reduced,dt,range);
  if(!g)return;
  if(last!==w)active=null;
  last=w;
  tab.visible=!!w?.siphon||site.position.distanceToSquared(camera.position)<144;
  pin.visible=!earned&&tab.visible;
  if(w?.siphon&&w.mode==='talk'){pin.visible=false;pose(g,w,camera,reduced);return true}
  active=null;
  g.right[grasp]=0;
  if(reader)reader.visible=false;
  shell.visible=false;
 },dispose(){
  disposed=true;rail?.dispose();breath?.dispose();watch?.dispose();
  reader?.removeFromParent();if(actor)disposeExplorerSkin(actor);
  for(const copy of worn.values())copy.removeFromParent();
  worn.clear();reset();shell.material.dispose();
  for(const part of [shell,pin,tab]){part.removeFromParent();part.geometry.dispose()}
 }};
}
