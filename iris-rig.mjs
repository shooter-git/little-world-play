import {Group,Vector3,MeshStandardMaterial,MeshBasicMaterial,DoubleSide,Mesh,CylinderGeometry,SphereGeometry,Points,PointsMaterial,BufferGeometry,BufferAttribute,AdditiveBlending} from './vendor/three.module.min.js';
import {loadSculpture} from './packed-sculpture.mjs';
import {IRIS} from './iris-art.mjs';
import {WORK_RECIPES} from './world-data.mjs';
const axes={mirror:'mirror-panel',lens:'lens-ring',valve:'valve-wheel'};
const up=new Vector3(0,1,0),point=new Vector3(),tip=new Vector3();

function flower(i,v){
 const a=(i-1.5)*.386;
 return v.set(.928*Math.sin(a),1.03+.928*Math.cos(a),.181);
}
function beam(mesh,from,to){
 mesh.position.copy(from).lerp(to,.5);
 mesh.scale.y=from.distanceTo(to);
 mesh.quaternion.setFromUnitVectors(up,to.sub(from).normalize());
}

// One deferred kit for the nine work sites. Helpers are attached to the same
// tangent frame as their original instrument. The world collision stays put.
export function prepareSights(objects,loader,glow){
 const rigs=[],owned=new Set();
 function keep(asset){owned.add(asset);return asset;}
 const brass=keep(new MeshStandardMaterial({vertexColors:true,side:DoubleSide,metalness:.15,roughness:.58}));
 const enamel=keep(new MeshBasicMaterial({vertexColors:true,side:DoubleSide}));
 const amber=keep(new MeshBasicMaterial({color:0xfff792}));
 const mint=keep(new MeshBasicMaterial({color:0x58fbea}));
 const glass=keep(new MeshBasicMaterial({color:0xffb134,transparent:true,opacity:.31,depthWrite:false,blending:AdditiveBlending}));
 const shaft=keep(new CylinderGeometry(1,1,1,7));
 const bead=keep(new SphereGeometry(1,10,6));
 const dust=keep(new PointsMaterial({size:.116,map:glow,transparent:true,color:0xffefbc,opacity:.86,depthWrite:false}));
 const mist=keep(new PointsMaterial({size:.23,map:glow,transparent:true,color:0xc0faff,opacity:.63,depthWrite:false}));
 let source,dead=false;
 for(const {obj,position,poi} of objects){
  if(!Object.hasOwn(axes,poi?.model))continue;
  const axis=obj.getObjectByName(axes[poi.model]);
  if(!axis?.indicator)continue;
  rigs.push({obj,axis,position,id:poi.id,kind:poi.model,index:poi.workIndex,goal:WORK_RECIPES[poi.region].target[poi.workIndex]});
 }
 function attach(q,kit){
  const group=q.group=new Group();q.obj.add(group);group.name='iris-sight';group.visible=false;
  function place(geo,mat=brass){
   const part=typeof geo==='string'?kit.getObjectByName('iris-'+geo).clone():new Mesh(geo);
   part.material=mat;group.add(part);return part;
  }
  const points=new BufferAttribute(new Float32Array(3*22),3);
  const geo=keep(new BufferGeometry());geo.setAttribute('position',points);
  q.spark=new Points(geo,q.kind==='valve'?mist:dust);q.spark.frustumCulled=false;group.add(q.spark);
  if(q.kind==='mirror'){
   place('garden',enamel);
   q.ray=place(shaft,amber);q.ray.scale.set(.008,1,.008);
   q.aura=place(shaft,glass);q.aura.scale.set(.031,1,.031);
   q.gems=[];
   for(let i=0;i<4;i++){
    const gem=place(bead,mint);flower(i,gem.position);gem.scale.setScalar(.041);q.gems.push(gem);
   }
   q.sun=place(bead,amber);
  }else if(q.kind==='valve'){
   place('vents');
   q.pointer=place('hand',enamel);q.pointer.position.set(0,1.48,.222);
   q.jaws=place('jaws',enamel);q.jaws.position.set(0,1.48,.212);
   q.jaws.rotation.z=(1.5-q.goal)*.72;
  }else{
   place('orbit');
   const motif=['lantern','wing','gate'][q.index];
   q.star=place(motif+'-star',enamel);q.guide=place(motif+'-guide',enamel);
   q.star.position.set(0,1.1,.112);q.guide.position.set(0,1.1,.092);
  }
 }
 function request(q){
  source??=loadSculpture(loader,IRIS,'iris.task').then(group=>{
   group.traverse(o=>{if(o.isMesh){o.material.dispose();if(dead)o.geometry.dispose();else keep(o.geometry);}});
   return group;
  });
  q.obj.irisReady=source.then(kit=>{if(!dead)attach(q,kit);}).catch(()=>{q.offline=true;});
 }
 function update(pos,sim,id,options,camera,t,tier,day,map){
  brass.emissive.setRGB(.057,.034,.022).multiplyScalar(Math.max(0,1-day*3));
  const focus=options.reel;
  for(const q of rigs){
   const active=focus?.id===q.id?focus:null,d=q.position.distanceToSquared(pos);
   if(!q.obj.irisReady&&id!=='preview'&&(active||d<33*33))request(q);
   if(active){
    active.offline=q.offline;
    const side=active.side,tan=Math.tan(camera.fov*Math.PI/360);
    const z=Math.max(1.02/(camera.aspect*(side?.46:1)),side?1.34:active.compact?2.32:1.92)/tan;
    camera.position.set(.015,1.46,z).applyMatrix4(q.obj.matrix);
    camera.up.set(0,1,0).transformDirection(q.obj.matrix);
    camera.lookAt(point.set(side?z*tan*camera.aspect*.46:0,side?1.09:1.18-z*tan*(active.compact?.21:.154),0).applyMatrix4(q.obj.matrix));
    camera.updateMatrixWorld(true);
   }
   if(!q.group)continue;
   q.group.visible=!!active||map<.25&&d<(tier==='performance'?13*13:19*19);
   if(!q.group.visible)continue;
   const work=sim.workProgress[q.id],done=work.complete,v=done?q.goal:(active?.value??work.setting);
   const age=options.reducedMotion?0:t;
   const points=q.spark.geometry.attributes.position;
   q.spark.visible=!!age&&d<100&&(!!active||done||q.kind==='valve');
   if(q.kind==='mirror'){
    const aim=done?q.goal:active?.aim??q.goal;
    q.axis.rotation.y=(v-1.5)*.236;
    const from=point.set(0,1.14,.132);
    beam(q.ray,from,flower(v,tip));beam(q.aura,from,flower(v,tip));
    flower(v,q.sun.position);q.sun.scale.setScalar(.057);
    for(let i=0;i<4;i++){
     const gem=q.gems[i];
     gem.visible=done||i===aim||!!(active?.lit&(1<<i));
     gem.material=i===aim&&!done?mint:amber;
     gem.scale.setScalar(i===aim&&!done?.063+.009*Math.sin(age*4):.043);
    }
    flower(aim,point);
   }else if(q.kind==='valve'){
    const pressure=done?q.goal:(active?.pressure??v);
    q.axis.rotation.z=v*Math.PI*.33;
    q.pointer.rotation.z=(1.5-pressure)*.72;
    point.set(0,1.48,.26);
   }else{
    q.axis.rotation.y=0;
    q.axis.rotation.z=(v-q.goal)*.79;
    q.star.rotation.z=q.axis.rotation.z;
    q.star.scale.setScalar(done?1:active?.zoom??.88);
    point.set(0,1.1,.15);
   }
   if(q.spark.visible){
    for(let i=0;i<points.count;i++){
     const f=(t*.74+.618*i)%1,a=i*2.4+f;
     if(q.kind==='valve'){
      const side=i%2===0?1:-1;
      points.setXYZ(i,.53*side+Math.sin(a)*.12*f,1.78-.052*side+f*(.21+.15*v),-.08+.079*Math.cos(a));
     }else{
      const r=q.kind==='lens'?.28+.23*f:.05+.11*f;
      points.setXYZ(i,point.x+Math.sin(a)*r,point.y+Math.cos(a)*r,point.z+.12*f);
     }
    }
    points.needsUpdate=true;
   }
  }
 }
 return {update,dispose(){dead=true;for(const item of owned)item.dispose();}};
}
