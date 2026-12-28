import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Vector3,Quaternion,DynamicDrawUsage} from '../../../../vendor/three.module.min.js';
import {OCEAN_RADIUS,waveHeight} from '../../../world/terrain/ocean.mjs';

const worldPoint=[0,0,0];
export function sailSwell(n,time){
 for(let i=0;i<3;i++)worldPoint[i]=n[i]*OCEAN_RADIUS;
 return waveHeight(worldPoint,time);
}

// Two deterministic poses share a canvas across all riders. The sewn edges
// stay on the mast, foot, battens and leech. The pennant flies independently.
export function dressRig(mesh){
 const geometry=mesh.geometry,p=geometry.attributes.position;
 const dp=[],pull=[];
 const flying=mesh.name==='sunskate'||mesh.name==='sunskate-far';
 const count=p.count;
 for(let i=0;i<count;i++){
  const y=p.getY(i),z=p.getZ(i);
  if(flying){
   const weight=y>2.99&&z<-.04?Math.min(1,(-z-.04)*1.15):0;
   // The two free hems twist apart. Pin the wrapped top of the mast.
   const twist=y>3.18+.058*Math.sin(Math.min(1,(.025-z)/.89)*6.8)?.032:-.032;
   dp.push((.142+twist)*weight,.071*weight,0);
   pull.push(.34*weight,.044*weight,.067*weight*weight);
  }else{
   const v=Math.min(1,Math.max(0,(y-.42)/2.78));
   const width=.041+1.69*(1-v)**.76;
   const u=Math.max(0,Math.min(1,(.24-.20*(y-1.3)/1.95-z)/width));
   dp.push(.054*Math.sin(u*Math.PI)*Math.sin(4*Math.PI*v),0,0);
   pull.push(-.135*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),0,0);
  }
 }
 geometry.morphAttributes.position=[new Float32BufferAttribute(dp,3),new Float32BufferAttribute(pull,3)];
 geometry.morphTargetsRelative=true;
 geometry.computeBoundingSphere();
 mesh.updateMorphTargets();
}

export function setRig(b,small,time,effort,quiet,bank=0){
 b.frame.visible=b.sail.visible=!small;b.far.visible=b.cloth.visible=small;
 const rail=Math.min(1,Math.max(-1,bank/.35));
 // Billow away from the rider. Let the free end of the pennant stream
 // to the outside of the turn while the wrapped edge stays on the mast.
 (small?b.cloth:b.sail).morphTargetInfluences[1]=effort*(.32+.68*Math.abs(rail));
 (small?b.far:b.frame).morphTargetInfluences[1]=effort*rail;
 const wind=quiet?0:Math.sin(time*2.3)*.65+Math.cos(time*3.11)*.35;
 (small?b.cloth:b.sail).morphTargetInfluences[0]=wind*(.34+.66*effort);
 (small?b.far:b.frame).morphTargetInfluences[0]=quiet?0:Math.sin(time*5.32)*.8+.2*wind;
}

// One draw per sailing board. Store where the keel crossed the water
// at fixed intervals in metres so the trail doesn't turn with the mast.
const spacing=.19, capacity=42,sections=32,flakes=22,burst=54;
const here=new Vector3(),point=new Vector3(),across=new Vector3(),inverse=new Quaternion();
export function createWake(){
 const geometry=new BufferGeometry(),indices=[],colors=[];
 for(let k=0;k<4;k++){
  for(let i=0;i<=sections;i++){
   const j=colors.length/4;
   colors.push(.56,.93,1,0, 1,1,.94,0, .63,.99,.96,0);
   if(i<sections)indices.push(j,j+1,j+3,j+3,j+1,j+4,j+1,j+2,j+4,j+4,j+2,j+5);
  }
 }
 for(let i=0;i<flakes*2+burst;i++){
  const j=colors.length/4;
  colors.push(.61,.88,1,0, .88,1,1,.99, 1,1,.89,.94, .55,.92,1,0);
  indices.push(j,j+1,j+2,j+2,j+3,j);
 }
 geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(colors.length/4*3),3).setUsage(DynamicDrawUsage));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,4).setUsage(DynamicDrawUsage));
 geometry.setIndex(indices);
 const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false});
 material.forceSinglePass=true;
 const wake=new Mesh(geometry,material);
 wake.renderOrder=3;wake.frustumCulled=false;wake.name='Sunskate wake';
 wake.userData.track={count:0,first:0,time:0,travel:0,air:false,impact:-1,contact:new Vector3(),attitude:new Quaternion(),points:Array.from({length:capacity},()=>new Vector3())};
 return wake;
}

