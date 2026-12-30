// Scene 01. Everything here is local presentation. The expedition owns the handoff.
import {BufferGeometry,Mesh,MeshStandardMaterial,MeshBasicMaterial,PlaneGeometry,DoubleSide,Group,Vector3,Quaternion,Matrix4,Float32BufferAttribute} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {trailCoat} from '../../../characters/trail-coat.mjs';
import {unfold} from './sprig.mjs';
import {LOAM} from './loam-art.mjs';
const yaw=-2.26,up=new Vector3(0,1,0),ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const shin=[[.192,-.27,1.57],[.16,-.19,1.57],[.142,-.16,1.57],[.136,-.128,1.57],[.13,-.094,1.57],[.113,.022,1.53],[.108,.089,1.23],[.112,.155,.49],[.225,.084,-.63],[.342,-.077,-.53]];
// One boot is planted beside the seedling, the other trails behind the knee.
// The front leg bends back under the raised corner of her apron.
// Each section follows the tangent from ankle to hip. As the raised
// shin turns *back* into the thigh its front edge rolls over the knee.
const bent=[[.24,.286,0,.286],[.302,.292,-.11,.281],[.336,.302,-.21,.276],[.359,.30,-.09,.279],[.387,.303,.37,.278],[.421,.288,.87,.274],[.455,.228,1.36,.261],[.441,.136,1.79,.226],[.43,.028,1.89,.162],[.402,-.085,1.86,.129]];
// Pattern at the planted boot, in mm from the character origin. Each
// dart crosses the turned hem and two higher folds before the fixed belt.
// There is more cloth on the outside of the lifted thigh than at the hip.
const gusset=[
 //     hem             lower dart       upper dart
 [  -4,268,184,       -1,434,146,       0,529,119],
 [  65,237,185,       71,410,148,      78,505,119],
 [ 139,233,202,      142,409,132,     126,507,103],
 [ 222,246,179,      215,400,109,     168,511,81],
 [ 274,238,132,      261,411,74,      202,519,42],
 [ 298,237,59,       274,414,1,       204,528,-5],
 [ 307,237,-19,      280,425,-67,     227,536,-65],
 [ 298,253,-114,     254,435,-148,    210,544,-127],
 [ 262,276,-198,     238,441,-200,    197,550,-170],
 [ 212,320,-230,     199,455,-245,    168,555,-200],
 [ 155,344,-240,     150,451,-268,    130,558,-226],
 [  89,342,-246,      91,463,-255,     76,557,-234],
 [   0,312,-247,       0,468,-272,      0,568,-246],
 [-100,295,-253,     -85,450,-267,    -77,558,-238],
 [-186,283,-230,    -171,436,-255,   -133,550,-210],
 [-232,282,-183,    -218,425,-218,   -179,544,-183],
 [-258,271,-120,    -268,411,-148,   -199,536,-128],
 [-285,298,-47,     -288,423,-68,    -237,537,-85],
 [-316,329,32,      -307,449,23,     -240,558,-31],
 [-361,353,103,     -347,469,100,    -262,574,43],
 [-366,428,167,     -327,512,153,    -213,586,76],
 [-343,558,203,     -286,586,182,    -167,605,98],
 [-218,577,280,     -169,598,203,    -128,608,100],
 [-129,502,235,     -102,546,198,    -77,574,110]
];
function tailor(mesh){
 const geo=mesh.geometry.clone(),p=geo.attributes.position,{regions:r,splitStart,parents}=mesh.userData;
 const bibStart=r.silk-6*21; // Six rows of leather before the silk trim.
 const delta=new Float32BufferAttribute(new Float32Array(p.count*3),3);
 const flutter=new Float32BufferAttribute(new Float32Array(p.count*3),3);
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart],x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(k>=r['leg-1']&&k<r.belt||k>=r['lace-1']){
   const left=k<r.leg1||k>=r['lace-1']&&k<r.lace1;
   const ring=Math.floor((k-(k<r.leg1?r['leg-1']:r.leg1))/12);
   if(left){
    if(ring<10){
     const [h,d,a,w]=bent[ring];
     p.setXYZ(i,x+.129-w,h+z*Math.sin(a),d+z*Math.cos(a));
    }else{
     const u=x+.129;
     p.setXYZ(i,-.286+u*.866-z*.5,y,.286+z*.866+u*.5);
    }
   }else if(ring<10){
    const [h,d,a]=shin[ring];
    p.setXYZ(i,x*(ring>=5&&ring<=8?1.14:1),h-z*Math.sin(a),d+z*Math.cos(a));
   }else p.setXYZ(i,x,.206-z,-.507+y);
  }else{
   const low=ease((.98-y)/.30),raised=low*ease((.048-x)/.24)*ease((z+.08)/.19);
   const fold=ease((1.12-y)/.31)*ease((.05-x)/.157)*ease((z+.12)/.24);
   const h=y-.815+.245*raised,d=z*(1+.23*low)+.052*raised;
   const front=ease((z+.10)/.24);
   const drape=ease((1.116-y)/.14)*ease((.05-x)/.231)*front;
   // Turn the panels over the thigh. Preserve their thickness along
   // the normal so the letters stay tucked behind the pocket lip.
   const ridge=.545+.156*(y-.66)+.69*(Math.max(z,.194)-.192)-.026*ease((-x-.244)/.118);

   const tuck=fold*(.009+.061*ease((.96-y)/.23));
   const a=.84-.61*low,b=.15+.08*low;
   let Y=.405+h*Math.cos(a)-d*Math.sin(a),Z=-.085+h*Math.sin(a)+d*Math.cos(a);
   const height=.405+h*Math.cos(b)-d*Math.sin(b);
   const rise=Math.max(0,ridge+.032-height)*drape;
   Y+=Math.max(0,ridge+.034-Y)*drape;
   Z+=tuck;
   if(k>=r.longTail&&k<r.tailEnd){
    // Let the free ends hang below the knot while she leans over the bed.
    // At rest they settle onto the jacket. Both folds share the seam.
    const long=k<r.shortTail;
    const free=ease((1.377-y)/(long?.173:.116));
    const depth=(long?.059:.045)*free;
    const drop=(long?.052:.035)*free;
    Z+=depth;Y-=drop;
    flutter.setXYZ(i,(long?.013:-.007)*free,.002*free,(long?.022:.018)*free);
   }
   let X=x*(1+.052*low)-.033*raised;
   const settledDepth=-.085+h*Math.sin(b)+d*Math.cos(b)+tuck;
   let y1=height+rise,z1=settledDepth;
   if(k>=r.skirt&&k<r['leg-1']&&y<1){
    const lining=k>=r.lining;
    const ring=Math.floor((k-(lining?r.lining:r.skirt))/24);
    const row=lining&&ring>0?3:ring,j=(k-r.skirt)%24;
    const dart=gusset[j];
    if(dart){
     const offset=row<3?0:row===3?3:6;
     const band=lining ? (ring===0 ? .021 : 0) : row===1 ? .012 : row===2 ? .021 : 0;
     const side=lining ? (ring===0 ? -.025 : -.006) : 0;
     X=dart[offset]*.001*(1+side);
     y1=dart[offset+1]*.001+band;
     z1=dart[offset+2]*.001*(1+side);
     // The knee anchors the hem. The top darts follow the torso as
     // she leans over the bed. Do this once on the shared pose mesh.
     const pull=row===4 ? .76 : row===3 ? .31 : 0;
     Y=y1+(Y-height-rise)*pull;
     Z=z1+(Z-settledDepth)*pull;
    }
   }

   // The apron falls inside the raised knee. Map the leather, seams
   // and contents together in the coordinates of the standing pattern.
   if(k>=bibStart&&k<r.silk||k>=r['satchel-1']&&k<r['lace-1']){
    const v=Math.min(1,Math.max(0,(y-.733)/.315));
    const u=Math.asin(Math.max(-1,Math.min(1,x/(.318-.107*v))))/1.045;
    const layer=z-(.247-.049*v-.037*v**18)*Math.cos(u*.7942);
    const raisedEdge=ease((.18-x)/.46);
    const hang=ease((1.047-y)/.30);
    const flat=ease((1.105-y)/.107);
    const slide=raisedEdge*(.02+.12*hang);
    const hip=ease((x-.03)/.21);
    const breadth=.264-.084*v-.065*hip;
    const lap=.081*raisedEdge-.024*v+.009*Math.sin(u*8)*hang;
    const lift=raisedEdge*(.006+.063*hang);
    const leather=.605+(y-1.048)*1.074+lift+layer*.26;
    // Draw the selvedge back under the belt. Keep the two letters
    // and the shoot proud of the pocket while the torso leans over.
    const seam=k<r.silk ? ease((v-.81)/.19) : 0;
    const forward=breadth+lap+layer+.012*hang-(.047+.047*Math.abs(u))*seam;
    X+=flat*(x+slide-X);
    y1+=flat*(leather-y1);
    z1+=flat*(forward-z1);
    Y+=flat*(leather-(.160-.139*hang)*(1-raisedEdge*.24)-Y);
    Z+=flat*(forward+.069*v-.012*hang-Z);
   }
   if(k>=r.sash&&k<r.endSash){
    const tail=ease((1.013-y)/.21);
    Z+=.045*tail;z1+=.046*tail;
   }
   p.setXYZ(i,X,Y,Z);
   delta.setXYZ(i,0,y1-Y,z1-Z);
  }
 }
 geo.morphAttributes={position:[delta,flutter]};geo.morphTargetsRelative=true;
 // Small fold and fingertip triangles need float precision while summing
 // area-weighted normals. Keep the shared, compressed rest pose intact.
 geo.deleteAttribute('normal');
 geo.computeVertexNormals();geo.computeBoundingSphere();
 // Follow the lift of her chest through the conversation. Share the
 // index only while constructing the second pose, before any uploads.
 const raised=new BufferGeometry(),q=p.clone();
 for(let i=0;i<p.count;i++)q.setXYZ(i,p.getX(i)+delta.getX(i),p.getY(i)+delta.getY(i),p.getZ(i)+delta.getZ(i));
 raised.setIndex(geo.index);raised.setAttribute('position',q);raised.computeVertexNormals();
 const n=raised.attributes.normal,b=geo.attributes.normal;
 for(let i=0;i<n.array.length;i++)n.array[i]-=b.array[i];
 // The movement is a small outward swing, so rotate the normals on
 // the same free vertices. Keep both normal channels on the GPU.
 const swing=new Float32BufferAttribute(new Float32Array(p.count*3),3);
 for(let i=0;i<p.count;i++){
  const angle=-flutter.getZ(i)*6;
  if(!angle)continue;
  const y=n.getY(i)+b.getY(i),z=n.getZ(i)+b.getZ(i);
  swing.setXYZ(i,0,y*(Math.cos(angle)-1)-z*Math.sin(angle),z*(Math.cos(angle)-1)+y*Math.sin(angle));
 }
 geo.morphAttributes.normal=[n,swing];
 raised.dispose();
 return geo;
}
const inverse=new Quaternion(),axis=new Vector3(),hinge=new Vector3(),back=new Vector3(),side=new Vector3(),normal=new Vector3(),frame=new Matrix4();
const point=new Vector3(),palm=new Vector3(),aim=new Vector3();
function armPose(g,s,t,rest,wipe,lock=0,line=t){
 const right=s>0,arm=g[right?'arm-R':'arm-L'],fore=g[right?'elbow-R':'elbow-L'];
 let press=.5+.5*Math.cos(t*3+s);
 if(lock)press+=lock*(.5+.5*Math.cos(line*3+s)-press);
 // The left pad sits slightly higher on the sculpted bed. Alternate
 // pressure between the two hands before raising the right to her brow.
 const height=right?.1422+.012*press:.1509+.0136*press;
 point.set(s*(.142+.014*press),height,.596+.012*s);
 // Lift the left palm around the outside of the knee before settling it.
 point.lerp(right?aim.set(.284,.409,.343):aim.set(-.297,.551,.347),rest);
 point.z+=(right?.048:.117)*Math.sin(Math.PI*rest);
 palm.set(0,-1,.05);
 if(right)palm.lerp(aim.set(-.67,-.52,-.43),rest*(1-wipe));
 if(!right)palm.lerp(aim.set(.23,-.88,-.35),rest);
 if(wipe){
  const swipe=ease((line-.79)/.42);
  // Slide the soil-stained glove just above the eyebrow, then lift
  // the fingertips clear of the hair while drawing the elbow back.
  point.lerp(aim.set(.073+.016*swipe+.094*ease((line-1.2)/.4),1.295,.2395+.004*swipe**3-.0021*Math.sin(Math.PI*swipe)**2),wipe);
  point.z+=.238*Math.sin(wipe*Math.PI);
  palm.lerp(aim.set(-.46,-.725,.289),wipe);
 }
 const span=.32,hand=.388,d=Math.min(.707,point.distanceTo(arm.position)),a=(d*d+span*span-hand*hand)/(2*d);
 axis.subVectors(point,arm.position).normalize();
 if(right)hinge.set(.345,-.7,-.49).lerp(aim.set(.27,-.92,-.04),rest).lerp(aim.set(.406,.386,.521),wipe);
 else hinge.set(-1.32,-.7,.20).lerp(aim.set(-1.05,-.92,.20),rest);
 hinge.addScaledVector(axis,-hinge.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,span*span-a*a))).addScaledVector(axis,a);
 arm.quaternion.setFromUnitVectors(back.set(0,-1,0),normal.copy(hinge).normalize());
 back.copy(arm.position).add(hinge).sub(point).normalize();
 side.crossVectors(back,palm).normalize();
 normal.crossVectors(side,back);
 fore.quaternion.setFromRotationMatrix(frame.makeBasis(side,back,normal)).premultiply(inverse.copy(arm.quaternion).invert());
 const handPose=right?g.right:g.left;
 handPose.fill(0);
 // On the way up, tuck the three outside fingers and relax the
 // thumb against the index. Keep her knuckles clear of her cheek.
 const tuck=rest*(1-.56*wipe);
 handPose[3]=.4+.16*press-.18*rest;
 handPose[4]=(right?.44:.24)+.17*press+.11*tuck;
 handPose[5]=.45+.12*press+.23*tuck;
 handPose[6]=.43+.09*press+.25*tuck;
 handPose[7]=.14+.32*tuck;
}
// Time the mouth and gaze to the six spoken lines. Pairs mark a stressed
// syllable and its jaw opening. Leave room for breath between phrases.
// Rounded vowels move the corners forward. No idle mouth loop.
const phrases=[
 [.24,.72,.5,.56,.78,.91,1.5,.8,1.69,.32,2,.63,2.3,.93,2.57,.35,2.86,.62],
 [.22,.52,.46,.94,.7,.34,1.39,.55,1.74,.82,2,.61,2.38,.55,2.71,.73,3.23,.76,3.46,.41,3.75,.9,4.25,.48,4.52,.71,4.82,.56,5.11,.61,5.37,.86,5.73,.51,6,.69],
 [.24,.95,.56,.74,.83,.45,1.08,.92,1.72,.64,2,.35,2.28,.75,2.52,.34,2.76,.61,3.14,.65,3.42,.7],
 [.22,.54,.5,.72,.76,.44,.98,.65,1.2,.53,1.54,.85,1.86,.54,2.12,.86,2.73,.38,3.02,.65,3.31,.42,3.55,.57,3.79,.87,4.22,.8,4.49,.59,4.8,.73,5.03,.45,5.34,.61,5.67,.36],
 [.32,.68,.58,.38,.83,.62,1.14,.42,1.4,.69,1.8,.83,2.07,.47,2.38,.87,3.21,.53,3.55,.46,3.81,.61,4.17,.66,4.47,.44,4.78,.74,5,.34],
 [.27,.46,.52,.78,.79,.44,1.02,.52,1.29,.83,1.57,.65,2.06,.75,2.3,.56,2.55,.94,2.78,.49,3.1,.71,3.42,.46,3.69,.72,3.92,.48,4.21,.72,4.62,.78,5.12,.58,5.4,.77,5.74,.61,6.1,.74,6.43,.35,6.78,.91]
];
function speak(g,page,t,reduced){
 const face=g.face;
 if(face?.morphTargetDictionary?.jaw!==3)return;
 const line=phrases[page];
 let jaw=0,purse=0;
 if(line&&!reduced){
  for(let i=0;i<line.length;i+=2){
   const d=line[i]-t;
   if(d>.24)break;
   if(d<-.21)continue;
   jaw=Math.max(jaw,line[i+1]*ease(1-Math.abs(d)/(d<0?.20:.144)));
   if(line[i+1]<.59)purse=Math.max(purse,ease(1-Math.abs(d-.042)/.17));
  }
 }
 face.morphTargetInfluences[3]=jaw;
 face.morphTargetInfluences[4]=purse;
}
// Only the opening performance has soil on the glove. Keep the clean
// face for other actors, revisits and going back to the first line.
function brow(face){
 const clean=face?.geometry;
 let marked;
 return show=>{
  if(!clean||!face.userData.regions?.endSkin)return;
  if(show===null){
   face.geometry=clean;marked?.dispose();return;
  }
  if(show&&!marked){
   marked=clean.clone();
   const {position:p,color:c}=marked.attributes,{regions,parents,splitStart}=face.userData;
   for(let i=0;i<p.count;i++){
    const k=i<splitStart?i:parents[i-splitStart];
    if(k>=regions.endSkin||p.getZ(i)<.112)continue;
    const x=p.getX(i)*1000,y=p.getY(i)*1000;
    const drag=ease((32-Math.abs(x-23))/14)*ease((28-Math.abs(y-92-.20*x))/30);
    const earth=drag*(.55+.14*Math.sin(.55*x));
    if(earth>0){
     c.setXYZ(i,c.getX(i)*(1-earth),c.getY(i)*(1-.95*earth),c.getZ(i)*(1-.76*earth));
     if(c.itemSize===4)c.setW(i,1-earth);
    }
   }
  }
  face.geometry=show?marked:clean;
 };
}
function stage(root,g){
 const cloth=root.getObjectByName('costume-fernwood'),old=cloth.geometry,cut=tailor(cloth);
 const joints=[g.head,g['arm-R'],g['arm-L']],homes=joints.map(j=>j.position.clone());
 cloth.geometry=cut;
 const hands=['L','R'].map(k=>{
  const o=root.getObjectByName('keeper-elbow-'+k),geo=o.geometry,work=geo.clone(),{color,position}=work.attributes;
  for(let i=0;i<color.count;i++){
   const c=ease((-position.getY(i)-.312+.018*Math.cos(position.getX(i)*155))/.066);
   color.setXYZ(i,color.getX(i)*(1-.83*c),color.getY(i)*(1-.83*c),color.getZ(i)*(1-.72*c));
  }
  o.geometry=work;
  return ()=>{o.geometry=geo;work.dispose()};
 });
 const soil=brow(g.face);
 let lastPage=-1,fromStrap=false;
 return {pose(w,reduced,time){
  const page=w?.page??-1,t=reduced?0:w?.clock||0;
  soil(page>1||page===1&&(reduced||t>=.89));
  const rest=page<1?0:page===1&&!reduced?ease(t/.52):1;
  const wipe=page===1&&!reduced?ease((t-.18)/.65)*(1-ease((t-1.2)/.61)):0;
  const look=page<0?0:page===0&&!reduced?ease((t-.19)/.64):1;
  if(lastPage!==page){
   fromStrap=lastPage===3;
   lastPage=page;
  }
  const pack=page===2?(reduced?1:ease(t/.65)):page===3?1:page===4&&fromStrap&&!reduced?1-ease((t-.44)/.71):0;
  g.wave=0;g.pending=false;g.stepping=-1;g.planted.fill(yaw);g.pivot.rotation.y=yaw;
  g.soles.fill(0);g.soles[0]=rest;
  // A brief delayed kick at the end of the lift. An outward-only arc
  // keeps the tips clear of the gold brooch and does not loop on pause.
  if(!reduced&&page===1){
   const elapsed=Math.max(0,t-.19);
   g.soles[1]=Math.sin(Math.PI*ease(elapsed/.86))**2+.19*Math.sin(Math.PI*ease((elapsed-.85)/.45))**2;
  }
  for(let i=0;i<3;i++){
   const p=joints[i].position,h=homes[i].y-.815;
   p.x=homes[i].x*(i?.908:1);p.y=.405+h*(.66746+.32131*rest);p.z=-.085+h*(.74464-.5952*rest)+(i?.016:0);
  }
  g.head.rotation.set(.72-.65*look+.173*pack+.03*wipe,-.05+.79*pack+.054*wipe,-.055+.052*look);
  // Let her notice the boots before she smiles. Hold the grin through the
  // wipe, then let it fade as she turns to inspect the stitching.
  if(page>=0&&page<4&&g.face?.morphTargetInfluences){
   const face=g.face.morphTargetInfluences;
   const tease=reduced?1:ease((t-.32)/.56);
   const raised=reduced?0:Math.sin(Math.PI*ease((t-.20)/.97));
   face[1]=page===0?.19+.48*raised:page===1?.28-.39*wipe:page===2?.19:.37;
   face[2]=page===0?.07+.74*tease:page===1?.81-.32*wipe:page===2?.63-.29*pack:-.19;
  }
  // She follows the strap with her eyes, then looks back to the
  // visitor as she remembers when Rowan was last here.
  if(page===4||page===5){
   const pause=page===4;
   const glint=reduced||(pause&&!fromStrap)?1:ease((t-.38)/.73);
   const nod=reduced?0:Math.sin(Math.PI*t/.94)*ease(t/.32)*(1-ease((t-.42)/.52));
   // First glance sideways at the empty strap, then meet the traveller's
   // eye. Keep the frame fixed while the head and eyes move separately.
   const remember=pause?glint:1-glint;
   g.head.rotation.x+=.058*nod-.081*remember-.155*(1-remember);
   g.head.rotation.z+=-.075*remember+.189*(1-remember);
   const settle=page===5&&!reduced?ease((t-2.74)/.82):0;
   g.head.rotation.y+=-.114*remember+.352*(1-remember)-.25*settle;
   g.head.rotation.z-=.117*settle;
   g.head.rotation.x+=.07*settle;
   const gaze=g.eyes?.morphTargetInfluences,face=g.face?.morphTargetInfluences;
   if(gaze){
    // Look away from the pack just before lifting the head. A short
    // glance back to the visitor softens the pause before the last line.
    const ahead=reduced?glint:ease((t-.26)/.69);
    gaze[0]=pause?.8-.87*ahead+.45*glint:.38+.51*ahead-.85*ease((t-2.52)/.44);
    if(!reduced){
     const beat=pause?.5:2.65;
     gaze[1]=Math.max(gaze[1],ease(1-Math.abs(t-beat)/.122));
    }
   }
   if(face){
    // The mention of the journal catches in her expression. A softer
    // smile returns late on the next line, after the initial glance.
    const concern=pause?(reduced?1:ease((t-2.66)/.72)):remember;
    const release=pause?0:reduced?1:ease((t-.84)/1.16);
    const joke=!pause&&!reduced?Math.sin(Math.PI*ease((t-4.93)/2.02)):0;
    face[1]=.37+.26*remember+.18*concern-.49*release+.37*joke;
    face[2]=-.19-.38*remember-.39*concern+.65*release+.32*joke;
   }
  }
  if(w?.lifting){
   // Follow the bails, then meet his gaze as the weight settles.
   const follow=page>6||reduced?1:ease(t/.52);
   const bend=page>6||reduced?0:Math.sin(Math.PI*ease(t/1.92));
   const lift=page>6||reduced?1:ease((t-.84)/1.15);
   g.head.rotation.y=-.05+.84*follow+.38*lift;
   g.head.rotation.x=.07+.36*follow+.23*bend-.56*lift;
   g.head.rotation.z=-.05-.065*lift;
   if(g.eyes?.morphTargetInfluences)g.eyes.morphTargetInfluences[0]=.62-.26*lift;
  }
  const knead=reduced?0:time;
  armPose(g,-1,knead,rest,0);
  // Her gardening rhythm runs on world time. Once her hand is free,
  // phase-lock the finger curl to the line, independent of arrival.
  const lock=wipe?ease((wipe-.25)/.56):0;
  armPose(g,1,knead,rest,wipe,lock,t);
  speak(g,page,t,reduced||w?.lifting);
  if(!reduced&&page===0&&g.eyes?.morphTargetInfluences){
   const lids=g.eyes.morphTargetInfluences;
   lids[1]=Math.max(lids[1],.39*Math.sin(Math.PI*ease((t-.23)/.97)));
  }
  return pack;
 },restore(){
  soil(null);
  speak(g,-1,0,true);
  hands.forEach(fn=>fn());cloth.geometry=old;cut.dispose();g.soles.fill(0);
  joints.forEach((j,i)=>j.position.copy(homes[i]));
  for(const k of ['L','R'])g['elbow-'+k].rotation.y=0;
 }};
}
export function opening(root,actors,loader,glow,kit,coat=trailCoat(actors)){
 let lift,rig,dead=false,active=false,material,portrait=0,insert=0,lastTime=0,session;
 const field=new Group(),shelf=coat.shelf;
 // The performance profile omits solar shadows. Anchor the knees and the pack.
 const occlusion=glow&&new MeshBasicMaterial({map:glow,color:0x301929,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 if(glow)for(const [x,z,w,d] of [[.128,.106,.55,.63],[-.31,.32,.54,.49],[0,-.056,1.12,1.34],[.865,-.18,1.23,1.24]]){
  const shade=new Mesh(new PlaneGeometry(w,d),occlusion);
  shade.rotation.x=-Math.PI/2;shade.position.set(x,.009,z);field.add(shade);
 }
 field.rotation.y=yaw;field.name='Nursery';shelf.position.set(.865,-.012,.023);field.add(shelf);
 function clear(){
  lift?.reset();
  rig?.restore();rig=null;
  coat.clear();
  field.removeFromParent();active=false;portrait=insert=lastTime=0;session=null;
 }
 const detail=kit?unfold(kit,field,shelf,loader).then(value=>{
  if(dead)value.dispose();else lift=value;
 }).catch(()=>{}):null;
 const ready=loadSculpture(loader,LOAM,'loam.task').then(model=>{
  material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.91});
  for(const o of [...model.children]){
   o.material.dispose();o.castShadow=o.receiveShadow=true;
   if(dead){o.geometry.dispose();continue}
   o.material=material;(o.name==='splinter'?shelf:field).add(o);
  }
  if(dead)material.dispose();
 // If scenery cannot stream, still keep every explorer in the right coat.
 }).catch(()=>{});
 return {ready,detail,set(q,w){
  if(dead)return;
  if(q&&!(w?.intro&&w.mode==='talk')){if(active)clear();else coat.clear();return}
  active=true;
  coat.unpack();
  // The coat, pack and kneeling rig already exist. Stream the bed and
  // stump directly into this group without switching Mira's stance.
  if(!field.parent)root.add(field);
 },draw(w,camera,reduced,time=w?.clock||0){
  if(!active||!field.parent)return;
  const g=root.userData.guideRig;
  if(!g?.pivot||!g.pivot.visible||!root.visible)return;
  if(!rig)rig=stage(root,g);
  const focus=rig.pose(w?.intro?w:null,reduced,time);
  if(!w?.intro)return;
  field.updateWorldMatrix(true,false);
  const pack=coat.pack;
  // Keep the same focus across page turns. A fast tap or a step back
  // reverses the dolly from its current position instead of restarting.
  const close=w.page===4||w.page===5;
  if(session!==w){portrait=insert=lastTime=0;session=w}
  const dt=Math.max(0,Math.min(.1,(w.time||0)-lastTime));
  lastTime=w.time||0;
  portrait=reduced||w.lifting?0:Math.max(0,Math.min(1,portrait+dt*(close?1.04:-1.75)));
  // Follow her glance to the split cane only once both the coat and the
  // folded wing have arrived. Back and rapid advances reverse the same move.
  const showSpar=w.page===3&&material&&pack;
  insert=reduced||w.lifting?0:Math.max(0,Math.min(1,insert+dt*(showSpar?1.12:-1.16)));
  const dolly=ease(portrait);
  if(lift&&pack&&lift.draw(w,camera,pack,reduced))return true;
  const matrix=field.matrixWorld,tan=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const short=!w.side&&aspect>.86;
  // At 320 × 568 the bun must stay below the name when she turns
  // towards the pack. Leave room for the outer toe at the same time.
  const compact=!w.side&&w.shift>.22;
  const wide=Math.max(short?1.42:1.12,(compact?1.029:.96)/(aspect*(w.side?.51:1)))*(1-(short?.03:compact?.035:.08)*focus);
  const span=wide+(Math.max(.64,.356/(aspect*(w.side?.51:1)))-wide)*dolly;
  const x=(.34+.135*focus)*(1-dolly)+(w.side?span*aspect*.45:0);
  const y=short?.55:.718-(w.side?0:wide*(w.shift-(compact?.069:.021)));
  const target=w.side?1.069:1.105-span*(compact?.134:.112);
  camera.up.copy(up).transformDirection(matrix);
  const eye=camera.position.set(x+.27-.206*dolly,1.15+.036*dolly,span/tan+.23+.096*dolly);
  aim.set(x,y+(target-y)*dolly,.21+.088*dolly);
  if(insert>0){
   const u=ease(insert),height=Math.max(.265,.204/(aspect*(w.side?.51:1)));
   const cx=.627+(w.side?height*aspect*.46:0);
   const cy=.505-height*(w.side?0:compact?.21:.13);
   // Keep the top of the roll alongside the binding for scale.
   eye.lerp(point.set(cx+.132,cy+.118,.19+height/tan),u);
   aim.lerp(point.set(cx,cy,.19),u);
  }
  eye.applyMatrix4(matrix);
  camera.lookAt(aim.applyMatrix4(matrix));
  camera.updateMatrixWorld(true);
  return true;
 },dispose(){
  dead=true;clear();lift?.dispose();coat.dispose();field.traverse(o=>o.geometry?.dispose());material?.dispose();occlusion?.dispose();
 }};
}
