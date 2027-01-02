import * as T from '../../../../vendor/three.module.min.js';
import {MEADOW} from './meadow-art.mjs';
import {BIOMES,offsetNormal} from '../../../world/world-data.mjs';

// One terrain frame for Jun’s wicket, the clipped verges and the hinge.
export function wicketFrame(ground,jun){
 return ground.matrix(offsetNormal(jun.normal,-2,-6.2),Math.PI-.33,1,null,false,0);
}
export function orchardVerge(world,ground){
 const jun=world.npcs?.find(p=>p.id==='clover-npc');
 if(!jun||!ground?.matrix)return null;
 const frame=wicketFrame(ground,jun).invert(),v=new T.Vector3();
 return matrix=>{
  v.setFromMatrixPosition(matrix).applyMatrix4(frame);
  if(Math.abs(v.y)>3||Math.abs(v.x)>5.3||Math.abs(v.z)>4.8)return;
  const wall=Math.max(Math.abs(v.x)-4.6,Math.abs(v.z)-.43);
  const sweep=Math.max(Math.abs(v.x+.58)-1.4,Math.abs(v.z+1.66)-1.78);
  const path=Math.max(Math.abs(v.x)-.85,Math.abs(v.z)-3.9);
  const h=.09+.91*T.MathUtils.smoothstep(Math.min(wall,sweep,path),0,.8);
  for(let i=4;i<7;i++)matrix.elements[i]*=h;
 };
}

