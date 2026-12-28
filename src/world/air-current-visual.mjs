import * as THREE from '../../vendor/three.module.min.js';
import {AIR_CURRENTS,currentStrength} from './air-currents.mjs';
import {WORLD_RADIUS,sampleSurface,tangentBasis,offsetNormal} from './world-data.mjs';
// Sparse, rising wisps and wind-carried leaves mark the same columns that provide lift.
export function createAirCurrentVisual(scene,glow){
 const count=24,positions=new Float32Array(count*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const leafGeometry=new THREE.BufferGeometry();leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.24,-.12,.02,0,0,.055,.26,0,0,-.24,0,.055,.26,.12,.02,0],3));leafGeometry.computeVertexNormals();
 const leafMaterial=new THREE.MeshStandardMaterial({color:'#cdb273',roughness:.85,side:THREE.DoubleSide}),groups=[];
 for(const zone of AIR_CURRENTS){
  // Start the wisps above the highest nearby terrain, including the cliff lip.
  let base=Math.max(0,sampleSurface(zone.normal));for(const radius of [.2,.4,.5])for(let i=0;i<16;i++)base=Math.max(base,sampleSurface(offsetNormal(zone.normal,Math.cos(i*Math.PI/8)*zone.radius*radius,Math.sin(i*Math.PI/8)*zone.radius*radius)));
  const root=new THREE.Group(),up=new THREE.Vector3().fromArray(zone.normal),basis=tangentBasis(zone.normal);root.position.copy(up).multiplyScalar(WORLD_RADIUS+base+2);root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().fromArray(basis.right),up,new THREE.Vector3().fromArray(basis.forward).negate()));
  const mist=new THREE.Points(geometry.clone(),new THREE.PointsMaterial({map:glow,color:zone.kind==='geothermal'?'#e9d5b3':'#dce9dd',size:1.6,transparent:true,opacity:.14,depthWrite:false}));mist.frustumCulled=false;
  const leaves=new THREE.InstancedMesh(leafGeometry,leafMaterial,12);leaves.frustumCulled=false;root.add(mist,leaves);scene.add(root);groups.push({root,mist,leaves,zone});
 }
 geometry.dispose();const dummy=new THREE.Object3D();
 function update(playerPosition,time,mapBlend,profile,reducedMotion=false){
  const density=profile?.weatherDensity??1;
  for(const {root,mist,leaves,zone} of groups){
   const strength=currentStrength(zone,time);root.visible=mapBlend<.2&&strength>.3&&root.position.distanceTo(playerPosition)<190;if(!root.visible)continue;
   mist.material.opacity=.055+.09*Math.min(1,strength/7);mist.geometry.setDrawRange(0,Math.max(8,Math.round(count*density)));leaves.count=Math.max(4,Math.round(12*density));
   const a=mist.geometry.attributes.position,clock=reducedMotion?time*.35:time;
   for(let i=0;i<count;i++){
    const phase=i*2.399,angle=phase+clock*.28,h=4+(i*3.31+clock*1.6)%72,r=zone.radius*(.22+.18*Math.sin(phase+clock*.06));a.setXYZ(i,Math.cos(angle)*r,h,Math.sin(angle)*r);
    if(i<12){dummy.position.set(Math.cos(angle+.4)*r,3+(i*4.3+clock*2.2)%48,Math.sin(angle+.4)*r);dummy.rotation.set(Math.sin(phase+clock)*.5,angle,clock*.7+phase);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);}
   }a.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;
  }
 }
 return {update,groups};
}
