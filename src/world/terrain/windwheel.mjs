import * as T from '../../../vendor/three.module.min.js';
import {PASSES,BIOMES,WORLD_RADIUS as R,tangentBasis,normalize,biomeAt} from '../world-data.mjs';
import {inTrail,nearTrail} from './pass-trail.mjs';
import {brushContact} from '../../story/chapter-one/clover/meadow.mjs';

// In warm valleys two unequal sweeps of flowers lean into the core of
// a working thermal. The path remains open in the middle of the drift.
// Main seed attachment points in local metres. The uppermost head
// on both cuts meets this axis at the same height.
const habits={fernwood:'windwheel',clover:'windwheel',northlight:'cotton',sunstone:'spear',ember:'ember',shell:'trumpet'};
const crown={windwheel:[.24,1.18],cotton:[.48,1.14],spear:[.73,1.43],ember:[.53,1.39],trumpet:[.58,1.08]};
export function drifts(all=false){
 const beds=[];
 for(let i=0;i<PASSES.winds.length;i++){
  const wind=PASSES.winds[i],n=wind.normal;
  const family=habits[biomeAt(n).id];
  if(!family||(!all&&family!=='windwheel'))continue;
  const end=BIOMES[+wind.id.split('-')[2]].normal;
  const {forward,right}=tangentBasis(n,end);
  beds.push({family,wind,n,forward,right,centre:new T.Vector3(...n).multiplyScalar(R+4),seed:31+i*281,sites:[],index:0});
 }
 return beds;
}
const count=210;
function close(a,b,r){
 return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2<(r/R)**2;
}
export function plant(bed,ground,world,steps=count){
 if(!bed.paths){
  bed.paths=nearTrail(bed.n,32);
  bed.avoid=world.scenery.filter(p=>close(p.normal,bed.n,38));
  bed.pois=world.pois.filter(p=>close(p.normal,bed.n,48));
 }
 const {n,right,forward}=bed;
 function next(){bed.seed=(Math.imul(1664525,bed.seed)+1013904223)>>>0;return bed.seed/4294967296;}
 while(steps--&&bed.index<count){
  const i=bed.index++,sign=i%2?1:-1;
  const t=next()*2-1,phase=bed.wind.normal[0]*31;
  const along=19*t+sign*3+next()*3;
  const wave=Math.sin(phase+t*4+sign);
  const x=sign*(6.5+3.3*wave+next()*(4+5*(1-t*t)))+1.7*t;
  const axis=normalize(n.map((v,k)=>v+(x*right[k]+along*forward[k])/R));
  const yaw=next()*Math.PI*2,scale=.75+next()*.56+.22*wave;
  // Group the taller scapes in sheltered scallops with younger plants on
  // their edges. Vary the bare ground between drifts without new colliders.
  const meadow=bed.family==='windwheel';
  const pocket=Math.sin(along*.49+phase+.33*x)*.53+.47*Math.sin(x*.86-along*.24);
  if(!meadow&&pocket<-.37)continue;
  const size=meadow?scale:scale*(.85+.34*pocket);
  if(inTrail(axis,bed.paths,2.9)||bed.pois.some(p=>close(axis,p.normal,11))
   ||bed.avoid.some(p=>close(axis,p.normal,p.radius+.91))
   ||bed.sites.some(p=>close(p.axis,axis,.88)))continue;
  const matrix=ground.matrix(axis,yaw,size,null,true,.035);
  const point=new T.Vector3().setFromMatrixPosition(matrix);
  if(point.length()<R+.39||new T.Vector3().setFromMatrixColumn(matrix,1).normalize().dot(point)<.89*R)continue;
  const [radius,height]=crown[bed.family];
  const tip=new T.Vector3(radius*Math.cos(.28),height,radius*Math.sin(.28)).applyMatrix4(matrix);
  bed.sites.push({axis,matrix,point,tip,high:false,offset:i*.61803399});
 }
 return bed.index===count;
}

function paint(sheet,uniforms,seed,outer=false){
 const mat=new T.MeshStandardMaterial({map:sheet,alphaTest:.39,side:T.DoubleSide,vertexColors:true,roughness:1});
 mat.customProgramCacheKey=()=>outer?'gale-bank':seed?'windwheel-samara':'windwheel-bank';
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  if(!seed)s.vertexShader=brushContact+'uniform float bankTime,bankWind;uniform vec3 bankEye;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   vec3 dx=instanceMatrix[0].xyz,dz=instanceMatrix[2].xyz;
   vec3 breeze=vec3(.61,.32,.52);
   float pulse=sin(dot(root,breeze)*.82-2.7*bankTime);
   vec3 delta=nearestBoot(root);
   float bow=1.-smoothstep(.09,1.8,dot(delta,delta));
   float flex=smoothstep(.025,1.2,position.y);
   float scale2=max(.04,dot(dx,dx));
   vec3 push=breeze*(pulse*.32+.15)*bankWind+delta*(.71*bow);
   transformed.xz+=flex*vec2(dot(dx,push),dot(dz,push))/scale2;
   transformed.y*=1.-.67*bow*smoothstep(.0,.35,position.y);
   float gap=distance(cameraPosition,root);
   transformed*=mix(.1,1.,smoothstep(.25,1.25,gap));
   transformed*=1.-smoothstep(79.,105.,distance(root,bankEye));
   ${outer?'':`if(uv.x>.5 && uv.x<.75 && uv.y>.75){
    float amber=smoothstep(-.31,.55,sin(dot(root,vec3(.41,.54,.27))));
    vColor.rgb*=mix(vec3(1.15,1.21,1.35),vec3(1.62,.46,.028),amber);
   }`}
  `);
  // Keep the narrow petal tips visible as the mip chain merges them.
  s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
   diffuseColor.a*=1.+.74*smoothstep(16.,58.,length(vViewPosition));
   #include <alphatest_fragment>
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.31+mat3(viewMatrix)*normalize(cameraPosition)*.79);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*.115;
   ${outer?`float gold=smoothstep(.45,.94,vColor.r)*smoothstep(.12,.58,vColor.g)*(1.-smoothstep(.045,.164,vColor.b));
   totalEmissiveRadiance+=gold*diffuseColor.rgb*.54;`:''}
  `);
 };
 return mat;
}

