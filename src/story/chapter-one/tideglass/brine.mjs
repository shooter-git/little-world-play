// Brine · local presentation only. At most four wakes and one fading cup per hand.
import {DoubleSide,DynamicDrawUsage,InstancedMesh,MeshBasicMaterial,Matrix4,Vector3} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {BRINE} from './brine-art.mjs';
import {OCEAN_RADIUS,waveHeight} from '../../../world/terrain/ocean.mjs';
const up=new Vector3(),forward=new Vector3(),right=new Vector3(),at=new Vector3(),size=new Vector3(),m=new Matrix4(),xyz=[];
function sea(n,time){
 n.toArray(xyz);
 for(let i=0;i<3;i++)xyz[i]*=OCEAN_RADIUS;
 return OCEAN_RADIUS+waveHeight(xyz,time);
}
function mark(mesh,n,f,t,x,y,z,weight=1){
 up.copy(n);forward.copy(f).projectOnPlane(up).normalize();right.crossVectors(up,forward);
 at.copy(up).multiplyScalar(OCEAN_RADIUS+(sea(up,t)-OCEAN_RADIUS)*weight+.003);
 m.makeBasis(right,up,forward).scale(size.set(x,y,z)).setPosition(at);
 mesh.setMatrixAt(mesh.count++,m);
}
export function makeBrine(art){
 const mat=new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide,opacity:.86});
 mat.forceSinglePass=true;
 // The long strokes thin out and curl on the trailing edge. Use the original
 // paint in the vertex stage. The shorter cup keeps the glints on its rim.
 const ebb={value:0};
 mat.onBeforeCompile=shader=>{
  shader.uniforms.ebb=ebb;
  shader.vertexShader='uniform float ebb;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float aft=max(0.,-position.z-.23);
   float crest=sin(11.*position.z+ebb+position.x*4.);
   float tail=smoothstep(.0,1.72,aft);
   transformed.x+=.057*tail*crest;
   transformed.y+=.014*tail*crest;
   #ifdef USE_COLOR_ALPHA
    vColor.a*=mix(1.,(.70+.30*crest)*(1.-.94*tail),smoothstep(0.,.27,aft));
   #endif
  `);
 };

 function batch(name,model,n){
  const b=new InstancedMesh(art.getObjectByName(model).geometry,mat,n);
  b.name=name;b.instanceMatrix.setUsage(DynamicDrawUsage);b.visible=false;b.count=0;
  b.frustumCulled=false;b.renderOrder=3;
  return b;
 }
 const spray=batch('Stroke foam','cupped-water',8),wake=batch('Shoulder wake','foam-ribbons',4);
 const list=[wake,spray];
 return {list,dispose(){
  for(const b of list){b.removeFromParent();b.geometry.dispose();b.dispose()}
  mat.dispose();
 },update(actors,eye,t,day,hidden,quiet,small){
  ebb.value=quiet?0:t*10;
  mat.color.setScalar(.115+.885*day);
  wake.count=spray.count=0;
  if(!hidden)for(const a of actors.values()){
   if(a.wading>.035&&a.root.visible&&a.rig?.feet){
    const d=eye.distanceToSquared(a.root.position);
    if(d>(small?225:529))continue;
    const k=Math.min(1,(a.wading-.035)*2.8),wave=Math.max(0,(a.wading-.15)/1.85);
    const weight=wave*wave*(3-2*wave);
    up.copy(a.root.position).normalize();forward.set(0,0,1).applyQuaternion(a.root.quaternion);
    const pace=a.moveBlend||0;
    if(pace>.12)mark(wake,up,forward,t,.51*k,.42*k,(.29+.18*pace)*k,weight);
    if(quiet||d>(small?81:196)||pace<.45)continue;
    // Store the plant in planet coordinates. Each little fan opens
    // where the toe landed even after the heel has lifted away.
    for(let i=0;i<2;i++){
     const leg=a.rig.sides[i],foot=a.rig.feet[i];
     const hit=leg.spray??={n:new Vector3(),f:new Vector3(),start:-Infinity};
     if(foot.contact&&!hit.planted){
      leg.ankle.getWorldPosition(hit.n).normalize();
      hit.f.copy(forward);hit.start=t;
     }
     hit.planted=foot.contact;
     const age=(t-hit.start)/.23;
     if(age<=0||age>=1||hit.n.dot(up)<.9998)continue;
     const h=k*Math.sin(Math.sqrt(age)*Math.PI),w=k*(.34+.49*age)*(1-age*age);
     mark(spray,hit.n,hit.f,t,w,h*.87,w,weight);
     up.copy(a.root.position).normalize();forward.set(0,0,1).applyQuaternion(a.root.quaternion);
    }
    continue;
   }
   const row=a.stroke;
   if(!row?.active||!a.root.visible||row.speed<.52)continue;
   const distance=eye.distanceTo(a.root.position);
   if(distance>(small?15:23))continue;
   const k=Math.min(1,row.speed/4.5),normal=row.centre;
   const pulse=quiet?0:.068*Math.sin(a.swimPhase*2);
   mark(wake,normal,row.forward,t,k*(.81+pulse),.87,k*(.73+row.speed*.08-pulse));
   if(quiet||distance>(small?9:14))continue;
   for(const hit of row.gloves){
    const age=(t-hit.time)/.31;
    if(age<0||age>=1)continue;
    const h=Math.sin(Math.sqrt(age)*Math.PI),d=(.37+.91*age)*Math.min(1,(1-age)*3);
    mark(spray,hit.anchor,hit.forward,t,d,h*(.72+row.speed*.073),d);
   }
  }
  for(const b of list){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
 }};
}
export async function loadBrine(loader){
 return makeBrine(await loadSculpture(loader,BRINE,'brine.task'));
}
