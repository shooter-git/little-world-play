import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Vector3} from './vendor/three.module.min.js';
import {OCEAN_RADIUS,waveHeight} from './ocean.mjs';

const worldPoint=[0,0,0];
export function sailSwell(n,time){
 for(let i=0;i<3;i++)worldPoint[i]=n[i]*OCEAN_RADIUS;
 return waveHeight(worldPoint,time);
}

// Two deterministic poses share a canvas across all riders. The sewn edges
// stay on the mast, foot, battens and leech. The pennant flies independently.
export function dressRig(mesh){
 const geometry=mesh.geometry,p=geometry.attributes.position;
 const dp=[];
 const flying=mesh.name==='sunskate'||mesh.name==='sunskate-far';
 const count=p.count;
 for(let i=0;i<count;i++){
  const y=p.getY(i),z=p.getZ(i);
  if(flying){
   const weight=y>2.99&&z<-.04?Math.min(1,(-z-.04)*1.15):0;
   dp.push(.133*weight,.07*weight,0);
  }else{
   const v=Math.min(1,Math.max(0,(y-.42)/2.78));
   const width=.041+1.69*(1-v)**.76;
   const u=Math.max(0,Math.min(1,(.24-.20*(y-1.3)/1.95-z)/width));
   dp.push(.054*Math.sin(u*Math.PI)*Math.sin(4*Math.PI*v),0,0);
  }
 }
 geometry.morphAttributes.position=[new Float32BufferAttribute(dp,3)];
 geometry.morphTargetsRelative=true;
 geometry.computeBoundingSphere();
 mesh.updateMorphTargets();
}

export function setRig(b,small,time,effort,quiet){
 b.frame.visible=b.sail.visible=!small;b.far.visible=b.cloth.visible=small;
 const wind=quiet?0:Math.sin(time*2.3)*.65+Math.cos(time*3.11)*.35;
 (small?b.cloth:b.sail).morphTargetInfluences[0]=wind*(.34+.66*effort);
 (small?b.far:b.frame).morphTargetInfluences[0]=quiet?0:Math.sin(time*5.32)*.8+.2*wind;
}

// One transparent draw per moving board. Two breaking crests and a
// softer trailing line follow the swell and the local planetary curvature.
const sections=28,point=new Vector3();
export function createWake(){
 const geometry=new BufferGeometry(),indices=[],colors=[];
 for(let k=0;k<4;k++){
  for(let i=0;i<=sections;i++){
   const t=i/sections,j=colors.length/4;
   const alpha=(1-t)**1.25*(k<2?.84:.62)*Math.min(1,t*13)*(.56+.44*Math.sin(i*1.76+2.2*k));
   colors.push(.55,.91,1,alpha,1,1,.98,alpha*.83,.74,1,1,0);
   if(i<sections)indices.push(j,j+1,j+3,j+3,j+1,j+4,j+1,j+2,j+4,j+4,j+2,j+5);
  }
 }
 geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(colors.length/4*3),3));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,4));
 geometry.setIndex(indices);
 const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false});
 material.forceSinglePass=true;
 const wake=new Mesh(geometry,material);
 wake.renderOrder=3;wake.frustumCulled=false;wake.name='Sunskate wake';
 return wake;
}
export function trail(b,s,time,quiet){
 const wake=b.wake;
 wake.visible=s.active&&s.speed>1&&s.hop<.08;
 if(!wake.visible)return;
 const speed=Math.min(1,s.speed/15),length=1.6+speed*4,bank=s.bank||0;
 wake.material.opacity=Math.min(1,(s.speed-1)/6)*(1-s.hop/.08);
 const p=wake.geometry.attributes.position;
 for(let k=0,j=0;k<4;k++){
  const side=k%2?1:-1;
  for(let i=0;i<=sections;i++){
   const t=i/sections,z=-t*length-(k<2?0:1);
   const phase=t*21+k*1.324-(quiet?0:time*4.3);
   const froth=.034*Math.sin(phase)+.019*Math.cos(phase*2.37);
   const x=side*((k<2?.41:.19)+t*(k<2?1.27:.81)+froth)-bank*t*t*1.7;
   point.set(x,0,z).applyQuaternion(b.root.quaternion).add(b.root.position);
   const level=OCEAN_RADIUS-point.length()+waveHeight(point.toArray(worldPoint),time)+.014;
   const span=side*(.064+.16*t+froth);
   p.setXYZ(j++,x-span*.3,level,z);
   p.setXYZ(j++,x,level+.032+froth*.55,z);
   p.setXYZ(j++,x+span,level,z);
  }
 }
 p.needsUpdate=true;
}
