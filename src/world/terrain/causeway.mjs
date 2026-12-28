// Surveyed stonework on Aven. Position, motion and network state remain
// authoritative in simulation. Only the visual boot solver uses this surface.
import {Vector3,Matrix4,Group,Color,DoubleSide,InstancedMesh,MeshStandardMaterial,DynamicDrawUsage} from '../../../vendor/three.module.min.js';
import {loadSculpture} from '../../rendering/packed-sculpture.mjs';
import {unpackPigment} from '../../characters/atelier-cloth.mjs';
import {ROAD,WAYS,HONED} from './causeway-art.mjs';
import {crown} from './stone-crown.mjs';
const families=['bearing','twins','split','border'];
const base=[0xfff6ea,0xffebcd,0xffce98,0xffecdc,0xd7fffb,0xaa9fb1,0xd9f2ff];
const patina=[0xfff3df,0xddd2ee,0xfbe6c9,0xc8c8cb];
export function ways(bytes){
 const data=new DataView(bytes),zones=new Map(),normal=new Vector3(),z=new Vector3(),x=new Vector3(),scale=new Vector3();
 if(!data.byteLength||data.byteLength%20)throw Error('Incomplete path survey');
 for(let i=0;i<data.byteLength;i+=20){
  const flags=data.getUint8(i+19),kind=flags&3,region=(flags>>2)&7,shade=flags>>5;
  if(region>=base.length||shade>=patina.length)throw Error('Unknown paving');
  const o=new Vector3(data.getFloat32(i,true),data.getFloat32(i+4,true),data.getFloat32(i+8,true));
  normal.set(data.getInt8(i+12),data.getInt8(i+13),data.getInt8(i+14)).normalize();
  z.set(0,0,1).projectOnPlane(normal).normalize().applyAxisAngle(normal,data.getInt16(i+15,true)*Math.PI/32767);
  x.crossVectors(normal,z);
  scale.set(data.getUint8(i+17)/160,1,data.getUint8(i+18)/160);
  const matrix=new Matrix4().makeBasis(x,normal,z).scale(scale).setPosition(o);
  const color=new Color(base[region]);
  if(kind!==0)color.multiply(new Color(patina[shade]));
  else color.set(0xffffff);
  if(region===6)color.set(0xe6f6ff);
  if(!zones.has(region))zones.set(region,{origin:o,rows:[]});
  zones.get(region).rows.push({o,matrix,kind,color,near:false,region,inv:null});
 }
 return [...zones.values()];
}
async function fetchPlan(id){
 const r=await fetch('./assets/stream/'+id+'.task');
 if(!r.ok)throw Error('Missing road detail');
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function loadWay(loader){
 const [plan,grain]=await Promise.all([fetchPlan(WAYS),fetchPlan(HONED)]);
 const models=await loadSculpture(loader,ROAD,'causeway.task');
 const brush=unpackPigment(grain);
 brush.name='Honed limestone';
 return makeWay(models,plan,brush);
}
export function makeWay(models,plan,brush){
 const zones=ways(plan),root=new Group(),batches=[],tops=[];
 root.name='Causeway';
 const uniforms={frost:{value:0},travel:{value:0}};
 const mat=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.85,map:brush});
 mat.onBeforeCompile=program=>{
  Object.assign(program.uniforms,uniforms);
  program.vertexShader='varying vec3 flagColour; varying float lip;\n'+program.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   flagColour=color.rgb;
   lip=position.y;
  `);
  program.fragmentShader='varying vec3 flagColour; varying float lip; uniform float frost,travel;\n'+program.fragmentShader.replace('#include <map_fragment>',`
   float grain=texture2D(map,vMapUv).r;
   diffuseColor.rgb*=clamp(-.38+2.01*grain,.49,1.38);
  `).replace('#include <color_fragment>',`
   #include <color_fragment>
   // Snow catches on the rough flanks. Clear the enamel and pointers.
   float disc=step(.037,lip)*(1.-smoothstep(.226,.257,length((vMapUv-.5)*vec2(1.,.782))));
   float drift=smoothstep(.43,.78,grain+.07*sin(vMapUv.x*24.))*frost*(1.-disc);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.86,1.),drift);
   float brass=smoothstep(.49,.83,flagColour.r)*(1.-smoothstep(.21,.6,flagColour.b))*step(.04,lip);
   float gleam=1.-smoothstep(.012,.073,abs(vMapUv.x+.27*vMapUv.y-travel));
   diffuseColor.rgb+=vec3(.55,.29,.07)*gleam*brass;
  `);

 };
 for(const name of families)for(const level of ['','-far','-shale']){
  const src=models.getObjectByName(name+level);
  if(!src)continue;
  const mesh=new InstancedMesh(src.geometry,mat,144);
  src.material.dispose();mesh.name='Path '+name+level;mesh.count=0;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0,new Color());mesh.instanceColor.setUsage(DynamicDrawUsage);
  mesh.visible=false;mesh.receiveShadow=true;
  root.add(mesh);batches.push(mesh);
  tops.push(crown(mesh.geometry,16));
 }
 const last=new Vector3(1e5,0,0),probe=new Vector3(),visible=[],close=[];
 const counts=root.userData.counts={near:0,far:0,triangles:0};
 let profile;
 function lift(point){
  if(!root.visible)return 0;
  let best=0;
  for(const row of close){
   if(probe.fromArray(point).distanceToSquared(row.o)>1.1)continue;
   probe.applyMatrix4(row.inv);
   const u=16+20*probe.x,v=16+20*probe.z;
   if(u<0||u>=32||v<0||v>=32)continue;
   const x=u|0,y=v|0,k=33*y+x,f=u-x,g=v-y,t=tops[row.index];
   const height=(1-g)*((1-f)*t[k]+f*t[k+1])+g*((1-f)*t[k+33]+f*t[k+34]);
   if(height>.003)best=Math.max(best,height-probe.y);
  }
  return best;
 }
 const stride=batches.length/families.length;
 function update(pos,tier,hidden,time=0,reduced=false,day=1){
  uniforms.travel.value=reduced||day<.28?-2:((time*.68)%5)-.5;
  root.visible=!hidden;
  if(hidden)return;
  if(profile===tier&&last.distanceToSquared(pos)<.36)return;
  profile=tier;last.copy(pos);
  const low=tier==='performance',range=low?23:36,near=low?6.4:9.4;
  counts.near=counts.far=counts.triangles=visible.length=close.length=0;
  for(const m of batches)m.count=0;
  for(const zone of zones){
   if(pos.distanceToSquared(zone.origin)>(range+52)**2)continue;
   uniforms.frost.value=zone.rows[0].region===6?.96:0;
   for(const row of zone.rows){
    row.d=pos.distanceToSquared(row.o);
    if(row.d>range*range)continue;
    visible.push(row);
   }
  }
  visible.sort((a,b)=>a.d-b.d);
  let reserve=0;
  for(const r of visible)reserve+=batches[stride*r.kind+1].geometry.index.count/3;
  for(const r of visible){
   const high=stride*r.kind+(stride===3&&[2,5,6].includes(r.region)?2:0);
   const detail=batches[high],distant=batches[stride*r.kind+1];
   reserve-=distant.geometry.index.count/3;
   const spend=counts.triangles+reserve+detail.geometry.index.count/3;
   r.near=r.d<(near+(r.near?.9:0))**2&&spend<=(low?12500:27500);
   r.index=r.near?high:stride*r.kind+1;
   const m=r.near?detail:distant;
   if(m.count>=m.instanceMatrix.count)continue;
   m.setMatrixAt(m.count,r.matrix);m.setColorAt(m.count++,r.color);
   counts.triangles+=m.geometry.index.count/3;
   if(r.near)counts.near++;else counts.far++;
   if(r.d<81){
    r.inv??=r.matrix.clone().invert();close.push(r);
   }
  }
  for(const m of batches){
   m.visible=m.count>0;
   if(m.visible){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
  }
 }
 function dispose(){
  root.removeFromParent();
  for(const mesh of batches){mesh.dispose();mesh.geometry.dispose();}
  mat.dispose();brush.dispose();
 }
 return {root,update,lift,dispose};
}
