import {createMarineMotion,stepMarineMotion} from './marine-behavior.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {lagoonPaint,makeBeads,createShallowWake} from '../story/chapter-one/tideglass/lagoon.mjs';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
import {WORLD_RADIUS,offsetNormal,sampleSurface,tangentBasis} from '../world/world-data.mjs';
const V=a=>new THREE.Vector3().fromArray(a);
function fishPoint(site,index,time){
 const phase=time*(.19+.008*index)+index*1.452;
 const x=2.6*Math.sin(phase)+.76*Math.sin(phase*.58+index);
 const z=2.1*Math.cos(phase*1.08+index*.27)+.53*Math.sin(time*.23+1.6*index);
 const n=offsetNormal(site.normal,x,z),floor=sampleSurface(n);
 const normal=floor< -1.6?n:site.normal;
 const depth=Math.min(-(normal===n?floor:sampleSurface(normal))-.54,1.12+.265*Math.sin(time*.47+index));
 return {normal,position:normal.map(v=>v*(WORLD_RADIUS-depth))};
}
export function sampleReefFish(site,index,time){const state=fishPoint(site,index,time),next=fishPoint(site,index,time+.025),up=V(state.normal),forward=V(next.position).sub(V(state.position)).projectOnPlane(up);if(forward.lengthSq()<1e-8)forward.copy(V(tangentBasis(state.normal).forward));return {...state,heading:forward.normalize().toArray(),tail:Math.sin(time*7.5+index*1.1)*.34};}
function surfaceMatrix(normal,height,yaw=0,size=1){const up=V(normal),forward=V(tangentBasis(normal).forward).applyAxisAngle(up,yaw),right=new THREE.Vector3().crossVectors(up,forward).normalize();return new THREE.Matrix4().makeBasis(right,up,forward).scale(new THREE.Vector3().setScalar(size)).setPosition(up.clone().multiplyScalar(WORLD_RADIUS+height));}
function reefGeometry(grass){const parts=[];if(grass){for(let i=0;i<9;i++){const height=.75+(i%3)*.18,g=new THREE.PlaneGeometry(.075,height,1,4);g.translate(0,height/2,0);const p=g.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,Math.sin(p.getY(j)*1.8)*.18);g.rotateY(i*2.399);g.translate(Math.sin(i*2.399)*.22,0,Math.cos(i*2.399)*.22);parts.push(g);}}else{for(let i=0;i<7;i++){const h=.3+(i%3)*.13,g=new THREE.CylinderGeometry(.025,.055,h,6,2),a=i*2.399;g.translate(0,h/2,0);g.rotateZ(Math.sin(a)*.6);g.rotateY(a);g.translate(Math.sin(a)*.12,0,Math.cos(a)*.12);parts.push(g);}}const result=mergeGeometries(parts);parts.forEach(g=>g.dispose());result.computeVertexNormals();return result;}
export function createMarine(scene,kit,world,ground){
 const reefs=[],clock={value:0},amount={value:1};
 const frond=kit.getObjectByName('shelf-grass'),branch=kit.getObjectByName('shelf-coral');
 const grassGeo=frond?.geometry||reefGeometry(true),coralGeo=branch?.geometry||reefGeometry(false);
 const grassMat=new THREE.MeshStandardMaterial({color:frond?'#ffffff':'#3b7960',vertexColors:!!frond,roughness:1,side:THREE.DoubleSide});
 const coralMat=new THREE.MeshStandardMaterial({color:branch?'#ffffff':'#b47765',vertexColors:!!branch,roughness:.84});
 coralMat.side=THREE.DoubleSide;
 const wake=createShallowWake();lagoonPaint(grassMat,'grass',clock,amount,wake);
 lagoonPaint(coralMat,'coral',clock,amount);
 for(const site of world.marine||[]){const group=new THREE.Group();group.name=site.id;scene.add(group);for(const grass of [false,true]){const mesh=new THREE.InstancedMesh(grass?grassGeo:coralGeo,grass?grassMat:coralMat,grass?20:7);mesh.receiveShadow=true;
   const source=grass?frond:branch;
   mesh.name=grass?'Pearl grass':'Flame coral';
   if(source?.current)mesh.userData.gate={near:source.geometry,far:source.current};
   const tint=new THREE.Color();
   let count=0;for(let i=0;i<(grass?20:7);i++){const a=i*2.399,n=offsetNormal(site.normal,Math.sin(a)*(1+(i%4)),Math.cos(a)*(1+(i%4))),floor=sampleSurface(n);if(floor> -1.6)continue;const scale=(grass?.8:1)*(.86+.079*(i%5));
   const tone=.5+.5*Math.sin(2.54*i+7*site.normal[0]);
   // The first seven planting points also carry coral. Shade the
   // understorey and comb it around the base in the grass shader.
   mesh.setColorAt(count,grass?tint.setRGB(.67+.48*tone,i<7?.84:.95,.9-.31*tone):tint.setRGB(1,.67+.45*tone,1.1-.47*tone));
   if(ground){
    const hit=ground.sample(n);
    if(V(hit.normal).dot(V(n))<.74)continue;
    const m=surfaceMatrix(n,floor,a,scale);
    m.setPosition(V(hit.position).addScaledVector(V(n),-.04));
    mesh.setMatrixAt(count++,m);
   }else mesh.setMatrixAt(count++,surfaceMatrix(n,floor-.04,a,scale));}mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.22;group.add(mesh);
  }
  const beads=makeBeads(group.children[1],clock);
  group.add(beads);
  reefs.push({site,group,beads,position:V(site.normal).multiplyScalar(WORLD_RADIUS)});}
 const fishRoot=kit.getObjectByName('reef-fish');if(!fishRoot)throw new Error('Missing reef fish model');fishRoot.updateMatrixWorld(true);const inverse=fishRoot.matrixWorld.clone().invert(),tail=fishRoot.getObjectByName('reef-fish-tail'),tailBase=new THREE.Matrix4().multiplyMatrices(inverse,tail.matrixWorld),parts=new Map();
 fishRoot.traverse(o=>{if(!o.isMesh)return;const isTail=o.parent===tail,key=`${o.material.name}:${isTail}`,frame=isTail?tail.matrixWorld.clone().invert():inverse,geometry=o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame,o.matrixWorld));if(!parts.has(key))parts.set(key,{geometries:[],material:o.material,isTail,current:o.current});parts.get(key).geometries.push(geometry);});
 const batches=[];for(const part of parts.values()){const geometry=mergeGeometries(part.geometries);part.geometries.forEach(g=>g.dispose());const mesh=new THREE.InstancedMesh(geometry,part.material,32);mesh.count=0;mesh.frustumCulled=false;mesh.name=part.isTail?'Swimming reef tails':'Swimming reef fish';let paddle;
   if(part.current){
    mesh.userData.gate={near:geometry,far:part.current};
    paddle=new THREE.InstancedBufferAttribute(new Float32Array(64),2).setUsage(THREE.DynamicDrawUsage);
    for(const g of [geometry,part.current])g.setAttribute('paddle',paddle);
    lagoonPaint(part.material,'fish',clock,amount);
   }
   scene.add(mesh);batches.push({mesh,paddle,isTail:part.isTail});
 }
 function choose(mesh,close){
  const variants=mesh.userData.gate;
  if(variants)mesh.geometry=close?variants.near:variants.far;
 }
 const radial=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3();
 const up=new THREE.Vector3(),size=new THREE.Vector3(),origin=new THREE.Vector3();
 const matrix=new THREE.Matrix4(),tailPose=new THREE.Matrix4(),bend=new THREE.Matrix4();
 let coast,pending=false,retired=false,nextTry=0;
 function prepare(time){
  if(pending||retired||coast||time<nextTry||!ground||typeof window==='undefined')return;
  pending=true;
  import('./cockle.mjs').then(async({loadStrand,settle})=>{
   const geometry=await loadStrand();
   if(retired){geometry.dispose();return}
   const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,side:THREE.DoubleSide});
   coast={geometry,material,settle};
  }).catch(()=>{nextTry=time+20}).finally(()=>{pending=false});
 }
 const swimmers=new Map();let visibleFish=0;
 const nearby=[];
 let closeFish=false;
 const dart=new THREE.Vector3();
 function update(position,time,mapBlend,players=[],reduced=false,quality='balanced',openNets=[],plume=null){
  clock.value=time;amount.value=reduced?0:1;
  nearby.length=visibleFish=0;
  let min=Infinity;
  for(const reef of reefs){
   const d=reef.position.distanceToSquared(position);
   reef.group.visible=mapBlend<.2&&d<65*65;
   reef.beads.visible=reef.group.visible&&!reduced&&d<11*11&&position.length()<WORLD_RADIUS-.23;
   const points=reef.beads.geometry;
   points.setDrawRange(0,Math.min(quality==='performance'?9:21,points.attributes.position.count));
   if(!reef.group.visible)continue;
   min=Math.min(min,d);
   nearby.push(reef);
   reef.detail=d<(reef.detail?17*17:14*14);
   if(reef.detail){
    if(!coast)prepare(time);
    else if(!reef.cups){
     reef.cups=coast.settle(coast.geometry,coast.material,reef.site,ground);
     reef.group.add(reef.cups);
    }
   }
   if(reef.cups)reef.cups.visible=reef.detail;
   choose(reef.group.children[0],reef.detail);
   choose(reef.group.children[1],reef.detail);
  }
  wake.update(players,reduced||min>=17*17);
  closeFish=min<(closeFish?18*18:15*15);
  for(const {mesh} of batches){mesh.count=0;choose(mesh,closeFish);}
  if(!nearby.length&&!openNets.length){for(const state of swimmers.values())state.time=state.flapAt=null;return;}
  for(const reef of nearby)for(let index=0;index<4&&visibleFish<32;index++){const home=sampleReefFish(reef.site,index,time),key=reef.site.id+':'+index;let motion=swimmers.get(key);if(!motion){motion=createMarineMotion(home);swimmers.set(key,motion);}// Curious fish pass across the edge of the plume in loose lanes.
   // Their own acceleration and turn limits still drive every stroke.
   const interest=plume?.pass(reef,index,time,motion,home,players);
   const state=stepMarineMotion(motion,home,time,players,'fish',interest);
   radial.fromArray(state.normal);forward.fromArray(state.heading);
   right.crossVectors(radial,forward).normalize();up.crossVectors(forward,right).normalize();
   matrix.makeBasis(right,up,forward).scale(size.setScalar(.65+(index%3)*.12)).setPosition(origin.fromArray(state.position));
   const step=motion.flapAt==null?0:Math.max(0,Math.min(.1,time-motion.flapAt));
   motion.flapAt=time;
   motion.beat=((motion.beat??(2.17*index))+step*(6.4+.34*index+1.8*motion.speed))%(Math.PI*2);
   const effort=reduced?.22:1;
   const swing=effort*Math.sin(motion.beat)*(.26+.07*motion.speed);
   tailPose.copy(matrix).multiply(tailBase).multiply(bend.makeRotationY(swing));
   for(const batch of batches){batch.paddle?.setXY(visibleFish,motion.beat,batch.isTail?-effort:effort);
    const transform=batch.isTail?tailPose:matrix;batch.mesh.setMatrixAt(visibleFish,transform);batch.mesh.count=visibleFish+1;}visibleFish++;}
  // Stagger two little groups through the gap. The shelf rises steeply
  // behind the net, so the fry rise with it and turn before the rock.
  // After the last net the two groups follow the same lead. Vary lane,
  // timing and tail kick while the trailing fish close the open water.
  const gathered=openNets.gather;
  if(mapBlend<.2)for(const frame of openNets)for(let i=0;i<(gathered?9:7)&&visibleFish<32;i++){
   const lane=i%3,run=(reduced?.46:1)*time*.94;
   const delay=gathered?i*.525+.048*Math.sin(run*.63+i*.7)+(i>3?.37*(1+Math.sin(run*.55)):0):i<4?i*.54:3.9+(i-4)*.58;
   const t=run-delay;
   const z=-.53+.76*Math.cos(t),dz=-.76*Math.sin(t);
   const x=.071+(.329+.041*lane)*Math.sin(t)+.05*Math.sin(2*t+i);
   const y=.212+.32*z+.091*(lane-1)+.045*Math.sin(t*2.3+i);
   origin.set(x,y,z).applyMatrix4(frame);
   forward.set((.329+.041*lane)*Math.cos(t)+.1*Math.cos(2*t+i),.32*dz+.1035*Math.cos(t*2.3+i),dz).transformDirection(frame);
   radial.copy(origin).normalize();right.crossVectors(radial,forward).normalize();up.crossVectors(forward,right);
   matrix.makeBasis(right,up,forward).scale(dart.setScalar(.31+lane*.049)).setPosition(origin);
   const beat=t*10,effort=reduced?.22:1;
   tailPose.copy(matrix).multiply(tailBase).multiply(bend.makeRotationY(.36*Math.sin(beat)*effort));
   for(const b of batches){
    b.paddle?.setXY(visibleFish,beat,b.isTail?-effort:effort);
    b.mesh.setMatrixAt(visibleFish,b.isTail?tailPose:matrix);b.mesh.count=visibleFish+1;
   }
   visibleFish++;
  }
  for(const batch of batches){
   batch.mesh.instanceMatrix.needsUpdate=true;
   if(batch.paddle)batch.paddle.needsUpdate=true;
  }
 }
 function dispose(){
  retired=true;
  for(const reef of reefs)if(reef.cups){
   reef.group.remove(reef.cups);reef.cups.dispose();reef.cups=null;
  }
  coast?.geometry.dispose();coast?.material.dispose();coast=null;
 }
 return {update,dispose,stats:()=>({reefSites:reefs.length,visibleFish,fishDrawCalls:batches.filter(b=>b.mesh.count>0).length})};
}
