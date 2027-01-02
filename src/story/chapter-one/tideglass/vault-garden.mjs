import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
import * as T from '../../../../vendor/three.module.min.js';
import {DEEP_REEF,landscapePoint} from '../../../world/terrain/living-landscape.mjs';

// One surface treatment for each near/far pair. No refraction buffer,
// transparent polygons or local lights are needed for the bright tips.
function paint(clock,hero,form){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.73});
 const isFan=form==='seaFan';
 const current={value:form==='garden'?0:form==='seaLace'?.116:.055};
 mat.customProgramCacheKey=()=>isFan?'fan-garden-1':'sea-garden-1';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{tideTime:clock,current,swimmer:hero});
  s.vertexShader=(isFan?'#define PAIRED_FAN\nattribute vec2 growth;\n':'')+'uniform float current,tideTime;uniform vec3 swimmer;varying float wetTip;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float phase=dot(base,vec3(.32,-.41,.27));
   wetTip=smoothstep(.16,.97,position.y);
   // The eight paired fans share one bed with the plates. Grow toward
   // the clear side of the bed without changing the authored root matrix.
   #ifdef PAIRED_FAN
   if(position.y>.06){
    vec2 away=growth;
    float rise=smoothstep(.06,.44,position.y);
    transformed.xz+=away*rise*(.30-min(.0,dot(away,position.xz))*.84);
   }
   #endif
   if(tideTime>0. && current>0. && position.y>.18){
    float w=smoothstep(.18,1.42,position.y);
    vec3 nearBody=base-swimmer;
    float pulse=1.-smoothstep(.5,9.,dot(nearBody,nearBody));
    float angle=phase+tideTime*1.25-.68*position.y;
    transformed.xz+=w*current*(vec2(sin(angle),.75*cos(.81*angle))+
      pulse*vec2(dot(nearBody,instanceMatrix[0].xyz),dot(nearBody,instanceMatrix[2].xyz))*.86);
   }
  `);
  s.fragmentShader='varying float wetTip;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float bright=smoothstep(.38,.94,max(vColor.g,vColor.b));
   float amber=smoothstep(.26,.85,vColor.r)*smoothstep(.065,.34,vColor.g);
   outgoingLight+=wetTip*amber*vec3(.31,.118,.026);
   outgoingLight+=diffuseColor.rgb*(.105+wetTip*(.19+.56*bright));
   #include <opaque_fragment>
  `);
 };
 return mat;
}