export async function loadMeadow(loader){
 const base='./assets/stream/';
 async function compressed(id){
  if(typeof DecompressionStream!=='function')throw Error('Gzip unavailable');
  const r=await fetch(base+id+'.task');
  if(!r.ok||!r.body)throw Error('Missing meadow stream');
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 async function models(){
  try{
   const [b,{MeshoptDecoder}]=await Promise.all([compressed(MEADOW.herbs),import('../../../../vendor/meshopt_decoder.mjs')]);
   await MeshoptDecoder.ready;
   return await loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(b,'./assets/');
  }catch{
   return loader.loadAsync('./assets/herbarium.task');
  }
 }
 let sheet=null,trail=null;
 try{
  const [objects]=await Promise.all([models(),
   new T.TextureLoader().loadAsync(base+MEADOW.leaves+'.webp').then(t=>sheet=t),
   new T.TextureLoader().loadAsync(base+MEADOW.path+'.webp').then(t=>trail=t).catch(()=>null)]);
  sheet.flipY=false;sheet.colorSpace=T.SRGBColorSpace;sheet.name='Fernwood · summer bank';
  if(trail){trail.flipY=false;trail.colorSpace=T.SRGBColorSpace;trail.name='Fernwood · trail, lawn, paving and oak litter';trail.anisotropy=2;}
  return {sheet,trail,kit:objects.scene};
 }catch(e){
  sheet?.dispose();trail?.dispose();
  console.warn('Meadow offline, keeping the previous ground cover.',e.message);return null;
 }
}

export function paintPath(shader,trail){
 if(!trail)return;
 shader.uniforms.terrainBrush={value:trail};
 shader.uniforms.wetPath={value:0};
 shader.uniforms.groveCentre={value:new T.Vector3().fromArray(BIOMES[0].normal)};
 shader.fragmentShader='uniform sampler2D terrainBrush; uniform vec3 groveCentre; uniform float wetPath;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  // Each painting has its own grain and scale. Off-axis paving breaks
  // up repeated cracks at junctions without another lookup or sampler.
  float summer=smoothstep(.934,.978,dot(radial,groveCentre))*smoothstep(.82,1.62,altitude);
  vec2 plane=vGroundPosition.xy+vec2(.157,-.153)*sin(vGroundPosition.yx*1.19+terrainTex.r*.4);
  vec2 field=mat2(.154,-.103,.103,.154)*plane;
  vec2 stoneUv=mat2(.061,.144,-.144,.061)*plane+vec2(.26,.18)+.043*sin(plane.yx*2.4+plane*.93);
  vec2 fx=dFdx(field),fy=dFdy(field),sx=dFdx(stoneUv),sy=dFdy(stoneUv);
  if(summer>.001){
   vec2 pasture=(1.-abs(2.*fract(field)-1.))*.47+.015;
   vec2 lane=(1.-abs(2.*fract(stoneUv)-1.))*.47+.015;
   vec3 grassPaint=textureGrad(terrainBrush,pasture+vec2(.5,0.),fx,fy).rgb;
   vec3 dirtPaint=textureGrad(terrainBrush,lane,sx,sy).rgb;
   vec3 pavingPaint=textureGrad(terrainBrush,pasture+vec2(0.,.5),fx,fy).rgb;
   vec3 oakPaint=textureGrad(terrainBrush,lane+vec2(.5),sx,sy).rgb;
   float grassValue=grassPaint.g-grassPaint.b;
   float bare=smoothstep(.32,.72,route.r+.45*(dirtPaint.g-.37)-.54*(grassValue-.27)+.105*wear);
   float oak=smoothstep(.08,.59,route.g+route.b*.66)*(.77+.22*broken);
   vec3 lawn=grassPaint*vec3(.835,1.09,.83)+vec3(.005,.016,.013);
   lawn=mix(lawn,oakPaint*vec3(.92,1.15,.97),oak);
   float stones=smoothstep(.25,.81,.48+.24*broad+.29*broken+.51*(terrainTex.g-.55)+.22*contact+.14*sin(.83*plane.x+plane.y));
   vec3 paving=mix(dirtPaint*vec3(.88,1.01,1.16),pavingPaint,stones);
   vec3 ground=mix(lawn,paving,bare);
   ground*=mix(vec3(.43,.63,.86),vec3(1.36,1.23,1.05),dapple*.66+patches*.34);
   ground*=1.-.46*contact-.35*bed-.18*verge;
   diffuseColor.rgb=mix(diffuseColor.rgb,ground,summer*.98);
   // Low worn hollows hold reflected sky. Dry paving, grass and rough
   // stone take different amounts of water from this same passing front.
   if(wetPath>.004){
    float pool=1.-smoothstep(.022,.11,slope);
    float wet=summer*wetPath;
    float mirror=smoothstep(.48,.67,.43+.19*broken+.17*fleck+.14*stones-.32*paving.g+.052*wear);
    float glint=1.-clamp(dot(normalize(cameraPosition-vGroundPosition),radial),0.,1.);
    float silk=bare*pool*wet*mirror*(1.-.72*contact);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.73,.83),wet*(.41+.59*bare));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.47,.58)*(.75+.25*wear),silk*glint*.77);
    diffuseColor.rgb+=silk*glint*glint*tidalLight*vec3(.12,.22,.26);
   }
   // Cool reflected light picks out the worn stone beneath the dark canopy.
   // Use the existing path footprint and leave water and the other biomes alone.
   float skylight=summer*(1.-smoothstep(.015,.36,tidalLight));
   diffuseColor.rgb+=skylight*bare*vec3(.107,.143,.188);
  }
 `);
}
// One shared set of foot positions for all plants. Use the displayed feet,
// including interpolation on remote players. Never network an animation event.
export function meadowContacts(){
 const feet=Array.from({length:4},()=>new T.Vector3());
 // Two additional slots keep nearby wildlife independent of party size.
 const paws=[new T.Vector3(),new T.Vector3()];
 const spans=[new T.Vector3(),new T.Vector3()];
 const uniforms={brushSpan:{value:spans},coverFeet:{value:feet},coverCount:{value:0},brushPaws:{value:paws},brushCount:{value:0}};
 function wildlife(actors,eye,reduced){
  let first=14*14,second=first,n=0;
  if(!reduced)for(const a of actors.values()){
   if(!a.root.visible||a.afloat)continue;
   const p=a.root.position,d=p.distanceToSquared(eye);
   if(d>=second)continue;
   const slot=d<first?0:1;
   if(d<first){
    spans[1].copy(spans[0]);
    paws[1].copy(paws[0]);second=first;
    paws[0].copy(p);first=d;
   }else {paws[1].copy(p);second=d}
   // A four-legged animal presses a strip between the front and rear
   // hooves. Follow its displayed pose on the sphere, including turns.
   const kind=a.descriptor?.kind;
   const half=(kind==='deer'?.54:kind==='turtle'?.57:kind==='fox'?.32:0)*(a.descriptor?.scale||1);
   spans[slot].set(0,0,half);
   if(half)spans[slot].applyQuaternion(a.root.quaternion);
   n=Math.min(2,n+1);
  }
  uniforms.brushCount.value=n;
 }
 function update(players,shown,height,reduced){
  let count=0;
  if(!reduced)for(const id in players){
   const p=players[id];
   if(!p.grounded||p.departureCabin||(p.mode!=='walk'&&p.mode!=='run'&&p.mode!=='idle'))continue;
   const point=shown.get(id)?.position;
   if(!point||point.lengthSq()<1)continue;
   feet[count++].copy(point).multiplyScalar(1-height/point.length());
   if(count===feet.length)break;
  }
  uniforms.coverCount.value=count;
 }
 return {uniforms,update,wildlife};
}

// Pick a single nearest contact to avoid doubling the force as players cross.
// A uniform count keeps the same shader program on join and disconnect.
export const brushContact=`
 uniform vec3 coverFeet[4];
 uniform int coverCount;
 uniform vec3 brushPaws[2],brushSpan[2];
 uniform int brushCount;
 vec3 nearestBoot(vec3 point){
  vec3 delta=vec3(0.,3.,0.);
  if(coverCount>0){
   delta=point-coverFeet[0];
   for(int i=1;i<coverCount;i++){
    vec3 nextBoot=point-coverFeet[i];
    if(dot(nextBoot,nextBoot)<dot(delta,delta))delta=nextBoot;
   }
  }
  for(int i=0;i<brushCount;i++){
   vec3 nextPaw=point-brushPaws[i],reach=brushSpan[i];
   nextPaw-=reach*clamp(dot(nextPaw,reach)/max(.001,dot(reach,reach)),-1.,1.);
   if(dot(nextPaw,nextPaw)<dot(delta,delta))delta=nextPaw;
  }
  return delta;
 }
