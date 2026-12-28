import {Vector3,MeshStandardMaterial,DoubleSide,Points,PointsMaterial,BufferGeometry,BufferAttribute} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {HAUL_NET} from '../../../art/haul-art.mjs';

// The stones have a deep skirt. Fit the foot of each post independently to
// the rendered triangles, leaving the headstock and its bearings level.
export function bedFrame(source,frame,ground){
 const geo=source.clone(),p=geo.attributes.position,v=new Vector3();
 for(const sign of [-1,1]){
  v.set(.78*sign,0,0).applyMatrix4(frame);
  const r=v.length(),shift=ground.radiusAt(v.normalize().toArray())-r+.85;
  for(let i=0;i<p.count;i++){
   if(p.getY(i)<.44&&sign*p.getX(i)>0)p.setY(i,p.getY(i)+shift);
  }
 }
 geo.computeBoundingSphere();geo.computeBoundingBox();
 return geo;
}

// Tilt each outcrop into the shelf plane. Fade to vertical above its
// lip so the corals still grow towards the surface.
export function plantShelf(geo,frame,ground){
 const patches=[[-1.27,-.48],[-.93,-.62],[-.46,-.53],[-.26,.20],[.19,.14],[.36,-.68],[.64,.26],[.86,-.51],[1.17,-.22],[1.39,.14],[.19,-1.03],[-.55,-1.06]];
 const v=new Vector3(),inv=frame.clone().invert();
 for(const c of patches){
  v.set(c[0],0,c[1]).applyMatrix4(frame);
  const hit=ground.sample(v.normalize().toArray());
  c[2]=v.fromArray(hit.position).applyMatrix4(inv).y;
  v.fromArray(hit.normal).transformDirection(inv);
  c[3]=-v.x/v.y;c[4]=-v.z/v.y;
 }
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  let y=0,min=Infinity;
  for(const c of patches){
   const d=(c[0]-p.getX(i))**2+(c[1]-p.getZ(i))**2;
   if(d<min){
    min=d;
    const slope=(p.getX(i)-c[0])*c[3]+(p.getZ(i)-c[1])*c[4];
    y=c[2]+slope*Math.min(1,Math.max(0,(.23-p.getY(i))/.16));
   }
  }
  p.setY(i,p.getY(i)+y);
 }
 geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
}
export function prepareNets(objects,ground,loader,glow){
 const brass=new MeshStandardMaterial({vertexColors:true,roughness:.68,side:DoubleSide});
 const dusk={value:0};
 brass.onBeforeCompile=s=>{
  s.uniforms.shellDusk=dusk;
  s.fragmentShader='uniform float shellDusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=shellDusk*(.08+.28*smoothstep(.29,.84,vColor.r))*vColor.rgb;
   #include <opaque_fragment>
  `);
 };
 const spray=new PointsMaterial({color:0xe1fff5,size:.078,map:glow,transparent:true,opacity:.82,depthWrite:false});
 const target=new Vector3(),owned=new Set();
 let detailed,disposed=false;
 function rig(obj,source,suffix){
  const pick=name=>source.getObjectByName('haul-'+name+suffix);
  const frame=pick('frame'),drum=pick('drum'),web=pick('web'),roll=pick('roll');
  if(!frame)return;
  for(const part of [frame,drum,web,roll]){
   if(source!==obj)obj.add(part);
   part.material=brass;part.matrixAutoUpdate=true;
  }
  frame.geometry=bedFrame(frame.geometry,obj.matrix,ground);owned.add(frame.geometry);
  drum.position.y=web.position.y=roll.position.y=1.52;
  return {frame,drum,web,roll};
 }
 // Use the same seabed contact as the frame. The eye, folded loop and
 // lower end of the tether move together, not relative to sea level.
 function lash(q,group){
  const bed=group.getObjectByName('haul-garden');
  if(bed){
   const garden=q.garden=bed.clone();
   garden.material=brass;garden.geometry=bed.geometry.clone();owned.add(garden.geometry);
   plantShelf(garden.geometry,q.obj.matrix,ground);q.obj.add(garden);
  }
  const loop=group.getObjectByName('haul-bight'),cord=group.getObjectByName('haul-tether');
  for(const eye of q.eyes){
   if(!loop||!cord)continue;
   const knot=eye.knot=loop.clone(),line=eye.line=cord.clone();
   knot.material=line.material=brass;knot.matrixAutoUpdate=line.matrixAutoUpdate=true;
   knot.position.copy(eye);knot.scale.x=eye.x<0?-1:1;
   line.position.copy(eye);line.position.y+=.16;line.position.z-=.02;
   target.set(Math.sign(eye.x)*.588,.21,-.095).sub(line.position);
   line.scale.y=target.length();
   line.quaternion.setFromUnitVectors(new Vector3(0,1,0),target.normalize());
   q.obj.add(knot,line);
  }
 }
 function sight(q,w,camera,phase){
  const frame=q.obj.matrix,tan=Math.tan(camera.fov*Math.PI/360);
  // Slip beneath the surface to see the ballast. Come up beside the wheel.
  const below=phase!==1;
  const height=below?(phase?-.16:(q.eyes[0].y+q.eyes[1].y)/2+.08):1.07;
  const z=Math.max((below?1.31:1.58)/camera.aspect,below?1.47:1.86)/tan;
  camera.position.set(below?0:-.36-.49*z,below?.13:1.79,-z).applyMatrix4(frame);
  camera.up.set(0,1,0).transformDirection(frame);
  camera.lookAt(target.set(below?0:-.17,height,0).applyMatrix4(frame));
  camera.updateMatrixWorld(true);
  if(!w.pin)return;
  const pin=(i,x,y,z)=>{
   target.set(x,y,z).applyMatrix4(frame).project(camera);
   w.pin(i,(1+target.x)*.5,(1-target.y)*.5);
  };
  if(!phase)q.eyes.forEach((eye,i)=>pin(i,eye.x,eye.y+.063,-.31));
  if(phase===1)pin(2,-1.035,1.52,0);
 }
 const sites=[],open=[];
 for(const {obj,poi,position} of objects){
  if(poi?.model!=='reef-net')continue;
  const far=rig(obj,obj,'-far');if(!far)continue;
  obj.getObjectByName('reef-net-weave').haul=true;
  const particles=new BufferGeometry(),dust=new BufferAttribute(new Float32Array(24*3),3);
  particles.setAttribute('position',dust);owned.add(particles);
  const foam=new Points(particles,spray);foam.frustumCulled=false;foam.visible=false;obj.add(foam);
  const eyes=[1,-1].map(sign=>{
   const v=new Vector3(.78*sign,0,0).applyMatrix4(obj.matrix);
   const r=v.length(),floor=ground.radiusAt(v.normalize().toArray())-r;
   return new Vector3(.78*sign,floor+.185,-.202);
  });
  sites.push({obj,eyes,id:poi.id,position,far,dust,foam,amount:null,burst:0});
 }
 function stream(q){
  detailed??=loadSculpture(loader,HAUL_NET,'haul.task').then(group=>{
   group.traverse(o=>{if(o.isMesh){o.material.dispose();if(disposed)o.geometry.dispose();else owned.add(o.geometry);}});
   return group;
  });
  q.obj.haulReady=detailed.then(group=>{
   if(!disposed){q.near=rig(q.obj,group.clone(true),'');lash(q,group)}
  }).catch(()=>{ /* keep the complete working low-detail windlass offline */ });
 }
 function update(pos,sim,localId,options,camera,dt,t,tier,day){
  dusk.value=Math.max(0,1-day*3);
  open.length=0;open.gather=sim.quests.tideglass>=2;
  for(const q of sites){
   const d=pos.distanceToSquared(q.position),active=options.reel?.id===q.id;
   const near=active||d<(tier==='performance'?100:289);
   if(!q.obj.haulReady&&localId!=='preview'&&d<625)stream(q);
   if(!q.obj.visible&&!active)continue;
   const phase=sim.workProgress?.[q.id]?.phase||0,quiet=options.reducedMotion;
   const goal=phase>=2?1:phase===1?.19+.81*(active?options.reel.progress:0):0;
   const prev=q.amount??goal;
   q.amount=quiet||d>625?goal:goal+(prev-goal)*Math.exp(-dt*10);
   if(Math.abs(goal-q.amount)<.001)q.amount=goal;
   const a=q.amount,turn=Math.max(0,(a-.19)/.81);
   if(phase>=2&&a>.96&&d<196)open.push(q.obj.matrix);
   if(a-prev>.0005)q.burst=.86;
   q.burst-=dt;q.foam.visible=q.burst>0&&!quiet&&near;
   if(q.foam.visible){
    for(let i=0;i<q.dust.count;i++){
     const f=(t*1.6+i*.472)%1;
     q.dust.setXYZ(i,.56*Math.sin(i*7.21)+.05*f,.07+1.39*a+f*.62,-.155+.066*Math.cos(i*5+f));
    }
    q.dust.needsUpdate=true;
   }
   const chosen=near&&q.near?q.near:q.far;
   for(let j=0;j<2;j++){
    const set=j?q.near:q.far;if(!set)continue;
    const {frame,drum,web,roll}=set;
    frame.visible=drum.visible=set===chosen;
    web.visible=frame.visible&&a<.995;roll.visible=frame.visible&&a>.02;
    if(!frame.visible)continue;
    drum.rotation.x=roll.rotation.x=turn*10.8;
    roll.scale.z=roll.scale.y=.5+.5*a;
    web.scale.y=1-a;web.position.z=-a*.073;
    web.rotation.x=quiet?0:.045*Math.sin(t*2.5)+.055*a;
   }
   if(q.garden)q.garden.visible=near;
   for(let i=0;i<2;i++){
    const eye=q.eyes[i];
    if(!eye.knot)continue;
    const loose=!!phase||!!(active&&options.reel.free?.[i]);
    const before=eye.unwind??(loose?1:0);
    const u=eye.unwind=!loose?0:quiet?1:Math.min(1,before+dt*2.8);
    eye.line.visible=eye.knot.visible=near&&u<1;
    if(!eye.knot.visible)continue;
    const f=1-u*u;
    eye.knot.scale.set(Math.sign(eye.x)*f,1-u,f);
    eye.knot.rotation.z=Math.sign(eye.x)*u*1.9;
    eye.knot.position.lerpVectors(eye,target.set(.588*Math.sign(eye.x),.21,-.095),u*u);
    eye.line.scale.x=eye.line.scale.z=f;
   }
   if(active)sight(q,options.reel,camera,phase);
  }
 }
 return {sites,open,update,dispose(){disposed=true;for(const geo of owned)geo.dispose();brass.dispose();spray.dispose();}};
}