export function bedBatch(parent,mesh,far,clock,hero,plates){
 const form=mesh.userData.form,cap=mesh.count;
 const poses=mesh.instanceMatrix.array.slice(),ink=mesh.instanceColor.array.slice();
 const material=mesh.material=paint(clock,hero,form);
 const near=new T.InstancedMesh(mesh.geometry,material,cap);
 mesh.geometry=far;near.name=mesh.name+' · crown';near.receiveShadow=true;
 near.userData.bed=far;
 near.visible=false;parent.add(near);
 const pose=new T.Matrix4(),tone=new T.Color(),last=new T.Vector3();
 // Store each bend in the colony's own horizontal frame, so the two
 // resolutions and camera angles give exactly the same clearance.
 const growth=form==='seaFan'?new Float32Array(cap*2):null;
 if(growth){
  for(const m of [near,mesh]){
   m.geometry.setAttribute('growth',new T.InstancedBufferAttribute(new Float32Array(cap*2),2).setUsage(T.DynamicDrawUsage));
  }
  const q=new T.Vector3(),delta=new T.Vector3(),side=new T.Vector3(),forward=new T.Vector3();
  for(let i=0;i<cap;i++){
   mesh.getMatrixAt(i,pose);
   q.setFromMatrixPosition(pose);
   side.setFromMatrixColumn(pose,0);
   forward.setFromMatrixColumn(pose,2).normalize();
   const footprint=side.length()*.44;side.normalize();
   let worst=0;
   for(const {matrix} of plates){
    delta.setFromMatrixPosition(matrix).sub(q);
    const overlap=footprint+.56*Math.hypot(matrix.elements[0],matrix.elements[1],matrix.elements[2])-delta.length();
    if(overlap<=worst)continue;
    const x=-side.dot(delta),y=-forward.dot(delta),r=Math.max(.001,Math.hypot(x,y));
    growth[i*2]=x/r;growth[i*2+1]=y/r;worst=overlap;
   }
  }
 }
 const state=new Uint8Array(cap),range=new Float32Array(cap),chosen=new Uint8Array(cap);
 const bounds=mesh.boundingSphere.clone(),sphere=new T.Sphere();
 if(!far.boundingSphere)far.computeBoundingSphere();
 for(let i=0;i<cap;i++){
  mesh.getMatrixAt(i,pose);bounds.union(sphere.copy(far.boundingSphere).applyMatrix4(pose));
 }
 bounds.radius+=growth?2.7:1;mesh.boundingSphere=bounds;near.boundingSphere=bounds.clone();
 let previous,busy;
 return (pos,tier,players)=>{
  const phone=tier==='performance',balanced=tier==='balanced',party=phone&&players>2;
  if(previous===tier&&party===busy&&last.distanceToSquared(pos)<.16)return;
  last.copy(pos);previous=tier;busy=party;
  const radius=phone?(party?11:13):balanced?29:55,detail=phone?5:balanced?7:10;
  const maxFine=phone?(form==='seaFan'?2:1):balanced?6:12;
  chosen.fill(0);
  for(let i=0;i<cap;i++){
   const k=i*16;
   const dx=poses[k+12]-pos.x,dy=poses[k+13]-pos.y,dz=poses[k+14]-pos.z;
   range[i]=dx*dx+dy*dy+dz*dz;
  }
  // Retain close detail through small head movements, choose by distance
  // rather than generation order, including on a low-power device.
  for(let n=0;n<maxFine;n++){
   let best=detail*detail,index=-1;
   for(let i=0;i<cap;i++){
    const cost=range[i]*(state[i]===2?.73:1);
    if(!chosen[i]&&cost<best){best=cost;index=i;}
   }
   if(index<0)break;
   chosen[index]=1;
  }
  let a=0,b=0;
  for(let i=0;i<cap;i++){
   const edge=radius+(state[i]?1.45:0)+(i*37%17)*.18;
   if(range[i]>edge*edge){state[i]=0;continue;}
   const close=chosen[i],out=close?near:mesh,j=close?a++:b++;
   state[i]=close?2:1;
   if(growth)out.geometry.attributes.growth.setXY(j,growth[2*i],growth[2*i+1]);
   out.setMatrixAt(j,pose.fromArray(poses,i*16));
   out.setColorAt(j,tone.fromArray(ink,i*3));
  }
  for(const m of [near,mesh]){
   m.count=m===near?a:b;m.visible=m.count>0;
   if(!m.visible)continue;
   if(growth)m.geometry.attributes.growth.needsUpdate=true;
   for(const field of [m.instanceMatrix,m.instanceColor]){
    field.clearUpdateRanges();field.addUpdateRange(0,m.count*field.itemSize);field.needsUpdate=true;
   }
  }
 };
}

