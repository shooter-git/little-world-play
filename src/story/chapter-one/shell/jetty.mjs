// Nori's service walk follows the rendered sand without changing the save grid.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {reach} from '../fernwood/sprig.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {lampAssembly} from './tide-lantern.mjs';
import {OCEAN_RADIUS,waveHeight} from '../../../world/terrain/ocean.mjs';
import {JETTY} from './jetty-art.mjs';
import {pierYaw,bend,width} from './pier-layout.mjs';
export async function loadJetty(loader,site,ground,scene,kit){
 return mountJetty(await loadSculpture(loader,JETTY,'jetty.task'),site,ground,scene,kit,loader);
}
export function mountJetty(model,site,ground,scene,kit,loader){
 const out=new T.Group(),v=new T.Vector3(),m=out.matrix;
 out.name='Shellsong · supply pier';out.matrixAutoUpdate=false;
 m.copy(site.obj.matrix).multiply(new T.Matrix4().makeRotationY(pierYaw));
 const back=m.clone().invert(),grid=new Map();
 function level(i,j){
  const key=j*128+i;
  if(grid.has(key))return grid.get(key);
  // Start on the spherical tangent, then project toward the sloping waterline.
  let h=-j*j/(32*(OCEAN_RADIUS-.015));
  for(let k=0;k<(j>184?5:2);k++){
   v.set(i*.25,h,j*.25).applyMatrix4(m).normalize();
   h=v.multiplyScalar(ground.radiusAt(v.toArray())+.045).applyMatrix4(back).y;
  }
  grid.set(key,h);
  return h;
 }
 function height(x,z){
  x*=4;z*=4;
  const i=Math.floor(x),j=Math.floor(z),u=x-i,t=z-j;
  return (1-t)*((1-u)*level(i,j)+u*level(i+1,j))+t*((1-u)*level(i,j+1)+u*level(i+1,j+1));
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.06,side:T.DoubleSide});
 const meshes={},lod=[];
 for(const name of ['landing','walk','bench','strand','rose','fleet','buoys','ledger','rings']){
  const item=model.getObjectByName('jetty-'+name);
  item.material.dispose();item.material=mat;item.removeFromParent();
  meshes[name]=item;
  if(name==='ledger'||name==='rings')continue;
  out.add(item);
  const geo=item.geometry,p=geo.attributes.position;
  // The pin heads and rope windings can disappear below a pixel.
  // Extract a second index over the same vertices before bending the deck.
  if(['walk','bench','strand','fleet','buoys'].includes(name)){
   const index=geo.index,farIndex=[],post=name==='fleet'||name==='buoys';
   // Distant board courses share the end, middle and outer rails of
   // the same plank. Keep the sides closed when looking up the beach.
   if(!post){
    const plank=(start)=>{
     const edge=[0,2,4,6];
     for(const row of [1,3])for(let k=1;k<edge.length;k++){
      const a=start+7*row+edge[k-1],b=start+7*row+edge[k];
      farIndex.push(a,b,b+14,a,b+14,a+14);
     }
     for(const a of [start+7,start+35])farIndex.push(a,a+2,a+4,a,a+4,a+6);
    };
    // Blender emits the seven rows in order. The lower left tip
    // starts a new course just before the first bevel.
    for(let j=0;j+48<p.count;j++)if(p.getY(j)<-.17&&p.getX(j)<0&&p.getY(j+1)>-.1)plank(j);
   }else for(let j=0;j<index.count;j+=3){
    const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2);
    const lo=Math.min(p.getY(a),p.getY(b),p.getY(c)),hi=Math.max(p.getY(a),p.getY(b),p.getY(c));
    if(lo<.14||hi>.54)farIndex.push(a,b,c);
   }
   lod.push({geo,far:new T.Uint16BufferAttribute(farIndex,1)});
  }
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i),x=p.getX(i)+bend(z);
   p.setXYZ(i,x,p.getY(i)+height(x,z),z);
  }
  // Averaging in quantized Int8 space loses highlights along the chamfers.
  // Keep the authored normals. The deck bends with the sphere, so rotate
  // the brushwork and normal together at each point.
  const normal=geo.attributes.normal,up=new T.Vector3(0,1,0),rot=new T.Quaternion(),axis=new T.Vector3();
  for(let i=0;i<p.count;i++){
   axis.fromBufferAttribute(p,i).applyMatrix4(m).normalize().transformDirection(back);
   v.fromBufferAttribute(normal,i).applyQuaternion(rot.setFromUnitVectors(up,axis));
   normal.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeBoundingBox();geo.computeBoundingSphere();
  if(lod.at(-1)?.geo===geo){
   // Keep both GPU index buffers owned by a disposable geometry.
   const row=lod.at(-1);
   row.item=item;row.low=new T.BufferGeometry();
   for(const key in geo.attributes)row.low.setAttribute(key,geo.attributes[key]);
   row.low.setIndex(row.far);row.low.boundingSphere=geo.boundingSphere;
   row.center=geo.boundingSphere.center.clone().applyMatrix4(m);
  }
 }
 scene.add(out);
 const {ledger,rose}=meshes;
 const path=tidePath(m,scene);
 const datum=height(0,0)+.021;
 let stage,evening,ready,closed=false,failed=false;
 let chart,preparing=false;
 function chartTable(g,w){
  preparing=true;
  import('../../chapter-two/coast/saltink.mjs').then(m=>m.openChart(g,loader)).then(c=>{
   if(closed)c.dispose();else chart=c;
  }).catch(()=>{w.noChart=true}).finally(()=>{preparing=false});
 }
 function prepare(g,w){
  ready=import('./tidepage.mjs').then(m=>m.openTidepage(kit,g,loader,out,height)).then(c=>{
   if(closed)c.dispose();else evening=c;
  }).catch(()=>{failed=w;ready=null});
 }

 return {out,meshes,get ready(){return ready},
  lift(point){
   if(point.isVector3)v.copy(point);else v.fromArray(point);
   v.applyMatrix4(back);
   const z=v.z;
   if(z< -2.54||z>54.02||Math.abs(v.x)>3.42)return 0;
   const x=Math.abs(v.x-bend(z)),half=width(z);
   return Math.min(1,Math.max(0,(half+.06-x)*9))*(Math.hypot(x,z)<1.35?.06:.045);
  },
  draw(options,pos,map,camera,time,local,day,compact=false){
   const w=options.reel;
   const show=w?.handoff&&w.mode==='talk';
   const bay=show&&w.page===4;
   path.update(bay?options.reducedMotion?2:w.clock:!w&&local?.lanternOn&&day<.42&&map<.1&&pos.distanceToSquared(path.start)<17**2?2:0,time,bay?w:null,camera);
   if(stage)stage.root.visible=false;
   const d=pos.distanceToSquared(site.position);
   evening?.hide(d,day);
   if(!w?.chart||w.mode!=='talk')chart?.hide();
   out.visible=map<.1&&d<106**2;
   rose.visible=d<38**2;

   if(out.visible)for(const row of lod){
    const limit=(compact?9:16)+(row.item.geometry===row.low?0:3);
    row.item.geometry=pos.distanceToSquared(row.center)<limit*limit?row.geo:row.low;
   }
   const g=site.obj.userData.guideRig;
   if(!g?.pivot)return;
   const arm=g['arm-L'],elbow=g['elbow-L'];
   if(!ledger.parent)g.pivot.add(ledger);
   g.pivot.position.y=datum;
   ledger.visible=d<16**2;
   if(!ledger.visible)return;
   if(loader&&!ready&&(w?.nightAtPier||day<.32&&local?.mode==='walk'&&!w&&failed===false)&&failed!==w)prepare(g,w);
   if(w?.chart&&w.mode==='talk'){
    if(chart){ledger.visible=false;chart.pose(w,camera,options.reducedMotion);return true}
    if(loader&&!preparing&&!w.noChart)chartTable(g,w);
   }
   if(evening&&w?.nightAtPier&&w.mode==='talk'){
    ledger.visible=false;
    evening.pose(w,camera,options.reducedMotion);
    return true;
   }
   arm.rotation.set(-.16,.31,-.19);
   elbow.rotation.set(-1.34,.25,.93);
   ledger.position.set(-.156,1.131,.252);
   ledger.rotation.set(-.06,-.43,.065);
   if(show&&!bay){
    stage??=exchange(kit,g,meshes.rings);
    stage.pose(w,camera,options.reducedMotion);
   }
  },
  dispose(){
   closed=true;chart?.dispose();evening?.dispose();path.dispose();stage?.dispose();out.removeFromParent();ledger.removeFromParent();
   for(const row of lod){row.item.geometry=row.geo;row.low.dispose()}
   for(const obj of Object.values(meshes))obj.geometry.dispose();
   mat.dispose();
  }
 };
}