`;
function foliage(sheet,clock,shore=false,short=false){
 const m=new T.MeshStandardMaterial({name:'Painted understorey',map:sheet,side:T.DoubleSide,alphaTest:.45,roughness:1,vertexColors:true});
 m.customProgramCacheKey=()=>short?'trefoil-1':shore?'haytide-4':'meadow-12';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,clock);
  if(!short)s.vertexShader='attribute vec4 bankPosition; uniform float bankStart;\n'+s.vertexShader;
  s.vertexShader=brushContact+'uniform float coverTime,coverWind;uniform vec3 coverHero;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 pivot=instanceMatrix[3].xyz;
   vec3 dx=instanceMatrix[0].xyz,dz=instanceMatrix[2].xyz;
   ${!short?`// Finish before the inward switch even when the player has
   // moved two metres since the last sort. Keep wind on both forms.
   float fieldBlend=bankPosition.w*smoothstep(bankStart-4.,bankStart,length(pivot-coverHero));
   transformed=mix(transformed,bankPosition.xyz,fieldBlend);`:''}
   vec3 blade=transformed;
   // A cell keeps its habit across both meshes and through a sector refresh.
   // Vary the whole shoot together so pollen and stem never separate.
   vec2 habit=fract(vec2(dot(pivot,vec3(.237,.451,.753)),dot(pivot,vec3(.621,.254,.817))));
   transformed.y*=1.+(habit.x-.42)*.43;
   transformed.xz+=blade.xz*(habit.y-.3)*.33*smoothstep(-.05,.29,blade.y);
   // Base the pressure on the actual tuft. The player's foot touches a single
   // clump before it reaches the neighbouring one in a wide patch.
   ${short?`bool bloom=uv.x>.5||blade.y>.356&&length(blade.xz-vec2(.039,.089))<.071;
   vec2 centre=bloom?vec2(.039,.089):transformed.xz;`:'vec2 centre=transformed.xz;'}
   vec3 delta=nearestBoot(pivot+dx*centre.x+dz*centre.y);
   float radius=length(delta);
   // Project the passing gust onto the local tangent plane, undoing
   // random plant yaw. The flutter still follows the individual blade.
   vec3 breeze=vec3(.61,.32,.52);
   vec2 drift=vec2(dot(dx,breeze),dot(dz,breeze))*inversesqrt(max(.01,dot(dx,dx)));
   float gust=dot(pivot,breeze)-coverTime*2.;
   float wind=sin(gust)*.64+sin(2.8*blade.x+1.9*blade.z+coverTime*2.45+pivot.x*1.4)*.36;
   // Curl the individual spikes. Leave the buried fan and loose blades anchored.
   float flex=smoothstep(.02,${short?'.49':'.71'},blade.y);
   ${short?`// All facets of the bloom and its peduncle travel together.
   if(bloom){
    flex=.84;
    wind=sin(gust)*.64+sin(coverTime*2.45+pivot.x*1.4)*.36;
   }`:''}
   transformed.xz+=blade.xz*flex*.135*wind;
   float press=1.-smoothstep(${shore?'.12,.96':'.22,1.035'},radius);
   transformed.xz+=flex*${short?'.52':'1.'}*(wind*coverWind*drift*.24+press*.39*vec2(dot(delta,dx),dot(delta,dz))/max(dot(dx,dx),.01));
   transformed.y*=1.-${shore?'.62':'.68'}*press*press*smoothstep(.0,.2,blade.y);
   // Leave roots underground as the view passes through tall seed heads.
   ${shore&&!short?`if(blade.y>0.)transformed.y*=mix(.19,1.,smoothstep(.6,1.86,length(cameraPosition-pivot)));`:''}
   // A wide, flattened fan can cross the lens sideways even when the
   // root is a metre away. Fold the whole crown in from its anchor.
   vec3 toEye=cameraPosition-pivot;
   float radius2=max(1.,dot(dx,dx));
   float room=smoothstep(${short?'.04,.24':'.37,2.08'},dot(toEye,toEye)/radius2);
   // Preserve the rise of each blade while narrowing the fan. Flattening
   // only the vertical axis turns the outer edge into a horizontal line.
   transformed*=mix(.10,1.,room);
   // Allow the tallest croziers to bow between the lens and a passing
   // stag. Skip the sightline calculation for distant clumps.
   if(blade.y>.025 && brushCount>0){
    float fold=0.;
    for(int i=0;i<brushCount;i++){
     vec3 reach=brushSpan[i];
     float stretch=dot(reach,reach);
     if(stretch<.01)continue;
     vec3 foot=brushPaws[i];
     vec3 gap=pivot-foot;
     if(dot(gap,gap)>12.)continue;
     gap-=reach*clamp(dot(gap,reach)/stretch,-1.,1.);
     vec3 sight=normalize(cameraPosition-foot);
     float along=dot(sight,gap);
     vec3 lateral=gap-sight*max(0.,along);
     vec3 up=normalize(foot);
     lateral+=up*clamp(-dot(up,lateral),0.,1.);
     fold=max(fold,(1.-smoothstep(.17,1.12,dot(lateral,lateral)/radius2))*(1.-smoothstep(1.4,3.,along)));
    }
    float bow=fold*smoothstep(.025,.28,blade.y);
    transformed.y*=1.-.88*bow;
    transformed.xz*=1.-.44*bow;
   }
   transformed*=1.-smoothstep(${short?'16.,21.':'27.,35.'},length(pivot-coverHero));
   ${short?`if(uv.x>.5&&habit.y>.73)vColor.rgb*=vec3(.99,1.75,1.23);`:''}
   float warmth=.5+.5*sin(pivot.x*.54+pivot.y*.73+sin(pivot.z+1.4*pivot.x));
   vColor.rgb*=mix(${shore?'vec3(.44,.72,.76),vec3(1.04,1.15,.95)':'vec3(.46,.71,.85),vec3(1.14,1.18,.91)'},warmth);
  `);
  if(shore){
   s.fragmentShader='uniform float coverDay;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal=normalize(normal*.29+mat3(viewMatrix)*normalize(cameraPosition)*.81);
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(.025+.21*coverDay);
   `);
   return;
  }
  s.fragmentShader='uniform float coverDay;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    // A pale wash connects a few seed tips on the original painted sheet.
    // Cut through it before testing coverage, leaving the stalks intact.
    if(vMapUv.x<.5&&vMapUv.y<.5){
     // The four painted fans touch their atlas gutters at the broad end.
     // Cut back to a tapered shoulder there instead of exposing a card edge.
     vec2 fan=abs(fract(vMapUv*4.)-.5);
     float edge=fan.x+fan.y*fan.y*.29;
     diffuseColor.a*=1.-smoothstep(.419,.488,edge);
     diffuseColor.a*=smoothstep(.002,.042,diffuseColor.g-diffuseColor.b);
    }
   `).replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    // Blend the card normals toward Aven's local sky to avoid a two-tone seam.
    normal=normalize(normal*.34+mat3(viewMatrix)*normalize(cameraPosition)*.79);
   `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   // Transmitted light on the green blades. Suppress pale alpha fringes.
   if(vMapUv.x<.5 && vMapUv.y<.5){
    // Retain the grain of each blade and the cooler shadow at the root.
    float tip=smoothstep(.12,.57,diffuseColor.g);
    vec3 green=mix(vec3(.034,.086,.038),vec3(.445,.535,.128),tip);
    diffuseColor.rgb=mix(green,diffuseColor.rgb*vec3(.96,.91,.86),.63);
   }else if(vMapUv.y>.75&&vMapUv.x>.5&&vMapUv.x<.75){
    diffuseColor.rgb*=vec3(1.25,1.08,1.2);
   }
   totalEmissiveRadiance+=diffuseColor.rgb*(.012+.14*coverDay);
  `);
 };
 return m;
}
// The bank uses two triangles per painted fan. Evaluate the four
// corners at each foreground UV once, before the first render. The
// additional blades and stalks fold down into the buried crown.
function bankShape(near,far){
 const a=near.attributes,b=far.attributes;
 const target=new Float32Array(a.position.count*4);
 const p=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<a.position.count;i++){
  const corner=4*Math.floor(i/9);
  if(corner<b.position.count){
   const u=(a.uv.getX(i)-b.uv.getX(corner))/(b.uv.getX(corner+1)-b.uv.getX(corner));
   const v=(a.uv.getY(i)-b.uv.getY(corner))/(b.uv.getY(corner+2)-b.uv.getY(corner));
   // Blender triangulates along the lower-left to upper-right diagonal.
   p.fromBufferAttribute(b.position,corner).multiplyScalar(1-Math.max(u,v));
   p.addScaledVector(q.fromBufferAttribute(b.position,corner+3),Math.min(u,v));
   p.addScaledVector(q.fromBufferAttribute(b.position,corner+(u>v?1:2)),Math.abs(u-v));
   p.toArray(target,4*i);
  }else target[4*i+1]=-.045;
  target[4*i+3]=1;
 }
 near.setAttribute('bankPosition',new T.BufferAttribute(target,4));
}


