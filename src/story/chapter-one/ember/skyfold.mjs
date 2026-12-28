import * as T from '../../../../vendor/three.module.min.js';
import {SKYFOLD} from './skyfold-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

export async function outfit(loader,keep,dead){
 const kit=await loadSculpture(loader,SKYFOLD,'skyfold.task');
 for(const part of kit.children){part.material.dispose();if(dead())part.geometry.dispose();else keep(part.geometry)}
 if(dead())return;
 const detail={kit,texture:null};
 new T.TextureLoader().load('./assets/skyfold.webp',texture=>{
  if(dead()){texture.dispose();return}
  texture.colorSpace=T.SRGBColorSpace;detail.texture=keep(texture);
 },undefined,()=>{});
 return detail;
}
export function stageFold(detail,reader,chest,metal,keep){
 const rig=detail.kit,fold=rig.getObjectByName('windrose'),ties=rig.getObjectByName('streamers');
 fold.material=ties.material=metal;
 fold.name='Packed sail';fold.position.set(0,.021,-.416);
 chest.add(fold);fold.add(ties);ties.position.set(0,-.018,-.051);
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(41,1,.02,18);
 const rim=rig.getObjectByName('shelf');
 rim.material=keep(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
 const light=new T.DirectionalLight(0xffda99,2.14);
 light.position.set(1.7,2.1,1);
 const fill=new T.HemisphereLight(0xfff4dd,0xe2a4bb,1.68);
 const plate=keep(new T.MeshBasicMaterial({map:detail.texture,depthWrite:false,toneMapped:false}));
 const backdrop=new T.Mesh(keep(new T.PlaneGeometry(1,1)),plate);
 backdrop.renderOrder=-10;
 scene.add(light,fill,backdrop,rim);
 const focus=new T.Vector3(),pos=new T.Vector3(),q=new T.Quaternion();
 // Render only the portrait and its small stage during the cutaway. Restore
 // the rig even when a WebGL context is lost between the two shots.
 const cut={scene,lens,render(renderer){
  const parent=reader.parent;
  pos.copy(reader.position);q.copy(reader.quaternion);
  scene.add(reader);reader.position.set(0,0,0);reader.quaternion.identity();
  try{renderer.render(scene,lens)}
  finally{parent.add(reader);reader.position.copy(pos);reader.quaternion.copy(q);reader.updateMatrixWorld(true)}
 }};
 return {pose(w,day,quiet){
  const t=quiet?4:w.clock,f=quiet?0:w.time;
  ties.rotation.set(quiet?0:.14+.079*Math.sin(5.2*f),0,quiet?0:.089*Math.sin(6*f));
  if(!detail.texture||w.smith!=='return'||w.page!==5)return;
  if(!plate.map){plate.map=detail.texture;plate.needsUpdate=true}
  const side=w.side,aspect=w.aspect;
  const ease=1-Math.exp(-t*1.65);
  lens.aspect=aspect;lens.updateProjectionMatrix();
  const span=Math.max(.905,(side?1.23:.532)/aspect),range=span/Math.tan(lens.fov*Math.PI/360);
  const x=-(side?.288*aspect*span:.329)+.022*ease;
  focus.set(x,1.76-(side?0:span*.062),0);
  lens.position.set(x-.16+.035*ease,focus.y+.092, -range-.22*ease);
  lens.lookAt(focus);lens.updateMatrixWorld(true);
  const scale=2*10*Math.tan(lens.fov*Math.PI/360)*Math.max(1.245,aspect/(side?.902:1.34));
  backdrop.scale.set(1.5*scale,scale,1);
  backdrop.position.set((side?-.556:.088)*aspect,side?.157:.188,-1).multiplyScalar(10*Math.tan(lens.fov*Math.PI/360));
  backdrop.position.z=-10;
  backdrop.position.applyMatrix4(lens.matrixWorld);
  backdrop.quaternion.copy(lens.quaternion);
  plate.color.setRGB(.28+.72*day,.31+.69*day,.56+.44*day);
  light.intensity=.75+1.4*day;
  rim.scale.set(1.86,1.19,1.6);rim.position.set(-.22,1.445,.72);
  return cut;
 }};
}
