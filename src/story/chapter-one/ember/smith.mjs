// Workshop performance. All sockets and throws are in the local stage frame.
import * as T from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {outfit,stageFold} from './skyfold.mjs';
import {SMITH} from './smith-art.mjs';
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const pulse=t=>Math.sin(Math.PI*Math.min(1,Math.max(0,t)))**2;
const v=()=>new T.Vector3();

// A short breath through the joint, then the dull body and brittle lip of iron.
export function pressure(rate){
 const samples=new Float32Array(Math.floor(rate*.94));
 let seed=719,air=0,low=0;
 for(let i=0;i<samples.length;i++){
  const t=i/rate,x=t-.309;
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  air+=(seed/2147483648-1-air)*Math.min(.94,20100/rate);
  low+=(air-low)*Math.min(.82,4300/rate);
  const hiss=(air-low)*(.35*pulse(t/.33)+.12*pulse(x/.47));
  const ring=x<0?0:(.24*Math.sin(1858*x)+.19*Math.sin(5310*x)+.12*Math.sin(9044*x))*Math.exp(-13*x)
    +.25*air*Math.exp(-114*x)+.17*Math.sin(676*x)*Math.exp(-22*x);
  samples[i]=(hiss+ring)*Math.min(1,(samples.length-i-1)/(rate*.04));
 }
 return samples;
}