const requestBanks=()=>import('./silkbank.mjs').then(m=>m.outerBanks());
export function windwheels(scene,world,ground,art,contacts,request=requestBanks){
 if(!art?.kit.getObjectByName('windwheel'))return null;
 const eye=new T.Vector3(),beds=drifts(true),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 const uniforms={...contacts.uniforms,bankTime:{value:0},bankWind:{value:0},bankEye:{value:eye}};
 const batches=[],kits=new Map();
 function install({kit,sheet},summer){
  const material=paint(sheet,uniforms,false,!summer),wing=paint(sheet,uniforms,true);
  function batch(name,suffix,size,mat){
   const mesh=new T.InstancedMesh(kit.getObjectByName(suffix).geometry,mat,size);
   mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh;
  }

  for(const bed of beds){
   const k=bed.family,id=summer?k:'gale-'+k;
   if((k==='windwheel')!==summer)continue;
   if(!kits.has(k)){
    const near=batch(summer?'Oxeye':k+'-near',id,summer?180:42,material);
    const far=batch(summer?'Crest':k+'-bank',id+'-bank',summer?540:384,material);
    const seeds=batch(summer?'Flurry':k+'-seed',id+'-seed',54,wing);
    batches.push(near,far,seeds);
    kits.set(k,{near,far,seeds});
   }
   bed.meshes=kits.get(k);
  }
 }
 install(art,true);
 let retired=false,loading=false,retry=0;
 function load(){
  loading=true;
  request().then(bank=>{
   if(retired){
    bank.kit.traverse(o=>o.geometry?.dispose());
    bank.sheet.dispose();
   }else install(bank,false);
  }).catch(()=>{loading=false;retry=performance.now()+18000;});
 }
 const view=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere();
 function update(pos,camera,quality,hidden,time,wind,reduced){
  for(const mesh of batches){mesh.count=0;mesh.visible=false;}
  if(hidden)return;
  eye.copy(pos);
  uniforms.bankTime.value=reduced?0:time;
  uniforms.bankWind.value=reduced?0:wind;
  camera.updateMatrixWorld();
  view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const small=quality==='performance',range=small?12:21;
  let work=24;
  for(const b of beds){
   const distance=b.centre.distanceToSquared(pos);
   if(!b.meshes&&!loading&&!retired&&distance<190**2&&performance.now()>=retry)load();
   if(distance>148**2)continue;
   if(work&&b.index<count){plant(b,ground,world,work);work=0;}
   if(!b.meshes||!view.intersectsSphere(bounds.set(b.centre,46)))continue;
   const {near,far,seeds}=b.meshes;
   const band=b.family==='windwheel'?range:small?8:15;
   for(const item of b.sites){
    const d=item.point.distanceToSquared(pos);
    if(d>105**2||!view.intersectsSphere(bounds.set(item.point,2.8)))continue;
    // Spread changes down the verge. Crossing back over the same
    // distance on a bumpy approach must not swap the petals every frame.
    const cut=band+(item.offset%1)*2+(item.high?1.8:0);
    item.high=d<cut*cut&&near.count<near.instanceMatrix.count;
    const mesh=item.high?near:far;
    if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,item.matrix);
   }
   if(reduced||seeds.count>=54)continue;
   for(let j=0;j<b.sites.length;j+=small?9:6){
    const item=b.sites[j],q=(item.offset+time*(.12+.017*Math.sin(j*1.4)))%1;
    if(seeds.count>=54)break;
    const d=item.point.distanceTo(pos);
    if(d>=84)continue;
    const a=q*4+item.offset;
    dummy.position.copy(item.tip).lerp(b.centre,.46*q*q).addScaledVector(up.fromArray(b.n),23*q+7*q*q)
     .addScaledVector(up.fromArray(b.forward),3*q*Math.sin(a)).addScaledVector(up.fromArray(b.right),3*q*Math.cos(a));
    dummy.rotation.set(a+time*.91,2*a+time*1.37,a*.6+time*.37);
    dummy.scale.setScalar(Math.min(1,q*11,(1-q)*7,(84-d)/24,dummy.position.distanceToSquared(camera.position)*.38)*(1.16+.35*Math.sin(j)));
    dummy.updateMatrix();seeds.setMatrixAt(seeds.count++,dummy.matrix);
   }
  }
  for(const mesh of batches)if(mesh.count){
   mesh.visible=true;
   mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {update,beds,dispose(){retired=true;}};
}
