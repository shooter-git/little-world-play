// The saddle in local metres. +Y is radial up, +Z points out of the beak.
// A separate time line for each pair avoids a shared revolving formation.
import * as T from '../../../vendor/three.module.min.js';
import {tangentBasis} from '../world-data.mjs';
const v=a=>new T.Vector3(...a),smooth=T.MathUtils.smoothstep;
const pads=[[-3.15,-.65],[-2.37,-2.26],[-2.68,.84]];
const clamp=x=>Math.min(1,Math.max(0,x));
const scales=[.89,.613,.77,.84,.74,.82];
function route(i,landing){
 const d=i%3,a=i>2?2:0;
 // Windward lip, sunny wall, bank into the lee. Keep the high group
 // above the three landing lanes. No sampled elevation in free flight.
 const track=[[-10.35,-.83+a+d,-4.64],[-13,.3+d,-7],[-12.7,4+d,-10],[-8,7.2+d+a,-13],[-1,9+d+a,-11],[1+d,8+d+a,-6],[-5,6+d+a,-5],[-9.78,3+d+a,-2.91]];
 if(landing){
  const [x,z]=pads[d];
  return new T.CatmullRomCurve3([[-11,3+d,-4+d],[-8.4,1.8+d*.42,z-.68],[-5.6,.73+d*.18,z-.2],[x-.76,.19,z-.056],[x,0,z]].map(v));
 }
 return new T.CatmullRomCurve3(track.map(([x,y,z])=>v([x-.47*d,y+a*.6,z-d*.86])),true);
}
// Three feathered ovals in one draw. Use each contact triangle's normal
// and fade as the feet leave the rock. No shadow map or new image.
function footprints(zone,birds){
 const g=new T.PlaneGeometry(.53,.86).rotateX(-Math.PI/2);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 point;
  void main(){point=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 point;
  void main(){
   gl_FragColor=vec4(.11,.074,.115,.45*pow(max(0.,1.-4.*dot(point,point)),2.));
   #include <colorspace_fragment>
  }`});
 const shade=new T.InstancedMesh(g,m,3);
 shade.frustumCulled=false;shade.count=0;shade.name='Saddle contacts';
 zone.geometry.add(g);zone.materials.add(m);zone.group.add(shade);
 for(const b of birds.slice(0,3)){
  const R=new T.Vector3().crossVectors(b.up,b.forward);
  b.pad=new T.Matrix4().makeBasis(R,b.up,b.forward).setPosition(b.perch.clone().addScaledVector(b.up,.004-.256*b.scale));
 }
 return shade;
}
export function cloudpetrels(normal,ground,zone){
 const b=tangentBasis(normal),alt=ground.radiusAt(normal);
 const origin=new T.Matrix4().makeBasis(v(b.right),v(normal),v(b.forward).negate()).setPosition(v(normal).multiplyScalar(alt));
 const birds=scales.map((scale,i)=>{
  const d=i%3,loop=route(i,false),pad=v([pads[d][0],0,pads[d][1]]).applyMatrix4(origin).normalize();
  const sample=ground.sample(pad.toArray()),up=v(sample.normal);
  const perch=v(sample.position).addScaledVector(up,.256*scale);
  const approach=route(i,true);
  const local=perch.clone().applyMatrix4(origin.clone().invert());
  const offset=local.y;
  for(const p of approach.points)p.y+=offset;
  const leave=new T.CatmullRomCurve3([local,local.clone().add(v([.31,.435,-.07])),local.clone().add(v([.864,1.28,-.387])),[-1.18,3.7+d*.61,-3.4],[-3.6,6+d,-6.1],[-7.9,6+d,-8.7]].map(a=>a.isVector?a:v(a)));
  const cycle=13.7+i*.96;
  const bird={scale,i,cycle,loop,approach,leave,perch,up,forward:v(b.right).projectOnPlane(up).normalize(),pos:new T.Vector3(),axis:new T.Vector3(),matrix:new T.Matrix4(),phase:'soar',u:0};
  // Precompute the arc-length tables as part of regional loading.
  for(const path of [loop,approach,leave]){path.arcLengthDivisions=60;path.getLengths()}
  return bird;
 });
 const a=new T.Vector3(),p=new T.Vector3(),normalUp=new T.Vector3(),heading=new T.Vector3(),right=new T.Vector3(),vertical=new T.Vector3(),size=new T.Vector3(),roll=new T.Matrix4();
 const eye=new T.Vector3(),iv=origin.clone().invert();
 let last,still=0,mode;
 function danger(b,guest){
  if(!guest?.position)return false;
  const r=eye.fromArray(guest.position).distanceToSquared(b.perch);
  return r<1.36**2||r<5.45**2&&Math.hypot(...(guest.velocity||[]))>.94;
 }
 function run(b,time,quiet,visitors,player){
  const i=b.i,local=i<3;
  const tick=last===undefined||time-last>3?0:Math.max(0,Math.min(.15,time-last));
  const landing=1.8+i*.26;
  if(!b.ready||last>time||time-last>3||quiet!==b.quiet){
   b.ready=true;b.quiet=quiet;
   b.phase=quiet&&local?'rest':'soar';b.u=(.51+time/b.cycle+i*.3367)%1;b.previous=false;b.wait=0;b.bank=0;
  }
  let alarm=false;
  if(local&&!quiet){
   alarm=danger(b,player);
   if(!alarm)for(const key in visitors)if(danger(b,visitors[key])){alarm=true;break}
   if(alarm)b.wait=1.1+.29*i;
   else b.wait=Math.max(0,(b.wait||0)-tick);
   if(b.phase==='soar'&&still>.54+1.23*i&&!b.wait){
    b.phase='land';b.u=0;
    // Splice this bird's own flight onto the approach. The starting
    // tangent continues the old glide instead of snapping across the sky.
    const q=b.approach.points;
    q[0].copy(b.pos).applyMatrix4(iv);
    q[1].copy(b.axis).transformDirection(iv).multiplyScalar(2.36).add(q[0]);
    q[1].y=Math.max(q[1].y,1.01);
    landingLane(b);
    b.duration=Math.max(landing,b.approach.getLength()/4.25);
   }
   if((b.phase==='rest'||b.phase==='land')&&alarm){
    b.phase='rise';b.u=0;b.release=b.fold;
    const q=b.leave.points;
    q[0].copy(b.pos).applyMatrix4(iv);
    q[1].copy(q[0]).addScaledVector(a.copy(b.axis).transformDirection(iv),.5);
    q[1].y=q[0].y+.54;
    q[2].copy(q[1]);q[2].y+=1.22;q[2].z-=.51;
    q[3].set(-.64+i*.32,Math.max(q[2].y+.7,4.6+i),-3.4-i*.76);
    b.leave.updateArcLengths();
    b.duration=b.leave.getLength()/4.3;
   }
  }
  let fold=0,bank=0,brace=0;
  if(b.phase==='land'){
   b.u=clamp(b.u+tick/b.duration);
   const f=b.u;
   b.approach.getPointAt(f+f*f*(1-f)*.76,p);
   brace=smooth(f,.69,.95);fold=smooth(f,.922,1);
   if(f===1)b.phase='rest';
  }
  if(b.phase==='rest'){
   p.copy(b.perch).applyMatrix4(iv);fold=1;
  }else if(b.phase==='rise'){
   b.u=clamp(b.u+tick/b.duration);
   const f=b.u;b.leave.getPointAt(f*f*(2-f),p);
   fold=b.release*(1-smooth(f,0,.155));brace=1-smooth(f,.22,.55);
   if(f===1){b.phase='soar';b.u=b.exit;bank=0}
  }else if(b.phase==='soar'){
   b.u=quiet?.15+.23*(i%3):(b.u+tick/b.cycle)%1;
   b.loop.getPointAt(b.u,p);
   bank=.35*Math.sin(6.283*b.u+.87)+.151*Math.sin(18.85*b.u);
  }
  p.applyMatrix4(origin);
  if(b.phase==='rest')heading.copy(b.forward);
  else if(b.previous&&p.distanceToSquared(b.pos)>1e-11)heading.subVectors(p,b.pos).normalize();
  else if(b.previous)heading.copy(b.axis);
  else b.loop.getTangentAt(b.u,heading).transformDirection(origin);
  if(b.previous&&tick){
   // Stay level through foot contact and ease the breast into the climb.
   heading.lerp(b.forward,fold).normalize();
   const angle=b.axis.angleTo(heading);
   if(angle>tick*4.5){
    a.crossVectors(b.axis,heading).normalize();
    heading.copy(b.axis).applyAxisAngle(a,tick*4.5);
   }
  }
  b.axis.copy(heading);b.pos.copy(p);
  normalUp.copy(p).normalize().lerp(b.up,fold).normalize();
  right.crossVectors(normalUp,heading).normalize();
  vertical.crossVectors(heading,right).normalize();
  b.matrix.makeBasis(right,vertical,heading).setPosition(p).scale(size.setScalar(b.scale));
  b.bank=b.previous?T.MathUtils.lerp(b.bank,bank,1-Math.exp(-tick*9)):bank;b.previous=true;
  if(b.bank)b.matrix.multiply(roll.makeRotationZ(b.bank));
  b.fold=fold;
  b.clock=quiet?0:time*(8.1+(i%3)*.993)+i*2.01;
  b.clear=1-smooth(p.distanceTo(b.perch),.39,1.57);
  b.beat=quiet?0:(1-fold)*(1-b.clear)*(.07+.27*Math.max(0,Math.sin(.883*time+i))+.42*brace);
 }
 function landingLane(b){
  const q=b.approach.points;
  const f=b.i;
  // Hold the turn out over the drop. Enter the final braking stretch
  // parallel to the stone even if the previous arc was above the ridge.
  q[2].set(-8.97-.51*f,Math.max(1.426,q[1].y*.41),pads[f][1]-.53);
  b.approach.updateArcLengths();
 }
 for(const b of birds){
  b.exit=.75;
  b.loop.getPointAt(b.exit-.055,b.leave.points[4]);
  b.loop.getPointAt(b.exit,b.leave.points[5]);b.leave.updateArcLengths();
 }
 function update(time,player,players,quiet){
  const dt=last===undefined||last>time?0:Math.min(.15,time-last);
  const watching=eye.fromArray(player.position).distanceToSquared(birds[0].perch)<11**2&&Math.hypot(...player.velocity)<.65;
  still=watching&&mode===quiet&&time>=last&&time-last<3?still+dt:0;
  mode=quiet;
  for(const b of birds)run(b,time,quiet,players,player);
  last=time;
 }
 return {birds,update,shade:zone&&footprints(zone,birds),contact:new T.Matrix4(),size};
}

// Both LODs carry the same rig. Paint alpha marks the moving groups and the
// second set of coordinates wraps the primaries around the folded wrist.
function plumage(shader){
 shader.vertexShader=`
 #ifdef USE_INSTANCING
 attribute vec4 wingBeat, _roost;
 mat2 swivel(float angle){
  float s=sin(angle), c=cos(angle);
  return mat2(c,s,-s,c);
 }
 #endif
 `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
 #include <beginnormal_vertex>
 #ifdef USE_INSTANCING
 float tag=color.a, tuck=wingBeat.x, phase=wingBeat.z;
 float handed=sign(position.x);
 float span=clamp((abs(position.x)-.119)*.98,0.,1.);
 float flap=handed*(wingBeat.y*(sin(phase-.91*span)+.22*span)+fract(wingBeat.w)*1.15);
 float yaw=(.32*sin(.23*phase)+.16*sin(.067*phase))*tuck;
 float nod=tuck*(.05*sin(.43*phase)+.21*pow(max(0.,sin(phase*.153)),12.));
 float toes=1.51*(1.-smoothstep(.02,.61,tuck));
 if(tag>.8){
  objectNormal.xy=swivel(flap)*objectNormal.xy;
  vec3 cover=normalize(vec3(handed*.83,.42+position.z,-.18));
  objectNormal=normalize(mix(objectNormal,cover*sign(objectNormal.y+.001),tuck));
 }else if(tag>.55)objectNormal.yz=swivel(toes)*objectNormal.yz;
 else if(tag>.3){
  objectNormal.yz=swivel(nod)*objectNormal.yz;
  objectNormal.xz=swivel(yaw)*objectNormal.xz;
 }
 #endif`).replace('#include <begin_vertex>',`
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 vColor.a=1.;
 if(floor(wingBeat.w)==1.)vColor.rgb*=vec3(.83,.78,.74);
 if(floor(wingBeat.w)==2.)vColor.rgb*=vec3(.97,.94,.92);
 if(tag>.8){
  vec2 joint=vec2(.12*handed,.081);
  transformed.xy=joint+swivel(flap)*(position.xy-joint);
  transformed=mix(transformed,vec3(handed*_roost.x*.34,_roost.y*.54-.24,_roost.z*1.02-.7),tuck);
 }else if(tag>.55){
  vec2 ankle=vec2(-.106,-.052);
  transformed.yz=ankle+swivel(toes)*(position.yz-ankle);
 }else if(tag>.3){
  transformed-=vec3(0.,.067,.252);
  transformed.yz=swivel(nod)*transformed.yz;
  transformed.xz=swivel(yaw)*transformed.xz;
  transformed+=vec3(0.,.067,.252);
 }else if(tag>.1){
  transformed.x*=.89+.18*wingBeat.y;
  transformed.y+=.026*sin(phase*.41)*smoothstep(.28,.53,-position.z)*tuck;
 }else transformed.y+=.006*tuck*sin(.34*phase);
 #endif`);
}
export function bindPetrel(part,o,capacity,geometries){
 if(!o.outer)return;
 part.detail=o.geometry;part.outer=o.outer;
 geometries.add(o.outer);
 part.wingBeat=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
 for(const g of [part.detail,part.outer]){
  g.setAttribute('wingBeat',part.wingBeat);
  if(!g.hasAttribute('_roost'))g.setAttribute('_roost',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count*4),4,true));
 }
 o.material.side=T.DoubleSide;
 o.material.onBeforeCompile=plumage;
 o.material.customProgramCacheKey=()=>'cloudpetrel-1';
}

