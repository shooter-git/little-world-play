import {Vector3,MeshStandardMaterial,DoubleSide,Points,PointsMaterial,BufferGeometry,BufferAttribute} from './vendor/three.module.min.js';
import {loadSculpture} from './packed-sculpture.mjs';
import {HAUL_NET} from './haul-art.mjs';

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
 const sites=[],open=[];
 for(const {obj,poi,position} of objects){
  if(poi?.model!=='reef-net')continue;
  const far=rig(obj,obj,'-far');if(!far)continue;
  obj.getObjectByName('reef-net-weave').haul=true;
  const particles=new BufferGeometry(),dust=new BufferAttribute(new Float32Array(24*3),3);
  particles.setAttribute('position',dust);owned.add(particles);
  const foam=new Points(particles,spray);foam.frustumCulled=false;foam.visible=false;obj.add(foam);
  sites.push({obj,id:poi.id,position,far,dust,foam,amount:null,burst:0});
 }
 function stream(q){
  detailed??=loadSculpture(loader,HAUL_NET,'haul.task').then(group=>{
   group.traverse(o=>{if(o.isMesh){o.material.dispose();if(disposed)o.geometry.dispose();else owned.add(o.geometry);}});
   return group;
  });
  q.obj.haulReady=detailed.then(group=>{
   if(!disposed)q.near=rig(q.obj,group.clone(true),'');
  }).catch(()=>{ /* keep the complete working low-detail windlass offline */ });
 }
 function update(pos,sim,localId,options,camera,dt,t,tier,day){
  dusk.value=Math.max(0,1-day*3);
  open.length=0;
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
   if(active){
    const frame=q.obj.matrix,side=options.reel.side;
    const tan=Math.tan(camera.fov*Math.PI/360);
    // Use the unobstructed rectangle between controls, or the left column
    // in landscape. Aim independently of the swimmer's heading.
    const z=Math.max(1.42/(camera.aspect*(side?.48:1)),side?1.55:2.26)/tan;
    camera.position.set(-.56,1.66,-z).applyMatrix4(frame);
    camera.up.set(0,1,0).transformDirection(frame);
    camera.lookAt(target.set(side?-.08-z*tan*camera.aspect*.49:-.08,side?.73:.94-z*tan*.14,0).applyMatrix4(frame));
    camera.updateMatrixWorld(true);
   }
  }
 }
 return {open,update,dispose(){disposed=true;for(const geo of owned)geo.dispose();brass.dispose();spray.dispose();}};
}
