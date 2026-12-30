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
  // Draw the inner return folds into the collar under the lowered breathing mask.
  const tuck=Math.min(1,Math.max(0,(row-10)/4));
  cloth.setXYZ(i,x*.064*gather,-(.033+.015*fold+.006*tuck)*gather,(.008*(1-fold)-.033*tuck)*gather);
 });
}
// Match the five rows of 17 lip vertices and five-sided seam in portrait.py.
const lipDrop=[-.011,-.011,-.010,.002,.001],lipWidth=17,seamSides=5;
export function expressions(face,eyes){
 if(!face.userData.regions||!eyes.userData.regions)return;
 // Dialogue rigs share jaw and lip channels. Only the explorer flies.
 // A separate breath shape keeps the explorer’s mouth independent of his hair.
 const keeper=eyes.userData.regions.hazel===0;
 const guild=face.userData.regions.speaking!==undefined;
 // Jun and Rook have a shorter lid. Derive its half-width once from
 // the exported rim so both the lash fan and the blinking lid use it.
 const socket=eyes.userData.regions.sill1,eyeX=eyes.geometry.attributes.position;
 const bearded=guild&&face.userData.regions.brush1!==undefined;
 const halfWidth=bearded?(eyeX.getX(socket+16)-eyeX.getX(socket))*.5:keeper?.035:.034;
 const orchard=bearded&&halfWidth>.028;
 const channels=keeper||guild?['breeze','curiosity','smile','jaw','purse']:['breeze','curiosity','smile','crosswind','lift','breath'];
 targets(face,channels,([wind,brow,smile,side,lift,breath],i,k,r,x,y,z)=>{
  if(keeper){
   const jaw=side,purse=lift;
   if(k>=r.smile&&k<r.locks){
    // Five courses of lip and a rolled, dark inner seam. Let the bottom
    // edge drop with the jaw. The corners are fixed to the dimples.
    const j=k-r.smile,band=Math.floor(j/lipWidth);
    const centre=Math.max(0,1-(x/.048)**2);
    let opening=lipDrop[band];
    if(band>=lipDrop.length){
     const column=Math.floor((j-lipWidth*lipDrop.length)/seamSides);
     const restY=face.geometry.attributes.position.getY(r.smile+2*lipWidth+column);
     opening=-.004+Math.max(-.006,Math.min(.006,5*(y-restY)));
    }
    jaw.setXYZ(i,-.022*x,opening*centre,.0009*centre);
    purse.setXYZ(i,-x*.126,-.003*(1-centre),.005*centre);
   }else if(k<r.endSkin&&y<-.038&&z>0){
    const weight=Math.min(1,(-.038-y)/.06)*Math.min(1,z/.09);
    jaw.setXYZ(i,0,-.008*weight,-.002*weight);
    const dimple=Math.exp(-(((Math.abs(x)-.052)/.026)**2+((y+.061)/.032)**2));
    // Gather the cheek towards the raised corner without dragging the lower lid.
    smile.setXYZ(i,.025*x*dimple,.0058*dimple,.0026*dimple);
   }
  }else if(guild){
   const jaw=side,purse=lift;
   if(k>=r.speaking&&k<r.locks){
    const j=k-r.speaking,row=Math.floor(j/17),u=(j%17)/8-1;
    const weight=1-u*u;
    const drop=row<4?-.011:row<6?-.0027:.0016;
    jaw.setXYZ(i,-.019*x,drop*weight,.002*weight);
    purse.setXYZ(i,-.16*x,-.002*u*u,.005*weight);
   }else if(k>=r.whisker&&k<r.smile){
    // The cheeks lift the outer sweep. The centre follows the upper lip
    // forward on rounded sounds, without opening with the lower jaw.
    const lift=Math.min(1,Math.abs(x)/.062)**1.6;
    // One corner curls first on Jun. Rook lifts the cheeks into the
    // clipped outer edge, leaving the centre buried under the nose.
    const curl=orchard?(x<0?.009:.006):(x>0?.0069:.0062);
    smile.setXYZ(i,.033*x,curl*lift,.0013*lift);
    purse.setXYZ(i,-.054*x,.001*lift,.004*(1-lift));
   }else if((k<r.endSkin||k>=r.jawBeard&&k<r.endJawBeard)&&y<-.04&&z>0){
    const weight=Math.min(1,(-.04-y)/.045)*Math.min(1,z/.09);
    jaw.setXYZ(i,0,-.008*weight,-.0013*weight);
    const dimple=Math.exp(-(((Math.abs(x)-.05)/.023)**2+((y+.059)/.027)**2));
    if(bearded){
     const gather=Math.exp(-(((Math.abs(x)-.072)/.041)**2+((y+.041)/.038)**2));
     smile.setXYZ(i,.025*x*gather,(orchard&&x<0?.006:.004)*gather+.002*dimple,.0025*gather);
    }else smile.setXYZ(i,0,.0038*dimple,.0012*dimple);
   }
  }
  // The lower lip and jaw ease away from the same dark seam. The mouth
  // corners stay planted when he inhales, even at the peak of a grin.
  if(breath){
   if(k>=r.smile&&k<r.locks){
    const arc=Math.max(0,1-(x/.042)**2),row=Math.floor((k-r.smile)/15);
    const drop=row<4?-.012:.001;
    breath.setXYZ(i,-.055*x*arc,drop*arc,.0009*arc);
   }else if(k<r.endSkin&&z>0&&y<-.044){
    const jaw=Math.min(1,(-y-.044)/.057)*Math.min(1,z/.1);
    breath.setXYZ(i,0,-.008*jaw,-.002*jaw);
   }
  }
  // Skin and lip share a dimple, tapering to zero before the lower lid.
  if(!keeper&&!guild&&k<r.endSkin&&z>.045&&y<0){
   const apple=Math.exp(-(((Math.abs(x)-.052)/.03)**2+((y+.047)/.021)**2));
   smile.setXYZ(i,.034*x*apple,.005*apple,.001*apple);
   return;
  }
  if(keeper&&((k>=r['tendril-1']&&k<r['endLoop-1'])||(k>=r.tendril1&&k<r.endLoop1))){
   // The free tip turns back upward. Bend each whole ring along the
   // authored curve so its final turn follows through with the rest.
   const s=k>=r.tendril1?1:-1,root=r['tendril'+s],loop=r['tip'+s];
   const fall=(loop-root)/6-1;
   let course=Math.floor((k-root)/6);
   if(k>=loop){
    // Both ends of the wisp are tied to rings in the thicker lock.
    const t=Math.floor((k-loop)/4)/((r['endLoop'+s]-loop)/4-1);
    const a=r['loopRoot'+s],b=r['loopSeat'+s];
    course=(a-root+(b-a)*t)/6;
   }
   const u=course/fall,tip=u*u*(2-u);
   wind.setXYZ(i,.026*tip,(.008+s*.002)*tip,.018*tip);
  }else if((k>=r['tendril-1']&&k<r['tip-1'])||(k>=r.tendril1&&k<r.tip1)){
   const tip=Math.min(1,Math.max(0,(.11-y)/.23))**2;
   if(bearded){
    // This lock grows back into the sideburn. Pin both ends and
    // let just the high arc stir, even on a strong crosswind.
    const flex=Math.max(0,1-((y-.023)/.063)**2);
    wind.setXYZ(i,.003*flex,.001*flex,.003*flex);
   }else wind.setXYZ(i,.027*tip,.007*tip,.021*tip);
  }else if(keeper&&k>=r.ribbons&&k<r.blossoms){
   // Both ribbon hems yield to a passing breeze. Leave the knot fixed.
   const free=Math.min(1,Math.max(0,(.109-y)/.21))**2;
   wind.setXYZ(i,-.018*free,.007*free,-.043*free);
  }else if(k>=r.plume){
   // The orange feather lies lower and farther out along the brim.
   // Weight its bend by distance from the pin as well as height.
   const short=k<r.tallVane;
   const span=short?Math.max(0,-x-.145):0;
   const flex=Math.max(0,y-.17)**2+.32*span**2;
   if(!guild){side.setXYZ(i,(short?.53:1.25)*flex,(short?1.1:.58)*flex,0);lift.setXYZ(i,0,.73*flex,-.48*flex);}
   wind.setXYZ(i,-.36*flex,.12*flex,-1.6*flex);
  }else if(!keeper&&!guild&&k>=r.fringe&&k<r.felt&&z>.065){
   // Short locks lift away from the forehead on the same impulses as
   // the long nape. Keep the part still and let the loose ends lag.
   const loose=k>=r.cowlick&&k<r.endTresses||Math.abs(x)<.034;
   const fall=Math.max(0,Math.min(1,(.095-y)/(loose?.043:.085)));
   const free=fall*fall*(3-2*fall);
   const gain=free*(loose?1:.66);
   side.setXYZ(i,.008*gain,-.015*x*gain,.0015*gain);
   lift.setXYZ(i,.0015*gain,.006*gain,.003*gain);
   wind.setXYZ(i,-.0035*gain,.0045*gain,.003*gain);
  }else if(k>=r.locks&&k<r.felt&&z<.026){
   const tip=Math.min(1,Math.max(0,(.043-y)*9))**2;
   if(!keeper&&!guild){
    side.setXYZ(i,.021*tip,-.038*x*tip,.03*x*tip);
    lift.setXYZ(i,0,.016*tip,-.012*tip);
   }
   wind.setXYZ(i,.006*tip,.011*tip,-.014*tip);
  }else if(k>=r.smile&&k<r.locks){
   if(keeper){
    // The inner seam and the two vermilion surfaces must travel together.
    // Her right dimple catches the smile first. Worry releases both corners.
    const reach=Math.min(1,Math.abs(x)/.048);
    const curl=(x<0?.010:.008)*reach**2;
    smile.setXYZ(i,.056*x,curl-.0011,.001*reach-.0012*reach*reach);
    return;
   }
   if(guild){
    const dy=bearded?(orchard&&x<0?.0068:.0049)*(x/.038)**2-.0007:.007*(Math.abs(x)/.052)**2-.001;
    smile.setXYZ(i,0,dy,.3*dy);
    return;
   }
   const u=x/.042;
   const dy=(.0068+.001*u)*u*u-.00065;
   smile.setXYZ(i,.035*x,dy,.00053*u*u);
  }else if((k>=r['brow-1']&&k<r['endBrow-1'])||(k>=r.brow1&&k<r.endBrow1)){
   // Lift the inner brow, leaving the far end anchored at the temple.
   const dy=keeper?.0145*Math.max(0,1-((Math.abs(x)-.019)/.081)**2)*(x<0?1:.72)
    :(.017-.098*Math.abs(x))*(x<0?1:.54);
   brow.setXYZ(i,0,dy,.09*dy);
  }
 });
 targets(eyes,['glance','close'],([look,shut],i,k,r,x,y,z)=>{
  const side=x<0?'-1':'1';
  const u=(Math.abs(x)-.055)/halfWidth;
  const guide=keeper||guild;
  const iris=k>=r['iris'+side]&&k<r['lash'+side];
  if(iris)look.setXYZ(i,.006,0,-.006*x/.131);
  const hood=r['hood'+side],sill=r['sill'+side],rim=r['endLash'+side];
  const arch=Math.max(0,1-u*u);
  const lidY=-.003-.0035*arch+.001*u;
  const pos=eyes.geometry.attributes.position;
  if(hood!==undefined){
   const span=guide?17:15;
   const lash=r['lash'+side];
   if(k<lash){
    // The globe recesses as a unit. Never squash the pupil or the glints.
    // The reflection disappears first as the lid rolls forward.
    const highlight=iris && k>=r['glint'+side];
    shut.setXYZ(i,0,0,highlight?(guide?-.016:-.009):-.0075);
    return;
   }
   if(k>=hood){
    const top=k<sill;
    const j=k-(top?hood:sill);
    if(j<span){
     const depth=pos.getZ(sill+j)+(top?.0035:.002)*arch;
     shut.setXYZ(i,0,lidY+(top?-.0009:.0009)*arch-y,depth-z);
    }else if(top&&!guide&&sill-hood===4*span&&j<3*span){
     // Round the closing lid between the lash and the stationary brow.
     // Use the sculpted column at each end so both corners stay embedded.
     const col=j%span,t=Math.floor(j/span)/3;
     const upper=hood+3*span+col;
     const y0=lidY-.0009*arch,z0=pos.getZ(sill+col)+.0035*arch;
     const bow=.0045*arch*4*t*(1-t);
     shut.setXYZ(i,0,y0+(pos.getY(upper)-y0)*t-y,z0+(pos.getZ(upper)-z0)*t+bow-z);
    }
    return;
   }
   if(k>=rim){
    const j=guide?(k-rim)%span:Math.floor((k-rim)/5);
    const base=pos.getY(sill+j);
    shut.setXYZ(i,0,lidY-base-.002*arch,.004*arch);
    return;
   }
  }
  // The upper lash stays visible over the lid while the iris recedes.
  const lash=k>=r['lash'+side]&&k<r['endLash'+side];
  // Keep each fan tip with its root when the outer corner turns down.
  // The keeper has three triangular rings per lash. Use the centre of
  // the root ring so offsets remain identical at the UV split.
  const fan=r['fan'+side];
  if(lash&&k>=fan){
   const root=fan+9*Math.floor((k-fan)/9);
   const base=(pos.getY(root)+pos.getY(root+1)+pos.getY(root+2))/3;
   const h=y-base;
   const axis=(Math.abs(pos.getX(root)+pos.getX(root+1)+pos.getX(root+2))/3-.055)/halfWidth;
   const closed=-.003-.0035*(1-axis*axis)+.001*axis;
   shut.setXYZ(i,0,closed-base-.92*h,.002+.56*h+.008*(1-axis*axis));
   return;
  }

  // Use the sculpted middle course as the reference for each guide's
  // eye angle. Preserve the thickness of all three eyelid courses.
  if((keeper||guild)&&lash){
   const j=(k-r['lash'+side])%17;
   const origin=eyes.geometry.attributes.position.getY(r['lash'+side]+17+j);
   shut.setXYZ(i,0,lidY-origin,.002+.008*arch);
   return;
  }
  if(lash&&hood!==undefined){
   // Fifteen five-sided rings, then nine lashes with two triangular rings.
   // Move the rim with its matching lid column, folding the tips forward.
   const offset=k-r['lash'+side];
   const tip=offset>=75;
   const j=tip?6+Math.floor((offset-75)/6):Math.floor(offset/5);
   const axis=j/7-1,w=1-axis*axis;
   const y0=pos.getY(hood+j),dy=y-y0;
   const closed=-.003-.0035*w+.001*axis;
   const depth=pos.getZ(sill+j)+.004*w;
   shut.setXYZ(i,0,closed-y+(tip?-.52:.62)*dy,depth+.67*(z-pos.getZ(hood+j))+(tip?dy*.72:0)-z);
   return;
  }
  const origin=.027*arch**.68-.002+.001*u;
  shut.setXYZ(i,0,lash?lidY-origin:lidY-y,lash?.0015+.013*arch:-.0075);
 });
}
export function express(rig,t,scan,turn,travel,flight,landing,reduced){
 const face=rig.face?.morphTargetInfluences,eyes=rig.eyes?.morphTargetInfluences;
 if(!face||!eyes)return;
 if(rig.face.userData.regions?.speaking!==undefined)face[3]=face[4]=0;
 const flick=Math.sin(t*3.7+.6*Math.sin(t*2.3));
 face[0]=reduced?0:(.14+.12*flick+.17*Math.sin(7.6*t)+travel*.42+flight*.42);
 face[1]=reduced?0:Math.abs(scan)*.96+flight*.54-landing*.33;
 if(rig.face.morphTargetDictionary?.breath===5)face[5]=0;
 // The explorer reacts to a sighting, a bank or a landing. Relax between glances.
 if(rig.face.morphTargetDictionary?.crosswind===3)
  face[2]=reduced?0:Math.min(.9,.53*Math.abs(scan)+.44*flight+.19*travel+.17*Math.abs(turn))-.88*landing;
 else face[2]=reduced?0:.48*Math.sin(t*1.44)+travel*.26-landing;
 if(reduced)eyes[0]=eyes[1]=0;
 else if(turn){
  // Combine the head lead with the current glance without a second
  // compression of the pupil's travel (tanh addition identity).
  const lead=Math.tanh(1.48*turn);
  eyes[0]=(eyes[0]+lead)/(1+lead*eyes[0]);
 }
}

