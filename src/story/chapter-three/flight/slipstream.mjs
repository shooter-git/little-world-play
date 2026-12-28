// Two tip vortices share one dynamic strip. Sample the bent fabric seam,
// keeping previous points in world space. Only high-load turns leave mist.
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,Vector3,DoubleSide,DynamicDrawUsage} from '../../../../vendor/three.module.min.js';
const N=22,rate=1/60;
function make(){
 const g=new BufferGeometry(),indices=[],colors=[];
 const tips=[];
 for(let side=0;side<2;side++){
  const samples=[];
  for(let i=0;i<N;i++){
   samples.push(new Vector3());
   const n=colors.length/4;
   colors.push(.47,.85,.99,0,1,1,.94,0,.69,.97,1,0);
   if(i<N-1)indices.push(n,n+1,n+3,n+3,n+1,n+4,n+1,n+2,n+4,n+4,n+2,n+5);
  }
  tips.push({samples,at:new Vector3(),last:new Vector3()});
 }
 g.setAttribute('position',new Float32BufferAttribute(new Float32Array(colors.length/4*3),3).setUsage(DynamicDrawUsage));
 g.setAttribute('color',new Float32BufferAttribute(colors,4).setUsage(DynamicDrawUsage));
 g.setIndex(indices);
 const mat=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false});
 mat.forceSinglePass=true;
 const mesh=new Mesh(g,mat);
 mesh.name='Lift at the tips';mesh.frustumCulled=false;mesh.renderOrder=4;
 return {mesh,tips,axis:new Vector3(),view:new Vector3(),first:0,count:0,carry:0,power:0};
}
function edge(mesh){
 const g=mesh.geometry;
 if(g.userData.seam)return g.userData.seam;
 const p=g.attributes.position;
 let a=0,b=0;
 for(let i=1;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  if(x<p.getX(a)||x===p.getX(a)&&z<p.getZ(a))a=i;
  if(x>p.getX(b)||x===p.getX(b)&&z<p.getZ(b))b=i;
 }
 return g.userData.seam=[a,b];
}
export function followTips(actor,scene,camera,dt,day,hidden){
 const f=actor.flightMotion;
 if(!f?.active||hidden||actor.deployment<.98||actor.distantWing||!actor.root.visible){
  if(actor.draft){actor.draft.mesh.visible=false;actor.draft.count=actor.draft.power=0;}
  return;
 }
 const load=Math.max(0,Math.min(1,(Math.abs(f.bank)-.095)*2.6));
 if(!actor.draft&&!load)return;
 if(!actor.draft){actor.draft=make();scene.add(actor.draft.mesh);}
 const r=actor.draft,{mesh,tips,axis,view}=r;
 mesh.visible=false;
 const fabric=f.gear?actor.paraglider.children[0]:actor.glider.children[0];
 if(!fabric.visible||r.gear!==f.gear){r.gear=f.gear;r.count=0;r.power=0;}
 if(!fabric.visible)return;
 r.power+=(load-r.power)*(1-Math.exp(-dt*(load>r.power?10:7)));
 if(r.power<.015){r.count=0;return;}
 fabric.updateWorldMatrix(true,false);
 const p=fabric.geometry.attributes.position,seam=edge(fabric);
 for(let i=0;i<2;i++){
  const t=tips[i];
  t.at.fromBufferAttribute(p,seam[i]).applyMatrix4(fabric.matrixWorld);
  if(t.at.distanceToSquared(t.last)>16)r.count=0;
 }
 if(!r.count){
  for(const t of tips){t.last.copy(t.at);t.samples[0].copy(t.at);}
  r.count=1;r.first=0;r.carry=0;return;
 }
 const elapsed=r.carry+dt;
 for(let s=rate;s<=elapsed+1e-9;s+=rate){
  r.first=(r.first+1)%N;r.count=Math.min(N,r.count+1);
  for(const t of tips)t.samples[r.first].lerpVectors(t.last,t.at,(s-r.carry)/dt);
 }
 r.carry=elapsed%rate;if(rate-r.carry<1e-9)r.carry=0;
 const {position,color}=mesh.geometry.attributes;
 let j=0;
 for(let side=0;side<2;side++){
  const t=tips[side];
  t.last.copy(t.at);
  const pull=r.power*(1+(side?1:-1)*f.bank*.6);
  for(let i=0;i<N;i++){
   const k=Math.min(i,r.count-1),q=(r.first+N-k)%N;
   const a=i?t.samples[q]:t.at;
   const b=t.samples[i+1<r.count?(q+N-1)%N:q];
   const u=i/(N-1);
   axis.subVectors(a,b).cross(view.subVectors(camera.position,a)).normalize().multiplyScalar((.018+u*.12)*pull);
   position.setXYZ(j,a.x-axis.x,a.y-axis.y,a.z-axis.z);
   position.setXYZ(j+1,a.x,a.y,a.z);
   position.setXYZ(j+2,a.x+axis.x,a.y+axis.y,a.z+axis.z);
   color.setW(j+1,i>=r.count-1?0:Math.min(1,.8*pull*(1-u)**1.4));
   j+=3;
  }
 }
 position.needsUpdate=color.needsUpdate=true;
 mesh.material.color.setScalar(.18+.82*day);
 mesh.visible=r.count>=3;
}
export function forgetTips(actor){
 const m=actor.draft?.mesh;
 if(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();actor.draft=null;}
}