// Both tiers use the same anchors, evaluated against the rendered ground.
// Switch only complete clumps. The hysteresis band suppresses repeated changes
// when the player is hovering at the boundary.
export function meadowBeds(parent,art,clock,limit,harvest=null){
 const bankStart={value:8};
 const mat=foliage(art.sheet,{...clock,bankStart}),last=new T.Vector3(Infinity,0,0);
 const pool=new Map();
 const coast=harvest?foliage(harvest,{...clock,bankStart},true):null;
 // A zero fourth component leaves the other plants and distant meshes unchanged.

 for(const type of ['grass','fern','daisy',...(coast?['grain','pasture','dune','reeds']:[])]){
  const tidal=['grain','pasture','dune','reeds'].includes(type);
  const make=(suffix)=>{
   const shape=art.kit.getObjectByName((tidal?'rush-':'meadow-')+type+suffix);
   const m=new T.InstancedMesh(shape.geometry,tidal?coast:mat,limit);
   m.name='Meadow '+type+suffix;m.receiveShadow=true;
   m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   parent.add(m);return m;
  };
  const near=make(''),far=make('-bank');
  if((type==='grain'||type==='pasture'||type==='grass')&&!near.geometry.hasAttribute('bankPosition'))bankShape(near.geometry,far.geometry);
  for(const g of [near.geometry,far.geometry]){
   if(!g.hasAttribute('bankPosition'))g.setAttribute('bankPosition',new T.BufferAttribute(new Uint8Array(g.attributes.position.count*4),4,true));
  }
  pool.set(type,{near,far,all:[]});
 }
 // Keep detail through a sector refresh. Samples are regenerated, while
 // the lattice cells are stable. Grass and its daisies share one cell.
 const fine=new Set(),pos=new T.Vector3();
 let lastDensity=-1;
 function sort(player,density,force=false){
  if(!force&&density===lastDensity&&last.distanceToSquared(player)<4)return;
  last.copy(player);lastDensity=density;
  const radius=density<.5?10:density<1?15:19;
  bankStart.value=radius-2;
  for(const [type,{near,far,all}] of pool){
   const clover=type==='trefoil';
   near.count=far.count=0;
   for(const row of all){
    const d2=pos.setFromMatrixPosition(row.matrix).distanceToSquared(player);
    if(d2>39*39||clover&&d2>24*24)continue;
    const retained=row.fine||(force&&fine.has(clover?~row.cell:row.cell));
    row.fine=d2<((clover?radius*.63:radius)+(retained?3:0))**2;
    const m=row.fine?near:far;
    m.setMatrixAt(m.count++,row.matrix);
   }
   for(const mesh of [near,far]){
    mesh.visible=mesh.count>0;
    if(!mesh.visible)continue;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
    mesh.instanceMatrix.needsUpdate=true;
   }
  }
 }
 return {sort,clear(){
   fine.clear();
   for(const [type,b] of pool){
    for(const row of b.all)if(row.fine)fine.add(type==='trefoil'?~row.cell:row.cell);
    b.all.length=0;
   }
  },
  plantClover({sheet,kit}){
   const material=foliage(sheet,clock,true,true);
   const stem=suffix=>{
    const m=new T.InstancedMesh(kit.getObjectByName('trefoil'+suffix).geometry,material,limit);
    m.name='Meadow trefoil'+suffix;m.receiveShadow=true;m.visible=m.frustumCulled=false;
    m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m);
    return m;
   };
   pool.set('trefoil',{near:stem(''),far:stem('-bank'),all:[]});
  },
  add(type,row){pool.get(type).all.push(row);},
  stats(){
   let calls=0,triangles=0;const counts={};
   for(const {near,far} of pool.values())for(const m of [near,far]){
    if(!m.count)continue;
    counts[m.name]=m.count;calls++;triangles+=m.count*m.geometry.index.count/3;
   }
   return {counts,calls,triangles};
  }};
}
