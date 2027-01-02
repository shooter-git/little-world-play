import {nearTrail,inTrail} from './pass-trail.mjs';
import {underDeck} from '../../story/chapter-one/shell/pier-layout.mjs';
import {orchardVerge,meadowBeds,meadowContacts,brushContact} from '../../story/chapter-one/clover/meadow.mjs';
import * as THREE from '../../../vendor/three.module.min.js';
import {banks} from './flurry-art.mjs';
import {chips} from '../../story/chapter-two/heights/ember-chips.mjs';
import {WORLD_RADIUS,FLIGHT_CLIFF,BIOMES,biomeAt,sampleSurface,tangentBasis,dot} from '../world-data.mjs';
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
function* collectCover(world,normal,place=null,summer=false,heights=null,building=null,arrival=false){
 const onPier=underDeck(world);
 const radius=COVER_RADIUS+11,lat=Math.asin(normal[1]),lon=Math.atan2(normal[0],normal[2]),step=1.65/WORLD_RADIUS,centerRow=Math.round((lat+Math.PI/2)/step),samples=[];
 const near=world.pois.filter(p=>Math.hypot(...p.normal.map((v,i)=>v-normal[i]))*WORLD_RADIUS<radius+18);
 const trails=nearTrail(normal,radius);
 const bank=near.find(p=>p.id==='fernwood-secret');
 const frame=bank&&tangentBasis(bank.normal);
 const obstacles=(world.scenery||[]).filter(p=>Math.hypot(...p.normal.map((v,i)=>v-normal[i]))*WORLD_RADIUS<radius+5);
 const paths=world.pois.filter(p=>['landmark','shrine','npc','resource'].includes(p.kind)).map(p=>[BIOMES.find(b=>b.id===p.region).normal,p.normal]).filter(([a,b])=>pathDistance(normal,a,b)<radius+2);
 // After a waystone jump, build out from the boots. Keep the full set
 // of trail and scenery exclusions even in the small inner rings.
 let inner=-1;
 for(let ring=arrival?0:2;ring<3;ring++){
  const outer=ring===0?10:ring===1?19:radius;
  const rows=Math.ceil(outer/1.65)+(outer<radius?1:0);
  let cells=0;
  for(let row=centerRow-rows;row<=centerRow+rows;row++){
   const latitude=row*step-Math.PI/2;if(Math.abs(latitude)>=Math.PI/2)continue;
   const columns=Math.max(1,Math.round(2*Math.PI*Math.cos(latitude)/step)),centerColumn=Math.round((lon+Math.PI)/(2*Math.PI)*columns),longitudeLimit=(Math.cos(outer/WORLD_RADIUS)-Math.sin(lat)*Math.sin(latitude))/Math.max(1e-10,Math.cos(lat)*Math.cos(latitude)),spread=Math.min(Math.ceil(columns/2),Math.ceil(Math.acos(Math.max(-1,Math.min(1,longitudeLimit)))*columns/(2*Math.PI))+2);
   for(let index=0;index<Math.min(columns,spread*2+1);index++){const c=centerColumn-spread+index;
    if(outer<radius&&++cells>80){cells=1;yield;}
    const column=((c%columns)+columns)%columns,seed=world.seed,noise=hash(row,column,seed),angle=(column+.65*(hash(row,column,seed+1)-.5))/columns*2*Math.PI-Math.PI,phi=latitude+(noise-.5)*step*.65;
    const n=[Math.sin(angle)*Math.cos(phi),Math.sin(phi),Math.cos(angle)*Math.cos(phi)],distance=Math.hypot(...n.map((x,i)=>x-normal[i]))*WORLD_RADIUS;
    if(distance>outer||distance<=inner||onPier(n)||inTrail(n,trails,1.95))continue;
    // The spherical grid is deterministic. Reuse only the last finished
    // window of heights, never the camera-dependent exclusions or matrices.
    const cell=row*2048+column,h=heights?.get(cell)??sampleSurface(n);
    building?.set(cell,h);
    if(h<.85)continue;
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
    const sample={cell,normal:n,position:n.map(x=>x*(WORLD_RADIUS+h-.015)),type,region,scale:plant?.68+patch*.75+hash(row,column,seed+7)*.58:.72+noise*.6,yaw:hash(row,column,seed+3)*6.283,variation:noise,distance};samples.push(sample);
   }
   if(outer===radius)yield; // One latitude row per work unit; runtime builds across frames.
  }
  const selected=samples.sort((a,b)=>a.distance-b.distance).slice(0,COVER_LIMIT);
  // Avoid grounding rejected instances. Distribute the expensive footprint
  // queries across ticks, including in the highlands with loose scree.
  let placed=0;
  if(place)for(let i=0;i<selected.length;i++){
   if(selected[i].distance<=inner)continue;
   selected[i].matrix=place(selected[i]);
   if(++placed%120===0)yield;
  }
  if(outer===radius)return selected;
  inner=outer;
  yield selected;
 }
}
export function coverSamples(world,normal,place=null,summer=false){const work=collectCover(world,normal,place,summer);let result;do{result=work.next();}while(!result.done);return result.value;}
// Packed wind studies share a single draw per shape, including their painted
// creases. Keep the three small accents in separate, short-range batches.
const accents={sedge:{},scallop:{},oats:{}};
function bankGeometry([count,packed]){
 const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0)),data=new DataView(bytes.buffer);
 const geometry=new THREE.BufferGeometry(),p=new Float32Array(3*count),rgb=new Float32Array(3*count);
 const weights=new Uint8Array(count),paint=new THREE.Color();
 for(let i=0;i<count;i++){
  const start=10*i;
  for(let j=0;j<3;j++)p[3*i+j]=data.getInt16(start+2*j,true)*.001;
  paint.setRGB(bytes[start+6]/255,bytes[start+7]/255,bytes[start+8]/255,THREE.SRGBColorSpace).toArray(rgb,3*i);
  weights[i]=bytes[start+9];
 }
 geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
 geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
 geometry.setAttribute('gust',new THREE.BufferAttribute(weights,1,true));
 geometry.setIndex(new THREE.BufferAttribute(bytes.subarray(10*count),1));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}