const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
function exchange(kit,g,rings){
 const root=new T.Group(),reader=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root:reader}),rig=actor.rig;
 for(const o of reader.children)if(/glider|motor/.test(o.name))o.visible=false;
 const workshop=lampAssembly(kit),lamp=kit.getObjectByName('tide-lantern').clone(true);
 workshop.attach(lamp);lamp.scale.setScalar(.65);lamp.add(rings);
 root.add(reader,lamp);g.pivot.add(root);
 reader.rotation.y=-1.98;reader.position.set(.941,-.019,.415);
 const spin=reader.quaternion.clone().invert();
 const v=new T.Vector3(),q=new T.Vector3(),pole=new T.Vector3(),target=new T.Vector3();
 const palm=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,-Math.PI/2,0));
 function pose(w,camera,reduced){
  root.visible=true;
  const t=reduced||w.page>0?3:w.clock;
  const offer=ease(t/.63),take=ease((t-.68)/.68),close=ease((t-.53)/.19);
  const withdraw=ease((t-.77)/.83);
  const tap=w.page===2?(reduced?1:ease(w.clock/.45)*(1-ease((w.clock-.9)/.51))):0;
  const arm=g['arm-R'],fore=g['elbow-R'];
  g.right.fill(0);g.right[0]=withdraw*.87*(1-tap);
  arm.rotation.set(-.19+.13*withdraw,0,.195);
  fore.rotation.set(-1.12-.256*offer+1.21*withdraw,0,-.045);
  g.head.rotation.set(.31-.26*take+.51*tap,.63+.21*take-1.1*tap,-.06);
  // The lens rests on the flat palm until the explorer closes a hand on the bar.
  lamp.position.set(.012,-.411,.053).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(arm.quaternion).add(arm.position);
  if(t>.68){
   lamp.position.set(.333972,1.102018,.470802);
   lamp.position.x+=.385*take;
   lamp.position.y+=.059*Math.sin(Math.PI*take)-.22*take;
   lamp.position.z+=.318*take;
  }
  if(tap){
   // Bring the fingertips to the brass clasp, turning the palm toward the cover.
   q.set(-.033,1.144,.355);
   target.set(.015,-.499,.026).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(arm.quaternion).add(arm.position).lerp(q,tap);
   target.z+=.16*Math.sin(tap*Math.PI);
   reach(arm.position,target,pole.set(.89,-1,-.27),arm,fore,.32,.5);
  }
  lamp.rotation.y=reader.rotation.y+Math.PI;
  workshop.update(w.time,reduced);
  rig.head.rotation.set(.16+.16*take,.19,-.04);
  rig.wrap?.(rig.head.rotation.x);blink(rig.eyes,w.time,.68,reduced);
  const [idle,l]=rig.sides;
  idle.arm.rotation.set(-.13,0,-.15);idle.elbow.rotation.set(-.2,0,.04);
  idle.knuckle.rotation.z=-.4;idle.tip.rotation.z=-.33;
  target.copy(lamp.position).sub(reader.position).applyQuaternion(spin);
  target.y+=.706*.65;
  target.add(v.set(0,.046,0).applyQuaternion(palm));
  // Approach over the handle, never through the glass.
  target.lerp(v.set(.42,1.06,.147),1-offer);
  target.y+=.168*Math.sin(offer*Math.PI);
  target.z-=.116*Math.sin(offer*Math.PI);
  q.copy(l.arm.position).add(rig.chest.position);
  reach(q,target,pole.set(.77,-1,-.42),l.arm,l.elbow,.32,.32);
  l.hand.quaternion.copy(l.arm.quaternion).multiply(l.elbow.quaternion).invert().multiply(palm);
  l.knuckle.rotation.z=.42-.63*close;l.tip.rotation.z=1.26*l.knuckle.rotation.z;
  g.pivot.updateMatrixWorld(true);
  const side=w.side,aspect=camera.aspect;
  const span=Math.max(.73,.941/(aspect*(side?.5:1)));
  const offset=side?span*aspect*.45:0;
  const frame=g.pivot.matrixWorld;
  camera.up.set(0,1,0).transformDirection(frame);
  camera.position.set(.42+offset,1.62,.43+span/Math.tan(camera.fov*Math.PI/360)).applyMatrix4(frame);
  camera.lookAt(v.set(.42+offset,1.315-(side?0:w.shift*span),.43).applyMatrix4(frame));
  camera.updateMatrixWorld();
 }
 return {root,pose,dispose(){
  root.removeFromParent();disposeExplorerSkin(actor);
  const shell=lamp.getObjectByName('Tide fittings');
  shell.geometry.dispose();shell.material.dispose();
  lamp.getObjectByName('lantern-light').material.dispose();
  lamp.getObjectByName('Tide silhouette').material.dispose();
 }};
}

