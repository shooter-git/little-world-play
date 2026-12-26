// Strand · the twelve-byte records are survey points on the rendered terrain.
// No colliders or simulation state. Decode and seat a patch only when approached.
import {Vector3,Matrix4,Group,InstancedMesh,DoubleSide,MeshStandardMaterial,DynamicDrawUsage,Color} from './vendor/three.module.min.js';
import {tangentBasis} from './world-data.mjs';
import {loadSculpture} from './packed-sculpture.mjs';
import {unpackPigment} from './atelier-cloth.mjs';
import {MirroredRepeatWrapping,PlaneGeometry,MeshBasicMaterial} from './vendor/three.module.min.js';
import {STRAND,BANKS,SAND} from './strand-art.mjs';
const families=['slate','reed','star','cockle','crust'];
const palette=[0xf7ffcd,0xfff2d6,0xffcb93,0xfff0df,0xb3f1ed,0xdc9989,0xcedfff].map(c=>new Color(c));

export function readBanks(buffer){
 const data=new DataView(buffer),cells=new Map();
 if(!data.byteLength||data.byteLength%12)throw Error('Damaged shoreline');
 for(let n=0;n<data.byteLength;n+=12){
  const position=new Vector3(data.getInt16(n,true),data.getInt16(n+2,true),data.getInt16(n+4,true)).multiplyScalar(1/128);
  const key=data.getUint8(n+11),kind=key%8,region=key>>3;
  if(!families[kind]||!palette[region])throw Error('Unknown shoreline');
  const x=Math.floor(position.x/24),y=Math.floor(position.y/24),z=Math.floor(position.z/24);
  const id=(x*32+y)*32+z;
  if(!cells.has(id))cells.set(id,{centre:new Vector3(x,y,z).addScalar(.5).multiplyScalar(24),rows:[]});
  cells.get(id).rows.push({position,index:n,kind,region,near:false});
 }
 return {data,cells:[...cells.values()]};
}
export function seat(row,data){
 const i=row.index;
 const up=new Vector3(data.getInt8(i+6),data.getInt8(i+7),data.getInt8(i+8)).normalize();
 const normal=row.position.clone().normalize().toArray();
 const z=new Vector3(...tangentBasis(normal).forward).projectOnPlane(up).normalize()
  .applyAxisAngle(up,data.getInt8(i+9)*Math.PI/128);
 const scale=data.getUint8(i+10)/128;
 const x=new Vector3().crossVectors(up,z);
 return new Matrix4().makeBasis(x,up,z).scale(new Vector3(scale,scale,scale))
  .setPosition(row.position.clone().addScaledVector(up,-.009));
}
// Rasterise each actual stone crown once, including its bevel and moss.
// A boot samples this 5 cm grid, never the 2,406 scenery instances.
function crown(geo){
 const p=geo.attributes.position,indices=geo.index.array,grid=new Float32Array(625);
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  const x=p.getX(a),z=p.getZ(a),bx=p.getX(b)-x,bz=p.getZ(b)-z,cx=p.getX(c)-x,cz=p.getZ(c)-z;
  const det=bx*cz-cx*bz;
  if(Math.abs(det)<1e-8)continue;
  for(let v=Math.ceil(12+20*(z+Math.min(0,bz,cz)));v<=12+20*(z+Math.max(0,bz,cz));v++){
   for(let u=Math.ceil(12+20*(x+Math.min(0,bx,cx)));u<=12+20*(x+Math.max(0,bx,cx));u++){
    if(v<0||u<0||u>24||v>24)continue;
    const dx=(u-12)/20-x,dz=(v-12)/20-z;
    const h=(dx*cz-dz*cx)/det,k=(dz*bx-dx*bz)/det;
    if(h<0||k<0||h+k>1)continue;
    const n=v*25+u;
    grid[n]=Math.max(grid[n],p.getY(a)*(1-h-k)+p.getY(b)*h+p.getY(c)*k);
   }
  }
 }
 return grid;
}
export function buildStrand(art,buffer){
 const {data,cells}=readBanks(buffer);
 const root=new Group();root.name='Strand';
 const mat=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.93});
 const wind={value:0},clock={value:0};
 mat.onBeforeCompile=program=>{
  program.uniforms.bankWind=wind;program.uniforms.bankTime=clock;
  program.vertexShader='uniform float bankWind,bankTime;\n'+program.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float bend=max(0.,position.y-.42);
   transformed.x+=bend*bend*bankWind*sin(bankTime*2.2+instanceMatrix[3].x*.93+instanceMatrix[3].y*1.6);
  `);
 };
 // Recess beneath each cluster. Clip the transparent corner instead of drawing
 // five different decals, and keep all footprints in one instanced batch.
 const plane=new PlaneGeometry(1,1);plane.rotateX(-Math.PI/2);
 const ink=new MeshBasicMaterial({color:0x272236,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 ink.onBeforeCompile=program=>{
  program.vertexShader='varying vec2 spot;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspot=uv-.5;');
  program.fragmentShader='varying vec2 spot;\n'+program.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=.50*(1.-smoothstep(.015,.245,dot(spot,spot)));');
 };
 const shade=new InstancedMesh(plane,ink,192);
 shade.renderOrder=1;shade.name='Strand · footprints';shade.visible=false;
 shade.instanceMatrix.setUsage(DynamicDrawUsage);root.add(shade);
 const imprint=new Matrix4(),size=new Vector3(),diameter=[1.37,.56,.69,.56,1.28];
 const capacity=96;
 const batches=[];
 for(const name of families)for(const suffix of ['','-far']){
  const geo=art.getObjectByName(name+suffix).geometry;
  const obj=new InstancedMesh(geo,mat,capacity);
  obj.instanceMatrix.setUsage(DynamicDrawUsage);
  obj.name='Strand '+name+suffix;obj.count=0;obj.visible=false;
  obj.receiveShadow=true;obj.castShadow=false;
  root.add(obj);batches.push(obj);
 }
 const stones=[],sample=new Vector3(),tops=[crown(batches[0].geometry),crown(batches[8].geometry)];
 function stoneLift(xyz){
  let lift=0;
  if(!root.visible)return lift;
  for(const row of stones){
   sample.fromArray(xyz);
   if(sample.distanceToSquared(row.position)>1.21)continue;
   sample.applyMatrix4(row.inv);
   const u=12+20*sample.x,v=12+20*sample.z;
   if(u<0||u>=24||v<0||v>=24)continue;
   const x=u|0,y=v|0,n=x+25*y,f=u-x,g=v-y,a=tops[row.kind===0?0:1];
   const h=(1-g)*((1-f)*a[n]+f*a[n+1])+g*((1-f)*a[n+25]+f*a[n+26]);
   if(h>0)lift=Math.max(lift,(h-sample.y)*row.size);
  }
  return lift;
 }
 const last=new Vector3(1e6,0,0),visible=[];
 let profile;
 function update(pos,time,hidden,reduced,tier,strength){
  root.visible=!hidden;
  if(hidden)return;
  wind.value=reduced?0:.11+.12*Math.min(1,strength||0);clock.value=time;
  if(profile===tier&&pos.distanceToSquared(last)<.64)return;
  profile=tier;last.copy(pos);
  const low=tier==='performance',far=low?22:34,close=low?7:10;
  for(const mesh of batches)mesh.count=0;
  visible.length=stones.length=0;shade.count=0;
  for(const cell of cells){
   if(cell.centre.distanceToSquared(pos)>(far+21)**2)continue;
   for(const row of cell.rows){
    row.distance=pos.distanceToSquared(row.position);
    if(row.distance<far*far)visible.push(row);
   }
  }
  visible.sort((a,b)=>a.distance-b.distance);
  let spent=0,near=0,farCount=0;
  const budget=low?11000:26500;
  // Keep the whole near bank visible. Reserve silhouettes first so a
  // neighbouring flower cannot vanish when a reed gains its seed heads.
  let reserve=0;
  for(const row of visible){
   if(row.distance>196)break;
   reserve+=batches[2*row.kind+1].geometry.index.count/3+2;
  }
  for(const row of visible){
   const fine=batches[2*row.kind],distant=batches[2*row.kind+1];
   if(row.distance<=196)reserve-=distant.geometry.index.count/3+2;
   row.near=row.distance<(close+(row.near?.6:0))**2;
   const b=row.near&&spent+reserve+fine.geometry.index.count/3+2<=budget?fine:distant;
   if(spent+b.geometry.index.count/3+2>budget||b.count>=capacity)continue;
   spent+=b.geometry.index.count/3+2;
   if(b===batches[2*row.kind])near++;else farCount++;
   row.matrix??=seat(row,data);
   if((row.kind===0||row.kind===4)&&row.distance<144){
    row.inv??=row.matrix.clone().invert();row.size=data.getUint8(row.index+10)/128;
    stones.push(row);
   }
   if(shade.count<192){
    const d=diameter[row.kind];
    imprint.copy(row.matrix).scale(size.set(d,1,d*.86));
    const m=imprint.elements;
    for(let i=0;i<3;i++)m[12+i]+=.019*m[4+i];
    shade.setMatrixAt(shade.count++,imprint);
   }
   b.setMatrixAt(b.count,row.matrix);
   b.setColorAt(b.count++,palette[row.region]);
  }
  shade.visible=shade.count>0;
  if(shade.visible){shade.instanceMatrix.needsUpdate=true;shade.computeBoundingSphere()}
  root.userData.counts={near,far:farCount,triangles:spent};
  for(const b of batches){
   b.visible=b.count>0;
   if(!b.visible)continue;
   b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
   b.computeBoundingSphere();b.boundingSphere.radius+=.16;
  }
 }
 function dispose(){
  root.removeFromParent();
  for(const b of batches){b.dispose();b.geometry.dispose()}
  shade.dispose();plane.dispose();ink.dispose();mat.dispose();
 }
 return {root,update,dispose,stoneLift};
}
async function survey(key){
 const r=await fetch('./assets/stream/'+key+'.task');
 if(!r.ok||!r.body)throw Error('Missing bank plan');
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function loadStrand(loader){
 const [art,plan,tile]=await Promise.all([loadSculpture(loader,STRAND,'strand.task'),survey(BANKS),survey(SAND)]);
 const sand=unpackPigment(tile);sand.name='Chalk · windblown sand';
 sand.wrapS=sand.wrapT=MirroredRepeatWrapping;
 const bank=buildStrand(art,plan);
 return {...bank,sand,dispose(){sand.dispose();bank.dispose()}};
}