// palm.py authors four rings per finger and six on the opposed thumb.
// Keep the web stationary and rotate the pads along each finger’s bend.
// Allocate once per sleeve. Prop poses append after the common channels.
const wristKeys=['relax','wave','radius','index','middle','ring','little','thumb'];
export const wristCount=wristKeys.length;
function flexPad(a,i,k,r,side,x,y,z,point){
 if(k<r.finger0)return;
 if(k>=r.thumb){
  const row=Math.floor((k-r.thumb)/7);
  if(row<2)return;
  // Oppose across the palm about the root, then fold the distal pad.
  const arc=[0,0,.16,.41,.65,.74][row],s=Math.sin(arc),c=Math.cos(arc);
  const dx=side*x-.036,dz=z-.016;
  a[7].setXYZ(i,side*(dx*(c-1)-dz*s),-.009*arc,dx*s+dz*(c-1));
  return;
 }
 const digit=Math.floor((k-r.finger0)/24),row=Math.floor((k-r.finger0)%24/6);
 if(!row)return;
 // Follow an arc from the knuckle to the last pad. Each cross section
 // turns about its own centre so a curled tip retains its thickness.
 const end=[.169,.182,.172,.153][digit];
 const reach=row===1?.117:row===2?end-.009:end;
 // Eira tucks her three shorter fingers right back to the palm.
 const length=reach-(point&&digit?.080:.101),curve=point&&digit?30:21,theta=length*curve;
 const c=Math.cos(theta),s=Math.sin(theta);
 const depth=z-(row===1?.008:row===2?.016:.020),rise=y+.32+reach;
 a[digit+3].setXYZ(i,0,length-s/curve+rise*(c-1)+depth*s,
  (1-c)/curve+depth*(c-1)-rise*s);
}