export function postFlock(batch,eye,range,time,player,players,quiet){
 const {flock,parts}=batch;
 let count=0,near=Infinity;
 const shadow=flock.shade;
 if(shadow)shadow.count=0;
 if(eye.distanceToSquared(flock.birds[0].perch)<(range+25)**2){
  flock.update(time,player,players,quiet);
  for(const b of flock.birds){
   const d=b.pos.distanceToSquared(eye);
   if(d>range*range)continue;
   near=Math.min(near,d);
   if(shadow&&b.pad&&b.clear>.02&&d<225&&b.fold>.04){
    const s=b.scale*b.fold;
    shadow.setMatrixAt(shadow.count++,flock.contact.copy(b.pad).scale(flock.size.set(s,1,s)));
   }
   for(const part of parts){
    part.mesh.setMatrixAt(count,b.matrix);
    part.wingBeat?.setXYZW(count,b.fold,b.beat,b.clock,b.i%3+.48*b.clear);
   }
   count++;
  }
 }
 if(shadow){
  shadow.visible=shadow.count>0;
  if(shadow.visible)shadow.instanceMatrix.needsUpdate=true;
 }
 for(const part of parts){
  part.mesh.count=count;
  if(!count)continue;
  if(part.wingBeat){
   const limit=part.mesh.geometry===part.outer?12:15;
   part.mesh.geometry=near>limit*limit?part.outer:part.detail;
   part.wingBeat.needsUpdate=true;
  }
  part.mesh.instanceMatrix.needsUpdate=true;
 }
}
