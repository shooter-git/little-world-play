import {Group,Matrix4,Vector3,RingGeometry,MeshBasicMaterial,Mesh,DoubleSide,DynamicDrawUsage} from '../../vendor/three.module.min.js';
import {createFlightMotion,updateFlightMotion} from './flight-motion.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// The explorer looks down +Z. The pilot's left, seen from behind, is +X.
// Everything inboard of the outer stay is rigid. Bend the last bay as
// a cantilever and carry its stitches, bindings and telltale with it.
const tip=x=>clamp((x-2.175)/.725,0,1);
const bow=u=>u*u*(1.5-.5*u);
function springTip(a,ribbons){
 const indices=[],rest=[],weight=[];
 for(let i=0;i<a.count;i++){
  const u=tip(a.getX(i));
  if(!u||ribbons.some(r=>i>=r.rows[0].index&&i<r.rows[0].index+r.count*2))continue;
  indices.push(i);rest.push(a.getY(i));weight.push(bow(u));
 }
 return {indices:new Uint16Array(indices),rest:new Float32Array(rest),weight:new Float32Array(weight),bend:0};
}
// The two halves ride outside the shoulder straps, then telescope in
// front of the gloves. Cache authored coordinates, including UV splits.
function slidingGrip(a,{regions,splitStart,parents}){
 const slides=[];
 if(regions.rightGrip===undefined)return slides;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  const elbow=y>.52&&y<.81&&z>.3&&z<.54&&Math.abs(x)>.32;
  if(!elbow&&y>=-.19)continue;
  const id=i<splitStart?i:parents[i-splitStart];
  const sign=id<regions.gripEnd?(id<regions.rightGrip?-1:1):Math.sign(x);
  slides.push({i,x,sign,elbow});
 }
 return slides;
}
function easeTravel(d){d=clamp(d,0,1);return d*d*(3-2*d)}
function travelGrip(band,d,span){
 if(!band.slides.length||d===band.travel)return false;
 band.travel=d;
 const open=1-easeTravel((d-.905)/.095);
 const gap=(.18+.315*easeTravel((d-.32)/.37))/span;
 for(const {i,x,sign,elbow} of band.slides){
  const shift=elbow?sign*.132/span:sign*gap-x*.69;
  band.a.setX(i,x+shift*open);
 }
 return true;
}
export function installFlightVisual(actor){
 const pivot=new Group();pivot.name='explorer-flight-pivot';pivot.position.y=1.3;
 const children=[...actor.root.children];actor.root.add(pivot);for(const child of children){pivot.add(child);child.position.y-=1.3;}
 if(actor.rollPivot?.parent===pivot)actor.rollMount=actor.rollPivot.position.clone();
 actor.flightPivot=pivot;actor.flightMotion=createFlightMotion();actor.flightSurfaces=[];actor.flightTick=0;actor.flightDeformed=false;
 if(actor.glider?.getObjectByName('Trailwing-frame')){
  actor.wingDetails=actor.glider.children;
  actor.bridles=[];
  for(const frame of actor.wingDetails){
   const {regions,splitStart,parents}=frame.userData;
   if(regions?.bridle1===undefined)continue;
   // Two short bands follow the chest. Leave the docked grips
   // rigid and upload the changed ranges on each player's own buffer.
   const g=frame.geometry=frame.geometry.clone();
   const a=g.attributes.position.setUsage(DynamicDrawUsage);
   g.computeBoundingSphere();g.boundingSphere.radius+=.65;
   const links=[];
   for(const sign of [-1,1]){
    const start=regions['bridle'+sign],end=regions['endBridle'+sign];
    const link={sign,vertices:[],anchor:new Vector3(),ranges:[{start:start*3,count:(end-start)*3}]};
    for(let i=0;i<a.count;i++){
     const original=i<splitStart?i:parents[i-splitStart];
     if(original<start||original>=end)continue;
     // Six vertices per end on the strap and eight on each collar.
     const j=original-start;
     const u=j<12?(j<6?0:1):[.20,.25,.92][Math.floor((j-12)/16)]+((j-12)%16>=8?.025:0);
     if(i>=end){
      const last=link.ranges.at(-1);
      if(last.start+last.count===3*i)last.count+=3;
      else link.ranges.push({start:3*i,count:3});
     }
     link.vertices.push({i,weight:1-u,x:a.getX(i),y:a.getY(i),z:a.getZ(i)});
    }
    links.push(link);
   }
   const ribbons=[];
   for(const sign of [-1,1]){
    const start=regions['silk'+sign],end=regions['endSilk'+sign];
    if(start===undefined)continue;
    // A folded strip has two sides with the same row order. Retain
    // the fork and the taper when computing the transported frame.
    const columns=frame.name.endsWith('-far')?3:7,count=(end-start)/2;
    const rows=[],centre=start+(columns>>1);
    for(let i=0;i<count;i+=columns){
     const k=centre+i;
     rows.push({index:start+i,restZ:a.getZ(k),length:i?Math.hypot(a.getZ(k)-a.getZ(k-columns),a.getY(k)-a.getY(k-columns)):0,
      width:Math.hypot(a.getX(k+1)-a.getX(k),a.getY(k+1)-a.getY(k))/(columns===3?1:.77)});
    }
    const normal=g.attributes.normal.setUsage(DynamicDrawUsage);
    ribbons.push({sign,rows,count,columns,normal,rootX:a.getX(centre),rootY:a.getY(centre),
     range:{start:start*3,count:6*count}});
   }
   actor.bridles.push({frame,a,links,ribbons,slides:slidingGrip(a,frame.userData),travel:1,spring:springTip(a,ribbons),pose:frame.quaternion.clone(),scale:-1,stretch:1});
  }
 }
 if(actor.paraglider?.getObjectByName('Canopywing-silk')){
  const parts=[],brakes=[],folds=[];
  for(const node of [actor.paraglider,actor.motor])node.traverse(m=>{
   if(!m.isMesh)return;
   parts.push(m);
   if(!m.name.startsWith('Canopywing-risers'))return;
   // End loops above the load rings and all trim on the fabric move
   // with the cell skin. The leather harness stays on the body.
   const p=m.geometry.attributes.position,upper=[];
   for(let i=0;i<p.count;i++)if(p.getY(i)>2.35)upper.push(i);
   const lower=[];
   for(let i=0;i<p.count;i++)if(p.getY(i)<=2.35)lower.push(i);
   folds.push({mesh:m,upper,lower,folded:false});
   const {regions,splitStart,parents}=m.userData;
   for(const sign of [-1,1]){
    const start=regions['toggle'+sign],line=regions['brake'+sign],end=regions['end'+sign];
    const indices=[];
    for(let i=0;i<m.geometry.attributes.position.count;i++){
     const j=i<splitStart?i:parents[i-splitStart];
     if(j>=start&&j<end&&j<line+4)indices.push(i);
    }
    brakes.push({sign,mesh:m,indices,rest:m.geometry.attributes.position.array,offset:new Vector3()});
   }
  });
  actor.canopyRig={parts,brakes,folds,motor:actor.motor.position.clone()};
 }
 actor.root.updateMatrixWorld(true);
 for(const [wing,kind]of [[actor.glider,'sail'],[actor.paraglider,'canopy']])if(wing){
  const inverse=new Matrix4().copy(wing.matrixWorld).invert();
  wing.traverse(mesh=>{
   if(!mesh.isMesh||kind==='sail'&&!mesh.name.startsWith('hang-glider_sail_panel'))return;
   const geometry=mesh.geometry.clone(),attribute=geometry.attributes.position,toWing=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld),fromWing=toWing.clone().invert(),rest=new Float32Array(attribute.count*3),point=new Vector3();
   // Fixed panel coordinates mean each vertex has one sine/cosine pair.
   // Fold rest-space phase and cloth influence into the same two weights.
   const wave=new Float32Array(attribute.count*3);
   for(let i=0;i<attribute.count;i++){
    point.fromBufferAttribute(attribute,i).applyMatrix4(toWing);point.toArray(rest,i*3);
    const {x,y,z}=point;
    let amplitude,phase;
    if(kind==='sail'){
     const u=clamp(Math.abs(x)/2.9,0,1),v=clamp((.95-2*u-z)/(2.25-1.65*u),0,1);
     // Preserve matching edges at root, tips, spars and shared panel seams.
     if(actor.wingDetails){
      const uv=geometry.attributes.uv;
      // The curved hem, leading tube and quarter-span battens are fixed.
      amplitude=Math.sin(Math.PI*uv.getY(i))*Math.sin(8*Math.PI*uv.getX(i))**2;
     }else amplitude=Math.sin(Math.PI*u)*Math.sin(2*Math.PI*v);
     phase=x*1.4;
    }else{
     const weight=actor.canopyRig?clamp((y-2.14)/1.23,0,1):clamp((y-1.7)/2.3,0,1);
     amplitude=.75*weight;
     wave[i*3+2]=weight;phase=x*2;
    }
    wave[i*3]=amplitude*Math.sin(phase);
    wave[i*3+1]=amplitude*Math.cos(phase);
   }
   geometry.attributes.position.setUsage(DynamicDrawUsage);geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.8;mesh.geometry=geometry;
   const normal=geometry.attributes.normal;
   const flex=(kind==='canopy'||actor.wingDetails)&&!!normal;
   if(flex)normal.setUsage(DynamicDrawUsage);
   const track=actor.canopyRig?.folds.find(f=>f.mesh===mesh);
   if(track)track.bent=attribute.array.slice();
   actor.flightSurfaces.push({mesh,kind,rest,wave,track,original:attribute.array.slice(),
    originalNormals:flex?normal.array.slice():null,fromWing,point,changed:false});
  });
 }
 actor.propeller=actor.motor?.getObjectByName('Sunspindle-propeller');
 if(actor.propeller){
  const blur=new Mesh(new RingGeometry(.10,.57,32),new MeshBasicMaterial({color:'#d6ba8b',transparent:true,opacity:0,depthWrite:false,side:DoubleSide}));
  blur.name='Sunspindle-propeller-motion';blur.visible=false;actor.propeller.add(blur);actor.propBlur=blur;
 }
 return actor;
}
// Both the wing and the pack live below the roll pivot. Working in this
// common space avoids world-matrix traversals and works over either pole.
export function attachTrailwing(actor){
 const wing=actor.glider,chest=actor.rig?.chest;
 if(!actor.bridles||!wing.visible||!chest)return;
 for(const band of actor.bridles){
  const {frame,a,links,pose}=band;
  if(!frame.visible)continue;
  const spring=band.spring,bend=actor.sparBend||0,flex=spring.bend!==bend;
  const stream=band.ribbons.length&&(band.motionTime!==actor.silkTime||flex);
  if(actor.deployment>=.54&&!stream&&band.stretch===chest.scale.y&&Math.abs(band.scale-actor.deployment)<1e-6&&1-Math.abs(pose.dot(chest.quaternion))<1e-11)continue;
  pose.copy(chest.quaternion);band.scale=actor.deployment;band.stretch=chest.scale.y;
  // The spar closes against the moving bedroll after the chord collapses.
  // Derive the socket from the same chest transform as the two leather ties.
  const pocket=clamp((.54-actor.deployment)/.18,0,1);
  if(pocket>0){
   const seat=links[0].anchor.set(0,.29*chest.scale.y,-.371).applyQuaternion(chest.quaternion).add(chest.position);
   wing.position.z+=(seat.z-.006-wing.position.z)*pocket*pocket*(3-2*pocket);
  }
  a.clearUpdateRanges();
  if(flex){
   spring.bend=bend;
   for(let j=0;j<spring.indices.length;j++)a.setY(spring.indices[j],spring.rest[j]+bend*spring.weight[j]);
  }
  if(band.ribbons.length){
   const normal=band.ribbons[0].normal;
   normal.clearUpdateRanges();
   for(const ribbon of band.ribbons){
    if(stream)streamSilk(ribbon,a,actor);
    a.updateRanges.push(ribbon.range);
    normal.updateRanges.push(ribbon.range);
   }
   band.motionTime=actor.silkTime;
   if(stream)normal.needsUpdate=true;
  }
  for(const {sign,vertices,anchor,ranges} of links){
   anchor.set(sign*.13,.29*chest.scale.y,-.371).applyQuaternion(chest.quaternion).add(chest.position).sub(wing.position).divide(wing.scale);
   anchor.x-=sign*.127;anchor.y+=.08;anchor.z+=.006;
   for(const v of vertices){
    a.setXYZ(v.i,v.x+v.weight*anchor.x,v.y+v.weight*anchor.y,v.z+v.weight*anchor.z);
   }
   for(const r of ranges)a.updateRanges.push(r);
  }
  // Bindings are split across the frame. Use one upload while they move.
  if(travelGrip(band,actor.deployment,wing.scale.x)||flex)a.clearUpdateRanges();
  a.needsUpdate=true;
 }
}
// A fixed length centreline keeps the woven bands from stretching.
// Turn lag biases the wake. Phase travels from each pinned tip to its fork.
function streamSilk(r,a,actor){
 const {sign,columns,count,rows,normal}=r,flight=actor.flightMotion;
 const air=actor.silkAir||0,t=actor.silkTime||0;
 let x=r.rootX,y=r.rootY+(actor.sparBend||0)*bow(tip(r.rootX)),z=rows[0].restZ;
 for(let j=0;j<rows.length;j++){
  const row=rows[j],u=(rows[0].restZ-row.restZ)/.95;
  const phase=t*11.8-10*u+sign*.89;
  const pull=actor.silkQuiet?0:air;
  const yaw=-sign*.13+pull*u*(.26*flight.turnRate+.08*Math.sin(phase*.67));
  const pitch=-1.23+air*1.03+pull*(.12+.23*u)*Math.sin(phase);
  const twist=sign*.51+pull*(.44*Math.sin(phase-.68)+flight.bank*.42);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const st=Math.sin(twist),ct=Math.cos(twist);
  const dx=sy*cp,dy=sp,dz=-cy*cp;
  x+=row.length*dx;y+=row.length*dy;z+=row.length*dz;
  const bx=cy*ct-sy*sp*st,by=cp*st,bz=sy*ct+cy*sp*st;
  const nx=by*dz-bz*dy,ny=bz*dx-bx*dz,nz=bx*dy-by*dx;
  for(let i=0;i<columns;i++){
   const w=columns===3?i-1:weave[i],d=row.width*w;
   const fork=j===rows.length-1?.15*Math.abs(w)*Math.hypot(1,.14):0;
   const k=row.index+i;
   const px=x+bx*d+dx*fork,py=y+by*d+dy*fork,pz=z+bz*d+dz*fork;
   a.setXYZ(k,px,py,pz);a.setXYZ(k+count,px,py,pz);
   normal.setXYZ(k,nx,ny,nz);normal.setXYZ(k+count,-nx,-ny,-nz);
  }
 }
}
const weave=[-1,-.84,-.77,0,.77,.84,1];
function fold(surface){
 if(!surface.changed)return;
 const {position,normal}=surface.mesh.geometry.attributes;
 position.array.set(surface.original);surface.track?.bent.set(surface.original);position.needsUpdate=true;
 if(surface.originalNormals){normal.array.set(surface.originalNormals);normal.needsUpdate=true;}
 surface.changed=false;
}
export function updateFlightVisual(actor,input,dt){
 // Release the wing immediately. Carry the previous visible attitude on
 // the pilot alone, even if the air controls are pulled again mid-fold.
 const pivot=actor.flightPivot,wasFlying=actor.flightMotion.active;
 const pitch=pivot.rotation.x,bank=pivot.rotation.z;
 const launch=actor.wingDetails&&(input.gear??0)===0&&!wasFlying&&!input.teleported&&!input.reducedMotion&&actor.poseMode==='jump';
 const s=updateFlightMotion(actor.flightMotion,input,dt);
 if(!s.active||s.gear!==0||input.reducedMotion||input.teleported){
  actor.sparStart=undefined;actor.sparBend=0;
 }else if(launch)actor.sparStart=s.time;
 pivot.rotation.set(s.pitch,0,s.bank);
 if(actor.rollMount&&(actor.coastPitch||actor.coastBank||wasFlying&&input.mode==='jump')){
  const falling=input.mode==='jump';
  if(input.teleported||input.reducedMotion||!falling&&!s.active){
   actor.coastPitch=actor.coastBank=0;
  }else{
   const release=falling&&wasFlying;
   // Reserve a shorter recovery when the ground is close.
   if(release){
    actor.releasePitch=clamp(pitch+(actor.coastPitch||0),-.21,.29);
    actor.releaseBank=clamp(bank+(actor.coastBank||0),-.63,.63);
    actor.coastTime=0;
    actor.coastDuration=clamp((input.clearance??32)/Math.max(5,-(input.verticalVelocity||0)+5),.08,.365);
   }
   actor.coastTime+=clamp(dt||0,0,.08);
   const u=Math.min(1,actor.coastTime/actor.coastDuration),weight=1-u*u*(3-2*u);
   actor.coastPitch=weight?actor.releasePitch*weight:0;
   actor.coastBank=weight?actor.releaseBank*weight:0;
  }
  // Transfer around the same shoulder height as the wing. Return the
  // offset before a board or terrain solver reads the parent matrix.
  const q=actor.rollPivot;
  q.position.copy(actor.rollMount);q.rotation.set(actor.coastPitch||0,0,actor.coastBank||0);
  q.position.applyQuaternion(q.quaternion);
 }

 if(actor.propBlur){actor.propBlur.visible=s.active&&input.gear===2&&s.propSpeed>20&&!input.reducedMotion;actor.propBlur.material.opacity=clamp((s.propSpeed-20)/70,0,1)*.18;}
 if(actor.wingDetails||actor.canopyRig){
  const far=input.gear===0&&actor.partySuit?.wingFar!==undefined?
   actor.partySuit.wingFar:!!actor.partySuit?.low.visible;
  if(far!==actor.distantWing){
   if(actor.canopyRig)for(const part of actor.canopyRig.parts)part.visible=part.name.endsWith('-far')===far;
   if(actor.wingDetails)for(const part of actor.wingDetails)part.visible=part.name.endsWith('-far')===far;
   actor.distantWing=far;actor.lastWing=null;
  }
 }
 // No vertex work for walking players. Flutter uses a small, actor-owned geometry set.
 actor.flightTick+=Math.max(0,Math.min(.08,dt||0));
 if(!s.active){
  if(actor.silkAir>0){actor.silkAir=Math.max(0,actor.silkAir-6*dt);actor.silkTime=s.time;}
  if(actor.flightDeformed)for(const surface of actor.flightSurfaces)fold(surface);
  actor.flightDeformed=false;return s;
 }
 const interval=actor.distantWing?1/15:1/30;
 if(wasFlying&&actor.flightTick<interval&&!input.teleported&&actor.lastWing===s.gear&&(s.gear!==0||actor.silkQuiet===!!input.reducedMotion))return s;
 actor.lastWing=s.gear;actor.flightTick%=interval;
 const air=clamp((input.speed||0)/18,0,1.4),flutter=input.reducedMotion?0:(.005+.012*clamp(input.wind||0,0,1))*air;
 if(s.gear===0){
  // Cloth takes the load just after the spars clear the hat. One
  // overtravel and a smaller recoil, then the stays hold the edge level.
  const age=actor.sparStart===undefined?0:s.time-actor.sparStart-.09;
  actor.sparBend=age>0&&age<.60?.39*Math.min(air,1)*Math.sin(age*5*Math.PI)*Math.exp(-6.1*age):0;
  actor.silkQuiet=!!input.reducedMotion;
  actor.silkAir=Math.min(1,air*(.88+.12*clamp(input.wind||0,0,1)));
  actor.silkTime=s.time;
 }
 for(const surface of actor.flightSurfaces){
  const {mesh,kind,rest,fromWing,point,wave,originalNormals}=surface;
  const {position,normal}=mesh.geometry.attributes;
  const sail=kind==='sail';
  if(!mesh.visible||sail!==(s.gear===0)||(!flutter&&(sail?!actor.sparBend:!s.sway))){fold(surface);continue;}
  const time=s.time*(sail?7.5:4.3);
  const c=flutter*Math.cos(time),d=flutter*Math.sin(time);
  for(let i=0;i<position.count;i++){
   const j=3*i,x=rest[j],y=rest[j+1],z=rest[j+2];
   point.set(x,y,z);
   if(sail&&originalNormals){
    const u=tip(x),slope=actor.sparBend*1.5*u*(2-u)/.725;
    point.y+=actor.sparBend*bow(u);
    normal.setX(i,originalNormals[j]-slope*originalNormals[j+1]);
   }else if(!sail){
    // The canopy can sway by at most .11 radians. Rotate the authored
    // normals by the same bend and leave stitched seams undisturbed.
    const angle=s.sway*wave[j+2],a2=angle*angle;
    const cosine=1-a2*(.5-a2/24),sine=angle*(1-a2/6);
    point.x=x*cosine-(y-1.7)*sine;
    point.y=1.7+x*sine+(y-1.7)*cosine;
    if(originalNormals){
     const nx=originalNormals[j],ny=originalNormals[j+1];
     normal.setXY(i,nx*cosine-ny*sine,nx*sine+ny*cosine);
    }
   }
   point.y+=c*wave[j]+d*wave[j+1];
   point.applyMatrix4(fromWing);position.setXYZ(i,point.x,point.y,point.z);
  }
  surface.track?.bent.set(position.array);
  position.needsUpdate=true;surface.changed=true;
  if(originalNormals)normal.needsUpdate=true;
 }
 actor.flightDeformed=true;return s;
}
// Only the short brake loop and its line end follow the glove. Keep the
// rest of the webbing fixed to the seat while the airborne fabric flexes.
export function holdBrakes(actor){
 const rig=actor.rig,chest=rig?.chest;
 if(!chest||!actor.paraglider.visible)return;
 const silk=actor.paraglider.children[0],d=actor.deployment;
 // Rewind the straps and the brake loops along the sides of the pack.
 const open=clamp((d-.018)/.53,0,1),s=open*open*(3-2*open);
 const trail=clamp((d-.18)/.42,0,1),back=.19*trail*(1-trail)*4;
 const slot=.31+back;
 for(const track of actor.canopyRig.folds){
  if(!track.mesh.visible)continue;
  const folding=d<1;
  if(folding||track.folded){
   const base=track.bent,p=track.mesh.geometry.attributes.position;
   for(const i of track.upper){
    const j=i*3;
    p.setXYZ(i,base[j]*silk.scale.x,base[j+1]*silk.scale.y+silk.position.y,base[j+2]*silk.scale.z+silk.position.z);
   }
   p.needsUpdate=true;
   for(const i of track.lower){
    const j=i*3;
    p.setXYZ(i,base[j]*s,1.24+(base[j+1]-1.24)*s,base[j+2]*s-slot*(1-s));
   }
   track.folded=folding;
  }
 }
 for(const b of actor.canopyRig.brakes){
  const {sign,mesh,offset,indices,rest}=b;
  if(!mesh.visible)continue;
  const limb=rig.sides[sign<0?0:1];
  offset.set(0,-.046,0).applyQuaternion(limb.hand.quaternion).add(limb.hand.position)
   .applyQuaternion(limb.elbow.quaternion).add(limb.elbow.position)
   .applyQuaternion(limb.arm.quaternion).add(limb.arm.position)
   .multiply(chest.scale).applyQuaternion(chest.quaternion).add(chest.position)
   .sub(actor.paraglider.position);
  // Release the toggles into their side loops before the lines reel in.
  // Keep contact through the first part of the fold. Once free,
  // retract clear of the uncurled fingers before the arm swings back.
  const q=clamp((.83-d)/(actor.releaseTime>0?.13:.25),0,1),tuck=q*q*(3-2*q);
  offset.x+=(sign*.433-offset.x)*tuck;
  offset.y+=(2.03-offset.y)*tuck;
  offset.z+=(-.09-offset.z)*tuck;
  offset.x-=sign*.273;offset.y-=1.625;offset.z-=.48;
  const p=mesh.geometry.attributes.position;
  for(const i of indices)p.setXYZ(i,
   (rest[i*3]+offset.x)*s,1.24+(rest[i*3+1]+offset.y-1.24)*s,
   (rest[i*3+2]+offset.z)*s-slot*(1-s));
  p.needsUpdate=true;
 }
}
export function disposeFlightVisual(actor){for(const {mesh} of actor.flightSurfaces||[])mesh.geometry.dispose();for(const {frame}of actor.bridles||[])frame.geometry.dispose();actor.propBlur?.geometry.dispose();actor.propBlur?.material.dispose();}