function geometryFor(type){
 if(banks[type])return bankGeometry(banks[type]);
 if(type==='scoria'){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(chips.xyz.map(v=>v/10000),3));
  g.setAttribute('color',new THREE.Uint8BufferAttribute(chips.color,3,true));g.setIndex(chips.index);
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 const points=[],colors=[];const triangle=(a,b,c,tone)=>{points.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(tone,tone,tone);};
 {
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
 const meshes=new Map();for(const [type,style]of Object.entries({...COVER_STYLES,...accents})){
  if(harvest&&['grass','fern','reeds','grain'].includes(type))continue;
  const patch=!!banks[type],accent=!!accents[type];
  const botanical=foliageAtlas&&['grass','grain','reeds','fern'].includes(type);
  const geometry=botanical?botanicalCoverGeometry(type):geometryFor(type);
  const material=new THREE.MeshStandardMaterial({
   color:patch?0xffffff:botanical?'#fffce0':style.color,vertexColors:true,roughness:1,side:THREE.DoubleSide,
   ...(botanical?{map:foliageAtlas,alphaTest:.43,alphaToCoverage:true}:{})
  });
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   if(patch){
    shader.vertexShader=brushContact+`attribute float gust;
     uniform float coverTime,coverWind;
     uniform vec3 coverViewer,coverHero;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     mat4 frame=modelMatrix*instanceMatrix;
     vec3 origin=frame[3].xyz;
     float range=distance(origin,coverViewer);
     float fade=1.-smoothstep(${accent?'10.,16.':'22.,29.'},range);
     ${type==='sedge'||type==='oats'?`
      vec3 away=nearestBoot(origin);
      float press=1.-smoothstep(.14,.68,length(away));
      transformed.x+=gust*(.081*coverWind*sin(2.1*coverTime+dot(origin,vec3(.41,.12,.63)))+.38*press*dot(away,normalize(frame[0].xyz)));
      transformed.z+=gust*.38*press*dot(away,normalize(frame[2].xyz));
      transformed.y*=1.-.71*press*gust;
     `:''}
     ${type==='sand'?`
      // Inland crests weather to ochre. Break up the twin peaks.
      float gustPhase=sin(dot(origin,vec3(.45,1.53,1.24)));
      transformed.y-=smoothstep(.025,.1,position.z)*.038*(1.+gustPhase);
      transformed.x+=position.z*.46*gustPhase;
     `:''}
     transformed.y=min(0.,transformed.y)+max(0.,transformed.y)*fade-.052*(1.-fade);
     #ifdef USE_COLOR
      vColor.rgb*=.97+.03*sin(dot(origin,vec3(1.1,2.7,.6)));
     #endif
    `);
    shader.fragmentShader='uniform float coverDay;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*coverDay*'+(accent?'.36':'.13')+';');
    return;
   }
   shader.fragmentShader='uniform float coverDay;\n'+shader.fragmentShader;if(botanical)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*coverDay*.68;');shader.vertexShader=brushContact+'uniform float coverTime;uniform float coverWind;uniform vec3 coverViewer;uniform vec3 coverHero;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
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
  `);};material.customProgramCacheKey=()=>`living-cover-v4-${type}-${!!botanical}`;
  const mesh=new THREE.InstancedMesh(geometry,material,COVER_LIMIT);
  if(type==='sand')mesh.setColorAt(0,new THREE.Color());
  mesh.name=`Ground ${type}`;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);meshes.set(type,mesh);
 }
 const verge=flowers?new THREE.InstancedMesh(flowers.geometry,flowers.material,72):null;
 if(verge){
  verge.name='Porcelain daisies';verge.count=0;verge.receiveShadow=true;verge.frustumCulled=false;group.add(verge);
 }
 const bounds=new Map();
 for(const [type,mesh]of meshes){
  mesh.geometry.computeBoundingBox();
  const foot=mesh.geometry.boundingBox.clone();
  // Anchor the ground plane. The rolled edges extend below it.
  if(banks[type])foot.min.y=0;
  if(type==='sand'){foot.min.x-=.2;foot.max.x+=.2;}
  bounds.set(type,foot);
 }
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
 // The new shell bank has a smaller skirt than the two old mounds.
 // Use its footprint even while loading so refreshes never shift a shell.
 const tideFoot=new THREE.Box3(new THREE.Vector3(-.475,0,-.37),new THREE.Vector3(.395,.12,.235));
 const vergeHeight=orchardVerge(world,ground);
 const root=new THREE.Vector3();
 const place=ground?sample=>{
  const drift=banks[sample.type];
  const coast=sample.region==='shell'&&sample.type==='sand';
  const footprint=coast?tideFoot:drift||sample.type==='scoria'?bounds.get(sample.type):null;
  const m=ground.matrix(sample.normal,sample.yaw,sample.scale,footprint,true,drift ? .006 : .02);
  // Reeds need soil. A steep face can occur well above the tide line.
  if(sample.region==='tideglass'){
   const [x,y,z]=sample.normal,e=m.elements;
   sample.scree=x*e[4]+y*e[5]+z*e[6]<.83*Math.hypot(e[4],e[5],e[6]);
  }
  if(sample.region==='clover'){
   vergeHeight?.(m);
   // The bank's seed positions remain stable, but grain cannot grow
   // sideways on the exposed face. Measure the actual triangle once.
   if(dot(sample.normal,FLIGHT_CLIFF)>.993){
    const [x,y,z]=sample.normal,e=m.elements;
    sample.scree=x*e[4]+y*e[5]+z*e[6]<.71*Math.hypot(e[4],e[5],e[6]);
   }
  }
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
 let heights=new Map(),building=new Map();
 let anchor=null,pending=null,samples=[],counts={},triangles=0,density=1;
 // Work is spread over render ticks. Predict in ticks too, measuring only
 // travel along the planet so a climb or a camera change cannot steer the bed.
 const radial=new THREE.Vector3(),previous=new THREE.Vector3(),travel=new THREE.Vector3(),target=new THREE.Vector3(),normal=[];
 function update(position,time,wind,mapBlend,daylight=1){
  const radius=position.length();
  radial.copy(position).normalize();
  group.visible=mapBlend<.15&&radius>WORLD_RADIUS-1.2&&radius-WORLD_RADIUS-sampleSurface(radial.toArray(normal))<24;
  if(!group.visible){previous.set(0,0,0);return;}
  uniforms.coverDay.value=daylight;uniforms.coverTime.value=time;uniforms.coverWind.value=wind;uniforms.coverViewer.value.copy(position);uniforms.coverHero.value.copy(position);
  const step=travel.subVectors(radial,previous).length()*WORLD_RADIUS;
  previous.copy(radial);
  const fast=step>.80&&step<3;
  target.copy(radial);
  if(step>0&&step<3)target.addScaledVector(travel,Math.min(fast?27:38,24/step)).normalize();
  target.multiplyScalar(radius);
  // Finish a moving window even if its far edge is beyond the old 20 m
  // cutoff. Discard distant work on relocations or after leaving the map.
  if(pending&&(pending.center.distanceTo(position)>COVER_RADIUS||
      (pending.center.distanceTo(target)>COVER_RADIUS&&step<3&&step>.48))){
   // If the last visible patch is incomplete, a quick trip out and
   // back must not count it as a finished window.
   if(pending.shown)anchor=null;
   pending=null;
  }
  if(!pending&&(!anchor||anchor.distanceTo(target)>=8)){
   building.clear();
   const arrival=!anchor||anchor.distanceToSquared(position)>COVER_RADIUS*COVER_RADIUS;
   pending={center:target.clone(),work:collectCover(world,target.normalize().toArray(),place,!!beds,heights,building,arrival)};
  }
  beds?.sort(position,density);
  if(!pending)return;let ready=null;
  const budget=fast?3:2;
  for(let row=0;row<budget;row++){
   const result=pending.work.next();
   if(result.done){ready=result.value;anchor=pending.center;pending=null;break;}
   if(result.value){
    // Mark the visible patch as the current anchor. A second trip can
    // interrupt this build, even if it returns to the previous location.
    anchor=pending.center;
    pending.shown=true;
    samples=result.value;
    rebuild(position);
    return;
   }
  }
  if(!ready)return;
  const spare=heights;heights=building;building=spare;
  samples=ready;rebuild(position);
 }
 const bank=new THREE.Matrix4(),tint=new THREE.Color();
 let pads=[],clover=false;
 function placeShale({shale,ripple}){
  if(meshes.has('shale'))return;
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
  material.onBeforeCompile=shader=>{
   shader.uniforms.coverViewer=uniforms.coverViewer;
   shader.vertexShader='uniform vec3 coverViewer;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float retiring=smoothstep(18.,25.,distance((modelMatrix*instanceMatrix)[3].xyz,coverViewer));
    transformed.y-=retiring*.16;
   `);
  };
  for(const [type,packed] of Object.entries({shale,ripple})){
   const mesh=new THREE.InstancedMesh(bankGeometry(packed),material,COVER_LIMIT);
   mesh.name='Ground '+type;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
   group.add(mesh);meshes.set(type,mesh);
  }
  if(anchor)rebuild(uniforms.coverViewer.value);
 }
 let canal;
 function setCanal(test){canal=test;if(anchor)rebuild(uniforms.coverViewer.value);}
 function plantStrand({cockles,thrift}){
  if(meshes.has('cockles'))return;
  for(const [type,packed] of Object.entries({cockles,thrift})){
   const flower=type==='thrift';
   const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91,side:THREE.DoubleSide});
   material.customProgramCacheKey=()=>type+'-shore';
   material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader='uniform float coverDay;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*coverDay*'+(flower?'.31':'.09')+';');
    shader.vertexShader=brushContact+`attribute float gust;
     uniform vec3 coverViewer;
     uniform float coverWind,coverTime;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     mat4 stem=modelMatrix*instanceMatrix;
     vec3 origin=stem[3].xyz;
     float range=distance(origin,coverViewer);
     ${flower?`
      vec3 delta=nearestBoot(origin);
      float bend=1.-smoothstep(.11,.62,length(delta));
      vec2 direction=vec2(dot(delta,normalize(stem[0].xyz)),dot(delta,normalize(stem[2].xyz)));
      float breeze=sin(dot(origin,vec3(1.31,.22,.74))+coverTime*2.13);
      transformed.xz+=gust*(vec2(.053,.026)*breeze*coverWind+direction*bend*.61);
      transformed.y-=gust*.14*bend;
      transformed.y-=smoothstep(9.,13.,range)*.61;
     `:`
      transformed.y-=smoothstep(11.,16.,range)*.15;
     `}
    `);
   };
   const mesh=new THREE.InstancedMesh(bankGeometry(packed),material,COVER_LIMIT);
   mesh.name='Ground '+type;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
   group.add(mesh);meshes.set(type,mesh);
  }
  if(anchor)rebuild(uniforms.coverViewer.value);
 }
 function setPads(next){
  pads=next;
  if(anchor)rebuild(uniforms.coverViewer.value);
 }
 function rebuild(viewer=anchor){counts={};triangles=0;beds?.clear();
  if(verge)verge.count=0;
  for(const mesh of meshes.values())mesh.count=0;
  sampleLoop:for(const sample of samples){
   if(sample.scree)continue;
   if(sample.region==='sunstone'&&canal?.(sample.position))continue;
   for(const pad of pads){
    const [x,y,z]=sample.position;
    if((x-pad.x)**2+(y-pad.y)**2+(z-pad.z)**2<2.68**2)continue sampleLoop;
   }
   const local=beds&&sample.region==='fernwood';
   const keep=local?(.39+.61*density):density;
   if(hash(Math.round(sample.normal[0]*1e6),Math.round(sample.normal[2]*1e6),0x52719)>keep)continue;const mesh=meshes.get(sample.type);
   let matrix=sample.matrix,shape=sample.type,instance=mesh;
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
   const meadow=clover&&sample.region==='clover';
   // Replace the lowland daisy accent on the headland. Use an existing
   // sheltered grass anchor and keep its companion grass as the far view.
   const strand=sample.region==='tideglass'&&meshes.has('thrift');
   if(strand&&sample.distance<24&&sample.variation<.18){
    const e=matrix.elements,n=sample.normal;
    if(e[4]*n[0]+e[5]*n[1]+e[6]*n[2]>.88*Math.hypot(e[4],e[5],e[6])){
     const bloom=meshes.get('thrift');
     bank.copy(matrix);
     const size=Math.min(1,1.42/Math.hypot(e[4],e[5],e[6]));
     for(let i=0;i<12;i++)bank.elements[i]*=size;
     bloom.setMatrixAt(bloom.count++,bank);counts.thrift=bloom.count;
     triangles+=bloom.geometry.index.count/3;
    }
   }
   if(!strand&&!meadow&&verge&&verge.count<72&&sample.distance<19&&sample.variation<.21&&['fernwood','clover','tideglass'].includes(sample.region)){
    verge.setMatrixAt(verge.count++,matrix);triangles+=verge.geometry.index.count/3;
   }
   if(harvest&&!mesh){
    const form=sample.type==='grass'?'pasture':sample.type==='reeds'&&sample.region==='shell'?'dune':sample.type;
    sample.matrix=matrix;
    beds.add(form,sample);
    // Reuse established anchors, density, clearance and animal contact.
    if(meadow&&(sample.variation<.21||sample.type==='grass'&&sample.variation>.5))beds.add('trefoil',{matrix,cell:sample.cell});
    continue;
   }
   if(banks[sample.type]){
    // The buffer includes eight metres of travel and the next refresh.
    if(sample.distance>41)continue;
    // Vary crest dimensions on the old footprint. A few sheltered
    // ridges retain a deeper pocket for the rooted tufts and shells.
    const sheltered=hash(sample.cell,815)<.14;
    const winter=sample.type==='snow';
    const depth=sheltered?1:.425+.575*hash(sample.cell,581);
    const width=sheltered?1:.47+.53*hash(sample.cell,753);
    bank.copy(matrix);
    for(let i=0;i<3;i++){
     bank.elements[i]*=width;
     bank.elements[4+i]*=depth;
     bank.elements[8+i]*=.52+.48*width;
    }
    matrix=bank;
    // Keep the sheltered oat pockets in their original locations.
    // Smaller splits weather out of the other crests.
    if(sample.region==='sunstone'&&sample.type==='sand'&&meshes.has('shale')){
     if(sample.distance>36)continue;
     shape=!sheltered&&hash(sample.cell,184)<.42?'shale':'ripple';
     instance=meshes.get(shape);
    }else if(sample.region==='shell'&&sample.type==='sand'&&meshes.has('cockles')){
     if(sample.distance>27)continue;
     shape='cockles';instance=meshes.get(shape);
    }else if(!winter){
     tint.setHex(sample.region==='sunstone'?0xe6b9a3:0xfef6e8);
     mesh.setColorAt(mesh.count,tint);
    }
    if(sample.distance<=28&&sheltered){
     const key=sample.type==='snow'?'sedge':sample.region==='shell'?'scallop':'oats';
     const detail=meshes.get(key);
     detail.setMatrixAt(detail.count++,matrix);
     counts[key]=detail.count;
     triangles+=detail.geometry.index.count/3;
    }
   }
   instance.setMatrixAt(instance.count++,matrix);counts[shape]=instance.count;
   triangles+=(instance.geometry.index?.count||instance.geometry.attributes.position.count)/3;
  }
  if(viewer)beds?.sort(viewer,density,true);
  if(verge){
   counts.daisies=verge.count;verge.visible=verge.count>0;
   if(verge.visible)verge.instanceMatrix.needsUpdate=true;
  }
  for(const mesh of meshes.values())if(mesh.count){
   if(mesh.instanceColor){
    mesh.instanceColor.clearUpdateRanges();
    mesh.instanceColor.addUpdateRange(0,mesh.count*3);
    mesh.instanceColor.needsUpdate=true;
   }
   mesh.instanceMatrix.clearUpdateRanges();
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function prepare(position){previous.copy(position).normalize();uniforms.coverHero.value.copy(position);uniforms.coverViewer.value.copy(position);anchor=position.clone();pending=null;samples=coverSamples(world,position.clone().normalize().toArray(),place,!!beds);rebuild();}
 function setDensity(value){const next=Number.isFinite(value)?Math.max(.2,Math.min(1,value)):1;if(next===density)return;density=next;rebuild(uniforms.coverViewer.value);}
 function plantClover(art){
  if(!beds||!harvest||clover)return;
  beds.plantClover(art);clover=true;
  if(anchor)rebuild(uniforms.coverViewer.value);
 }
 return {group,update,prepare,setCanal,setPads,setDensity,setBlooms,meshes,plantClover,placeShale,plantStrand,stats(){
  const herbs=beds?.stats(),all={...counts,...herbs?.counts};
  return {instances:Object.values(all).reduce((a,b)=>a+b,0),density,triangles:triangles+(herbs?.triangles||0),counts:all,
   drawCalls:(herbs?.calls||0)+(verge?.count?1:0)+[...meshes.values()].filter(m=>m.count>0).length};
 }};
}
