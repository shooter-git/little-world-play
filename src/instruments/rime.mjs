// A fixed enamel sky, separate objective, and a sprung catch. The original
// cradle, low-detail optic, indicator, placement and collision remain in use.
import {Group,Mesh,Vector3,Points,BufferAttribute,BufferGeometry} from '../../vendor/three.module.min.js';
const p=new Vector3();
function screen(q,camera,x,y,z,target){
 p.set(x,y,z).applyMatrix4(q.obj.matrix).project(camera);
 target.x=(p.x+1)*innerWidth*.5;target.y=(1-p.y)*innerHeight*.5;
}
// Pawl landing on a brass tooth followed by a lighter spring return.
// The effects bus caches this small, deterministic buffer at its actual rate.
export function pawl(rate){
 const sound=new Float32Array(Math.ceil(.125*rate));
 let seed=15487;
 for(let i=0;i<sound.length;i++){
  const t=i/rate,tail=Math.max(0,t-.032);
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const rasp=seed/2147483648-1;
  sound[i]=(.42*rasp+.29*Math.sin(14370*t))*Math.exp(-392*t)
    +.18*Math.sin(6350*t)*Math.exp(-67*t)
    +.18*Math.sin(21790*tail)*Math.exp(-222*tail);
 }
 return sound;
}
export function fitGlass(q,kit,brass,enamel,dust,keep){
 const body=new Group(),hit={x:0,y:0},circle={x:0,y:0,r:1};
 const metal=keep(brass.clone()),pin=keep(enamel.clone()),sky=keep(enamel.clone());
 const part=(name,material=metal)=>{
  const id='iris-'+name,mesh=new Mesh(kit.getObjectByName(id).geometry,material);
  mesh.name=id;body.add(mesh);return mesh;
 };
 const orbit=part('orbit'),far=part('orbit-far'),plate=part('sky',sky);
 const wheel=part('vernier',enamel);wheel.position.y=1.1;
 const key=['lantern','wing','gate'][q.index];
 const star=part(key+'-star',enamel),guide=part(key+'-guide',enamel);
 const catchPin=part('latch',pin),frost=part('rime',enamel);
 guide.position.set(0,1.1,.103);star.position.set(0,1.1,.134);
 catchPin.position.set(0,.516,.172);frost.position.set(0,1.61,.164);
 const pts=new BufferAttribute(new Float32Array(3*22),3);
 const spark=new Points(keep(new BufferGeometry().setAttribute('position',pts)),dust);
 spark.frustumCulled=false;body.add(spark);
 // Wait for the entire kit before mounting. A failed stream leaves the
 // original working instrument and the accessible controls intact.
 body.name='iris-sight';q.obj.add(body);
 return (w,work,camera,d,t,day,map,compact)=>{
  const close=!!w||map<.25&&d<((compact?12:17)+(orbit.visible?1.2:0))**2;
  body.visible=!!w||map<.25&&d<(compact?25:31)**2;
  if(!body.visible)return;
  far.visible=!close;
  wheel.visible=plate.visible=star.visible=guide.visible=orbit.visible=catchPin.visible=close;
  const locked=work.complete,turn=((locked?q.goal:w?.value??work.setting)-q.goal)*.79;
  q.axis.rotation.y=0;q.axis.rotation.z=turn;
  metal.emissive.setRGB(.077,.048,.025).multiplyScalar(1-day);
  if(!close){frost.visible=spark.visible=false;return}
  const armed=w?.ready&&!locked;
  if(w){
   screen(q,camera,0,1.1,.149,circle);screen(q,camera,.55,1.1,.149,hit);circle.r=hit.x-circle.x;
   screen(q,camera,armed?.04:0,armed?.519:.558,.24,hit);w.handle=hit;w.glass=circle;w.pawl=pawl;
  }
  wheel.rotation.z=star.rotation.z=turn;
  const focus=locked?1:w?.zoom??.88;
  star.scale.set(focus,focus,1);
  const slide=locked?(t&&w?w.latched:1):0;
  const swing=1-(1-slide)**3;
  catchPin.rotation.z=-1.34*(1-swing);
  catchPin.position.z=.172+.035*(armed?1:locked?1-slide:0);
  pin.color.setRGB(locked?.29:1,locked?1.68:armed?1.22:1,locked?1.84:1);
  const size=armed?1.31+.065*Math.sin(t*5):1;
  catchPin.scale.setScalar(size);
  sky.color.setRGB(1,1+swing*.55,1+swing*.18);
  const melt=locked?1-swing:Math.min(1,.18+.58*Math.abs(turn)+Math.abs(1-focus)*1.65);
  frost.visible=melt>.01;frost.scale.set(Math.sqrt(melt),melt,1);
  spark.visible=!!t&&!!w&&(locked?slide<1:w.aligned);
  if(!spark.visible)return;
  for(let i=0;i<pts.count;i++){
   const f=locked?slide:(t*.74+.618*i)%1,a=i*2.4+f;
   const r=.29+.22*f;
   if(locked)pts.setXYZ(i,Math.sin(a)*(.38+.28*f),1.58-.22*(i%4)/4-.75*f*f,.23+.12*f);
   else pts.setXYZ(i,Math.sin(a)*r,1.1+Math.cos(a)*r,.15+.12*f);
  }
  pts.needsUpdate=true;
 };
}