// The exit stream follows the exact radial used by livingLift. Slender
// plumes remain below the water even on the upper shoulder of the shelf.
export function waterColumn(parent,ground,trumpets,clock){
 const dir=new T.Vector3().fromArray(landscapePoint(DEEP_REEF,0,-30));
 const right=new T.Vector3().crossVectors(dir,new T.Vector3(0,0,1)).normalize();
 const front=new T.Vector3().crossVectors(dir,right);
 const bottom=ground.radiusAt(dir.toArray());
 const positions=[],seeds=[],tip=new T.Vector3(),normal=[];
 const puffs=24,stems=trumpets.length,stride=88+puffs+stems;
 const origin=new T.Vector3(),previous=new T.Vector3(),tangent=new T.Vector3();
 // Interleave density levels. Always sample every siphon at its own outlet.
 for(let pass=0;pass<3;pass++){
  for(const {matrix:m} of trumpets){
   tip.set(.024,1.09,-.072).applyMatrix4(m);
   positions.push(tip.x,tip.y,tip.z);
   seeds.push(0,pass/3+((positions.length/3-1)%stride*.613)%1,0);
  }
  for(let i=0;i<88;i++){
   const strand=i%4;
   const a=strand*1.57+.52+.095*Math.cos(i*2.13+pass),r=.48+strand*.55+.15*Math.sin(i*3.5+pass);
   tip.copy(dir).multiplyScalar(bottom).addScaledVector(right,r*Math.cos(a)).addScaledVector(front,r*Math.sin(a));
   const root=ground.radiusAt(tip.normalize().toArray(normal));
   tip.multiplyScalar(root+.07);
   positions.push(tip.x,tip.y,tip.z);
   seeds.push(1,(Math.floor(i/4)/22+strand*.185+.006*Math.sin(1.4*i)+pass/66)%1,R-4-root);
  }
  for(let i=0;i<puffs;i++){
   positions.push(0,0,0);seeds.push(2,(i+.375*pass)/puffs,0);
  }
 }
 const geo=new T.BufferGeometry();
 const coords=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 const attrs=new T.Float32BufferAttribute(seeds,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',coords);geo.setAttribute('particle',attrs);
 const material=new T.ShaderMaterial({
  uniforms:{clock},depthWrite:false,transparent:true,
  vertexShader:`
   attribute vec3 particle;
   uniform float clock;
   varying vec3 lamp;
   void main(){
    float type=particle.x,seed=particle.y;
    float a=seed*471.;
    vec3 base=position,up=normalize(base+vec3(.000001));
    vec3 side=normalize(cross(up,vec3(0.,0.,1.)));
    vec3 across=cross(side,up);
    float t,alpha,size;
    if(type<1.5){
     float height=type>.5?particle.z:2.15;
     float speed=type>.5?1.4:.48;
     t=fract(clock*speed/height+seed);
     float r=type>.5?.143:.097;
     base+=up*(t*height)+r*(side*sin(t*height*2.+a)+across*cos(t*height*2.5+a))*smoothstep(0.,.6,t*height);
     alpha=smoothstep(0.,.053,t)*(1.-smoothstep(.78,1.,t));
     size=(.058+.076*fract(seed*37.5))*(type>.5?1.05:.74)*(.86+.4*t);
    }else{
     t=clamp((clock-particle.z)/1.5,0.,1.);
     base+=up*(.12+.48*t)+(.1+.41*t)*(side*sin(a)+across*cos(a))*(.36+.64*fract(seed*24.53));
     size=.14+.39*t;
     alpha=particle.z>0.?smoothstep(.0,.08,t)*(1.-smoothstep(.07,1.,t))*.34:0.;
    }
    vec4 view=viewMatrix*vec4(base,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(size*510./max(.6,-view.z),1.,type>1.5?54.:18.);
    alpha*=smoothstep(.45,1.6,-view.z)*(1.-smoothstep(8.,26.,-view.z));
    lamp=vec3(type,alpha,fract(seed*9.7));
   }`,
  fragmentShader:`
   varying vec3 lamp;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    if(r>1.||lamp.y<.002)discard;
    if(lamp.x>1.5)gl_FragColor=vec4(.68,.74,.53,lamp.y*(1.-smoothstep(.0,.98,r)));
    else{
     float glint=1.-smoothstep(.015,.2,dot(p+vec2(.34,.44),p+vec2(.34,.44)));
     float rim=smoothstep(.24,.78,r)*(1.-smoothstep(.78,1.,r));
     vec3 ink=lamp.x<.5?vec3(.99,.89,.58):vec3(.61,.96,1.);
     gl_FragColor=vec4(ink+vec3(glint),lamp.y*(.08+.74*rim+.84*glint));
    }
   }`
 });
 const cloud=new T.Points(geo,material);
 cloud.name='Tideglass · lift and silt';cloud.frustumCulled=false;cloud.visible=false;
 parent.add(cloud);
 let last=-1,next=0,lastPuff=-2,checkAt=-1;
 return (pos,time,on,quality)=>{
  cloud.visible=on;
  if(!on){last=checkAt=-1;return;}
  const layers=quality==='performance'?1:quality==='balanced'?2:3;

  geo.setDrawRange(0,layers*stride);
  const dt=time-last;
  tangent.subVectors(pos,previous);
  const travel=tangent.lengthSq();
  previous.copy(pos);last=time;
  if(dt<=0||dt>.25||travel<dt*dt*.4||travel>dt*dt*100||time-lastPuff<.12||time<checkAt)return;
  tip.copy(pos).normalize();
  checkAt=time+.1;
  const radius=ground.radiusAt(tip.toArray(normal));
  if(pos.length()-radius>2.15)return;
  origin.copy(tip).multiplyScalar(radius+.03);
  lastPuff=time;
  const start=stems+88+next%puffs;
  next+=4;
  for(let j=0;j<layers;j++)for(let i=start+j*stride;i<start+j*stride+4;i++){
   coords.setXYZ(i,origin.x,origin.y,origin.z);
   attrs.setZ(i,time);
  }
  coords.needsUpdate=attrs.needsUpdate=true;
 };
}