// A low glancing reflection breaks into beads on the swell. It exists in
// world space so the same thread can be followed with the equipped lamp.
function tidePath(matrix,scene){
 const count=87,geo=new T.BufferGeometry(),index=[],uv=[],points=[];
 const up=new T.Vector3(),side=new T.Vector3(),v=new T.Vector3(),f=new T.Vector3();
 for(let i=0;i<=count;i++){
  const t=i/count,z=55.94+t*11.72,x=.24+2.65*t+.44*Math.sin(8*t);
  v.set(x,-9,z).applyMatrix4(matrix).normalize().multiplyScalar(OCEAN_RADIUS);
  points.push(v.toArray());
  uv.push(0,t,1,t);
  const j=i*2;
  if(i<count)index.push(j,j+1,j+3,j,j+3,j+2);
 }
 const start=new T.Vector3().fromArray(points[0]);
 const pos=new T.BufferAttribute(new Float32Array(points.length*6),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{reveal:{value:0},drift:{value:0}},
  vertexShader:`varying vec2 at;
   void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 at;uniform float reveal,drift;
   void main(){
    float u=abs(at.x-.5),y=at.y;
    float w=.045+.03*sin(92.*y-drift*2.);
    float core=1.-smoothstep(.014,w+.024,u);
    float halo=1.-smoothstep(.02,.49,u);
    float lead=1.-smoothstep(0.,.06,abs(reveal-y));
    float opacity=(core+halo*(.29+lead*.38))*(1.-smoothstep(reveal-.11,reveal,y))*smoothstep(0.,.028,y);
    gl_FragColor=vec4(mix(vec3(1.,.41,.019),vec3(1.,.95,.47),core),opacity);
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,mat);mesh.name='A glint in the foam';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=3;
 scene.add(mesh);
 return {start,update(amount,time,w,camera){
  mesh.visible=amount>0;
  if(!mesh.visible)return;
  mat.uniforms.reveal.value=1.1*ease(amount/1.67);
  mat.uniforms.drift.value=time;
  side.set(1,0,0).transformDirection(matrix);
  for(let i=0;i<=count;i++){
   const p=points[i];
   v.fromArray(p).setLength(OCEAN_RADIUS+.022+waveHeight(p,time)*Math.min(1,i/38));
   v.addScaledVector(side,-.21);pos.setXYZ(i*2,v.x,v.y,v.z);
   v.addScaledVector(side,.42);pos.setXYZ(i*2+1,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;
  if(!w)return;
  up.copy(start).normalize();camera.up.copy(up);
  f.set(0,0,1).transformDirection(matrix).projectOnPlane(up).normalize();
  const shift=w.side?-1.57:0;
  camera.position.copy(start).addScaledVector(side,1.57+shift).addScaledVector(up,1.71).addScaledVector(f,-2.27);
  camera.lookAt(v.copy(start).addScaledVector(side,1.14+shift).addScaledVector(f,2.82).addScaledVector(up,w.side?.51:.04));
  camera.updateMatrixWorld();
 },dispose(){mesh.removeFromParent();mat.dispose();geo.dispose()}};
}
