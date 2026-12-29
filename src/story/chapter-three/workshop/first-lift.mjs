// Scene 03. A local performance in the keeper's frame. Reuse the two
// actual Blender brake loops, their brass ends and the flight glove rig.
import {Vector3,Quaternion,Matrix4,Group,BufferGeometry,Float32BufferAttribute,DynamicDrawUsage} from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {express} from '../../../characters/atelier-motion.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0);
const target=new Vector3(),pole=new Vector3(),shoulder=new Vector3(),tip=new Vector3(),eye=new Vector3();
const up=new Quaternion(),inv=new Quaternion(),joint=new Quaternion(),m=new Matrix4();
const x=1.53,z=-.14;
function brake(source,s){
 const mesh=source.clone(),{regions,parents,splitStart}=source.userData;
 const a=regions['toggle'+s],b=regions['brake'+s];
 const src=source.geometry.index.array,indices=[],remap=new Map();
 const original=i=>i<splitStart?i:parents[i-splitStart];
 // Copy just the two brass bands, grip and wrist loop from the flight rig.
 const g=source.geometry,positions=[],colors=[],normals=[];
 for(let k=0;k<src.length;k+=3){
  const i=original(src[k]);
  if(i<a||i>=b)continue;
  for(let n=k;n<k+3;n++){
   const id=src[n];
   if(!remap.has(id)){
    remap.set(id,positions.length/3);
    for(const [attr,array] of [[g.attributes.position,positions],[g.attributes.normal,normals],[g.attributes.color,colors]]){
     array.push(attr.getX(id),attr.getY(id),attr.getZ(id));
    }
   }
   indices.push(remap.get(id));
  }
 }
 const first=positions.length/3;
 const gold=new Vector3().fromBufferAttribute(g.attributes.color,b);
 // Twelve woven sections take up slack on the ground without adding draws.
 for(let n=0;n<=12;n++)for(let j=0;j<4;j++){
  positions.push(0,0,0);colors.push(gold.x,gold.y,gold.z);normals.push(0,1,0);
  const i=first+4*n+j,next=i+(j===3?-3:1);
  if(n)indices.push(i-4,next-4,i,next-4,next,i);
 }
 mesh.geometry=new BufferGeometry().setIndex(indices);
 const p=new Float32BufferAttribute(positions,3).setUsage(DynamicDrawUsage);
 mesh.geometry.setAttribute('position',p);
 mesh.geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 mesh.geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
 mesh.geometry.translate(-s*.273,-1.625,-.48);
 mesh.name='first-brake-'+s;mesh.frustumCulled=false;
 return {mesh,first,p};
}
const wave=Array.from({length:13},(_,i)=>Math.sin(Math.PI*i/12));
const arc=new Vector3(),cross=new Vector3(),tangent=new Vector3(),axis=new Vector3();
function attach(track,cloth){
 const {mesh,p,first,seam,s}=track;
 cloth.getVertexPosition(seam,tip);
 tip.sub(mesh.position).applyQuaternion(inv.copy(mesh.quaternion).invert());
 tip.y-=.135;
 // A fixed length of loose line fans out sideways on the grass.
 // Solve for the bow from the sum of the twelve section lengths.
 const chord=tip.lengthSq(),length=s<0?1.635:1.47;
 let low=0,high=length*.5;
 for(let k=0;k<10;k++){
  const width=(low+high)*.5;
  let total=0;
  for(let i=1;i<=6;i++){
   const d=width*(wave[i]-wave[i-1]);
   total+=2*Math.sqrt(chord/144+d*d);
  }
  if(total>length)high=width;else low=width;
 }
 // A lateral bow keeps the excess off the knees while the handles rise.
 arc.crossVectors(Y,tangent.copy(tip).applyQuaternion(mesh.quaternion)).normalize()
  .multiplyScalar(s*(low+high)*.5).applyQuaternion(inv);
 for(let i=0;i<=12;i++){
  const u=i/12;
  tangent.copy(tip).addScaledVector(arc,Math.PI*Math.cos(Math.PI*u)).normalize();
  cross.crossVectors(tangent,X).normalize();
  axis.crossVectors(cross,tangent);
  target.copy(tip).multiplyScalar(u).addScaledVector(arc,wave[i]);
  target.y+=.135;
  for(let j=0;j<4;j++){
   const d=j%2?cross:axis,r=j<2?.009:-.009;
   p.setXYZ(first+4*i+j,target.x+r*d.x,target.y+r*d.y,target.z+r*d.z);
  }
 }
 p.clearUpdateRanges();p.addUpdateRange(first*3,156);p.needsUpdate=true;
}
function plant(track,s,height){
 const a=x+s*.218,b=z+s*.126;
 const h=height(a,b),dz=(height(a,b+.18)-height(a,b-.18))/.36;
 track.foot.set(a,h+.13,b);
 track.pitch=-Math.atan(dz);
}
function shot(camera,w,matrix){
 const side=w.side,ratio=camera.aspect,tan=Math.tan(camera.fov*Math.PI/360);
 const half=side?Math.max(1.59,1.39/(ratio*.49)):Math.max(1.84,1.27/ratio);
 const distance=half/tan;
 const yaw=side?1.37:1.39,tilt=.14,dx=Math.sin(yaw),dz=Math.cos(yaw);
 const offset=side?half*ratio*.49:0;
 target.set(1.39+dz*offset,1.24-(side?0:half*w.shift),.53-dx*offset);
 eye.copy(target).addScaledVector(pole.set(dx*Math.cos(tilt),Math.sin(tilt),dz*Math.cos(tilt)),distance);
 camera.up.copy(Y).transformDirection(matrix);
 camera.position.copy(eye.applyMatrix4(matrix));
 camera.lookAt(target.applyMatrix4(matrix));camera.updateMatrixWorld(true);
}
export function firstLift(kit,pivot,cloth,ground){
 const root=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root}),{rig}=actor;
 const holder=new Group();holder.name='first-lift';holder.visible=false;
 for(const child of root.children)if(/glider|motor/.test(child.name))child.visible=false;
 holder.add(root);pivot.add(holder);
 const source=kit.getObjectByName('Canopywing-risers'),stitch=cloth.userData.flat;
 const tracks=rig.sides.map(l=>{
  const s=Math.sign(l.arm.position.x);
  const track=brake(source,s);
  holder.add(track.mesh);
  let nearest=Infinity;
  for(let i=0;i<stitch.count;i++){
   const d=Math.hypot(stitch.getX(i)-x/.82-.54*s,stitch.getZ(i)+1.1);
   if(d<nearest){nearest=d;track.seam=i}
  }
  track.l=l;track.s=s;track.foot=new Vector3();
  return track;
 });
 const original=actor.coat.material;
 let base=0;
 function height(a,b){
  tip.set(a,0,b).applyMatrix4(pivot.matrixWorld).normalize();
  return tip.multiplyScalar(ground.radiusAt(tip.toArray(normal))).applyMatrix4(m).y;
 }
 const normal=[0,0,0];
 function draw(w,camera,quiet,player){
  if(!holder.visible){
   m.copy(pivot.matrixWorld).invert();
   base=height(x,z);
   for(const track of tracks)plant(track,track.s,height);
   for(const part of [actor.coat,...actor.skinMeshes]){
    if(part.material.name==='actor-cloth')part.material=player?.coat?.material||original;
   }
   holder.visible=true;
  }
  const t=quiet?2.22:w.clock;
  const dip=ease(t/.39),jump=ease((t-.39)/.63),load=ease((t-.96)/.32),settle=ease((t-1.28)/.61);
  const strain=load-settle;
  const sway=quiet?0:Math.sin(t*3.9)*settle;
  const lean=.47+.35*dip-.64*jump-.37*load+.31*settle;
  root.position.set(x+.062*dip-.05*jump,base-.14-.21*dip+.295*jump-.09*load+.063*settle,z+.054*dip-.125*load+.045*settle);
  rig.chest.rotation.set(lean,.09*dip-.15*jump+.12*settle,-.08*dip+.1*jump);
  rig.head.rotation.set(.30-.72*ease((t-.29)/.53)-.15*strain+.17*settle,.19-.33*jump+.12*settle,-.04+.11*strain);
  rig.wrap?.(rig.head.rotation.x);
  rig.eyes.morphTargetInfluences[0]=0;
  rig.eyes.morphTargetInfluences[1]=.969*ease((t-.38)/.06)*(1-ease((t-.44)/.08));
  express(rig,t,.64*jump,.19-.28*jump,.1,strain,0,quiet);
  rig.face.morphTargetInfluences[2]=-.33*dip+.76*settle;
  for(const chain of rig.ties)for(let j=0;j<chain.length;j++){
   const gust=ease((t-.18-j*.031)/.4);
   chain[j].rotation.set((j===0?.37+.62*gust:.034)-.075*j*gust+(quiet?0:.062*gust*Math.sin(10*t-j*.88)),0,-.045*gust);
  }
  for(const track of tracks){
   const {s,l,mesh,foot}=track;
   target.subVectors(foot,root.position);
   reach(l.leg.position,target,pole.set(.26*s,0,1),l.leg,l.knee,.39,.4);
   l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert()
    .multiply(up.setFromAxisAngle(X,track.pitch));
   const local=t-(s<0?.075:0);
   const fly=ease((local-.15)/.68),flinch=ease((local-.61)/.37);
   const curl=ease((local-.89)/.15);
   const grip=mesh.position;
   grip.set(x+s*(.35+.076*(fly-flinch)-.029*load),base+.048+1.139*fly+.21*load-.162*settle+.045*s*fly+.011*sway,
    z+.68-.087*flinch-.112*load+.045*settle);
   mesh.quaternion.setFromAxisAngle(X,Math.PI*.5*(1-ease((local-.15)/.46))-.54*flinch-.2*load+.16*settle);
   attach(track,cloth);
   shoulder.copy(l.arm.position).applyQuaternion(rig.chest.quaternion).add(rig.chest.position);
   // Miss below the rising toggles. Lead with open fingers, then seat
   // the padded palm and pull back through the planted heels.
   const chase=1-flinch;
   target.copy(grip);
   target.y+=(.67-.295*dip-.75*fly)*chase;
   target.z-=(.31-.158*dip)*chase;
   target.x+=s*((.069+.136*flinch)*chase-.002*curl);
   up.setFromAxisAngle(X,-Math.PI/2+.98*chase-.45*chase*fly-.54*flinch-.2*load+.16*settle);
   target.sub(root.position).addScaledVector(tip.set(0,.046,0).applyQuaternion(up),1);
   reach(shoulder,target,pole.set(.48*s,-.88,-.5),l.arm,l.elbow,.32,.32);
   joint.copy(l.arm.quaternion);
   l.arm.quaternion.premultiply(inv.copy(rig.chest.quaternion).invert());
   l.hand.quaternion.copy(joint).multiply(l.elbow.quaternion).invert().multiply(up);
   const bend=.79-1.03*curl;
   l.knuckle.rotation.z=s*bend;l.tip.rotation.z=1.26*s*bend;
   // Settle the thumb against the shaft, clear of the closing fingertips.
   l.thumb.rotation.z=s*.17*(curl-1);
  }
  holder.updateMatrixWorld(true);
  shot(camera,w,pivot.matrixWorld);
 }
 return {actor,holder,tracks,draw,dispose(){
  holder.removeFromParent();
  for(const track of tracks)track.mesh.geometry.dispose();
  disposeExplorerSkin(actor);
 }};
}