function remember(t,at,time){
 const head=t.points[t.first],distance=at.distanceTo(head);
 if(!t.count||distance>4||time<t.time||time-t.time>.3){
  head.copy(at);t.count=1;t.travel=0;t.time=time;return;
 }
 const steps=Math.floor(distance/spacing);
 for(let i=1;i<=steps;i++){
  t.first=(t.first+1)%capacity;
  t.points[t.first].lerpVectors(head,at,i*spacing/distance);
 }
 t.count=Math.min(capacity,t.count+steps);
 t.travel+=steps*spacing;t.time=time;
}
// Return a horizontal offset and heading for a slice of foam. Extrapolate
// only while launching or after a landing. Older slices are faded out.
function slice(t,distance,root,lead){
 const f=(distance-lead)/spacing;
 if(f<=0||t.count<2){
  point.set(0,0,-distance);across.set(1,0,0);return;
 }
 const i=Math.min(t.count-2,Math.floor(f)),a=t.points[(t.first+capacity-i)%capacity];
 const b=t.points[(t.first+capacity-i-1)%capacity];
 point.lerpVectors(a,b,f-i).sub(root.position).applyQuaternion(inverse);
 across.subVectors(b,a).applyQuaternion(inverse);
 across.set(-across.z,0,across.x).normalize();
}
const drop=new Vector3(),edge=new Vector3(),liftAxis=new Vector3(),back=new Quaternion();
const basicCount=sections*4*12+flakes*12;
function splash(t,root,p,c,j,time){
 // Launch a fan from the point of impact in the touchdown frame. It stays
 // behind on the sea even if the board is already carving the other way.
 const elapsed=time-t.impact+.012;
 back.multiplyQuaternions(inverse,t.attitude);
 liftAxis.set(0,1,0).applyQuaternion(back);
 for(let i=0;i<burst;i++){
  const sign=i%2?1:-1,seed=(i*.61803399)%1;
  // Fourteen curling fans stay connected to the water under the
  // high droplets. Both sheets break from the stern toward the bow.
  if(i<14){
   const u=Math.min(1,elapsed/.435),arc=4*u*(1-u)*t.power;
   for(let corner=0;corner<4;corner++){
    const top=corner===1||corner===2;
    const h=((i>>1)+(corner>1?.87:0))/7;
    const ridge=Math.sin(h*Math.PI),crest=.48+.31*Math.sin(19*h+sign)+.21*Math.sin(42*h);
    const side=sign*(.435+u*(.29+ridge*.56)+(top?.13+crest*.31:0)*arc);
    const aft=1.36-2.48*h+u*(1.43-.82*h);
    drop.set(side,0,aft).applyQuaternion(t.attitude).add(t.contact);
    const sea=OCEAN_RADIUS+waveHeight(drop.toArray(worldPoint),time);
    const height=top?arc*ridge*(.18+.5*crest):0;
    drop.setLength(sea+.022+height).sub(root.position).applyQuaternion(inverse);
    p.setXYZ(j,drop.x,drop.y,drop.z);
    const alpha=(1-u*u)*Math.min(1,ridge*3);
    if(top)c.setXYZW(j,1,1,.94,alpha*(corner===1?.19:.82));
    else c.setXYZW(j,.36,.93,.96,.45*alpha);
    j++;
   }
   continue;
  }
  const u=Math.min(1,elapsed/(.22+.27*seed));
  const arc=4*u*(1-u),size=t.power*(.038+.081*seed)*arc;
  const side=sign*(.34+u*(.6+1.18*((i*.413)%1)));
  const aft=1.22-1.82*((i*.297)%1)+u*(1.18+1.52*seed);
  drop.set(side,0,aft).applyQuaternion(t.attitude).add(t.contact);
  const sea=OCEAN_RADIUS+waveHeight(drop.toArray(worldPoint),time);
  drop.setLength(sea+.02+arc*t.power*(.37+.94*seed)).sub(root.position).applyQuaternion(inverse);
  edge.set(sign*.78,(1-2*u)*1.36,.67).applyQuaternion(back).multiplyScalar(size);
  const x=drop.x,y=drop.y,z=drop.z;
  p.setXYZ(j++,x-edge.x,y-edge.y,z-edge.z);
  p.setXYZ(j++,x-liftAxis.x*size,y-liftAxis.y*size,z-liftAxis.z*size);
  p.setXYZ(j++,x+edge.x*1.6,y+edge.y*1.6,z+edge.z*1.6);
  p.setXYZ(j++,x+liftAxis.x*size,y+liftAxis.y*size,z+liftAxis.z*size);
  c.setW(j-3,1-u*u);c.setW(j-2,1-u*u);
 }
}
export function trail(b,s,time,quiet,day=1){
 const {wake,track,root}=b;
 wake.visible=s.active&&s.speed>1&&s.hop<.08;
 if(!wake.visible){
  track.count=0;track.impact=-1;
  track.air=!!(s.active&&s.hop>=.08&&s.speed>1&&!quiet);
  if(track.air){track.contact.copy(root.position);track.time=time;}
  return;
 }
 if(track.air&&!quiet&&time>=track.time&&time-track.time<.25&&track.contact.distanceToSquared(root.position)<16){
  track.contact.copy(root.position);track.attitude.copy(root.quaternion);
  track.impact=time;track.power=Math.min(1,s.speed/12);
 }
 track.air=false;
 if(quiet||track.impact>time||time-track.impact>.49||track.contact.distanceToSquared(root.position)>100)track.impact=-1;
 remember(track,root.position,time);
 inverse.copy(root.quaternion).invert();
 const lead=root.position.distanceTo(track.points[track.first]);
 const speed=Math.min(1,s.speed/15),length=1.55+speed*4.45;
 const run=track.travel+lead,stamp=quiet?0:run;
 wake.material.opacity=Math.min(1,(s.speed-1)/5)*(1-s.hop/.08);
 wake.material.color.setScalar(.12+.88*day);
 const {position:p,color:c}=wake.geometry.attributes;
 let j=0;
 for(let k=0;k<4;k++){
  const side=k%2?1:-1,outer=k<2;
  for(let i=0;i<=sections;i++){
   const t=i/sections,d=t*length+(outer?0:1.27);
   slice(track,d,root,lead);
   const phase=(d-stamp)*(5.3+k*.32)+k*2.87;
   const flake=Math.sin(phase)*.54+.46*Math.cos(phase*2.33);
   const spread=side*((outer?.448:.102)+t*(outer?1.22:.62)+.067*flake);
   const x=point.x+across.x*spread,z=point.z+across.z*spread;
   here.set(x,0,z).applyQuaternion(root.quaternion).add(root.position);
   const level=OCEAN_RADIUS-here.length()+waveHeight(here.toArray(worldPoint),time)+.011;
   const span=side*(.039+.092*t+.083*(1+flake))*speed;
   const age=Math.min(1,Math.max(0,(run+.82-d+(outer?0:1.27))*1.9));
   const fade=age*(1-t)*Math.min(1,t*16)*Math.max(0,.64+.75*flake);
   const lift=outer?.032+.018*speed:.026;
   p.setXYZ(j,x-across.x*span,level+.007,z-across.z*span);
   p.setXYZ(j+1,x,level+lift*(1-t)*(.74+.36*flake),z);
   p.setXYZ(j+2,x+across.x*span*.67,level,z+across.z*span*.67);
   c.setW(j+1,Math.min(1,fade*(outer?1.47:.80)));
   j+=3;
  }
 }
 // Small hand-shaped shards fan out from the loaded rail. Their flight
 // follows a short arc and both ends taper back into the water.
 for(let i=0;i<flakes*2;i++){
  const side=i%2?1:-1,seed=i*.61803399,u=(seed+stamp*.36)%1;
  const spray=quiet?0:speed*(1-side*(s.bank||0)*2.27);
  const arc=4*u*(1-u),size=arc*spray*(.029+.033*Math.sin(i*74.31)**2);
  const x=side*(.435+u*(.36+.24*Math.sin(i*5.17)));
  const z=.45-(seed%1)*1.23-u*1.34;
  const y=b.model.position.y+.068+arc*spray*(.084+.143*Math.cos(i*1.84)**2);
  p.setXYZ(j++,x,y-size,z+size*1.7);
  p.setXYZ(j++,x+side*size,y+size*.26,z);
  p.setXYZ(j++,x,y+size,z);
  p.setXYZ(j++,x-side*size,y,z-size*2);
 }
 const falling=track.impact>=0;
 if(falling)splash(track,root,p,c,j,time);
 wake.geometry.setDrawRange(0,basicCount+(falling?burst*6:0));
 p.needsUpdate=c.needsUpdate=true;
}
