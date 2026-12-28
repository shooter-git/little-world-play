// A single breath after the crossing. Local presentation, no quest or save writes.
import {Vector3,Matrix4,MeshStandardMaterial,MeshBasicMaterial,BufferGeometry,Float32BufferAttribute,Mesh,DoubleSide,DynamicDrawUsage} from '../../../../vendor/three.module.min.js';
import {waveHeight,OCEAN_RADIUS} from '../../../world/terrain/ocean.mjs';
import {sampleSurface} from '../../../world/world-data.mjs';
import {COAST} from '../../../world/coast-data.mjs';
import {CRESCENT} from './crescent-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
const V=Vector3;
const smooth=x=>x<0?0:x>=1?1:x*x*(3-2*x);
const rise=t=>smooth((t-.18)/1.57)*(1-smooth((t-2.83)/1.92));
export function exhale(rate){
 // Two soft filters over the same noise pulse. A short wet click at the lips.
 const pcm=new Float32Array(Math.ceil(.81*rate));
 let seed=87352,air=0,deep=0;
 const a=1-Math.exp(-9900/rate),b=1-Math.exp(-2100/rate);
 for(let i=0;i<pcm.length-1;i++){
  const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  air+=a*(seed/2147483648-1-air);deep+=b*(air-deep);
  const gust=smooth(t/.043)*Math.exp(-5.84*t)*(1-smooth((t-.61)/.19));
  pcm[i]=gust*(air-deep*.59+.13*Math.sin(990*t-442*t*t))+.12*Math.exp(-45*t)*Math.sin(2800*t+10400*t*t);
 }
 return pcm;
}
// Articulated source islands are contiguous even after meshopt compression.
// Bend the blade progressively from its shoulder, with the tip lagging the wrist.
function rig(model,material){
 const g=model.geometry,{position,normal:packed}=g.attributes,rest=position.array.slice();
 // The exporter pads quantized normals to an eight-byte stride.
 const normal=new Float32BufferAttribute(new Float32Array(position.count*3),3);
 for(let i=0;i<normal.count;i++)normal.setXYZ(i,packed.getX(i),packed.getY(i),packed.getZ(i));
 const base=normal.array.slice();
 g.setAttribute('normal',normal);
 const {neck,port,starboard}=model.userData.regions;
 position.setUsage(DynamicDrawUsage);normal.setUsage(DynamicDrawUsage);
 model.material.dispose();model.material=material;
 model.frustumCulled=false;
 const curl=new Float32Array(position.count);
 for(let i=port;i<position.count;i++)curl[i]=smooth((Math.abs(rest[3*i])-.51)/1.09);
 return (t,head,quiet)=>{
  const size=quiet?.48:1;
  const pulse=t*3.75-.7;
  const pitch=-.63*head+.083*Math.cos(pulse)*size;
  const c=Math.cos(pitch),s=Math.sin(pitch);
  for(let i=neck;i<port;i++){
   const j=i*3,y=rest[j+1]+.044,z=rest[j+2]-.442,ny=base[j+1],nz=base[j+2];
   position.setY(i,y*c-z*s-.044);position.setZ(i,z*c+y*s+.442);
   normal.setY(i,ny*c-nz*s);normal.setZ(i,nz*c+ny*s);
  }
  for(const sign of [-1,1]){
   const end=sign<0?starboard:position.count,phase=pulse+sign*.083;
   const back=smooth((Math.sin(phase)+.49)/1.38);
   const stroke=.12+.88*size*back;
   const pull=-.11+.29*size*Math.cos(phase);
   const start=sign<0?port:starboard;
   let last=-1,cs,sn,cb,sb;
   for(let i=start;i<end;i++){
    const j=i*3,k=curl[i];
    if(k!==last){
     const yaw=sign*stroke*(.86+.49*k),angle=sign*(pull-.11*k*size*Math.sin(phase));
     last=k;cs=Math.cos(yaw);sn=Math.sin(yaw);cb=Math.cos(angle);sb=Math.sin(angle);
    }
    const x=rest[j]-.427*sign,y=rest[j+1]+.066,z=rest[j+2]-.4;
    const u=x*cb-y*sb;
    position.setXYZ(i,.427*sign+u*cs+z*sn,y*cb+x*sb-.066,.4+z*cs-u*sn);
    const nx=base[j],ny=base[j+1],nz=base[j+2],v=nx*cb-ny*sb;
    normal.setXYZ(i,v*cs+nz*sn,ny*cb+nx*sb,nz*cs-v*sn);
   }
  }
  position.needsUpdate=normal.needsUpdate=true;
 };
}
const flanks=52,drops=31;
function surface(scene){
 const geo=new BufferGeometry(),indices=[],count=flanks*4+drops*7;
 const p=new Float32BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage);
 const col=new Float32BufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage);
 for(let i=0;i<flanks*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3);
 for(let j=flanks*4;j<count;j+=7)for(let k=0;k<6;k++)indices.push(j,j+k+1,j+1+(k+1)%6);
 geo.setAttribute('position',p);geo.setAttribute('color',col);geo.setIndex(indices);
 const mat=new MeshBasicMaterial({transparent:true,vertexColors:true,side:DoubleSide,depthWrite:false});
 mat.forceSinglePass=true;
 const foam=new Mesh(geo,mat);foam.visible=false;foam.name='A breath of air';foam.frustumCulled=false;foam.renderOrder=4;scene.add(foam);
 const sample=[],d=new V(),right=new V(),vertical=new V(),center=new V();
 return {foam,draw(t,root,day,quiet,time,camera){
  const q=t-1.91;
  foam.visible=t>.87&&t<5;
  if(!foam.visible)return;
  mat.color.setScalar(.19+.81*day);
  const r1=smooth((t-1.03)/.72)*(1-smooth((t-3)/1.32));
  for(let i=0;i<flanks;i++){
   const ring=i<32,a=2*Math.PI*i/(ring?32:20),run=t*.93+a*3;
   const swell=ring?1.03+.076*Math.sin(run):.19+Math.max(0,q)*.81;
   const power=ring?r1:smooth(q/.27)*(1-smooth((q-1.25)/1.54));
   for(let j=0;j<4;j++){
    const h=a+(j%2)*(ring?.201:.319),r=swell+(.066+.041*Math.sin(h*4+t*9))*(j>>1);
    d.set(.65*r*Math.sin(h),0,(ring?0:.87)+.79*r*Math.cos(h)).applyQuaternion(root.quaternion).add(root.position);
    d.setLength(OCEAN_RADIUS+.018+waveHeight(d.toArray(sample),time));
    const ix=i*4+j;
    p.setXYZ(ix,d.x,d.y,d.z);
    col.setXYZW(ix,.76,1,.94,power*(j<2?.79:0)*(.54+.46*Math.sin(run+i*1.51)));
   }
  }
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  vertical.set(0,1,0).applyQuaternion(camera.quaternion);
  for(let i=0;i<drops;i++){
   const k=i*.618%1,u=Math.max(0,Math.min(1,(q-.32*k)/(.28+.32*k))),f=4*u*(1-u),w=(.033+.089*k)*f;
   const drift=.1*u+.29*u*Math.sin(i*81),z=.936+.26*u+.23*u*Math.cos(i*17);
   center.set(drift,.503+(.36+.38*k)*u,z).applyQuaternion(root.quaternion).add(root.position);
   for(let j=0;j<7;j++){
    const a=j*Math.PI/3,ix=flanks*4+i*7+j;
    d.copy(center);
    if(j)d.addScaledVector(right,w*Math.cos(a)).addScaledVector(vertical,w*Math.sin(a));
    p.setXYZ(ix,d.x,d.y,d.z);col.setXYZW(ix,1,.986,.91,j||quiet?0:f*.42);
   }
  }
  p.needsUpdate=col.needsUpdate=true;
 },dispose(){scene.remove(foam);geo.dispose();mat.dispose()}};
}
export async function loadCrescent(loader,scene){
 return mountCrescent(await loadSculpture(loader,CRESCENT,'crescent.task'),scene);
}
export function mountCrescent(root,scene){
 const near=root.getObjectByName('crescent-near'),far=root.getObjectByName('crescent-far');
 const mat=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.38});
 const sculpt=rig(near,mat),small=rig(far,mat),wash=surface(scene);
 root.visible=false;root.name='Crescent';scene.add(root);
 const origin=new V(),ahead=new V(),axis=new V(),up=new V(),side=new V(),test=new V(),matrix=new Matrix4(),a=[];
 const cove=new V(...COAST.cove).multiplyScalar(OCEAN_RADIUS),outer=new V(...COAST.markers[1]).multiplyScalar(OCEAN_RADIUS);
 let epoch,carried=false,pending=false,delay=0,seen=false,t=0,active=false;
 function stage(pos,camera){
  up.copy(pos).normalize();camera.getWorldDirection(ahead);ahead.projectOnPlane(up).normalize();
  axis.crossVectors(ahead,up).normalize();
  // Test the whole swim line before surfacing. At the beach prefer the
  // outgoing channel over surfacing behind a player looking inland.
  for(const step of [0,.23,-.23]){
   test.copy(ahead).applyAxisAngle(up,step);
   origin.copy(pos).addScaledVector(test,5.4).setLength(OCEAN_RADIUS);
   axis.crossVectors(test,up).normalize();
   let clear=true;
   for(let i=-4;i<=4;i++){
    test.copy(origin).addScaledVector(axis,i).normalize();
    if(sampleSurface(test.toArray(a))>-1.85){clear=false;break}
    for(const n of COAST.markers)if(test.dot(side.fromArray(n))>.999958)clear=false;
   }
   if(clear)return true;
  }
  return false;
 }
 return {root,update(s,local,pos,camera,o,dt,time,day){
  const board=!!(local.sail?.active||local.sail?.parked);
  if(epoch!==s.epoch){epoch=s.epoch;seen=active=pending=false;carried=board}
  const inBay=pos.distanceToSquared(cove)<33**2||pos.distanceToSquared(outer)<28**2;
  if(!board&&carried&&!seen&&s.chapterOne?.sailStage===3&&inBay){pending=true;delay=.62}
  carried=board;
  if(board||!inBay||local.departureCabin||local.diving)pending=false;
  if(!inBay)seen=false;
  root.visible=wash.foam.visible=false;
  if(o.map||o.reel||o.obscured)return;
  if(pending&&(delay-=dt)<=0){
   if(stage(pos,camera)){pending=false;active=true;seen=true;t=0}
   else delay=.45;
  }
  if(!active)return;
  if((t+=dt)>5.9||pos.distanceToSquared(origin)>24**2||board){active=false;return}
  const high=rise(t),look=smooth((t-.88)/.93)*(1-smooth((t-2.44)/1.05));
  up.copy(origin).addScaledVector(axis,(t-2.13)*.91).normalize();
  root.position.copy(up).multiplyScalar(OCEAN_RADIUS);
  root.position.setLength(OCEAN_RADIUS+waveHeight(root.position.toArray(a),time)-1.33+1.213*high);
  ahead.copy(axis).projectOnPlane(up).normalize();
  side.crossVectors(up,ahead).normalize();
  root.quaternion.setFromRotationMatrix(matrix.makeBasis(side,up,ahead));
  root.rotateX(-.32*Math.cos(t*.79)*(.99-high));
  root.visible=true;
  near.visible=camera.position.distanceToSquared(root.position)<17**2;
  far.visible=!near.visible;
  (near.visible?sculpt:small)(t,look,o.reducedMotion);
  mat.emissive.setRGB(.024,.026,.018).multiplyScalar(.25+.75*day);
  if(t>=1.91&&t-dt<1.91)o.knock?.(exhale,1,'cove-breath');
  wash.draw(t,root,day,o.reducedMotion,time,camera);
 },dispose(){scene.remove(root);near.geometry.dispose();far.geometry.dispose();mat.dispose();wash.dispose()}};
}
