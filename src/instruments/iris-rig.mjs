import {Group,Vector3,MeshStandardMaterial,MeshBasicMaterial,DoubleSide,Mesh,Points,PointsMaterial,BufferGeometry,BufferAttribute} from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {IRIS} from '../art/iris-art.mjs';
import {WORK_RECIPES} from '../world/world-data.mjs';
const axes={mirror:'mirror-panel',lens:'lens-ring',valve:'valve-wheel'};
const point=new Vector3();

// Stream only the kit belonging to the nearby instrument. Collisions and
// shared progress still belong to the original work site.
export function prepareSights(objects,loader,glow,kit){
 const rigs=[],owned=new Set();
 function keep(asset){owned.add(asset);return asset;}
 const brass=keep(new MeshStandardMaterial({vertexColors:true,side:DoubleSide,metalness:.15,roughness:.58}));
 const enamel=keep(new MeshBasicMaterial({vertexColors:true,side:DoubleSide}));
 const dust=keep(new PointsMaterial({size:.116,map:glow,transparent:true,color:0xffefbc,opacity:.86,depthWrite:false}));
 const mist=keep(new PointsMaterial({size:.23,map:glow,transparent:true,color:0xc0faff,opacity:.63,depthWrite:false}));
 let source,canal,dead=false,lesson,waiting;
 let key,returning,glass,glazing;
 const court=objects.find(x=>x.poi?.id==='sunstone-landmark');
 const safa=objects.find(x=>x.poi?.id==='sunstone-npc');
 const channel=()=>canal??=import('../story/chapter-one/sunstone/sunrun.mjs').then(m=>m.cutChannel(loader,keep,()=>dead,glow));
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
  if(q.kind==='valve'){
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
  if(q.kind==='mirror'){
   channel();
   q.obj.irisReady=q.obj.rillReady=canal.then(create=>{if(!dead)q.channel=create(q)}).catch(()=>{q.offline=true});
   return;
  }
  source??=loadSculpture(loader,IRIS,'iris.task').then(group=>{
   group.traverse(o=>{if(o.isMesh){o.material.dispose();if(dead)o.geometry.dispose();else keep(o.geometry);}});
   return group;
  });
  q.obj.irisReady=source.then(kit=>{if(!dead)attach(q,kit);}).catch(()=>{q.offline=true;});
 }
 function update(pos,sim,id,options,camera,t,tier,day,map){
  brass.emissive.setRGB(.057,.034,.022).multiplyScalar(Math.max(0,1-day*3));
  const focus=options.reel;
  if(!returning&&court&&id!=='preview'&&sim.quests?.sunstone>=2&&court.position.distanceToSquared(pos)<43**2){
   returning=Promise.all([channel(),import('../story/chapter-one/sunstone/sunkey.mjs')]).then(async([,m])=>{
    if(dead)return;
    const dawn=rigs.find(q=>q.id==='sunstone-resource');
    if(dawn&&!dawn.obj.irisReady)request(dawn);
    await dawn?.obj.irisReady;
    if(!dead)key=await m.mountSunkey(court,dawn,loader,keep,()=>dead,glow);
   }).catch(e=>{key=false;console.warn('Prism ring unavailable',e)});
  }
  options.sunkey=key;
  if(!waiting&&safa&&id!=='preview'&&(focus?.bezel||focus?.dayglass||safa.position.distanceToSquared(pos)<22**2)){
   waiting=Promise.all([channel(),import('../story/chapter-one/sunstone/bezel.mjs')]).then(([attach,m])=>{
    if(!dead)lesson=m.demonstration(safa.obj,attach,kit);
   }).catch(e=>{console.warn('Sunstone demonstration unavailable',e)});
  }
  if(waiting&&!glazing&&(focus?.dayglass||sim.quests?.sunstone===3&&safa.position.distanceToSquared(pos)<22**2)){
   glazing=Promise.all([waiting,import('../story/chapter-one/sunstone/dayglass.mjs')]).then(async([,m])=>{
    if(!dead&&lesson)glass=await m.dayglass(safa.obj,loader,keep,()=>dead);
   }).catch(e=>console.warn('Pocket glass unavailable',e));
  }
  for(const q of rigs){
   const active=focus?.id===q.id?focus:null,d=q.position.distanceToSquared(pos);
   if(!q.obj.irisReady&&id!=='preview'&&(active||d<(q.kind==='mirror'?46:33)**2))request(q);
   if(q.channel){
    if(active||q.obj.visible)q.channel(active,sim.workProgress[q.id],camera,d,options.reducedMotion?0:t,day,map,tier==='performance',sim.quests?.sunstone>=3);
    continue;
   }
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
   if(q.kind==='valve'){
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
      const r=.28+.23*f;
      points.setXYZ(i,point.x+Math.sin(a)*r,point.y+Math.cos(a)*r,point.z+.12*f);
     }
    }
    points.needsUpdate=true;
   }
  }
 }
 return {update,returnLight:(w,c,r,s,p,m)=>key&&key.draw(w,c,r,s,p,m),demonstrate(w,c,r,d){const a=lesson?.draw(w,c,r,d);return glass?.draw(w,c,r,d)||a},dispose(){dead=true;glass?.dispose();lesson?.dispose();for(const item of owned)item.dispose();}};
}