// One additional grip on a scene-local copy. Keep the old geometry and
// weights intact for idle, greetings and follow-up conversations.
function glove(mesh){
 const original=mesh.geometry,geo=original.clone(),p=geo.attributes.position;
 const paint=geo.attributes.color,weights=mesh.morphTargetInfluences;
 const {regions:r,splitStart,parents}=mesh.userData;
 const grip=new T.Float32BufferAttribute(new Float32Array(3*p.count),3);
 grip.name='smith';
 const cup=grip.clone();cup.name='socket';
 // Preserve round finger cross sections through the curl. The insert grip
 // cradles a wider cylinder along the forearm instead of across the palm.

 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  if(k<r.wrist)continue;
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const stain=1-(.61+.27*Math.cos(71*x+37*y))*smooth((-y-.342)*22);
  paint.setXYZ(i,paint.getX(i)*stain,paint.getY(i)*stain,paint.getZ(i)*(.21+.79*stain));
  if(k<r.finger0)continue;
  const finger=k<r.thumb;
  const j0=finger?(k-r.finger0)%24:k-r.thumb;
  const joint=Math.floor(j0/(finger?6:7));
  // Design the fingertip rings in the cylindrical grip frame, then
  // bring them back into wrist space. The thumb opposes the index.
  if(finger&&joint||!finger&&joint>=2){
   const digit=Math.floor((k-r.finger0)/24);
   const a=(finger?j0%6/6:j0%7/7)*2*Math.PI;
   const width=(finger?[0,.013,.012,.008]:[0,0,.018,.015,.012,.007])[joint];
   const radius=(finger?[0,.073,.062,.053]:[0,0,.087,.073,.059,.054])[joint]-Math.cos(a)*width;
   const theta=finger?(1.5-digit)*[0,.43,.54,.59][joint]:[0,0,.89,1.31,1.65,1.99][joint];
   const dx=Math.sin(a)*width;
   const u=radius*Math.sin(theta)-dx*Math.cos(theta);
   const v=-radius*Math.cos(theta)-dx*Math.sin(theta);
   const f=(finger?[0,.067,.054,.044]:[0,0,.062,.047,.041,.033])[joint]+Math.cos(a)*width*.45;
   cup.setXYZ(i,u-x,-.398-.269*v-.963*f-y,.089+.963*v-.269*f-z);
  }
  if(k<r.thumb){
   const d=Math.floor((k-r.finger0)/24),j=Math.floor((k-r.finger0)%24/6);
   if(!j)continue;
   const a=[0,1.23,2.84,3.41][j]-(j>1?[.12,0,.11,.36][d]:0);
   const rad=.0312-(z-[.006,.008,.016,.02][j]);
   grip.setXYZ(i,-[0,.004,.008,.009][j]*(1-.67*d),-.398-rad*Math.sin(a)-y,.0375-rad*Math.cos(a)-z);
  }else{
   const j=Math.floor((k-r.thumb)/7);
   grip.setXYZ(i,[0,0,-.008,-.022,-.04,-.059][j],[0,0,.017,.026,.027,.025][j],[0,0,.01,.02,.025,.023][j]);
  }
 }
 const slot=weights.length;
 geo.morphAttributes.position.push(grip,cup);
 function wear(yes){
  mesh.geometry=yes?geo:original;
  if(yes)weights[slot]=weights[slot+1]=0;else weights.length=slot;
  mesh.updateMorphTargets();mesh.morphTargetInfluences=weights;
 }
 return {slot,wear,dispose(){wear(false);geo.dispose()}};
}
export async function workshop(obj,loader,keep,dead,kit,glow){
 const asset=await loadSculpture(loader,SMITH,'smith.task');
 asset.traverse(m=>{if(m.isMesh){m.material.dispose();if(dead())m.geometry.dispose();else keep(m.geometry)}});
 if(dead())return;
 const stage=stageWorkshop(obj,asset,kit,keep,glow);
 if(stage)stage.assembly=import('./yoke.mjs').then(m=>!dead()&&m.loadMount(loader,keep,dead)).then(value=>{
  if(value&&!dead())stage.mount(value);
 }).catch(()=>{});
 if(stage)stage.loaded=outfit(loader,keep,dead).then(value=>{if(value&&!dead())stage.dress(value)}).catch(()=>{});
 return stage;
}
export function stageWorkshop(obj,asset,kit,keep,glow,detail){
 const pivot=obj.getObjectByName('keeper-pivot'),base=new T.Group();
 const right=obj.getObjectByName('trade-ember-elbow-R');
 if(!pivot||!right?.morphTargetInfluences)return;
 const hand=glove(right);
 const reader=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root:reader}),hero=actor.rig;
 for(const m of reader.children)if(/glider|motor/.test(m.name))m.visible=false;
 reader.position.set(1.102,0,.793);reader.rotation.y=-2.03;
 const metal=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.52,metalness:.19}));
 let fold;
 function dress(detail){fold=stageFold(detail,reader,hero.chest,metal,keep)}
 if(detail)dress(detail);
 const linen=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
 const ember=keep(new T.MeshBasicMaterial({vertexColors:true}));
 function prop(name,parent=base,surface=metal){
  const m=asset.getObjectByName(name);
  parent.add(m);m.material=surface;return m;
 }
 const pipe=prop('chimney'),key=prop('spanner',right.parent),cloth=prop('cloth',obj.getObjectByName('trade-ember-elbow-L').parent,linen);
 const cell=prop('relay');prop('spark',cell,ember);
 key.visible=cloth.visible=false;
 key.position.set(0,-.398,.0375);
 pipe.position.set(-.319,0,.54);
 cloth.position.set(0,-.398,.055);
 const dots=keep(new T.BufferGeometry()),positions=new T.BufferAttribute(new Float32Array(36),3);
 dots.setAttribute('position',positions);
 const vapor=keep(new T.PointsMaterial({map:glow,color:0xffebc6,transparent:true,opacity:.33,size:.14,depthWrite:false}));
 const steam=new T.Points(dots,vapor);steam.frustumCulled=false;pipe.add(steam);
 base.name='Forge tools';base.visible=false;pivot.add(base);base.add(reader);
 const target=v(),start=v(),end=v(),inv=new T.Matrix4(),gripQ=new T.Quaternion(),up=new T.Quaternion(),spin=new T.Quaternion(),axis=v().set(0,0,1);
 up.setFromAxisAngle(axis,Math.PI/2);
 const shaft=new T.Quaternion().setFromAxisAngle(v().set(1,0,0),Math.PI/2);
 const cup=hero.sides[0];
 let active=false,fitted;
 function mount(create){
  fitted=create({reader,hero,base,metal,glow,keep,key,hand,blink});
 }
 function resetStage(){
  if(!fitted?.active)return;
  fitted.reset();
  const fold=reader.getObjectByName('Packed sail');if(fold)fold.visible=true;
 }

 function draw(w,camera,reduced,day){
  const g=obj.userData.guideRig;
  base.visible=!!(w?.smith&&g?.pivot&&w.mode==='talk');
  if(!base.visible){
   resetStage();
   if(active){
    key.visible=cloth.visible=false;
    g['elbow-R'].rotation.y=g['elbow-L'].rotation.y=0;hand.wear(false);active=false;
   }
   return false;
  }
  if(!active){hand.wear(true);active=true}
  const m=pivot.matrixWorld,side=w.side,k=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  function frame(x,y,z,yaw,pitch,width,min){
   const span=Math.max(min,width/(aspect*(side?.51:1))),offset=side?span*aspect*.45:0;
   target.set(x+offset*Math.cos(yaw),y-(side?0:span*w.shift),z-offset*Math.sin(yaw));
   camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(span/k).add(target).applyMatrix4(m);
   camera.up.set(0,1,0).transformDirection(m);
   camera.lookAt(target.applyMatrix4(m));camera.updateMatrixWorld(true);
  }
  if(w.smith==='fit'){
   pipe.visible=cell.visible=steam.visible=cloth.visible=false;
   if(!fitted){key.visible=reader.visible=false;return false}
   const fold=reader.getObjectByName('Packed sail');if(fold)fold.visible=false;
   fitted.pose(w,g,reduced,frame,camera,pivot);
   return true;
  }
  resetStage();
  const open=w.smith==='open',page=w.page,t=reduced?4:w.clock,a=reduced?0:w.time;
  const motion=reduced?0:1;
  const look=page?1:smooth((t-.41)/.49);
  const strike=page?1:smooth((t-.36)/.59);
  const hit=page?0:t<=.31?smooth(t/.31):1-smooth((t-.31)/.23);
  const sweep=page?0:pulse(t/.47);
  const release=page?1:smooth((t-.45)/.26);
  const flight=page?1:Math.max(0,Math.min(1,(t-.66)/.415));
  const arc=4*flight*(1-flight);
  const turn=page>4?1:page===4?smooth(t/.74):0;
  const answer=open&&page===1?pulse(t/.64):0;
  const catchDip=open||page?0:pulse((t-1.071)/.32);
  const arms=g['arm-R'],fore=g['elbow-R'],other=g['arm-L'],low=g['elbow-L'];
  g.right.fill(0);g.left.fill(0);
  pipe.visible=key.visible=open;
  cell.visible=cloth.visible=!open;
  reader.visible=!open||page===1;
  const sway=motion*.028*Math.sin(2.1*a);
  if(open){
   if(page===1&&!w.assented){w.assented=true;w.chime?.('assent')}
   if(!w.clacked){w.clacked=true;if(!page&&t<.28)w.chime?.('vent-clack',pressure)}
   const explain=page===2?smooth(t/.46):page===3?1-smooth(t/.78):0;
   // The outside bevel of the lower jaw reaches the rolled rim at the clack.
   const windup=(1-hit)*(1-strike);
   arms.rotation.set(-.905+.345*strike-.16*explain-.073*windup,.079*(1-strike),-.186+.426*strike+.21*explain);
   fore.rotation.set(-.311-1.309*strike-.27*windup+sway*strike,-.344+.164*strike,-.472+.722*strike);
   g.right[hand.slot]=1;
   other.rotation.set(-.52-.11*explain,0,-.226);
   low.rotation.set(-1.35-.13*explain+sway,Math.PI-.14,.04);
   steam.visible=!!motion;
   if(steam.visible){
    vapor.opacity=.15+.19*hit+.07*Math.sin(5*a);
    for(let i=0;i<positions.count;i++){
     const q=(a*1.89+i*.618)%1;
     positions.setXYZ(i,-.33-q*.21,.76+q*.36+.047*Math.sin(i*33+q*5),.044*Math.cos(i*4+q*7));
    }
    positions.needsUpdate=true;
   }
   g.head.rotation.set(.42-.38*look+.17*answer+sway,.87*look-.11,-.106*look+.085*explain);
  }else{
   const drop=page?1:smooth((t-1.1)/.7);
   const rub=1-release;
   arms.rotation.set(-.56+.03*rub+.35*drop,0,.28-.167*rub);
   fore.rotation.set(-1.55+.35*rub+.98*drop,.39-.58*rub,.32-(1.01+.135*sweep)*rub);
   other.rotation.set(-.15-.35*rub,0,-.16+.25*rub);
   low.rotation.set(-.33-.332*rub,.09+.05*rub,.1+(.42+.22*sweep)*rub);
   cloth.rotation.set(1.05,.1,.4*sweep);
   g.right[0]=.47*(1-release)+.8*drop;
   g.left[0]=.92;
   const glance=page===2?smooth(t/.45):page===3?1-smooth(t/.51):0;
   g.head.rotation.set(.52-.31*look-.21*arc-.19*glance+sway,.16+.73*look+.22*glance,.064*look-.19*glance);
  }
  const face=g.face.morphTargetInfluences,eyes=g.eyes.morphTargetInfluences;
  face[1]=.24-.68*hit+.48*answer+.19*turn;face[2]=.18+.59*answer-.37*hit+.31*turn;
  eyes[0]=-.49+.95*look+.24*arc;
  if(!page)eyes[1]=Math.max(eyes[1],pulse((t-.32)/.18));
  if(reader.visible){
   const horizon=!open&&page===5?smooth(t/1.18):0;
   hero.head.rotation.set(open?.06+.31*answer:.18+.28*look-.36*arc+.04*turn-.387*horizon,-.07-.37*horizon,.053-.066*horizon);
   hero.wrap?.(hero.head.rotation.x);
   blink(hero.eyes,a,.1,reduced);
   hero.chest.rotation.x=.034+.053*catchDip;
   cup.arm.rotation.set(open?-.1:-.65+.12*catchDip,0,-.134);
   cup.elbow.rotation.set(open?-.27:-1.37+.24*catchDip-.28*turn,0,.22);
   cup.hand.rotation.set(open?0:-.26-.37*turn,open?0:.48*turn,-.19*turn);
   cup.knuckle.rotation.z=open?-.23:-.41*(1-flight);
   cup.tip.rotation.z=open?-.14:-.28*(1-flight);
   hero.sides[1].arm.rotation.set(-.09,0,.13);
   hero.sides[1].elbow.rotation.set(-.31,0,-.04);
  }
  pivot.updateMatrixWorld(true);
  if(!open){
   inv.copy(m).invert();
   start.set(0,-.399,.061).applyMatrix4(fore.matrixWorld).applyMatrix4(inv);
   end.set(0,-.046,0).applyMatrix4(cup.hand.matrixWorld).applyMatrix4(inv);
   cell.position.copy(start).lerp(end,flight);cell.position.y+=.36*arc;
   gripQ.setFromRotationMatrix(inv.multiply(cup.hand.matrixWorld)).multiply(shaft);
   cell.quaternion.copy(up).slerp(gripQ,flight).multiply(spin.setFromAxisAngle(axis,Math.PI*2*flight));
   ember.color.setScalar(1.18+.22*Math.sin(a*5));
  }
  w.aspect=camera.aspect;
  w.skyline=fold?.pose(w,day,reduced);
  if(open&&page!==1)frame(-.05,1.31,.23,-.2,.15,.79,.78);
  else if(!open&&page===4)frame(.809,1.301,.388,-.74,.29,.211,.255);
  else if(!open&&page===2&&fold)frame(1.33,1.36,.901,1.43,.096,.62,.58);
  else if(!open&&page===2)frame(.61,1.46,.31,-.53,.13,.97,.67);
  else frame(.52,1.38,.34,-.28,.132,1.09,.81);
  return true;
 }
 return {draw,base,dress,mount,dispose(){base.removeFromParent();key.removeFromParent();cloth.removeFromParent();hand.dispose();disposeExplorerSkin(actor)}};
}