// Interpolate a small wrist arc around the original hand pivot, leaving
// the proximal arm still. UV seam copies use the same local offsets.
export function keeperWrist(mesh,side){
 const point=mesh.name==='trade-northlight-elbow-L';
 targets(mesh,wristKeys,(keys,i,k,r,x,y,z)=>{
  if(k<r.wrist)return;
  const [relax,wave,radius]=keys;
  flexPad(keys,i,k,r,side,x,y,z,point);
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

// Twist, shoulder rise and forward pitch at full reach. The two dock
// poses hinge around the occupied shoulder. Keep the upper spine centred
// laterally so the head can counterbalance without drifting off the neck.
const bearing={
 'costume-clover':[.184,.117,.19],
 'costume-sunstone':[-.132,.138,.075],
 'costume-shell':[-.102,.083,-.062],
 'costume-tideglass':[-.072,-.069,.164],
 'costume-ember':[-.19,-.122,.139],
 'costume-northlight':[.181,-.144,-.085]
};
function carriage(name,x,y,z,out,i,weight=1){
 const [turn,rise,pitch]=bearing[name];
 const pinned=name==='costume-tideglass'||name==='costume-shell';
 const span=pinned?x+.273:x;
 const dx=turn*z;
 const dy=rise*span-pitch*z;
 const dz=pitch*(y-1.36)-turn*span;
 out.setXYZ(i,dx*weight,dy*weight,dz*weight);
}

export function carriageSockets(name,g){
 const offsets=new Float32BufferAttribute(new Float32Array(9),3);
 return [g.head,g['arm-L'],g['arm-R']].map(({position},i)=>{
  const {x,y,z}=position;
  if(i!==1||g.canLean)carriage(name,x,y,z,offsets,i);
  return {position,y,z,dy:offsets.getY(i),dz:offsets.getZ(i)};
 });
}

// Rotate each planted sole by the inverse of the torso turn. The sine and
// cosine offsets reconstruct a rigid Y rotation, including the boot laces.
// Blend through the knees and let the upper legs move with the apron.
export function keeperBoots(costume){
 const channels=['leftArc','leftRadius','leftLift','rightArc','rightRadius','rightLift'];
 // The rail and the ledger lock those shoulders in world space.
 if(/^costume-(clover|sunstone|ember|northlight)$/.test(costume.name))channels.push('balance');
 const balance=channels.length===7;
 // Brocade's two closed strips share the knot. Bend about the sewn row,
 // preserving the return faces and the gold edge through UV splits.
 const tie=costume.userData.regions.returnFold===undefined?-1:channels.push('streamer')-1;
 const chest=tie<0||!bearing[costume.name]?-1:channels.push('carriage')-1;
 targets(costume,channels,(a,i,k,r,x,y,z)=>{
  if(chest>=0&&k!==undefined&&k<r['lace-1']&&(k<r['leg-1']||k>=r.belt)){
   // Pin the pockets. Carry both tails with the knot before adding wind.
   const u=k>=r.scarf?1:Math.max(0,Math.min(1,(y-1.094)/.241));
   carriage(costume.name,x,y,z,a[chest],i,u*u*(3-2*u));
  }
  if(tie>=0&&k>=r.clutch+67&&k<r['lace-1']){
   const j=k-r.clutch-67,u=Math.floor(j%25/5)*.25,v=u*u,long=j>=50;
   const twist=(j%5-2)*.0028;
   a[tie].setXYZ(i,v*(long?.069:-.035),v*u*((long?.047:.025)+twist),-v*((long?.081:.054)-twist));
  }
  if(balance){
   // Above the belt, move all embroidery and pocket contents rigidly.
   // Below the knees, leave the planted soles to the turning channels.
   const u=Math.max(0,Math.min(1,(y-.39)/.48));
   // Let the unweighted knee bend towards the toe. Do not deform
   // leather, the attached pocket tools or the fixed rail poses.
   const leg=k>=r['leg-1']&&k<r.belt;
   const knee=leg?Math.max(0,1-((y-.526)/.133)**2)**2:0;
   a[6].setXYZ(i,.075*u*u*(3-2*u)+.009*knee,0,-Math.sign(x)*.026*knee);
  }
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

// A silent performance score built from the displayed words at page changes.
// Vowel groups carry a beat. Punctuation and closed consonants leave space.
// Reading time stays under player control and long holds settle into silence.
export function speechBeats(line,region){
 const step=({clover:.175,sunstone:.202,shell:.157,tideglass:.189,ember:.213,northlight:.226})[region]||.183;
 let t=.085;
 const beats=[];
 for(const [word] of line.toLowerCase().matchAll(/[a-z’']+|[,.!?…—]/g)){
  if(!/[a-z]/.test(word)){t+=word===','?.14:.265;continue;}
  if(/^[bmp]/.test(word))t+=.052;
  let first=true;
  for(const [vowel] of word.replace(/([aeiou].*[^aeiou])e$/,'$1').matchAll(/[aeiouy]+/g)){
   const round=/[ou]/.test(vowel),duration=step*(first?1.2:.92);
   beats.push({t,duration,jaw:(first?.94:.71)*(round?.74:/a/.test(vowel)?1:.78),purse:round?.86:.09});
   t+=duration*.89;first=false;
  }
  t+=.047;
 }
 return beats;
}
export function speakLine(face,beats,time,reduced){
 const weights=face?.morphTargetInfluences;
 if(!weights||face.morphTargetDictionary?.jaw!==3)return;
 weights[3]=weights[4]=0;
 if(reduced||!beats?.length||time>beats.at(-1).t+beats.at(-1).duration)return;
 for(let i=0;i<beats.length;i++){
  const beat=beats[i];
  if(time<beat.t)break;
  const u=(time-beat.t)/beat.duration;
  if(u>=1)continue;
  const lift=Math.sin(Math.PI*u);
  weights[3]+=beat.jaw*lift*lift;
  weights[4]+=beat.purse*lift*lift;
 }
}
