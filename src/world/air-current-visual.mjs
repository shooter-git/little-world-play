import * as T from '../../vendor/three.module.min.js';
import {AIR_CURRENTS,currentStrength} from './air-currents.mjs';
import {WORLD_RADIUS,sampleSurface,tangentBasis,offsetNormal} from './world-data.mjs';
import {dyes,blade} from '../art/zephyr-art.mjs';

const {sin,cos,PI}=Math,steps=22,lanes=5,span=steps*lanes*6;
const clamp=x=>Math.max(0,Math.min(1,x));
function windfall(){
 const g=new T.BufferGeometry(),raw=atob(blade),ink=dyes.map(c=>new T.Color('#'+c));
 const points=[],color=[],indices=[],coarse=[];
 for(let k=0;k<raw.length;k+=4){
  for(let j=0;j<3;j++)points.push((raw.charCodeAt(k+j)-128)/[475,300,670][j]);
  color.push(...ink[raw.charCodeAt(k+3)].toArray());
  const i=k/4;
  if(i>=9&&i%9)indices.push(i-10,i-9,i,i-10,i,i-1);
  if(raw.length>216&&i>=27&&Math.floor(i/9)%3===0&&i%9&&i%9%2===0)
   coarse.push(i-29,i-27,i,i-29,i,i-2);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 // Pack both draw ranges into one buffer. All six instances reuse the attributes.
 g.setIndex(indices.concat(coarse));
 return {g,full:indices.length,low:coarse.length};
}
// Tapered translucent strokes, a broad cool wash and a narrow sunlit edge.
// Both edges fade to zero before a stroke circles to the foot of the column.
function stream(warm){
 const g=new T.BufferGeometry(),idx=[],colors=[];
 const tint=warm?[1,.32,.06]:[.018,.46,.72];
 const channels=[[...tint,0],[...tint,.50],[1,.99,.71,.94],[.97,1,.94,.23],[.89,1,1,.59],[1,1,1,0]];
 for(let k=0;k<4;k++)for(let j=0;j<=steps;j++){
  for(let i=0;i<=lanes;i++){
   const id=colors.length/4;
   colors.push(...channels[i]);
   if(j&&i)idx.push(id-7,id-6,id,id-7,id,id-1);
  }
 }
 g.setIndex(idx);
 for(const [name,values,size] of [['color',colors,4],['position',new Float32Array(colors.length/4*3),3]])
  g.setAttribute(name,new T.Float32BufferAttribute(values,size).setUsage(T.DynamicDrawUsage));
 const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});
 m.forceSinglePass=true;
 const mesh=new T.Mesh(g,m);mesh.name='Zephyr';mesh.renderOrder=3;
 g.boundingSphere=new T.Sphere(new T.Vector3(0,26,0),49);
 return {mist:mesh,channels};
}
const edge=[-1,-.53,-.24,.14,.41,1],starts=[0,.46,.16,.63];
function drawStrokes(group,time,n,far){
 const {zone,mist,channels}=group,g=mist.geometry,{position:p,color:c}=g.attributes;
 g.setDrawRange(0,n*span);
 let v=0;
 for(let k=0;k<n;k++){
  const q=(time*(k<2?.073:.052)+starts[k])%1;
  const high=k>=2,ridge=zone.kind==='ridge',bank=ridge&&!high;
  const range=high?(ridge?39:57):bank?43:30;
  const phase=k*2.04+time*.36;
  for(let j=0;j<=steps;j++){
   const t=j/steps,u=q-.31+.63*t;
   const fade=(high?1-far:1)*clamp(u*5)*clamp((1-u)*5)*clamp(q*8)*clamp((1-q)*8);
   const curl=phase+t*(high?3.9:4.3)+.27*sin(5*t+phase);
   // Copperwind rises up the exposed side of the bluff. Catch the air
   // below the crest, then let it roll over the lip into the high spiral.
   const bend=bank?(.8*sin(curl)+.39-.31*k):curl;
   const x=cos(bend),z=sin(bend);
   const r=zone.radius*(.223+.042*cos(6*t+phase)+.02*k);
   const y=(high?11:bank?-18:1)+range*clamp(u);
   const taper=sin(PI*t)**.68, width=taper*(1.44+.43*sin(t*7+k));
   for(let i=0;i<=lanes;i++){
    const w=width*(edge[i]+.088*sin(t*12+phase+i*.71));
    p.setXYZ(v,(bank?4.4*(1-clamp(u*1.45)):0)+x*(r+w*.55)+z*w*.6,y+w,z*(r+w*.55)-x*w*.6);
    c.setW(v++,channels[i][3]*fade*taper);
   }
  }
 }
 p.needsUpdate=c.needsUpdate=true;
}
export function createAirCurrentVisual(scene){
 const {g,full,low}=windfall(),groups=[];
 const leafMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 for(const zone of AIR_CURRENTS){
  let base=Math.max(0,sampleSurface(zone.normal));
  for(const radius of [.2,.4,.5])for(let i=0;i<16;i++)
   base=Math.max(base,sampleSurface(offsetNormal(zone.normal,cos(i*PI/8)*zone.radius*radius,sin(i*PI/8)*zone.radius*radius)));
  const root=new T.Group(),up=new T.Vector3().fromArray(zone.normal),basis=tangentBasis(zone.normal);
  root.position.copy(up).multiplyScalar(WORLD_RADIUS+base+2);
  root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().fromArray(basis.right),up,new T.Vector3().fromArray(basis.forward).negate()));
  const {mist,channels}=stream(zone.kind==='geothermal');
  const leafGeometry=new T.BufferGeometry();
  leafGeometry.setIndex(g.index);
  leafGeometry.setAttribute('position',g.attributes.position);
  leafGeometry.setAttribute('color',g.attributes.color);
  const leaves=new T.InstancedMesh(leafGeometry,leafMaterial,12);
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  leaves.boundingSphere=new T.Sphere(new T.Vector3(0,24,0),34);
  root.add(mist,leaves);scene.add(root);groups.push({root,mist,channels,leaves,zone,offset:groups.length*3.77});
 }
 const dummy=new T.Object3D();
 function update(playerPosition,time,mapBlend,profile,reducedMotion=false,clocks=false){
  const density=clamp(profile?.weatherDensity??1);
  for(const group of groups){
   const {root,mist,leaves,zone}=group;
   const dist=root.position.distanceTo(playerPosition);
   const limit=zone.kind==='pass'?128:190;
   if(mapBlend>=.2||dist>=limit){root.visible=false;continue;}
   const strength=currentStrength(zone,time);
   root.visible=strength>.3;
   if(!root.visible)continue;
   const power=clamp((strength-.3)/4)*clamp((limit-dist)/47);
   // Keep the two lower brush marks legible from the air. Small leaves
   // fade out over a long approach before their instance count drops.
   const far=clamp((dist-48)/44);
   mist.material.opacity=power*.91;
   const clock=time*(reducedMotion?.35:1)+group.offset;
   drawStrokes(group,clock,far===1?2:density<.55?3:4,far);
   // The launch and saddle carry pale seed parachutes instead of copper
   // leaves once the local kit arrives. Strokes remain as a distance cue.
   const seeded=clocks&&(zone.id==='clover-ridge'||zone.id==='survey-lift');
   leaves.visible=!seeded&&(zone.kind!=='pass'||far<1);
   if(!leaves.visible)continue;
   if(low&&dist>39)leaves.geometry.setDrawRange(full,low);
   else leaves.geometry.setDrawRange(0,full);
   leaves.count=far===1?4:Math.max(4,Math.round(12*density));
   for(let i=0;i<leaves.count;i++){
    const phase=i*2.399,angle=phase+clock*(.38+.08*cos(phase));
    const q=(i*.38197+clock*(.07+.012*sin(phase)))%1;
    const r=zone.radius*(.22+.14*sin(phase+clock*.37));
    dummy.position.set(cos(angle)*r,1+q*48,sin(angle)*r);
    dummy.rotation.set(.36+.74*sin(phase+clock),angle+.6*sin(clock*2.5+phase),.91*cos(phase+clock*1.42));
    dummy.scale.setScalar((1.08+.19*sin(phase))*power*(i>=4||zone.kind==='pass'?1-far:1)*clamp(q*10)*clamp((1-q)*8));
    dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
   }
   leaves.instanceMatrix.needsUpdate=true;
  }
 }
 return {update,groups};
}
