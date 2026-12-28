// Rook’s breathing engine. Keep the legacy site and its collision proxy.
import {Group,Mesh,Vector3,Points,BufferAttribute,BufferGeometry,MeshBasicMaterial} from '../../vendor/three.module.min.js';
const p=new Vector3();
// Closed, low, balanced and high. The balance notch sits at true noon.
const tilt=v=>v<1?1.085-.475*v:v<2?.61*(2-v):.97*(2-v);
export function fitVent(q,kit,brass,enamel,mist,keep){
 const body=new Group(),legacy=new Group();
 // A warm wash retains the painted iron and copper values at night.
 const metal=keep(brass.clone());
 metal.customProgramCacheKey=()=>'breathing-iron';
 metal.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 function part(name,material=metal){
  const mesh=new Mesh(kit.getObjectByName('forge-'+name).geometry,material);
  mesh.name='forge-'+name;body.add(mesh);return mesh;
 }
 const near=part('body'),far=part('body-far'),wheel=part('wheel'),rim=part('wheel-far');
 const hand=part('hand',enamel),seat=part('seat',enamel);
 const button=part('lock',keep(new MeshBasicMaterial({vertexColors:true})));
 wheel.position.set(0,.881,.483);rim.position.copy(wheel.position);
 hand.position.set(0,1.405,.425);seat.position.set(0,1.405,.405);
 seat.rotation.z=tilt(q.goal);
 const hit={x:0,y:0,r:0};
 const points=new BufferAttribute(new Float32Array(3*28),3);
 const vapour=new Points(keep(new BufferGeometry().setAttribute('position',points)),mist);
 vapour.frustumCulled=false;body.add(vapour);
 // The original LOD callbacks may still toggle their individual children.
 legacy.visible=false;legacy.add(...q.obj.children);q.obj.add(legacy,body);
 function focus(w,camera){
  const tan=Math.tan(camera.fov*Math.PI/360),width=camera.aspect;
  const half=w.side?Math.max(1.47,1.81/width):Math.max(w.compact?2.04:1.7,.895/width);
  const z=.48+half/tan;
  camera.position.set(0,1.18,z).applyMatrix4(q.obj.matrix);
  camera.up.set(0,1,0).transformDirection(q.obj.matrix);
  camera.lookAt(p.set(w.side?half*width*.5:0,w.side?1.18:1.18-half*(w.compact?.228:.12),0).applyMatrix4(q.obj.matrix));
  camera.updateMatrixWorld(true);
  p.set(0,.881,.57).applyMatrix4(q.obj.matrix).project(camera);
  hit.x=(1+p.x)*innerWidth*.5;hit.y=(1-p.y)*innerHeight*.5;
  p.set(.394,.881,.49).applyMatrix4(q.obj.matrix).project(camera);
  hit.r=(1+p.x)*innerWidth*.5-hit.x;w.wheel=hit;w.handle=hit;
 }
 return (w,work,camera,d,t,day,map,compact)=>{
  body.visible=q.obj.visible||!!w;
  if(!body.visible)return;
  if(w)focus(w,camera);
  const fill=(w?.15:.045)+.32*(1-day);
  metal.emissive.setRGB(fill,.95*fill,.94*fill);
  const close=!!w||map<.25&&d<((compact?12:17)+(near.visible?2:0))**2;
  near.visible=wheel.visible=hand.visible=seat.visible=button.visible=close;
  far.visible=rim.visible=!close;
  const locked=work.complete,v=locked?q.goal:w?.value??work.setting;
  wheel.rotation.z=rim.rotation.z=-v*Math.PI/3;
  if(!close)return;
  const pressure=locked?q.goal:w?.pressure??v;
  hand.rotation.z=tilt(pressure);
  const armed=w?.ready&&!locked;
  button.position.copy(wheel.position);
  button.position.z+=locked?-.014:armed?.027:0;
  button.scale.setScalar(armed?1.23+.06*Math.sin(t*6):1);
  button.material.color.setRGB(locked?.18:1,locked?2.8:armed?1.75:1,locked?4:armed?1.21:1);
  vapour.visible=!!t&&d<110;
  if(!vapour.visible)return;
  // Two intermittent vents blend into a single continuous draught.
  const strength=locked?1:w?.fraction||0;
  for(let i=0;i<points.count;i++){
   const side=i%2===0?1:-1;
   const f=(t*(.66+side*.069)+i*.618)%1;
   const pulse=Math.max(0,Math.sin(t*3.8+side-f*3));
   const lift=f*(.49*strength+(.014+.49*pulse)*(1-strength));
   points.setXYZ(i,.32*side+lift*(.24+.19*Math.sin(i+t*3)),2.225+.1*side+lift,-.155+lift*.16*Math.cos(i+t));
  }
  points.needsUpdate=true;
 };
}
