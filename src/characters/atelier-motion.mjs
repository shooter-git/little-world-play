import {Float32BufferAttribute} from '../../vendor/three.module.min.js';

// Generate relative morphs once from the annotated Blender loops. UV seam
// duplicates inherit the same motion. Geometry is shared, weights are local.
function targets(mesh,channels,fill){
 const {regions:r,splitStart,parents}=mesh.userData;
 const geo=mesh.geometry,p=geo.attributes.position;
 if(!geo.morphAttributes.position){
  const deltas=channels.map(name=>{
   const a=new Float32BufferAttribute(new Float32Array(p.count*3),3);
   a.name=name;return a;
  });
  for(let i=0;i<p.count;i++){
   const k=i<splitStart?i:parents[i-splitStart];
   fill(deltas,i,k,r,p.getX(i),p.getY(i),p.getZ(i));
  }
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=deltas;
 }
 mesh.updateMorphTargets();
}
// One relative pose. Bias the travel to the forward folds and leave
// the neck, brooch, bag, lower hem and all their UV copies fixed.
export function tailorKerchief(mesh){
 if(mesh.userData.regions?.kerchief===undefined)return;
 targets(mesh,['chin clearance','lift hem'],([cloth,hem],i,k,r,x,y,z)=>{
  if(k<r.kerchief||k>=r.endKerchief)return;
  const row=Math.floor((k-r.kerchief)/34);
  const f=Math.min(1,Math.max(0,(z+.015)/.163));
  const gather=f*f*(3-2*f)*Math.max(0,Math.min(1,(y-1.264)/.215));
  const fold=Math.min(1,row/11);
  const loose=(1-fold)**2;hem.setXYZ(i,x*.047*loose,loose*.015,z*.04*loose);
  cloth.setXYZ(i,x*.064*gather,-(.033+.015*fold)*gather,.008*gather*(1-fold));
 });
}
export function expressions(face,eyes){
 if(!face.userData.regions||!eyes.userData.regions)return;
 targets(face,['breeze','curiosity','smile','crosswind','lift'],([wind,brow,smile,side,lift],i,k,r,x,y,z)=>{
  if((k>=r['tendril-1']&&k<r['tip-1'])||(k>=r.tendril1&&k<r.tip1)){
   const tip=Math.min(1,Math.max(0,(.11-y)/.23))**2;
   wind.setXYZ(i,.027*tip,.007*tip,.021*tip);
  }else if(k>=r.plume){
   const flex=Math.max(0,y-.163)**2;
   side.setXYZ(i,1.25*flex,.58*flex,0);lift.setXYZ(i,0,.73*flex,-.48*flex);
   wind.setXYZ(i,-.36*flex,.12*flex,-1.6*flex);
  }else if(k>=r.locks&&k<r.felt&&z<.026){
   const tip=Math.min(1,Math.max(0,(.043-y)*9))**2;
   side.setXYZ(i,.021*tip,-.038*x*tip,.03*x*tip);lift.setXYZ(i,0,.016*tip,-.012*tip);
   wind.setXYZ(i,.006*tip,.011*tip,-.014*tip);
  }else if(k>=r.smile&&k<r.locks){
   const dy=.007*(Math.abs(x)/.052)**2-.001;
   smile.setXYZ(i,0,dy,.3*dy);
  }else if((k>=r['brow-1']&&k<r['endBrow-1'])||(k>=r.brow1&&k<r.endBrow1)){
   const dy=(.017-.098*Math.abs(x))*(x<0?1:.54);
   brow.setXYZ(i,0,dy,.09*dy);
  }
 });
 targets(eyes,['glance','close'],([look,shut],i,k,r,x,y,z)=>{
  const side=x<0?'-1':'1';
  const u=(Math.abs(x)-.055)/.034;
  if(k>=r['iris'+side]&&k<r['lash'+side])look.setXYZ(i,.006,0,-.006*x/.131);
  // The upper lash stays visible over the lid while the iris recedes.
  const lash=k>=r['lash'+side]&&k<r['endLash'+side];
  const arch=Math.max(0,1-u*u);
  // Keep the thickness and the tapered corners of the lash.
  const lidY=-.003-.0035*arch+.001*u;
  const origin=.027*arch**.68-.002+.001*u;
  shut.setXYZ(i,0,lash?lidY-origin:lidY-y,lash?.004:-.0075);
 });
}
export function express(rig,t,scan,turn,travel,flight,landing,reduced){
 const face=rig.face?.morphTargetInfluences,eyes=rig.eyes?.morphTargetInfluences;
 if(!face||!eyes)return;
 const flick=Math.sin(t*3.7+.6*Math.sin(t*2.3));
 face[0]=reduced?0:(.14+.12*flick+.17*Math.sin(7.6*t)+travel*.42+flight*.42);
 face[1]=reduced?0:Math.abs(scan)*.96+flight*.54-landing*.33;
 face[2]=reduced?0:.48*Math.sin(t*1.44)+travel*.26-landing;
 const ahead=rig.eyes.position.x/.0027;
 rig.eyes.position.x=0;
 eyes[0]=reduced?0:Math.tanh(1.24*ahead+1.48*turn);
 eyes[1]=Math.min(1,(1-rig.eyes.scale.y)/.96);
 rig.eyes.scale.y=1;
}

