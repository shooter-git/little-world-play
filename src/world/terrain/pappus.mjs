import * as T from '../../../vendor/three.module.min.js';
import {offsetNormal,tangentBasis} from '../world-data.mjs';
import {AIR_CURRENTS,currentStrength} from '../air-currents.mjs';
import {loadSculpture} from '../../rendering/packed-sculpture.mjs';
import {brushContact} from '../../story/chapter-one/clover/meadow.mjs';
import {PAPPUS} from './pappus-art.mjs';

// Use the exposed edge of each live current. Leave the launch line, landing
// strip and the approach to the survey screen open.
export function clockBeds(ground){
 const beds=[];
 for(const id of ['clover-ridge','survey-lift']){
  const cliff=id==='clover-ridge',zone=AIR_CURRENTS.find(w=>w.id===id);
  const {right,forward}=tangentBasis(zone.normal);
  const up=new T.Vector3(...zone.normal),sites=[];
  const centre=up.clone().multiplyScalar(ground.radiusAt(zone.normal));
  let roll=cliff?539:713;
  const dice=()=>((roll=(Math.imul(roll,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<156;i++){
   const z=(dice()-.5)*(cliff?20:23),d=dice();
   const x=cliff?-3.3-4.6*d+.59*Math.sin(z*.68):.64+d*6+.77*Math.sin(z*.61);
   const yaw=dice()*Math.PI*2,size=.43+.46*dice()+.14*Math.cos(z*1.7);
   if(Math.abs(z)<1.3||!cliff&&x>4&&z<-.5&&z>-9||cliff&&d>.68&&Math.sin(z*1.15)>.14)continue;
   const axis=offsetNormal(zone.normal,x,z);
   const matrix=ground.matrix(axis,yaw,size,null,true,.044);
   const root=new T.Vector3().setFromMatrixPosition(matrix);
   const normal=new T.Vector3().setFromMatrixColumn(matrix,1).normalize();
   if(normal.dot(up)<.89||sites.some(s=>s.root.distanceToSquared(root)<.58))continue;
   const head=new T.Vector3(.26*Math.cos(.42),1.19,.26*Math.sin(.42)).applyMatrix4(matrix);
   // A horizontal drift towards the cylinder axis must not pull a seed
   // down through the cliff. Start the spiral in its own tangent plane.
   const origin=centre.clone().addScaledVector(up,head.dot(up)-centre.dot(up));
   sites.push({root,head,origin,matrix,high:false,phase:i*2.4});
  }
  beds.push({zone,cliff,sites,centre,up,right:new T.Vector3(...right),forward:new T.Vector3(...forward)});
 }
 return beds;
}

function surface(sheet,contacts,clock,seed){
 const mat=new T.MeshStandardMaterial({map:sheet,alphaTest:seed ? .25 : .37,vertexColors:true,side:T.DoubleSide,roughness:.94});
 mat.customProgramCacheKey=()=>seed?'pappus-air':'pappus-bed';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,contacts.uniforms,{puffTime:clock});
  s.vertexShader=brushContact+'uniform float puffTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 anchor=instanceMatrix[3].xyz;
   float sway=sin(puffTime*2.6+dot(anchor,vec3(.6,.7,.52)));
   ${seed?`transformed.y+=sway*.021*smoothstep(.03,.16,position.y)*length(position.xz)*4.;`:`
   vec3 dx=instanceMatrix[0].xyz,dz=instanceMatrix[2].xyz;
   vec3 foot=nearestBoot(anchor);
   float bend=1.-smoothstep(.04,.83,dot(foot,foot));
   vec3 shift=vec3(.11,.05,.08)*sway+foot*bend*.67;
   transformed.xz+=smoothstep(.04,1.18,position.y)*vec2(dot(dx,shift),dot(dz,shift))/max(.05,dot(dx,dx));
   transformed.y*=1.-.63*bend*smoothstep(.0,.46,position.y);
   transformed*=smoothstep(.16,.91,distance(anchor,cameraPosition));`}
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(.34*normal+.87*mat3(viewMatrix)*normalize(cameraPosition));
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(.07+${seed?'.22':'.12'}*smoothstep(.13,.6,diffuseColor.b));
  `).replace('#include <alphatest_fragment>',`
   diffuseColor.a*=1.+.81*smoothstep(7.,42.,length(vViewPosition));
   #include <alphatest_fragment>
  `);
 };
 return mat;
}

export function seedClocks(kit,sheet,ground,contacts){
 const beds=clockBeds(ground),clock={value:0},root=new T.Group();
 const green=surface(sheet,contacts,clock,false),ivory=surface(sheet,contacts,clock,true);
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),tilt=new T.Euler();
 function batch(name,key,mat,limit){
  const mesh=new T.InstancedMesh(kit.getObjectByName(key).geometry,mat,limit);
  mesh.name='Copperwind '+name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);return mesh;
 }
 const near=batch('clocks','clock',green,60),far=batch('rim','clock-bank',green,312),air=batch('seeds','parachute',ivory,52);
 const view=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere(),spin=new T.Quaternion();
 for(const bed of beds)bed.orientation=new T.Quaternion().setFromUnitVectors(up,bed.up);
 function update(player,camera,time,low,hidden,reduced){
  root.visible=!hidden;clock.value=reduced?0:time;
  for(const mesh of root.children){mesh.count=0;mesh.visible=false;}
  if(hidden)return;
  camera.updateMatrixWorld();
  view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const b of beds){
   const dist=b.centre.distanceTo(player);
   if(dist>111||!view.intersectsSphere(bounds.set(dummy.position.copy(b.centre).addScaledVector(b.up,15),35)))continue;
   for(const s of b.sites){
    const d=s.root.distanceToSquared(player);
    if(d>88*88||!view.intersectsSphere(bounds.set(s.root,2.2)))continue;
    const cut=(low?9:18)+1.3*Math.sin(s.phase)+(s.high?2:0);
    s.high=d<cut*cut&&near.count<(low?27:60);
    const batch=s.high?near:far;
    batch.setMatrixAt(batch.count++,s.matrix);
   }
   if(reduced||!b.sites.length)continue;
   const power=Math.min(1,currentStrength(b.zone,time)/5);
   for(let j=0;j<(low?18:26);j++){
    const s=b.sites[Math.floor(j*b.sites.length/(low?18:26))],phase=j*2.39996;
    const t=(time*(.103+.018*Math.sin(phase))+j*.381966)%1;
    const rise=t*(32+t),peel=1-Math.exp(-t*t*21),turn=phase+t*4.1;
    dummy.position.copy(s.head).lerp(s.origin,.65*peel)
     .addScaledVector(b.up,rise).addScaledVector(b.right,peel*((b.cliff?4:-2)+3*Math.cos(turn)))
     .addScaledVector(b.forward,peel*3*Math.sin(turn));
    tilt.set(.34*Math.sin(time*2.1+phase),time*1.7+phase,.42*Math.sin(time*2.38-phase));
    dummy.quaternion.copy(b.orientation).multiply(spin.setFromEuler(tilt));
    dummy.scale.setScalar((.88+.23*Math.cos(phase)+.49*peel)*Math.min(1,t*18,(1-t)*8,(111-dist)/29,dummy.position.distanceToSquared(camera.position)*.85)*power);
    dummy.updateMatrix();air.setMatrixAt(air.count++,dummy.matrix);
   }
  }
  for(const mesh of root.children)if(mesh.count){
   mesh.visible=true;mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {root,beds,update,dispose(){
  root.removeFromParent();
  for(const mesh of root.children){mesh.dispose();mesh.geometry.dispose();}
  green.dispose();ivory.dispose();sheet.dispose();
 }};
}

export async function loadClocks(loader,ground,contacts){
 const [model,paint]=await Promise.allSettled([
  loadSculpture(loader,PAPPUS.kit,'pappus.task'),
  new T.TextureLoader().loadAsync('./assets/stream/'+PAPPUS.cloth+'.webp')
 ]);
 const kit=model.value,sheet=paint.value;
 kit?.traverse(o=>o.material?.dispose());
 try{
  if(!kit||!sheet)throw model.reason||paint.reason;
  sheet.flipY=false;sheet.colorSpace=T.SRGBColorSpace;
  return seedClocks(kit,sheet,ground,contacts);
 }catch(error){
  kit?.traverse(o=>o.geometry?.dispose());sheet?.dispose();throw error;
 }
}
