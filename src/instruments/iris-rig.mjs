import {Group,Vector3,MeshStandardMaterial,MeshBasicMaterial,DoubleSide,PointsMaterial} from '../../vendor/three.module.min.js';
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
 let key,returning,glass,glazing,smith,forge;
 let clock,gauge,vellum,freeze,fleche;
 const dial=objects.find(x=>x.poi?.id==='northlight-landmark'),stone=objects.find(x=>x.poi?.id==='northlight-shrine');
 const winter=objects.find(x=>x.poi?.id==='northlight-npc');
 const station=objects.find(x=>x.poi?.id==='ember-landmark');
 const rook=objects.find(x=>x.poi?.id==='ember-npc');
 const court=objects.find(x=>x.poi?.id==='sunstone-landmark');
 const safa=objects.find(x=>x.poi?.id==='sunstone-npc');
 const channel=()=>canal??=import('../story/chapter-one/sunstone/sunrun.mjs').then(m=>m.cutChannel(loader,keep,()=>dead,glow));
 for(const {obj,position,poi} of objects){
  if(!Object.hasOwn(axes,poi?.model))continue;
  const axis=obj.getObjectByName(axes[poi.model]);
  if(!axis?.indicator)continue;
  rigs.push({obj,axis,position,id:poi.id,kind:poi.model,index:poi.workIndex,goal:WORK_RECIPES[poi.region].target[poi.workIndex]});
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
  if(q.kind==='valve'){
   q.obj.irisReady=Promise.all([source,import('./draught.mjs')]).then(([kit,m])=>{
    if(!dead)q.channel=m.fitVent(q,kit,brass,enamel,mist,keep);
   }).catch(()=>{q.offline=true});
   return;
  }
  q.obj.irisReady=Promise.all([source,import('./rime.mjs')]).then(([kit,m])=>{
   if(!dead)q.glass=m.fitGlass(q,kit,brass,enamel,dust,keep);
  }).catch(()=>{q.offline=true;});
 }
 function update(pos,sim,id,options,camera,t,tier,day,map){
  brass.emissive.setRGB(.057,.034,.022).multiplyScalar(Math.max(0,1-day*3));
  const focus=options.reel;
  if(!freeze&&dial&&stone&&id!=='preview'&&dial.position.distanceToSquared(pos)<31**2){
   freeze=import('../story/chapter-one/northlight/fleche.mjs').then(m=>!dead&&m.mount(dial,stone,loader,keep,()=>dead,glow))
    .then(value=>{fleche=value}).catch(e=>{fleche=false;console.warn('Winter dial unavailable',e)});
  }
  options.fleche=fleche;
  if(!clock&&station&&id!=='preview'&&station.position.distanceToSquared(pos)<34**2){
   clock=import('../story/chapter-one/ember/barometer.mjs').then(m=>!dead&&m.mount(station,loader,keep,()=>dead,glow))
    .then(value=>{gauge=value}).catch(e=>{gauge=false;console.warn('Weather dial unavailable',e)});
  }
  options.barometer=gauge;
  if(winter&&!winter.obj.winterReady&&id!=='preview'&&(focus?.vellum||winter.position.distanceToSquared(pos)<22**2)){
   winter.obj.winterReady=import('../story/vellum.mjs').then(m=>!dead&&m.mount(winter.obj,loader,keep,()=>dead))
    .then(value=>{if(value)vellum=value}).catch(e=>console.warn('Folio unavailable',e));
  }
  if(!forge&&rook&&id!=='preview'&&(focus?.smith||rook.position.distanceToSquared(pos)<22**2)){
   forge=import('../story/chapter-one/ember/smith.mjs').then(m=>!dead&&m.workshop(rook.obj,loader,keep,()=>dead,kit,glow))
    .then(value=>{if(value)smith=value}).catch(e=>console.warn('Workshop detail unavailable',e));
  }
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
   if(q.glass&&(active||q.obj.visible))q.glass(active,sim.workProgress[q.id],camera,d,options.reducedMotion?0:t,day,map,tier==='performance');
  }
 }
 return {lift:p=>fleche?fleche.height(p):0,update,returnLight:(w,c,r,s,p,m)=>{if(key)key.draw(w,c,r,s,p,m);if(gauge)gauge.draw(w,c,r,s,p,m);if(fleche)fleche.draw(w,c,r,s,p,m)},demonstrate(w,c,r,d){const a=lesson?.draw(w,c,r,d),b=smith?.draw(w,c,r,d);return vellum?.draw(w,c,r,d)||glass?.draw(w,c,r,d)||a||b},dispose(){dead=true;vellum?.dispose();smith?.dispose();glass?.dispose();lesson?.dispose();for(const item of owned)item.dispose();}};
}