// Two relative poses keep the forearm and fingers in a single draw.
// Interpolate a small wrist arc around the original hand pivot, leaving
// the proximal arm still. UV seam copies use the same local offsets.
export function keeperWrist(mesh,side){
 targets(mesh,['relax','wave','radius'],([relax,wave,radius],i,k,r,x,y,z)=>{
  if(k<r.wrist)return;
  const h=y+.32;
  // A resting hand curls from the first knuckle, most at the little
  // finger. Keep the thumb clear and leave the raised palm open.
  // The screen-right hand belongs to Mira’s left arm. Rotate each
  // resting palm toward its own thigh and carry the thumb forward.
  const a=side*1.24;
  const finger=k>=r.finger0&&k<r.thumb;
  // Bend the centreline along a circular arc. Rotate each cross
  // section as a unit so the tips keep their thickness in profile.
  let u=x,v=z,dy=0;
  if(finger){
   const digit=Math.floor((k-r.finger0)/24);
   const ring=Math.floor((k-r.finger0)/6)%4;
   const end=[.169,.182,.172,.153][digit];
   const reach=[.078,.117,end-.009,end][ring];
   const length=Math.max(0,reach-.086),curve=11.5+digit*1.65;
   const theta=length*curve,c=Math.cos(theta),s=Math.sin(theta);
   const depth=z-[.006,.008,.016,.020][ring],rise=h+reach;
   u*=1-.82*length;
   v+=(1-c)/curve+depth*(c-1)-rise*s;
   dy=length-s/curve+rise*(c-1)+depth*s;
  }
  relax.setXYZ(i,u*Math.cos(a)-v*Math.sin(a)-x,dy,u*Math.sin(a)+v*Math.cos(a)-z);
  // Sine and cosine terms for rigid motion in both directions.
  wave.setXYZ(i,-h,x,0);
  radius.setXYZ(i,-x,-h,0);
 });
}

// Rotate each planted sole by the inverse of the torso turn. The sine and
// cosine offsets reconstruct a rigid Y rotation, including the boot laces.
// Blend through the knees and let the upper legs move with the apron.
export function keeperBoots(costume){
 targets(costume,['leftArc','leftRadius','leftLift','rightArc','rightRadius','rightLift'],(a,i,k,r,x,y,z)=>{
  const boot=k>=r['leg-1']&&k<r.belt;
  if(k===undefined||(!boot&&k<r['lace-1']))return;
  const start=(boot?k<r.leg1:k<r.lace1)?0:3;
  const s=Math.min(1,Math.max(0,(.74-y)/.4)),weight=s*s*(3-2*s);
  a[start].setXYZ(i,z*weight,0,-x*weight);
  a[start+1].setXYZ(i,x*weight,0,z*weight);
  a[start+2].setXYZ(i,0,.068*weight,0);
 });
}

// The bias-cut bottom flares around both thighs, below the belt only.
export function freeHem(g){
 const p=g.attributes.position,hem=new Float32BufferAttribute(new Float32Array(3*p.count),3);
 for(let i=0;i<p.count;i++){
  const w=Math.max(0,Math.min(1,(.95-p.getY(i))/.2))**2;
  const z=p.getZ(i);
  hem.setXYZ(i,p.getX(i)*.123*w,(.02-.066*z)*w,z*w*(z<0?.32:.12));
 }
 hem.name='coat hem';g.morphTargetsRelative=true;g.morphAttributes.position=[hem];
}
