import {underDeck} from '../../story/chapter-one/shell/pier-layout.mjs';
import {orchardVerge,meadowBeds,meadowContacts,brushContact} from '../../story/chapter-one/clover/meadow.mjs';
import * as THREE from '../../../vendor/three.module.min.js';
import {chips} from '../../story/chapter-two/heights/ember-chips.mjs';
import {WORLD_RADIUS,BIOMES,biomeAt,sampleSurface,tangentBasis,dot} from '../world-data.mjs';
const V=a=>new THREE.Vector3().fromArray(a);
const hash=(row,column,salt=0)=>{let n=Math.imul(row+7219,374761393)^Math.imul(column+317,668265263)^salt;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;};

export const COVER_LIMIT=1500,COVER_RADIUS=36;
export const COVER_STYLES={grass:{color:'#9cac65',height:.65,flex:1},fern:{color:'#4c7043',height:.5,flex:.65},grain:{color:'#d9c38c',height:1.05,flex:.65},reeds:{color:'#768153',height:.85,flex:.6},sand:{color:'#c6aa77',height:.06,flex:0},snow:{color:'#c6dbe2',height:.12,flex:0},scoria:{color:'#ccc1ce',height:.15,flex:0}};
function pathDistance(n,a,b){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=n[0]-a[0],v=n[1]-a[1],w=n[2]-a[2];
 const t=Math.max(0,Math.min(1,(u*x+v*y+w*z)/Math.max(1e-10,x*x+y*y+z*z)));
 return Math.sqrt((u-x*t)**2+(v-y*t)**2+(w-z*t)**2)*WORLD_RADIUS;
}
function closeTo(a,b,r){
 return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2<(r/WORLD_RADIUS)**2;
}
function* collectCover(world,normal,place=null,summer=false){
 const onPier=underDeck(world);
 const radius=COVER_RADIUS+11,lat=Math.asin(normal[1]),lon=Math.atan2(normal[0],normal[2]),step=1.65/WORLD_RADIUS,centerRow=Math.round((lat+Math.PI/2)/step),rows=Math.ceil(radius/1.65),samples=[];
 const near=world.pois.filter(p=>Math.hypot(...p.normal.map((v,i)=>v-normal[i]))*WORLD_RADIUS<radius+18);
 const bank=near.find(p=>p.id==='fernwood-secret');
 const frame=bank&&tangentBasis(bank.normal);
 const obstacles=(world.scenery||[]).filter(p=>Math.hypot(...p.normal.map((v,i)=>v-normal[i]))*WORLD_RADIUS<radius+5);
 const paths=world.pois.filter(p=>['landmark','shrine','npc','resource'].includes(p.kind)).map(p=>[BIOMES.find(b=>b.id===p.region).normal,p.normal]).filter(([a,b])=>pathDistance(normal,a,b)<radius+2);
 for(let row=centerRow-rows;row<=centerRow+rows;row++){
  const latitude=row*step-Math.PI/2;if(Math.abs(latitude)>=Math.PI/2)continue;
  const columns=Math.max(1,Math.round(2*Math.PI*Math.cos(latitude)/step)),centerColumn=Math.round((lon+Math.PI)/(2*Math.PI)*columns),longitudeLimit=(Math.cos(radius/WORLD_RADIUS)-Math.sin(lat)*Math.sin(latitude))/Math.max(1e-10,Math.cos(lat)*Math.cos(latitude)),spread=Math.min(Math.ceil(columns/2),Math.ceil(Math.acos(Math.max(-1,Math.min(1,longitudeLimit)))*columns/(2*Math.PI))+2);
  for(let index=0;index<Math.min(columns,spread*2+1);index++){const c=centerColumn-spread+index;
   const column=((c%columns)+columns)%columns,seed=world.seed,noise=hash(row,column,seed),angle=(column+.65*(hash(row,column,seed+1)-.5))/columns*2*Math.PI-Math.PI,phi=latitude+(noise-.5)*step*.65;
   const n=[Math.sin(angle)*Math.cos(phi),Math.sin(phi),Math.cos(angle)*Math.cos(phi)],distance=Math.hypot(...n.map((x,i)=>x-normal[i]))*WORLD_RADIUS;
   if(distance>radius||onPier(n))continue;
   const h=sampleSurface(n);if(h<.85)continue;
   if(near.some(p=>closeTo(p.normal,n,p.kind==='landmark'?(summer&&p.region==='fernwood'?5.74:11):p.kind==='building'?(summer&&p.region==='fernwood'?5.6:8):p.kind==='resource'?3:2.4)))continue;
   if(obstacles.some(p=>closeTo(p.normal,n,p.radius+.75)))continue;
   const edge=summer&&closeTo(BIOMES[0].normal,n,80);
   if(paths.some(([a,b])=>pathDistance(n,a,b)<(edge?1.41:1.65)))continue;
   if(frame&&closeTo(bank.normal,n,18)){
    // Clear the footpath and the very low stepping stones, not the banks.
    const along=dot(n,frame.forward)*WORLD_RADIUS;
    const across=dot(n,frame.right)*WORLD_RADIUS;
    if(along>-6&&along<15&&Math.abs(across)<(along>9?3.24:1.45))continue;
   }
   const region=biomeAt(n).id;let type;
   if(region==='fernwood')type=noise>.78?'fern':'grass';
   else if(region==='clover')type=Math.sin(n[0]*90+n[2]*70)>.1?'grain':'grass';
   else if(region==='sunstone'||region==='shell')type=region==='shell'&&noise>.9?'reeds':'sand';
   else if(region==='tideglass')type=noise>.35?'reeds':'grass';
   else if(region==='northlight')type='snow';else type='scoria';
   if(['sand','snow','scoria'].includes(type)&&noise<.55)continue;
   const plant=['grass','grain','reeds','fern'].includes(type);
   const patch=.5+.5*Math.sin(n[0]*153+n[2]*51+Math.sin(n[1]*218)*1.7);
   const sample={cell:row*2048+column,normal:n,position:n.map(x=>x*(WORLD_RADIUS+h-.015)),type,region,scale:plant?.68+patch*.75+hash(row,column,seed+7)*.58:.72+noise*.6,yaw:hash(row,column,seed+3)*6.283,variation:noise,distance};samples.push(sample);
  }
  yield; // One latitude row per work unit; runtime builds across frames.
 }
 const selected=samples.sort((a,b)=>a.distance-b.distance).slice(0,COVER_LIMIT);
 // Avoid grounding rejected instances. Distribute the expensive footprint
 // queries across ticks, including in the highlands with loose scree.
 if(place)for(let i=0;i<selected.length;i++){
  selected[i].matrix=place(selected[i]);
  if(i%120===119)yield;
 }
 return selected;
}
export function coverSamples(world,normal,place=null,summer=false){const work=collectCover(world,normal,place,summer);let result;do{result=work.next();}while(!result.done);return result.value;}
function geometryFor(type){
 if(type==='scoria'){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(chips.xyz.map(v=>v/10000),3));
  g.setAttribute('color',new THREE.Uint8BufferAttribute(chips.color,3,true));g.setIndex(chips.index);
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 const points=[],colors=[];const triangle=(a,b,c,tone)=>{points.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(tone,tone,tone);};
 if(['sand','snow'].includes(type)){
  const snow=type==='snow',width=snow?1.2:1.1,length=snow?.9:.85;
  const point=(x,z)=>[x*width,(snow?.10:.045)*Math.pow(Math.max(0,1-x*x),2)*Math.pow(Math.max(0,1-z*z),2),z*length];
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){const x=-1+i/3,z=-1+j,a=point(x,z),b=point(x+1/3,z),c=point(x+1/3,z+1),d=point(x,z+1);triangle(a,d,b,1);triangle(b,d,c,1);}
 }else{
  const count=type==='fern'?9:type==='grain'?5:8,H=COVER_STYLES[type].height;
  for(let i=0;i<count;i++){const angle=i*2.399,x=Math.sin(angle)*.34,z=Math.cos(angle)*.34,h=H*(.65+(i%4)*.11),w=type==='fern'?.075:.025,dx=Math.cos(angle)*w,dz=Math.sin(angle)*w,lean=type==='fern'?.34:.10;
   const a=[x-dx,0,z-dz],b=[x+dx,0,z+dz],c=[x+dx+Math.sin(angle)*lean,h*.58,z+dz],d=[x-dx+Math.sin(angle)*lean,h*.58,z-dz],tip=[x+Math.sin(angle)*lean*1.4,h,z];triangle(a,b,d,.62);triangle(b,c,d,.78);triangle(d,c,tip,1);
   if(type==='grain')for(let j=0;j<4;j++){const y=h-.12+j*.04,side=j%2?1:-1;triangle([tip[0],y,z-.035],[tip[0]+side*.055,y+.035,z],[tip[0],y+.07,z+.035],1.1);triangle([tip[0],y,z+.035],[tip[0]+side*.055,y+.035,z],[tip[0],y+.07,z-.035],.9);}
   if(type==='fern')for(let j=0;j<4;j++){const t=(j+1)/5,y=h*t,cx=x+Math.sin(angle)*lean*t;for(const sign of [-1,1])triangle([cx,y,z],[cx+Math.cos(angle)*sign*.19*(1-t*.6),y+.055,z+Math.sin(angle)*sign*.19],[cx+Math.sin(angle)*.04,y+.10,z],.85+t*.25);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Three intersecting botanical sprays retain holes and seed-head detail instead of solid spikes.
export function botanicalCoverGeometry(type){
 const points=[],uv=[],colors=[],height=type==='grain'?1.3:type==='reeds'?1.05:type==='fern'?.68:.64;
 const tile=type==='grass'?[0,.5]:type==='fern'?[0,0]:[.5,.5],width=type==='fern'?1.32:type==='grain'?1.68:1.68;
 for(let k=0;k<(type==='grass'?6:3);k++){
  const tuft=type==='grass'?Math.floor(k/2):0,offsetX=type==='grass'?Math.sin(tuft*2.4)*.66:0,offsetZ=type==='grass'?Math.cos(tuft*2.4)*.66:0;
  const angle=k*Math.PI/3+.2,c=Math.cos(angle),s=Math.sin(angle),w=width*(type==='grass'?1.25:1);
  const p=[[-c*w/2,0,-s*w/2],[c*w/2,0,s*w/2],[c*w/2+.08,height,s*w/2],[-c*w/2+.08,height,-s*w/2]];
  const u=[[tile[0]+.012,tile[1]+.012],[tile[0]+.488,tile[1]+.012],[tile[0]+.488,tile[1]+.488],[tile[0]+.012,tile[1]+.488]];
  for(const i of [0,1,2,0,2,3]){points.push(p[i][0]+offsetX,p[i][1]*(1-tuft*.13)-height*.064,p[i][2]+offsetZ);uv.push(...u[i]);const shade=i<2?.32:1;colors.push(shade,shade,shade);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createGroundCover(scene,world,foliageAtlas=null,ground=null,flowers=null,art=null,contacts=meadowContacts(),harvest=false){
 const group=new THREE.Group();group.name='Living biome ground cover';scene.add(group);
 const uniforms={...contacts.uniforms,coverTime:{value:0},coverWind:{value:.4},coverDay:{value:1},coverViewer:{value:new THREE.Vector3()},coverHero:{value:new THREE.Vector3()}};
 const beds=art?meadowBeds(group,art,uniforms,COVER_LIMIT,harvest?foliageAtlas:null):null;
 const meshes=new Map();for(const [type,style]of Object.entries(COVER_STYLES)){
  if(harvest&&['grass','fern','reeds','grain'].includes(type))continue;
  const patch=['sand','snow'].includes(type),botanical=foliageAtlas&&['grass','grain','reeds','fern'].includes(type),geometry=botanical?botanicalCoverGeometry(type):geometryFor(type),material=new THREE.MeshStandardMaterial({color:botanical?'#fffce0':style.color,vertexColors:true,roughness:1,side:THREE.DoubleSide,...(patch?{transparent:true,opacity:type==='sand'?.23:.38,depthWrite:false}:{}),...(botanical?{map:foliageAtlas,alphaTest:.43,alphaToCoverage:true}: {})});
  material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);if(patch){shader.vertexShader='varying vec2 vDriftPoint;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDriftPoint=position.xz/vec2('+(type==='snow'?'1.2,.9':'1.1,.85')+');');shader.fragmentShader='varying vec2 vDriftPoint;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.35,1.,length(vDriftPoint));');}shader.fragmentShader='uniform float coverDay;\n'+shader.fragmentShader;if(botanical)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*coverDay*.68;');shader.vertexShader=brushContact+'uniform float coverTime;uniform float coverWind;uniform vec3 coverViewer;uniform vec3 coverHero;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 coverOrigin=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
   float coverFade=1.-smoothstep(28.,36.,distance(coverOrigin,coverViewer));
   float bend=clamp(position.y/${style.height.toFixed(3)},0.,1.);vec3 away=nearestBoot(coverOrigin);
   float press=1.-smoothstep(.22,1.12,length(away));
   transformed.x+=${style.flex.toFixed(2)}*bend*bend*(sin(coverTime*1.8+coverOrigin.x*.4+coverOrigin.z*.3)*.12*coverWind+dot(away,normalize((modelMatrix*instanceMatrix)[0].xyz))*press*.5);
   transformed.z+=${style.flex.toFixed(2)}*bend*bend*dot(away,normalize((modelMatrix*instanceMatrix)[2].xyz))*press*.5;
   #if defined(USE_MAP) && defined(USE_COLOR)
    // Flatten the tufts as the explorer brushes through.
    float touch=press*press;
    transformed.y*=1.-.73*touch;
   #endif
   transformed*=coverFade;
   #if defined(USE_MAP) && defined(USE_COLOR)
    float sunPatch=.5+.5*sin(dot(coverOrigin,vec3(.54,.28,.38))+sin(coverOrigin.z*.66));
    vColor.rgb*=mix(vec3(.7,.97,.82),vec3(1.46,1.34,1.08),sunPatch);
    vColor.rgb*=mix(vec3(.52,.67,.7),vec3(1.58,1.55,1.28),bend);
   #endif
  `);};material.customProgramCacheKey=()=>`living-cover-v3-${type}-${!!botanical}`;
  const mesh=new THREE.InstancedMesh(geometry,material,COVER_LIMIT);mesh.name=`Ground ${type}`;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);meshes.set(type,mesh);
 }
 const verge=flowers?new THREE.InstancedMesh(flowers.geometry,flowers.material,72):null;
 if(verge){
  verge.name='Porcelain daisies';verge.count=0;verge.receiveShadow=true;verge.frustumCulled=false;group.add(verge);
 }
 const bounds=new Map();for(const [type,mesh]of meshes){mesh.geometry.computeBoundingBox();bounds.set(type,mesh.geometry.boundingBox);}
 // Cut a little space for rooted flowers. Index each crown once, before the
 // first meadow sector, so refreshing a cell needs at most one grid lookup.
 const bloomGrid=new Map();
 const cell=(x,y,z)=>(x*512+y)*512+z;
 function setBlooms(points){
  bloomGrid.clear();
  if(!harvest)return;
  for(const p of points){
   for(let i=Math.floor((p.x-2)/4);i<=Math.floor((p.x+2)/4);i++)
   for(let j=Math.floor((p.y-2)/4);j<=Math.floor((p.y+2)/4);j++)
   for(let k=Math.floor((p.z-2)/4);k<=Math.floor((p.z+2)/4);k++){
    const id=cell(i,j,k);
    let row=bloomGrid.get(id);
    if(!row)bloomGrid.set(id,row=[]);
    row.push(p);
   }
  }
 }
 const vergeHeight=orchardVerge(world,ground);
 const root=new THREE.Vector3();
 const place=ground?sample=>{
  const m=ground.matrix(sample.normal,sample.yaw,sample.scale,['scoria','sand','snow'].includes(sample.type)?bounds.get(sample.type):null,true,.02);
  if(sample.region==='clover')vergeHeight?.(m);
  if(sample.region==='fernwood'&&beds){
   // Keep every planted root and yaw. Across the banks the runners
   // spread sideways, with patches of shorter growth between the ferns.
   const [x,y,z]=sample.normal;
   const band=Math.sin(167*x+94*y+2*Math.sin(109*y-118*z));
   const spread=sample.type==='grass'?1.28+.21*band:1.04+.115*band;
   const height=sample.type==='grass'?.91-.23*band:.89-.13*band;
   for(let i=0;i<3;i++){
    m.elements[i]*=spread;
    m.elements[4+i]*=height;
    m.elements[8+i]*=spread;
   }
   return m;
  }
  if(!harvest||bounds.has(sample.type))return m;
  root.setFromMatrixPosition(m);
  const group=bloomGrid.get(cell(Math.floor(root.x/4),Math.floor(root.y/4),Math.floor(root.z/4)));
  if(group){
   let d2=4;
   for(const flower of group)d2=Math.min(d2,root.distanceToSquared(flower));
   const fade=THREE.MathUtils.smoothstep(Math.sqrt(d2),.27,1.88);
   const height=1-(sample.type==='grass'?.56:.73)*(1-fade);
   for(let i=4;i<=6;i++)m.elements[i]*=height;
  }
  return m;
 }:null;
 let anchor=null,pending=null,samples=[],counts={},triangles=0,density=1;
 function update(position,time,wind,mapBlend,daylight=1){const n=position.clone().normalize(),altitude=position.length()-WORLD_RADIUS-sampleSurface(n.toArray());group.visible=mapBlend<.15&&altitude<24&&position.length()>WORLD_RADIUS-1.2;if(!group.visible)return;
  uniforms.coverDay.value=daylight;uniforms.coverTime.value=time;uniforms.coverWind.value=wind;uniforms.coverViewer.value.copy(position);uniforms.coverHero.value.copy(position);
  if(pending&&pending.center.distanceTo(position)>20)pending=null;
  if(!pending&&(!anchor||anchor.distanceTo(position)>=8))pending={center:position.clone(),work:collectCover(world,n.toArray(),place,!!beds)};
  beds?.sort(position,density);
  if(!pending)return;let ready=null;
  for(let row=0;row<2;row++){const result=pending.work.next();if(result.done){ready=result.value;anchor=pending.center;pending=null;break;}}
  if(!ready)return;samples=ready;rebuild(position);
 }
 let pads=[];
 function setPads(next){
  pads=next;
  if(anchor)rebuild(uniforms.coverViewer.value);
 }
 function rebuild(viewer=anchor){counts={};triangles=0;beds?.clear();
  if(verge)verge.count=0;
  for(const mesh of meshes.values())mesh.count=0;
  sampleLoop:for(const sample of samples){
   for(const pad of pads){
    const [x,y,z]=sample.position;
    if((x-pad.x)**2+(y-pad.y)**2+(z-pad.z)**2<2.68**2)continue sampleLoop;
   }
   const local=beds&&sample.region==='fernwood';
   const keep=local?(.39+.61*density):density;
   if(hash(Math.round(sample.normal[0]*1e6),Math.round(sample.normal[2]*1e6),0x52719)>keep)continue;const mesh=meshes.get(sample.type);
   let matrix=sample.matrix;
   if(!matrix){
    const up=V(sample.normal),forward=V(tangentBasis(sample.normal).forward).applyAxisAngle(up,sample.yaw);
    matrix=new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up,forward).normalize(),up,forward).scale(new THREE.Vector3().setScalar(sample.scale)).setPosition(V(sample.position));
   }
   if(local){
    sample.matrix=matrix;
    beds.add(sample.type,sample);
    if(sample.variation<.116)beds.add('daisy',sample);
    continue;
   }
   if(verge&&verge.count<72&&sample.distance<19&&sample.variation<.21&&['fernwood','clover','tideglass'].includes(sample.region)){
    verge.setMatrixAt(verge.count++,matrix);triangles+=verge.geometry.index.count/3;
   }
   if(harvest&&!mesh){
    const form=sample.type==='grass'?'pasture':sample.type==='reeds'&&sample.region==='shell'?'dune':sample.type;
    sample.matrix=matrix;
    beds.add(form,sample);
    continue;
   }
   mesh.setMatrixAt(mesh.count++,matrix);counts[sample.type]=(counts[sample.type]||0)+1;triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;}
  if(viewer)beds?.sort(viewer,density,true);
  if(verge){
   counts.daisies=verge.count;verge.visible=verge.count>0;
   if(verge.visible)verge.instanceMatrix.needsUpdate=true;
  }
  for(const mesh of meshes.values())if(mesh.count){
   mesh.instanceMatrix.clearUpdateRanges();
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function prepare(position){uniforms.coverHero.value.copy(position);uniforms.coverViewer.value.copy(position);anchor=position.clone();pending=null;samples=coverSamples(world,position.clone().normalize().toArray(),place,!!beds);rebuild();}
 function setDensity(value){const next=Number.isFinite(value)?Math.max(.2,Math.min(1,value)):1;if(next===density)return;density=next;rebuild(uniforms.coverViewer.value);}
 return {group,update,prepare,setPads,setDensity,setBlooms,meshes,stats(){
  const herbs=beds?.stats(),all={...counts,...herbs?.counts};
  return {instances:Object.values(all).reduce((a,b)=>a+b,0),density,triangles:triangles+(herbs?.triangles||0),counts:all,
   drawCalls:(herbs?.calls||0)+(verge?.count?1:0)+[...meshes.values()].filter(m=>m.count>0).length};
 }};
}
