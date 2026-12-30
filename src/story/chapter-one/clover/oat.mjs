// Jun in Clover Fields. The keeper's root and the gameplay canopy stay untouched.
import {Vector3,Quaternion,Matrix4,Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {BODIES} from '../../chapter-three/flight/departure-flight.mjs';
import {firstLift} from '../../chapter-three/workshop/first-lift.mjs';
import {OAT} from './oat-art.mjs';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const mix=(a,b,u)=>a+(b-a)*u;
const axis=new Vector3(),along=new Vector3(),hinge=new Vector3(),up=new Vector3(),side=new Vector3(),out=new Vector3();
const rot=new Quaternion(),basis=new Matrix4(),down=new Vector3(0,-1,0),hand=new Quaternion(),inverse=new Quaternion();
function reach(g,key,x,y,z,nx,ny,nz,u,wipe=false){
 const a=g['arm-'+key],b=g['elbow-'+key];
 // Two equal bones. Keep the elbows outboard when the hands cross the apron.
 axis.set(x,y,z).sub(a.position);
 const d=Math.min(.638,axis.length());
 axis.normalize();
 hinge.set(key==='R'?1:-1,wipe?.16:-.82,wipe?.81:-.42);
 hinge.addScaledVector(axis,-hinge.dot(axis)).normalize().multiplyScalar(Math.sqrt(.32**2-d*d/4));
 along.copy(hinge).addScaledVector(axis,d*.5);
 rot.setFromUnitVectors(down,along.normalize());
 up.copy(hinge).addScaledVector(axis,-d*.5).normalize();
 side.crossVectors(up,out.set(nx,ny,nz)).normalize();
 out.crossVectors(side,up);
 hand.setFromRotationMatrix(basis.makeBasis(side,up,out)).premultiply(inverse.copy(rot).invert());
 a.quaternion.slerp(rot,u);
 b.quaternion.slerp(hand,u);
 const weights=key==='R'?g.right:g.left;
 for(let i=0;i<weights.length-1;i++)weights[i]*=1-u;
}
function fitHand(sleeve,ear){
 // Fit the stalk in the natural gap, curling the three free fingers slightly.
 const original=sleeve.geometry,geo=original.clone();
 const {splitStart,parents,regions:r}=sleeve.userData;
 const grip=geo.morphAttributes.position[0].clone();
 grip.name=ear?'pinch':'flat';grip.array.fill(0);
 for(let i=0;i<grip.count;i++){
  const j=i<splitStart?i:parents[i-splitStart];
  if(!ear){
   if(j>=r.thumb)grip.setZ(i,-.036*ease((j-r.thumb)/30));
   continue;
  }
  if(j>=r.thumb)grip.setXYZ(i,.001*ease((j-r.thumb)/29),-.022*ease((j-r.thumb)/33),-.004);
  else if(j>=r.finger0&&j<r.finger1)grip.setX(i,.003*ease((j-r.finger0)/7));
  else if(j>=r.finger1){
   const ring=Math.floor((j-r.finger1)%24/6),digit=Math.floor((j-r.finger1)/24);
   const a=[0,.44,1.12,1.46][ring]+digit*.088;
   const length=[0,.039,.083,.093][ring]-.009*digit*ease(ring-1);
   const depth=geo.attributes.position.getZ(i)-[.006,.008,.016,.02][ring];
   grip.setXYZ(i,0,length*(1-Math.sin(a)/Math.max(.001,a))-depth*Math.sin(a),
    length*(1-Math.cos(a))/Math.max(.001,a)+depth*(Math.cos(a)-1));
  }
 }
 geo.morphAttributes.position.push(grip);
 sleeve.geometry=geo;
 const weights=sleeve.morphTargetInfluences;
 weights.push(0);
 if(ear)sleeve.parent.add(ear);
 ear?.position.set(.056,-.44,.02);
 return ()=>{weights.pop();sleeve.geometry=original;geo.dispose();ear?.removeFromParent()};
}
const eye=new Vector3(),aim=new Vector3(),world=new Vector3(),inv=new Matrix4();
const normal=[0,0,0];
function floor(m,ground,x,z){
 world.set(x,0,z).applyMatrix4(m).normalize();
 const radius=ground.radiusAt(world.toArray(normal));
 return world.multiplyScalar(radius).applyMatrix4(inv).y;
}
// The orchard runs without shadow maps on phones. One feathered footprint
// follows the actual ground triangles beneath the roll and Jun's boots.
function contact(pivot,ground){
 const positions=[],colors=[],indices=[],m=pivot.matrixWorld;
 inv.copy(m).invert();
 function oval(x,z,width,depth,yaw,opacity){
  const c=Math.cos(yaw),s=Math.sin(yaw),segments=16;
  for(const [r,weight] of [[0,1],[.47,.84],[.69,.49],[.86,.17],[1,0]]){
   for(let i=0;i<segments;i++){
    const t=i*2*Math.PI/segments,dx=width*r*Math.cos(t),dz=depth*r*Math.sin(t);
    const u=x+c*dx+s*dz,v=z-s*dx+c*dz;
    const a=positions.length/3,b=i===segments-1?a+1-segments:a+1;
    positions.push(u,floor(m,ground,u,v)+.003,v);
    colors.push(.058,.018,.033,weight*opacity);
    if(r){
     indices.push(a-segments,b,a);
     if(r>.47)indices.push(a-segments,b-segments,b);
    }
   }
  }
 }
 oval(-.52,.46,.459,.208,.51,.76);
 oval(-.17,.085,.162,.252,.32,.58);
 oval(.16,.003,.156,.24,-.31,.58);
 const geometry=new BufferGeometry().setIndex(indices);
 geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,4));
 const shade=new Mesh(geometry,new MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
 shade.name='orchard-contact';
 shade.renderOrder=-1;
 pivot.add(shade);
 return shade;
}
function spread(m,ground,cloth,roll){
 inv.copy(m).invert();
 const p=cloth.geometry.attributes.position,original=cloth.userData.flat;
 const delta=cloth.geometry.morphAttributes.position[0];
 // Sample the slope once on a small grid. The upper surface keeps the actual
 // sewn cells and UVs of the flying model. The gust lifts the centre first.
 const heights=[];
 for(let j=0;j<=4;j++)for(let i=0;i<=16;i++)heights.push(floor(m,ground,(i-8)*.5,.94+j*.6));
 for(let i=0;i<p.count;i++){
  const x=original.getX(i),z=original.getZ(i)+2.1;
  const u=x*2+8,v=(z-.94)/.6,a=Math.floor(u),b=Math.floor(v),k=17*b+a;
  const y=mix(mix(heights[k],heights[k+1],u-a),mix(heights[k+17],heights[k+18],u-a),v-b);
  const wing=1-(x/3.81)**2;
  const crease=.5+.5*Math.sin(14*x+.8*Math.cos(z*3.3));
  const flat=y+.011+.037*crease+.071*(original.getY(i)-3.26-1.31*wing);
  p.setXYZ(i,x,flat,z);
  // Inflate from the ground crease into the authored camber. Even at
  // the brakes the trailing edge must clear the pilot's raised hands.
  delta.setXYZ(i,-.18*x,.02+.58*original.getY(i)+.15*(z-2)-flat,.43-.27*(z-1));
 }
 p.needsUpdate=true;delta.needsUpdate=true;
 cloth.geometry.computeVertexNormals();
 cloth.geometry.computeBoundingSphere();
 roll.position.set(-.52,floor(m,ground,-.52,.46)-.004,.46);
 roll.rotation.set(0,.51,0);
}
function lens(w,camera,m){
 const portrait=!w.side,tan=Math.tan(camera.fov*Math.PI/360);
 const wide=w.orchard==='grain'&&w.page===5;
 // A tablet or short window can still use stacked captions. Keep
 // space above the hat and below the grain even as the aspect widens.
 const span=portrait?Math.max(1.19,(wide?.842:.655)/camera.aspect):Math.max(.855,(wide?.81:.672)/(camera.aspect*.475));
 const h=portrait?1.37-span*(Math.min(w.shift,.18+.09*ease((span-1.19)/.23))+.012):1.34;
 const focus=w.orchard==='wing'&&(w.page===1||w.page===2);
 const detail=w.page===2;

 const z=span/tan;
 const centre=portrait?(wide?-.07:0):span*camera.aspect*.45-(wide?.197+.19*Math.max(0,camera.aspect-1.64):0);
  const angle=w.orchard==='grain'&&w.page===1?-.71:w.orchard==='wing'&&w.page===5?-1.11:.22;
 eye.set(angle,1.59,z);
 aim.set(centre,h,0);
 if(focus){
  const s=detail?(portrait?.5/camera.aspect:.74):portrait?1.65/camera.aspect:Math.max(1.64,1.68/(camera.aspect*.48));
  const x=detail?-.52:0;
  const look=detail?.46:1.54;
  const dist=s/tan;
  const tilt=detail?.34:.73;
  const y=detail?.27:.73;
  eye.set(x,dist*Math.sin(tilt)+y,look+dist*Math.cos(tilt));
  aim.set(x+(portrait?0:s*camera.aspect*.49),y-(portrait?s*w.shift:0),look);
 }
 camera.up.set(0,1,0).transformDirection(m);
 camera.position.copy(eye.applyMatrix4(m));
 camera.lookAt(aim.applyMatrix4(m));camera.updateMatrixWorld(true);
}
// Two passes of dry canvas, with a short snap as the leading edge fills.
export function rustle(rate){
 const a=new Float32Array(Math.ceil(.66*rate));
 let seed=781,air=0,slow=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  air+=(seed/2147483648-1-air)*(1-Math.exp(-7300/rate));
  slow+=(air-slow)*(1-Math.exp(-1450/rate));
  const wave=.23*Math.exp(-((t-.13)**2)/.003)+.48*Math.exp(-((t-.372)**2)/.012);
  a[i]=wave*(.62*air+slow)+.12*Math.cos(928*t-314*t*t)*Math.exp(-((t-.284)**2)/.00035);
 }
 return a;
}
export async function outfit({loader,root,kit,ground,material}){
 const art=await loadSculpture(loader,OAT,'oat.task');
 const ear=art.getObjectByName('oat-ear'),roll=art.getObjectByName('oat-roll');
 const source=kit.getObjectByName('Canopywing-silk');
 const cloth=source.clone();
 cloth.name='orchard-canopy';cloth.geometry=source.geometry.clone();
 const p=cloth.geometry.attributes.position;
 cloth.userData.flat=source.geometry.attributes.position;
 const delta=p.clone();delta.name='gust';delta.array.fill(0);
 cloth.geometry.morphAttributes.position=[delta];cloth.geometry.morphTargetsRelative=true;
 cloth.updateMorphTargets();
 const tint=material.clone();
 tint.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
  'diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,.36);')};
 for(const o of [ear,roll]){o.material.dispose();o.material=tint;o.castShadow=o.receiveShadow=true}
 const pivot=root.getObjectByName('keeper-pivot');
 const left=root.getObjectByName('trade-clover-elbow-L');
 const hold=left.morphTargetInfluences.length,channels=hold+1;
 const release=fitHand(left);
 const unfit=fitHand(root.getObjectByName('trade-clover-elbow-R'),ear);
 ear.visible=roll.visible=cloth.visible=false;
 pivot.add(roll,cloth);
 // Blend the rendered joints, including interrupted or reversed pages. The
 // guide controller supplies a fresh base each frame, even after dismissal.
 const joints=['arm-R','elbow-R','arm-L','elbow-L','head'];
 const previous=joints.map(()=>new Quaternion()),from=joints.map(()=>new Quaternion());
 const weights=new Float32Array(2*channels),base=new Float32Array(2*channels);
 let laid=false,prev=null,page=-1,age=1,engaged=false;
 function blend(g,owner,j,dt,quiet){
  if(!engaged){
   for(let i=0;i<5;i++)previous[i].copy(g[joints[i]].quaternion);
   weights.set(g.right);weights.set(g.left,channels);
  }
  if(prev!==owner||page!==j){
   for(let i=0;i<5;i++)from[i].copy(previous[i]);
   base.set(weights);age=0;prev=owner;page=j;
  }
  age=quiet?1:age+Math.min(.1,dt);
  const u=ease(age/(owner?.orchard==='wing'&&j===5?.48:.38));
  for(let i=0;i<5;i++){
   const q=g[joints[i]].quaternion;
   previous[i].slerpQuaternions(from[i],q,u);q.copy(previous[i]);
  }
  for(let i=0;i<weights.length;i++){
   const values=i<channels?g.right:g.left;
   weights[i]=values[i%channels]=mix(base[i],values[i%channels],u);
  }
 }
 const idle={};
 // When Jun stops, the dry ear slips from the fingers. Release it in the
 // character's local frame so the same arc works anywhere on the planet.
 const grip=root.getObjectByName('trade-clover-elbow-R').parent;
 const drop=new Vector3(),start=new Quaternion(),flat=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),1.6);
 let loose=false,restY=0;
 function releaseEar(t){
  if(!loose){
   pivot.attach(ear);drop.copy(ear.position);start.copy(ear.quaternion);
   inv.copy(pivot.matrixWorld).invert();
   restY=floor(pivot.matrixWorld,ground,drop.x+.19,drop.z+.08)+.018;loose=true;
  }
  const f=Math.min(1,t/Math.sqrt(Math.max(.01,drop.y-restY)*2/BODIES[0].gravity));
  ear.position.set(drop.x+.19*f,mix(drop.y,restY,f*f),drop.z+.08*f);
  ear.quaternion.slerpQuaternions(start,flat,ease(f));
  ear.visible=true;
 }

 let lift,shade,facing;
 let insert,loading=false,dead=false;
 function draw(w,camera,reduced,dt,quest,time,knock,player,gate,day){
  const presenting=gate&&w?.margin&&w.mode==='talk';
  if(!presenting)insert?.hide();
  if(presenting&&!insert&&!loading&&!w.noInsert){
   loading=true;
   import('../../chapter-two/coast/pippin.mjs').then(m=>m.openMargin({loader,ground,gate,pivot})).then(stage=>{
    if(dead)stage.dispose();else insert=stage;
   }).catch(()=>{w.noInsert=true}).finally(()=>{loading=false});
  }
  const catchWing=w?.mode==='talk'&&w.orchard==='wing'&&w.page===7;
  if(lift&&!catchWing)lift.holder.visible=false;
  const g=root.userData.guideRig;
  ear.visible=roll.visible=cloth.visible=false;
  if(shade)shade.visible=false;
  if(!g)return;
  g.left[hold]=g.right[hold]=0;
  if(presenting&&insert){
   engaged=false;
   insert.draw(w,camera,reduced,knock,day);
   return;
  }
  const active=w?.orchard&&w.mode==='talk',first=active?w.orchard==='grain':!w&&!quest;
  if(loose&&(!active||!first||w.page<2)){
   grip.add(ear);ear.position.set(.056,-.44,.02);ear.scale.setScalar(1);loose=false;
  }
  if(!active&&(!first||!pivot.visible||!root.visible||g.local.length()>9||g.wave>0)){
   laid=false;
   if(engaged){
    blend(g,null,-1,dt,reduced);
    pivot.updateMatrixWorld(true);
    if(age>=.38)engaged=false;
   }
   return;
  }
  const j=active?w.page:0,t=reduced?1.05:active?w.clock:time;
  const owner=active?w:idle;
  if(active&&owner===prev&&page!==j&&knock){
   if(first&&j===2&&page===1)knock(rustle,1.34,'canvas-flick');
   if(!first&&j===7&&page===6)knock(rustle,.82,'canvas-flick');
  }
  if(!engaged){blend(g,owner,j,0,false);engaged=true;}
  const face=g.face.morphTargetInfluences;
  let pan=0,nod=0,tilt=0,squint=0,smile=.34;
  if(first){
   if(!reduced&&active&&j>=2&&(loose||page===1&&j===2))releaseEar(j===2?t:1);
   const pinch=j<=1;
   const look=j===0?(active?1-ease((t-.4)/.7):.83):0;
   const offer=j===1?ease((t-.12)/.56):0;
   const wipe=j===2?(reduced?1:ease(t/.27)*(1-ease((t-1.02)/.57))):0;
   const sweep=reduced?0:Math.sin((t-.3)*7)*wipe;
   const turn=j===2?ease((t-.6)/.7):j===3?1-ease(t/.75):0;
   const flutter=reduced?0:.017*Math.sin(5*time);
   if(pinch){
    reach(g,'R',.32+.09*offer,1.285+flutter-.33*offer,.373-.133*offer,-.6,.05,1,1);
    if(j===1)reach(g,'L',-.35+.19*offer,1.17+.14*offer,.36+.246*offer,1,-.53,.1,1);
    g.right[hold]=1;ear.visible=true;
    ear.quaternion.setFromUnitVectors(up.set(0,1,0),axis.set(-.02,-.1,-1).normalize());
    ear.rotateY(reduced?0:.43*Math.sin(time*7));
   }else if(wipe){
    g.left[hold]=.56*wipe;
    for(let k of [-1,1])reach(g,k<0?'L':'R',k*(.22+.02*sweep),1.035+.05*sweep,k<0?.234:.235+.014*ease(-sweep*1.45),-k*.18,0,-1,wipe,true);

   }else if(j===5){
    reach(g,'L',-.55,1.12,.33,0,1,.12,1);
   }
   pan=-.44*turn+.41*look;nod=.26*look-.1*turn;tilt=-.08*turn+.047*offer;
   squint=.69*turn;
  }else{
   const laugh=j===0?(reduced?.4:Math.sin(Math.min(1,t/1.25)*Math.PI)):0;
   const worry=j===5?1:0;
   const rub=reduced?0:.008*Math.sin(t*6);
   const ridge=j===3||j===4?1:0;
   g.left[hold]=worry;
   if(worry)reach(g,'L',-.198,1.404+rub,-.1905+.36*rub,.3,.21,1,worry);
   if(j===1||j===2)reach(g,'L',-.269,.965,.427,0,.86,.34,1);
   if(j===7)reach(g,'R',.4,1.29,.524,0,.76,.5,1);
   pan=-.59*ridge+.29*worry+(j===7?.83:0);nod=(j===7?.41-.63*ease(t/.8):0)-.16*ridge-.13*laugh+.17*worry+(j===1||j===2?.32:0);
   tilt=.1*worry-.12*laugh;smile=.29+.66*laugh-.95*worry-.34*ridge;squint=.32*ridge+.38*laugh;
   if(j>=1){
    if(!laid||facing!==pivot.rotation.y){
     pivot.updateWorldMatrix(true,false);
     spread(pivot.matrixWorld,ground,cloth,roll);
     if(!shade)shade=contact(pivot,ground);
     else if(facing!==pivot.rotation.y){
      const p=shade.geometry.attributes.position;
      inv.copy(pivot.matrixWorld).invert();
      for(let i=0;i<p.count;i++)p.setY(i,floor(pivot.matrixWorld,ground,p.getX(i),p.getZ(i))+.003);
      p.needsUpdate=true;shade.geometry.computeBoundingSphere();
     }
     facing=pivot.rotation.y;laid=true;
    }
    shade.visible=cloth.visible=roll.visible=true;
    cloth.morphTargetInfluences[0]=j===7?(reduced?.86:ease((t-.055)/.79)*(1-.14*ease((t-1.04)/.6))):0;
   }
  }
  g.head.rotation.set(nod+(reduced?0:.028*Math.sin(t*4)),pan,tilt);
  face[0]=squint;face[1]=smile*.46;face[2]=smile;
  g.eyes.morphTargetInfluences[0]=pan*.85;
  g.eyes.morphTargetInfluences[1]=Math.max(squint*.46,g.eyes.morphTargetInfluences[1]);
  blend(g,owner,j,dt,reduced);engaged=true;
  pivot.updateMatrixWorld(true);
  if(catchWing){
   lift??=firstLift(kit,pivot,cloth,ground);
   lift.draw(w,camera,reduced,player);
  }else if(active)lens(w,camera,pivot.matrixWorld);
 }
 return {draw,ear,roll,cloth,get lift(){return lift},dispose(){
  dead=true;insert?.dispose();lift?.dispose();
  if(shade){shade.removeFromParent();shade.geometry.dispose();shade.material.dispose()}
  release();unfit();cloth.removeFromParent();roll.removeFromParent();
  roll.geometry.dispose();ear.geometry.dispose();cloth.geometry.dispose();tint.dispose();
 }};
}
