import {installBedrock} from './bedrock.mjs';
import {placements} from './bedrock-data.mjs';
import {underDeck} from '../../story/chapter-one/shell/pier-layout.mjs';
import {bedBatch,waterColumn} from '../../story/chapter-one/tideglass/vault-garden.mjs';
import {orchardVerge,meadowContacts,brushContact} from '../../story/chapter-one/clover/meadow.mjs';
import {gateMaterial,selectGate} from '../settlements/fairweek.mjs';
import * as T from '../../../vendor/three.module.min.js';
import {BIOMES,offsetNormal,biomeAt,tangentBasis,WORLD_RADIUS} from '../world-data.mjs';
import {HIGH_MOUNTAIN,DEEP_REEF,landscapePoint,landscapeBasis,cavernVaultHeight} from './living-landscape.mjs';
import {DEPARTURE_SITES} from '../../story/chapter-three/aster/departure-layout.mjs';
import {departureTerrain} from '../../story/chapter-three/aster/departure-ground.mjs';

const vec=n=>new T.Vector3().fromArray(n);
const tau=Math.PI*2;
function sequence(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

// Painted Blender meshes share one vertex colour material. Keep the collision
// bodies, camera shells and surfaces independent of the presentation budget.
export function finishes(kit){
 const petals=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76});
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
 const phosphor=new T.MeshStandardMaterial({vertexColors:true,roughness:.62});
 phosphor.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(.10+1.13*smoothstep(.43,.93,diffuseColor.g));
  `);
 };
 // Pearl stems bow back to their holdfast when the camera skims the vault.
 // Use the nearest point on each pendant's own axis for a smooth response.
 const pearls=phosphor.clone();
 pearls.customProgramCacheKey=()=>'mantle-pearls';
 pearls.onBeforeCompile=s=>{
  phosphor.onBeforeCompile(s);
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 fromEye=(modelViewMatrix*instanceMatrix[3]).xyz;
   vec3 strand=mat3(modelViewMatrix)*instanceMatrix[1].xyz;
   float rise=clamp(dot(fromEye,strand)/dot(strand,strand),0.,1.75);
   float nearEye=smoothstep(.88,2.37,length(fromEye-strand*rise));
   transformed.y=mix(.29,transformed.y,nearEye);
   transformed.xz*=nearEye;
  `);
 };
 const polished=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.19});
 for(const part of kit.children){
  if(!part.geometry?.attributes.color)throw Error('Missing painted geometry for '+part.name);
  part.material=part.name.startsWith('agave')?petals:part.name==='vault'?pearls:['seaLace','tideTrim'].includes(part.name)?phosphor:part.name==='quartz'?polished:paint;
  part.receiveShadow=true;
 }
 return kit;
}
function cards(rect,angles,ratio=1){
 const [u,v,x,y]=rect,p=[],uv=[],tint=[];
 for(const a of angles){
  const c=Math.cos(a)*.5*ratio,s=Math.sin(a)*.5*ratio;
  for(const i of [0,1,2,0,2,3]){
   const right=i===1||i===2,top=i>1;
   p.push(right?c:-c,top?1:0,right?s:-s);
   uv.push(right?x:u,top?y:v);
   const k=top?1:.43;tint.push(k,k,k);
  }
 }
 const g=new T.BufferGeometry();
 for(const [n,v,d] of [['position',p,3],['uv',uv,2],['color',tint,3]])g.setAttribute(n,new T.Float32BufferAttribute(v,d));
 g.computeVertexNormals();return g;
}
const shapes={
 oak:[420/768,764/768,764/768,410/768],maple:[4/768,402/768,656/768,4/768],
 spruce:[4/768,764/768,404/768,410/768],
 // Emergency cutouts use the same top-left image origin as the sculpt UVs.
 flowers:[.52,.439,.969,.008],lupine:[.072,.998,.426,.444],
 poppy:[.022,.442,.48,.003],bracken:[.508,.998,.982,.442]
};
const regions={
 fernwood:['oak','lupine','bracken'],clover:['maple','poppy','flowers'],
 shell:[null,'agave','flowers'],tideglass:['agave','bracken','lupine'],
 sunstone:[null,'agave','poppy'],ember:['cinder','agave','bracken'],
 northlight:['spruce','ice','spruce']
};
function atlasMaterial(map,clock,day,contacts,herbarium=false,sight,hollow=false){
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.38,alphaToCoverage:true,roughness:1});
 m.customProgramCacheKey=()=>hollow?'hollow-3':herbarium?'fernwood-understory-4':'horizon-foliage-2';
 m.onBeforeCompile=s=>{
  sight?.bind(s);
  if(herbarium||hollow)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal=normalize(normal*.39+mat3(viewMatrix)*normalize(cameraPosition)*.76);
  `);
  s.uniforms.meadowTime=clock;s.uniforms.meadowDay=day;Object.assign(s.uniforms,contacts.uniforms);
  s.vertexShader=brushContact+'uniform float meadowTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   // The bank and its distance mesh share a roll and a lean, per root.
   ${herbarium?`if(uv.y>.5 && uv.x>.5){
     float lean=sin(dot(base,vec3(3.7,1.1,-2.3)));
     transformed.x+=position.y*position.y*.24*lean;
     transformed.z+=position.y*position.y*.12*lean;
     transformed.y+=.19*lean*position.x*smoothstep(.0,.36,position.y);
   }`:''}
   vec3 offset=nearestBoot(base);
   float pressure=1.-smoothstep(.09,.86,length(offset));
   vec3 right=instanceMatrix[0].xyz,forward=instanceMatrix[2].xyz;
   float spring=pressure*smoothstep(.01,${hollow?'.39':'.63'},position.y);
   transformed.xz+=spring*.48*vec2(dot(offset,right),dot(offset,forward))/max(dot(right,right),.01);
   // Fold tall fronds aside near the lens, retaining the planted end.
   ${hollow||herbarium?`if(position.y>0.){
    float height=length(instanceMatrix[1].xyz);
    vec3 viewRoot=base-cameraPosition;
    float space=smoothstep(.52,1.55,length(viewRoot)/max(.84,height));
    // Ease the stalks down between the lens and an animal. Work around the
    // animal's local vertical so a steep shore doesn't flip the clearance.
    for(int i=0;i<brushCount;i++){
     vec3 foot=brushPaws[i];
     vec3 axis=brushSpan[i];
     foot+=axis*clamp(dot(base-foot,axis)/max(.001,dot(axis,axis)),-1.,1.);
     vec3 ray=foot-cameraPosition;
     float f=dot(viewRoot,ray)/max(.01,dot(ray,ray));
     if(f>0. && f<1.){
      vec3 gap=viewRoot-f*ray;
      float rise=clamp(-dot(gap,normalize(foot)),0.,height);
      float d=length(gap+normalize(foot)*rise);
      space=min(space,mix(1.,smoothstep(.34,.86,d),smoothstep(.0,.14,f)*(1.-smoothstep(.82,1.,f))));
     }
    }
    transformed.y*=mix(.16,1.,space);
   }`:''}
   transformed.y*=1.-${hollow?'.79':'.63'}*spring;
   float phase=dot(base,vec3(.3,.2,.5))+meadowTime*1.3;
   transformed.x+=.035*sin(phase)*position.y*position.y;
   transformed.z+=.012*cos(phase*.87)*position.y;
  `);
  s.fragmentShader='uniform float meadowDay;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(.07+meadowDay*.42);
  `);
 };
 return m;
}
function batches(parent,entries,lookup){
 const groups=[];
 for(const [name,rows] of entries){
  const source=lookup(name);
  const mesh=new T.InstancedMesh(source.geometry,source.material,rows.length);
  mesh.name='Horizon '+name;mesh.receiveShadow=true;
  rows.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);if(color)mesh.setColorAt(i,color);});
  mesh.computeBoundingSphere();parent.add(mesh);groups.push(mesh);
 }
 return groups;
}
function add(entries,key,matrix,color){
 if(!entries.has(key))entries.set(key,[]);
 entries.get(key).push({matrix,color});
}
// The hand-painted leaf chart is shared by both silhouettes. UVs below
// the midpoint name the blade, from buried heel to its burnt orange point.
const flowerReach=tier=>tier==='performance'?28:tier==='balanced'?44:59;
function honeybell(material,clock,day,contacts,sight,viewer,reach){
 material.customProgramCacheKey=()=>'honeybell-1';
 material.onBeforeCompile=s=>{
  sight?.bind(s);
  Object.assign(s.uniforms,contacts.uniforms,{plantTime:clock,plantDay:day,plantViewer:viewer,plantReach:reach});
  s.vertexShader=brushContact+'uniform float plantTime,plantReach; uniform vec3 plantViewer; varying vec2 leafChart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   leafChart=uv;
   vec3 base=instanceMatrix[3].xyz;
   vec3 right=instanceMatrix[0].xyz,forward=instanceMatrix[2].xyz;
   float width=length(right);
   vec3 away=nearestBoot(base);
   float rise=max(0.,position.y-.09);
   float flex=rise*rise;
   float contact=1.-smoothstep(.05,width*.55+.19,length(away));
   vec2 local=vec2(dot(away,right),dot(away,forward))/max(.05,width*width);
   transformed.xz+=.64*contact*rise*local;
   transformed.y-=contact*.19*rise;
   if(plantTime>0.){
    float breeze=sin(1.84*plantTime+dot(base,vec3(.95,.27,.63)));
    transformed.xz+=flex*vec2(.046,.023)*breeze;
    transformed.y-=.038*position.x*rise*breeze;
   }
   // Brush past a foreground bloom without clipping through the lens.
   vec3 lens=base-cameraPosition;
   float space=smoothstep(.33,1.06,length(lens)/max(width,.62));
   transformed.y-=rise*(1.-space)*.78;
   transformed.xz*=.72+.28*space;
   // Retreat into the root before the batch drops this plant.
   transformed*=1.-smoothstep(plantReach-7.,plantReach,distance(base,plantViewer));
  `);
  s.fragmentShader='uniform float plantDay; varying vec2 leafChart;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(leafChart.y<.5){
    float v=clamp((.465-leafChart.y)*2.26,0.,1.);
    float u=abs(leafChart.x-.5)*2.06;
    float ripple=sin(leafChart.x*63.+v*4.);
    float width=.19+.085*sin(5.*v-1.)+.022*ripple;
    float stripe=1.-smoothstep(width-.11,width+.095,u);
    float rim=smoothstep(.91,.97,u);
    float fleck=smoothstep(.91,.99,sin(u*49.+v*7.)*sin(v*23.+u*4.))*smoothstep(.38,.62,v);
    float tip=smoothstep(.84,.996,v);
    vec3 paint=mix(vec3(.52,.69,.135),vec3(.95,.76,.26),v);
    diffuseColor.rgb=mix(diffuseColor.rgb,paint,stripe*smoothstep(.08,.72,v)*.84);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.59,.12),rim*(.32+.67*v));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.171,.043),tip*.83);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.87,.42),fleck*.79);
    diffuseColor.rgb*=(.92+.08*ripple)*(.53+.47*smoothstep(.11,.52,v));
   }
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.73+mat3(viewMatrix)*normalize(cameraPosition)*.46);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(.065+.31*plantDay);
  `);
 };
}
// Within a single rosette bank, keep the sculpted leaf veins for nearby
// plants and the full painted silhouette for distant ones. All tiers share
// positions. Crossing a tier or distance threshold never changes a root.
function rosettes(zone,mesh,geometry,herb=false,hollow=false){
 const near=new T.InstancedMesh(geometry,mesh.material,mesh.count);
 near.receiveShadow=true;near.name=mesh.userData.form==='quartz'?'Mineral fans':mesh.userData.form==='ice'?'Drift ice':mesh.name==='Horizon cinder'?'Basalt shelves':herb?mesh.name+' · unfurled':'Aloe · carved veins';near.visible=false;
 near.boundingSphere=mesh.boundingSphere.clone();
 const poses=mesh.instanceMatrix.array.slice(),tints=mesh.instanceColor.array.slice();
 const last=new T.Vector3(0,0,0),close=new Uint8Array(mesh.count);
 const tint=new T.Color(),pose=new T.Matrix4();
 const ice=mesh.userData.form==='ice',quartz=mesh.userData.form==='quartz';
 const hazel=mesh.userData.form==='hazel';
 const sapling=hazel||mesh.userData.form==='maple'||mesh.userData.form==='spruce';
 const nearest=herb&&!ice&&!quartz&&!sapling?null:new Float64Array(16);
 let mode,crowded;
 zone.root.add(near);
 let reserved;
 function reserve(test){
  reserved=test?new Uint8Array(close.length):null;
  if(test)for(let i=0;i<close.length;i++)reserved[i]=test(poses,i*16+12)?1:0;
  mode=null;
 }
 return {near,reserve,select(position,tier,partySize=1){
  const rock=mesh.userData.form==='cinder';
  const thin=herb&&!rock&&!ice&&!quartz&&tier==='performance'&&partySize>=3;
  if(mode===tier&&thin===crowded&&position.distanceToSquared(last)<.36)return;
  crowded=thin;
  mode=tier;last.copy(position);
  const low=tier==='performance',med=tier==='balanced',range=quartz?(low?5:med?8:10):rock?(low?6:med?10:13):herb?(low?10:med?15:19):low?5:med?8:11;
  const count=hazel||quartz||rock||(hollow||ice)&&close.length<30?close.length:Math.ceil(close.length*(herb?(low?.49:med?.84:1):(low?.199:med?.58:1)));
  // Keep real fruit on nearby shrubs on phones as well. Reuse the
  // same split and hysteresis as the other two meadow species.
  let a=0,b=0;
  const cap=low?4:med?9:16;
  const outer=nearest&&!ice&&!quartz&&!sapling?(flowerReach(tier)+1)**2:Infinity;
  if(nearest){
   nearest.fill(Infinity);
   for(let i=0;i<count;i++){
    if(reserved?.[i])continue;
    const k=16*i;
    const d2=(poses[k+12]-position.x)**2+(poses[k+13]-position.y)**2+(poses[k+14]-position.z)**2;
    const weight=d2*(close[i] ? .84 : 1);
    if(d2>(range+1.8)**2||weight>nearest[cap-1])continue;
    let j=cap-1;
    while(j>0&&weight<nearest[j-1]){nearest[j]=nearest[j-1];j--;}
    nearest[j]=weight;
   }
  }
  for(let i=0;i<count;i++){
    if(reserved?.[i])continue;
   const k=16*i,dx=poses[k+12]-position.x,dy=poses[k+13]-position.y,dz=poses[k+14]-position.z;
   const d2=dx*dx+dy*dy+dz*dz;
   if(d2>outer){close[i]=0;continue;}
   // Clip distant banks outside the local growing area. Vary the
   // outer ring by root index so an entire hillside never vanishes together.
   if(hollow){
    const edge=(low?36:med?52:71)+((37*i)%19)*.7;
    if(d2>edge*edge){close[i]=0;continue;}
   }
   // In a full mobile party, stagger the outer edge inside the haze.
   // Keep all roots and the full detail range around the players.
   if(thin){
    const edge=30+((i*37)%19)*.75;
    if(d2>edge*edge){close[i]=0;continue;}
   }
   const limit=range+close[i]*1.8;
   close[i]=d2<limit*limit&&(!nearest||a<cap&&d2*(close[i] ? .84 : 1)<=nearest[cap-1]);
   const out=close[i]?near:mesh,j=close[i]?a++:b++;
   out.setMatrixAt(j,pose.fromArray(poses,k));
   out.setColorAt(j,tint.fromArray(tints,i*3));
  }
  for(const m of [near,mesh]){
   const active=m===near?a:b;
   m.visible=active>0;m.count=Math.max(1,active);
   if(active){
    m.instanceMatrix.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0,active*16);
    m.instanceColor.clearUpdateRanges();
    m.instanceColor.addUpdateRange(0,active*3);
    m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
   }
  }
 }};
}
function layer(scene,label,anchor,radius){
 const root=new T.Group();root.name=label;root.visible=false;scene.add(root);
 return {anchor:vec(anchor).multiplyScalar(WORLD_RADIUS),radius,root};
}
function distantPaint(eye,atlas=null,aven=false){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 m.onBeforeCompile=s=>{
  s.uniforms.vistaEye=eye;
  if(atlas)s.uniforms.weatherStone={value:atlas};
  s.vertexShader='uniform vec3 vistaEye;varying float vistaDepth;varying vec3 vRidge;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 anchor=instanceMatrix[3].xyz;
   vec3 towards=vistaEye-anchor;
   float separation=length(towards);
   vRidge=position+anchor*.013;
   ${aven?'':`float radius=length(instanceMatrix[0].xyz);
   float planar=length(cross(towards,normalize(anchor)));
   float nearFactor=smoothstep(8.+radius*.98,39.+radius*.84,planar);
   float farFactor=1.-smoothstep(89.,125.,separation);
   float weight=nearFactor*farFactor;
   transformed*=vec3(.13+.87*weight,weight,.13+.87*weight);
   transformed.y-=(1.-weight)*.135;`}
   vistaDepth=smoothstep(26.,115.,separation);
  `);
  if(atlas)s.fragmentShader='uniform sampler2D weatherStone;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 wall=vec2(vRidge.x+vRidge.z*.71,vRidge.y*.88+vRidge.z*.19);
   vec3 stone=texture2D(weatherStone,.013+.474*(1.-abs(2.*fract(wall)-1.))).rgb;
   float band=cos(97.*vRidge.y+7.*stone.g+2.7*sin(vRidge.x*21.+vRidge.z*15.));
   diffuseColor.rgb*=mix(.61,1.38,smoothstep(.04,.37,stone.g))*(1.+.107*band);
  `);
  // Keep the original orbital haze. On Aven, preserve dark fissures
  // while the regular scene fog still softens the distant silhouette.
  if(aven)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   diffuseColor.rgb*=smoothstep(vec3(.002),vec3(.43),diffuseColor.rgb)*.73+.36;
   // Keep the shaded face readable on the night side of Aven in flight.
   #ifndef USE_FOG
    totalEmissiveRadiance+=vec3(.013,.008,.016)+diffuseColor.rgb*.36;
   #endif
   #include <roughnessmap_fragment>
  `);
  s.fragmentShader='varying float vistaDepth;varying vec3 vRidge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   #ifdef USE_FOG
    outgoingLight=mix(outgoingLight,fogColor,${aven?'.015+.152':'.047+.253'}*vistaDepth);
   #endif
   #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=> (aven?'aven-':'')+(atlas?'haven-strata':'aster-strata');
 return m;
}
// The same baked frames drive the server, boot contacts and both flight views.
// Instance centres remain in world space at every range, including underwater.
export function avenRanges(scene,kit,hero,atlas){
 installBedrock(kit);
 const paint=distantPaint(hero,atlas,true);
 return BIOMES.filter(b=>placements[b.id]).map(b=>vistaRows(kit,paint,scene,b));
}
function vistaRows(kit,paint,scene,region){
 const plan=placements[region.id],name=plan[0][0];
 const zone=layer(scene,region.id+' skyline',region.normal,335),rows=new Map();
 for(const [key,pose,value]of plan){
  const tint=region.id==='tideglass'?'#a8ece4':region.id==='northlight'?'#c2e6ff':'#fffce2';
  add(rows,key,new T.Matrix4().fromArray(pose),new T.Color(tint).multiplyScalar(value));
 }
 zone.meshes=batches(zone.root,rows,k=>({geometry:kit.getObjectByName(k).geometry,material:paint}));
 // Cull beyond the curved horizon, never on approach. At altitude the
 // visible horizon grows, so keep the coastline on screen during a climb.
 const bank=zone.meshes[0],forms=rows.get(name);
 const origin=new T.Vector3();
 let previous=-1;
 zone.selectVista=(eye,under=false)=>{
  let mask=0;
  const reach=under?110:Math.min(460,165+Math.sqrt(Math.max(0,eye.lengthSq()-WORLD_RADIUS*WORLD_RADIUS)));
  for(let i=0;i<forms.length;i++){
   origin.setFromMatrixPosition(forms[i].matrix);
   if(eye.distanceToSquared(origin)<=reach*reach)mask|=1<<i;
  }
  if(mask===previous)return;
  previous=mask;
  bank.visible=mask!==0;
  if(!mask)return;
  let count=0;
  for(let i=0;i<forms.length;i++)if(mask&(1<<i)){
   bank.setMatrixAt(count,forms[i].matrix);
   bank.setColorAt(count++,forms[i].color);
  }
  bank.count=count;
  bank.instanceMatrix.needsUpdate=bank.instanceColor.needsUpdate=true;
 };
 zone.vista=true;return zone;
}
// A wrapped volume keeps the drifting specks fixed in world space during
// camera turns. Wrapping happens beyond the visible radius in all axes.
function airAndWater(scene,clock,hero,day){
 const r=sequence(140),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3*260},()=>r()*32),3));
 const wet={value:0},snow={value:0};
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock,hero,day,wet,snow},
  vertexShader:`
   uniform float clock,wet,snow,day;
   uniform vec3 hero;
   varying vec4 tint;
   void main(){
    float seed=position.y+position.x*3.;
    vec3 up=normalize(hero);
    float lift=mix(.14,.36,wet)-snow*.88;
    vec3 f=vec3(.6*sin(seed+clock*.55),.18*cos(seed+clock*.43),.07*clock);
    vec3 delta=mod(position+f-hero+16.,32.)-16.;
    delta+=up*(sin(seed+clock*.7)*.36+lift*mod(clock+seed,4.));
    float d=length(delta);
    float glow=.52+.48*sin(clock*1.65+seed);
    float fade=sin(mod(clock+seed,4.)*.785398)*smoothstep(1.,4.,d)*(1.-smoothstep(9.,15.,d));
    float alive=step(0.,dot(up,delta)+.2);
    float strength=mix(mix(.8,.31,day)*alive,.45,wet);
    vec3 colour=mix(vec3(1.,.68,.21),vec3(.31,.88,1.),wet);
    tint=vec4(mix(colour,vec3(.9,.96,1.),snow),fade*mix(strength*glow,.54,snow));
    gl_Position=projectionMatrix*viewMatrix*vec4(hero+delta,1.);
    gl_PointSize=clamp((28.+seed*.13)/max(1.,d),2.,9.);
   }`,
  fragmentShader:`varying vec4 tint;
   void main(){vec2 q=gl_PointCoord-.5;
    gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.005,.25,dot(q,q))));
   }`
 });
 const cloud=new T.Points(geometry,material);
 cloud.name='Sun dust, fireflies and sea sparks';cloud.frustumCulled=false;cloud.visible=false;
 scene.add(cloud);
 const pole=vec(BIOMES.find(b=>b.id==='northlight').normal);
 return (under,enabled)=>{
  cloud.visible=enabled;
  wet.value=under?1:0;
  snow.value=!under&&hero.value.dot(pole)>hero.value.length()*.92?1:0;
 };
}
export function createHorizons(scene,ground,world,kit,canopy,flowers,atlas=null,meadow=null,loom=null,contacts=meadowContacts(),sight,leafSheet){
 const clock={value:0},day={value:1},hero={value:new T.Vector3()},rand=sequence(world.seed+711);
 const drift=airAndWater(scene,clock,hero,day);
 const reach={value:0};
 honeybell(kit.getObjectByName('agave').material,clock,day,contacts,sight,hero,reach);
 canopy.flipY=false;
 const canopyMat=atlasMaterial(canopy,clock,day,contacts,false,sight,true);
 flowers.flipY=false;
 const sculpted=meadow?.kit.getObjectByName('hollow-flowers');
 const floraMat=atlasMaterial(flowers,clock,day,contacts,false,sight,true);
 const hollow=new Map();
 for(const name of ['maple','spruce']){
  const fine=meadow?.kit.getObjectByName('sapling-'+name);
  const bank=meadow?.kit.getObjectByName('sapling-'+name+'-bank');
  if(fine&&bank)hollow.set(name,{material:canopyMat,geometry:bank.geometry,fine:fine.geometry});
 }
 const lookup=new Map();
 for(const [key,rect] of Object.entries(shapes)){
  const tree=['oak','maple','spruce'].includes(key);
  if(hollow.has(key)||sculpted&&!tree)continue;
  const g=cards(rect,tree?[0,1.05,2.1]:[0,1.57],tree?key==='spruce'?.84:1.29:1);
  lookup.set(key,{geometry:g,material:tree?canopyMat:floraMat});
 }
 if(sculpted){
  for(const name of ['flowers','poppy','lupine','bracken']){
   const plant='hollow-'+name;
   hollow.set(name,{material:floraMat,geometry:meadow.kit.getObjectByName(plant+'-bank').geometry,fine:meadow.kit.getObjectByName(plant).geometry});
  }
 }
 const summer=new Map();
 if(meadow){
  const blossoms=atlasMaterial(meadow.sheet,clock,day,contacts,true,sight);
  blossoms.color.set('#fff4ee');
  for(const [key,part] of [['bracken','fern'],['lupine','lupine'],['oak','copse']]){
   if(!meadow.kit.getObjectByName('meadow-'+part))continue;
   summer.set(key,{material:blossoms,geometry:meadow.kit.getObjectByName('meadow-'+part+'-bank').geometry,fine:meadow.kit.getObjectByName('meadow-'+part).geometry});
  }
 }
 const onPier=underDeck(world);
 const zones=[],roots=[],blooms=[],white=new T.Color();
 let column;
 const entrance=gateMaterial(loom,clock,day,hero);
 const vergeHeight=orchardVerge(world,ground);
 const distantGate=kit.getObjectByName('festoon-far');
 const basalt=stoneFace(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),atlas);
 // Frozen faces share the painted drift with the near and distant snow lips.
 const glacier=new T.MeshStandardMaterial({vertexColors:true,roughness:.49});
 glacier.customProgramCacheKey=()=>'winter-shelf';
 glacier.onBeforeCompile=s=>{
  s.uniforms.shelfDay=day;
  s.fragmentShader='uniform float shelfDay;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float glass=smoothstep(.065,.39,diffuseColor.g-diffuseColor.r);
   float frost=1.-abs(dot(normal,normalize(vViewPosition)));
   roughnessFactor=mix(.84,.32,glass);
   totalEmissiveRadiance+=(.025+.21*shelfDay)*glass*(diffuseColor.rgb+vec3(.12,.51,.77)*frost*frost);
  `);
 };
 const simpler={
  agave:'agaveSoft',ice:'iceSoft',cinder:'cinderSoft'
 };
 function build(label,anchor,radius,fill){
  const zone=layer(scene,label,anchor,radius),rows=new Map();
  zone.underwater=anchor===DEEP_REEF;
  zones.push(zone);
  const lampRest=zone.underwater?vec(landscapePoint(DEEP_REEF,-10,-12)):null;
  function plant(key,n,size,yaw,ratio=1,tint=null,align=false,embed=.056){
   if(onPier(n))return;
   // Clip only the decorative growth at the repaired strap. Its footprint
   // stays fixed, as do the sequence and draws of neighbouring plants.
   if(lampRest&&vec(n).distanceToSquared(lampRest)<(2.5/WORLD_RADIUS)**2)ratio=Math.min(ratio,.24);
   if(zone.underwater){
    if(key==='agave')key='trumpet';
    if(key==='fan')key='seaFan';
    // Retain per-colony variation while preserving the cool painted edges.
    if(tint)tint.lerp(white,.77);
   }
   const m=ground.matrix(n,yaw,size,null,align,embed);
   m.scale(new T.Vector3(1,ratio,1));
   if(label==='clover banks')vergeHeight?.(m);
   add(rows,key,m,tint);
   if(key==='flowers'||key==='lupine'||key==='poppy')blooms.push(new T.Vector3().setFromMatrixPosition(m));
   // Bake the footprint only. Canopy cards are attached higher up in the tree.
   if(size>=.38)roots.push({normal:n,radius:Math.min(3,.45+.73*size)});
   return m;
  }
  fill(plant,rows);
  const sprig=key=>(label==='fernwood banks'&&summer.get(key))||hollow.get(key);
  zone.meshes=batches(zone.root,rows,key=>sprig(key)||lookup.get(key)||kit.getObjectByName(key));
  if(zone.underwater)column=waterColumn(zone.root,ground,rows.get('trumpet'),clock);
  for(const mesh of zone.meshes){
   const key=mesh.name.slice(8);
   mesh.userData.form=key;
   if(zone.underwater&&key!=='vault'){
    mesh.userData.select=bedBatch(zone.root,mesh,kit.getObjectByName(key+'Soft').geometry,clock,hero,rows.get('garden'));
    continue;
   }
   if(key==='festoon'&&distantGate){
    const matrix=new T.Matrix4();mesh.getMatrixAt(0,matrix);
    mesh.userData.gate={near:mesh.geometry,far:distantGate.geometry,at:new T.Vector3().setFromMatrixPosition(matrix)};
    mesh.material=entrance;
    mesh.boundingSphere.radius+=.34;
    continue;
   }
   if(sprig(key)){
    const fine=sprig(key).fine;
    if(!fine.boundingSphere)fine.computeBoundingSphere();
    const pose=new T.Matrix4(),sphere=new T.Sphere();
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,pose);
     mesh.boundingSphere.union(sphere.copy(fine.boundingSphere).applyMatrix4(pose));
    }
    zone[key]=rosettes(zone,mesh,fine,true,sprig(key)===hollow.get(key));
    continue;
   }
   if(!simpler[key])continue;
   const g=kit.getObjectByName(simpler[key]).geometry;
   mesh.userData.coarse=g;mesh.userData.fine=mesh.geometry;
   if(!g.boundingSphere)g.computeBoundingSphere();
   const matrix=new T.Matrix4(),bounds=new T.Sphere();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);bounds.copy(g.boundingSphere).applyMatrix4(matrix);
    mesh.boundingSphere.union(bounds);
   }
   if(key==='ice'){
    mesh.material=glacier;
    zone.ice=rosettes(zone,mesh,mesh.geometry,true);
    mesh.geometry=g;
   }
   if(key==='cinder'){
    // Select shelves from the viewer's location, even on the far edge of a zone.
    mesh.material=basalt;
    zone.cinder=rosettes(zone,mesh,mesh.geometry,true);
    mesh.geometry=g;
   }
   if(key==='agave'){
    mesh.boundingSphere.radius+=.46;
    zone.aloe=rosettes(zone,mesh,mesh.geometry);
    mesh.geometry=g;
   }
  }
 }
 const color=(hex,k)=>new T.Color('#'+hex).multiplyScalar(k);
 for(const biome of BIOMES){
  const {id,normal:n}=biome,types=regions[id];
  const sites=world.pois.filter(p=>p.region===id);
  // Keep the same centrelines free as the painted terrain routes.
  const routes=sites.filter(p=>['landmark','shrine','npc','resource'].includes(p.kind)).map(p=>new T.Line3(vec(n),vec(p.normal)));
  const closest=new T.Vector3(),spot=new T.Vector3(),centre=vec(n);
  const avoid=sites.map(p=>({at:vec(p.normal),radius:p.kind==='building'||p.kind==='landmark'?5:p.kind==='npc'?2:1.6}));
  function clear(q,r){
   spot.fromArray(q);
   for(const line of routes){
    if(line.closestPointToPoint(spot,true,closest).normalize().distanceToSquared(spot)<((1.35+r*.4)/WORLD_RADIUS)**2)return false;
   }
   for(const site of avoid)if(site.at.distanceToSquared(spot)<((r+site.radius)/WORLD_RADIUS)**2)return false;
   return true;
  }
  build(id+' banks',n,118,(plant,rows)=>{
   // Unbroken stretches of colour at the verges; the trail centre stays open.
   for(const p of sites.filter(p=>['landmark','building','npc','shrine','resource'].includes(p.kind))){
    const dir=vec(p.normal).sub(vec(n)),length=dir.length()*WORLD_RADIUS;
    const side=new T.Vector3().crossVectors(vec(n),dir).normalize();
    for(let i=0;i<length*.93;i++){
     const f=.14+rand()*.7,sign=rand()>.5?1:-1;
     const offset=2+rand()*3,base=vec(n).addScaledVector(dir,f);
     const key=types[1+(rand()>.47?1:0)];
     for(let j=0;j<3;j++){
      const q=base.clone().addScaledVector(dir,(rand()-.5)*2/length).addScaledVector(side,sign*(offset+rand())/WORLD_RADIUS).normalize().toArray();
      if(!clear(q,.55)||Math.hypot(...ground.sample(q).position)<WORLD_RADIUS+.35)continue;
      if(id==='northlight'&&(j||i%4))continue;
      if(key==='agave'&&(j||i%2))continue;
      if((id==='sunstone'||id==='ember')&&j>0)continue;
      const solid=key==='ice'||key==='spruce';
      plant(key,q,(solid?.52:.32)+rand()*(solid?1.05:.66),rand()*tau,key==='spruce'?1.85:1,color(id==='ember'?'f3cca8':'ffffff',.65+rand()*.53),!solid);
     }
    }
   }
   // Keep the footprint and seeded layout when a sculpt replaces its crown.
   for(const o of world.scenery){
    if(spot.fromArray(o.normal).distanceToSquared(centre)>.48*.48||biomeAt(o.normal).id!==id)continue;
    if(o.kind==='tree'){
     // Sunleaf owns the whole tree, including the root flare and crown.
     // Keep the original layout sequence for every following placement.
     if(o.height>6)rand();
     for(let i=0;i<9;i++)rand();
    }else if(o.kind==='palm'){
     // Both Windward crowns include every frond. Keep the random
     // sequence intact for the next settlement and its wild plants.
     rand();
    }else if(o.kind==='rock'&&o.radius>.8&&['sunstone','ember','northlight','shell'].includes(id)){
     // The painted slate includes its own cap. The old spire intersected its face.
     rand();
     roots.push({normal:o.normal,radius:Math.min(3,.45+.73*o.radius)});
    }
   }
   // Low, walk-through banks of shrubs and succulents surround each settlement.
   for(let i=0;i<55;i++){
    const a=rand()*tau,r=12+rand()*53,x=Math.sin(a)*r,z=Math.cos(a)*r;
    for(let j=0;j<5;j++){
     const q=offsetNormal(n,x+rand()*4,z+rand()*4);
     if(!clear(q,1.5)||Math.hypot(...ground.sample(q).position)<WORLD_RADIUS+.44)continue;
     const key=types[j===0&&['fernwood','clover'].includes(id)?0:1+(i%2)];
     if((key==='agave'||key==='ice')&&j)continue;
     if(key==='spruce'&&j>1)continue;
     plant(key,q,.54+rand()*.86,rand()*tau,key==='spruce'?2:key==='oak'||key==='maple'?.72:1,color(key==='oak'?'b1db9a':id==='ember'?'e9b891':'ffffff',.58+rand()*.48),key!=='spruce');
    }
   }
   // Vary the massing along the approaches. Root every strand on the
   // rendered triangle and leave the same route and landmark clearances.
   const grove=sequence(world.seed+biome.id.charCodeAt(1)*729+biome.id.length);
   const foliage={
    fernwood:['bracken','oak','lupine'],clover:['flowers','poppy','maple'],
    sunstone:['agave','flowers','poppy'],ember:['agave','bracken','lupine'],
    tideglass:['bracken','flowers','lupine'],shell:['agave','flowers','bracken'],
    northlight:['spruce','bracken','ice']
   }[id];
   const tone={sunstone:'edb466',ember:'de7955',northlight:'cbe6ff',shell:'ffdf99'}[id]||'b0cd79';
   for(let i=0;i<88;i++){
    const radius=4+grove()*33,bearing=grove()*tau;
    const x=Math.cos(bearing)*radius,y=Math.sin(bearing)*radius;
    for(let j=0;j<5;j++){
     const q=offsetNormal(n,x+grove()*4-2,y+grove()*3-1.5);
     if(!clear(q,.75)||Math.hypot(...ground.sample(q).position)<WORLD_RADIUS+.4)continue;
     const k=foliage[j<3?0:j-2];
     const size=(.28+grove()*.62)*(j===0?1.32:.66);
     plant(k,q,size,grove()*tau,.68+grove()*.49,color(k==='agave'?'d7ffff':tone,.47+grove()*.61),true,.08);
    }
   }
   if(id==='fernwood'&&leafSheet&&meadow?.kit.getObjectByName('hazel')){
    const foliage=hazelLeaves(leafSheet,clock,day,contacts,sight);
    summer.set('hazel',{material:foliage,geometry:meadow.kit.getObjectByName('hazel-bank').geometry,fine:meadow.kit.getObjectByName('hazel').geometry});
    trainHazel(rows,sites.find(p=>p.kind==='npc'),plant,clear);
   }
   const path=sites.find(p=>p.kind==='landmark');
   if(path&&id==='sunstone'){
    // A soft baked shadow under the irrigated sand, in the existing trail mask.
    const dir=vec(path.normal).projectOnPlane(vec(n)).normalize(),side=dir.clone().cross(vec(n));
    for(let t=7;t<25;t+=.65)for(const sign of [-1,1]){
     const p=vec(n).multiplyScalar(WORLD_RADIUS+8.89).addScaledVector(dir,t).addScaledVector(side,sign*(t<8?2.32:3.44+.17*Math.sin((t-8)*.73)));
     roots.push({normal:p.normalize().toArray(),radius:t<8?1.34:2.03});
    }
   }
   if(path&&['fernwood','clover','shell','tideglass'].includes(id)){
    const at=vec(n).lerp(vec(path.normal),.55).normalize().toArray();
    const dir=vec(path.normal).projectOnPlane(vec(at)).normalize(),basis=tangentBasis(at);
    const x=vec(basis.forward),yaw=Math.atan2(new T.Vector3().crossVectors(x,dir).dot(vec(at)),x.dot(dir));
    const matrix=ground.matrix(at,yaw,1);
    if([-3.5,3.5].every(k=>{
     const foot=new T.Vector3(k,0,0).applyMatrix4(matrix);
     return Math.abs(foot.length()-Math.hypot(...ground.sample(foot.normalize().toArray()).position))<.42;
    }))add(rows,'festoon',matrix);
   }
  });
 }
 const ranges=avenRanges(scene,kit,hero,atlas);
 zones.push(...ranges);
 for(const site of DEPARTURE_SITES){
  build('Windbreak '+site.id,site.normal,93,plant=>{
   for(let i=0;i<52;i++){
    const side=i%2?1:-1;
    const x=side*(site.half[0]+2+rand()*9),z=(rand()-.5)*48;
    for(let j=0;j<4;j++){
     const q=offsetNormal(site.normal,x+rand(),z+rand()*2);
     if(Math.hypot(...ground.sample(q).position)<WORLD_RADIUS+.3)continue;
     const key=j===0?(site.region==='ember'?'cinder':'agave'):j===1?'bracken':'poppy';
     plant(key,q,j?.38+rand()*.53:.52+rand()*1.06,rand()*tau,1,color(j?'ffa767':'ffffff',.9),true,.14);
    }
   }
  });
 }
 build('Vault gardens',DEEP_REEF,88,(plant,rows)=>{
  // The roof uses the cavern's tangent coordinates, not radial terrain.
  // Root every curtain just inside the masonry, clearing the centre passage.
  const b=landscapeBasis(DEEP_REEF),up=vec(DEEP_REEF),forward=vec(b.forward),right=vec(b.right);
  const frame=new T.Matrix4().makeBasis(right,up,forward.clone().negate());
  const tide=sequence(37772);
  // Let the far wall carry ribbons of coral, keeping the swimming lane
  // and lamp-rest clear. Radial placement is independent for each holdfast.
  for(const [x,z,s] of [[-4.7,15,1.72],[4.7,14,1.9],[-6,8,1.44],[6.6,8.9,1.51],
      [5.6,-13,1.19],[-7.9,-14,1.47],[2.8,17,1.19],[-4.9,17,1.34]]){
   const q=landscapePoint(DEEP_REEF,x,z);
   plant('garden',q,s,tide()*tau,1.14,color('f89783',1.38),false,.082);
   plant('fan',landscapePoint(DEEP_REEF,x+.65,z+.65),s*1.52,tide()*tau,1,color('ffbca3',1.2),false,.1);
  }
  for(let i=0;i<28;i++){
   const x=(i%2?-1:1)*(i%5===0?5.1+tide()*2.3:7.9+tide()*5.5),z=(tide()-.5)*38;
   const base=up.clone().multiplyScalar(WORLD_RADIUS-43+cavernVaultHeight(x,z)+.26)
    .addScaledVector(right,x).addScaledVector(forward,z);
   const m=frame.clone().setPosition(base),k=.87+tide()*1.13;
   add(rows,'vault',m.scale(new T.Vector3(k,k,k)),color(i%3?'80eccf':'92deff',1.22));
   if(i%4<2&&Math.abs(x)>7){
    const q=landscapePoint(DEEP_REEF,x*1.25,z*1.21);
    plant('seaLace',q,.72+tide()*.6,tide()*.8-.4,1,color(i%3?'ffb07c':'ff7181',1.27),false,.06);
   }
  }
  for(let i=0;i<78;i++){
   const q=landscapePoint(DEEP_REEF,-19+(i%2?1:-1)*(1.65+rand()*5),29+rand()*13);
   const hit=ground.sample(q);
   if(Math.hypot(...hit.position)>WORLD_RADIUS-8||vec(hit.normal).dot(vec(q))<.45)continue;
   plant(i%6?'fan':'garden',q,1.1+rand()*1.7,rand()*tau,1,color(i%3?'ffad79':'fbc9ff',1.25),i%6===0,.16);
  }
  for(let i=0;i<102;i++){
   const a=i*2.39996,r=24+rand()*29;
   const x=i<34?(i%2?1:-1)*(8+rand()*6):Math.cos(a)*r,z=i<34?rand()*41-20:Math.sin(a)*r;
   for(let j=0;j<4;j++){
    const q=landscapePoint(DEEP_REEF,x+rand()*1.8,z+rand()*1.8);
    const hit=ground.sample(q);
    if(Math.hypot(...hit.position)>WORLD_RADIUS-6||vec(hit.normal).dot(vec(q))<.71)continue;
    const key=j===0&&i%4===0?(i%8?'garden':'seaLace'):j===2?'agave':'fan';
    plant(key,q,key==='garden'||key==='seaLace'?.9:.5+rand()*1.72,rand()*tau,1,color(i%3?'ffd4aa':'9cceff',1.15),false,.095);
   }
  }
 });
 // The alpine scatter crosses the settlement boundary. Reject roots inside
 // the cabin footprint, including the eaves and the open front step.
 const cabins=world.pois.filter(p=>p.kind==='building').map(p=>vec(p.normal));
 build('Alpine meadow',HIGH_MOUNTAIN,165,plant=>{
  for(let i=0;i<105;i++){
   const a=i*2.39996,r=12+rand()*54;
   for(let j=0;j<4;j++){
    const q=landscapePoint(HIGH_MOUNTAIN,6+Math.cos(a)*r+rand()*2,-47+Math.sin(a)*r+rand()*2);
    const hit=ground.sample(q);
    if(Math.hypot(...hit.position)<WORLD_RADIUS+10||vec(hit.normal).dot(vec(q))<.8)continue;
    // Consume both values before culling so the rest of the meadow stays put.
    const size=.32+rand()*.62,yaw=rand()*tau,at=vec(q);
    if(cabins.some(c=>c.distanceToSquared(at)<(5.25/WORLD_RADIUS)**2))continue;
    plant(j?'lupine':'bracken',q,size,yaw,1,color('c3daf2',.92),true);
   }
  }
 });
 return {zones,roots,blooms,ranges,update(position,time,light,map,under,reduced,quality,partySize=1){
  reach.value=flowerReach(quality);
  hero.value.copy(position);day.value=light;clock.value=reduced?0:time;
  drift(under,!reduced&&map<.1&&quality!=='performance'&&position.length()<310);
  for(const z of zones){
   const distance=z.anchor.distanceTo(position);
   if(z.vista){
    z.root.visible=map<.3;
    if(z.root.visible)z.selectVista(position,under);
    continue;
   }
   z.root.visible=map<.3&&distance<z.radius&&(z.underwater?under:!under);
   if(z.underwater)column(position,time,z.root.visible&&!reduced,quality);
   if(!z.root.visible)continue;

   for(const mesh of z.meshes){
    const n=mesh.instanceMatrix.count,{form,coarse,fine}=mesh.userData;
    const low=quality==='performance',medium=quality==='balanced';
    if(mesh.userData.select){mesh.userData.select(position,quality,partySize);continue;}
    if(mesh.userData.gate){selectGate(mesh,position,quality);continue;}
    if((form==='hazel'||form==='maple'||form==='spruce'||form==='bracken'||form==='lupine'||form==='oak'||form==='poppy'||form==='flowers')&&z[form]){z[form].select(position,quality,partySize);continue;}
    if(form==='ice'){z.ice.select(position,quality);continue;}
    if(form==='cinder'){z.cinder.select(position,quality);continue;}
    if(form==='agave'){z.aloe.select(position,quality);continue;}
    if(coarse)mesh.geometry=low||medium&&(n>32||distance>(mesh.geometry===coarse?49:57))?coarse:fine;
    mesh.visible=true;
    let density=n<30?1:low?.49:medium?.84:1;

    if(low&&form==='vault')density=.36;
    mesh.count=Math.ceil(n*density);
   }
  }
 }};
}

// Real terrain contact, in Aster's own local coordinate system. Avoid the
// landing apron, the shore marker and both routes to the receiver.
// Dissolve an entire intervening cluster together. Project its centre
// onto the sightline to shin height so clear neighbours keep their silhouette.
function revealWalker(material,viewer){
 material.onBeforeCompile=shader=>{
  shader.uniforms.walkerLocal=viewer;
  shader.uniforms.walking=viewer.walking;
  shader.vertexShader='uniform vec3 walkerLocal; uniform float walking; varying float stoneCoverage;\n'+
   shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    stoneCoverage=1.;
    if(walking>.5){
     vec3 up=normalize(walkerLocal);
     vec3 shin=(modelViewMatrix*vec4(walkerLocal-up*.56,1.)).xyz;
     vec3 stone=(modelViewMatrix*instanceMatrix*vec4(0.,.48,0.,1.)).xyz;
     float t=dot(stone,shin)/max(dot(shin,shin),.0001);
     float width=length(instanceMatrix[0].xyz);
     float r=.43*t+.81*width;
     float span=length(stone-shin*t);
     stoneCoverage=max(smoothstep(r,r+.135,span),smoothstep(.98,1.05,t));
     if(t<0.)stoneCoverage=1.;
    }
   `);
  shader.fragmentShader='varying float stoneCoverage;\n'+
   shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(stoneCoverage<1.){
     float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(stoneCoverage<=threshold)discard;
    }
   `);
 };
 return material;
}

function stoneFace(basalt,atlas){
 // Borrow the same iron-rich stratum as the ground without another texture.
 const previous=basalt.onBeforeCompile;
 if(atlas)basalt.onBeforeCompile=function(s,r){
  previous.call(this,s,r);
  s.uniforms.rock={value:atlas};
  s.vertexShader='varying vec3 ledge;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   ledge=position+instanceMatrix[3].xyz*.061;
  `);
  s.fragmentShader='varying vec3 ledge;uniform sampler2D rock;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 wall=vec2(ledge.x+.61*ledge.z,ledge.y-.46*ledge.z);
   vec3 grit=texture2D(rock,.013+.474*(1.-abs(2.*fract(wall*.56)-1.))).rgb;
   float fissure=abs(fract(ledge.y*5.4+ledge.x*.73+grit.r*1.7)-.5);
   diffuseColor.rgb*=mix(.49,1.48,smoothstep(.024,.32,grit.g))*(.66+.34*smoothstep(.005,.073,fissure));
  `);
 };
 if(atlas)basalt.customProgramCacheKey=()=>previous===T.Material.prototype.onBeforeCompile?'lava':'lava-walker';
 return basalt;
}

export function crystalCoast(terrain,kit,viewer={value:new T.Vector3()},atlas=null,minerals=null){
 const rows=new Map(),rand=sequence(702),shelf=sequence(401);
 // A ring of mineral spines outside the shelf and flight apron.
 const distant=minerals?distantPaint(viewer,atlas):null;
 for(let i=0;i<12;i++){
  const a=i*2.399962,r=46+14*shelf();
  const x=Math.cos(a)*r,z=Math.sin(a)*r;
  const n=new T.Vector3(x,140,z).normalize(),h=departureTerrain('aster',n.toArray());
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n);
  const w=7+5*shelf(),m=new T.Matrix4().compose(n.multiplyScalar(140+h-.48),
   q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a)),new T.Vector3(w,w*(.82+shelf()*1.08),w));
  if(minerals)add(rows,'glint',m,new T.Color(i%3?'#ffbea5':'#75d3d6'));
 }
 for(let i=-52;i<96;i++){
  const a=i*2.4,r=6+rand()*56;
  const x=i<0?(i%2?1:-1)*(3.6+rand()*10):Math.cos(a)*r,z=i<0?8+rand()*14:Math.sin(a)*r;
  if(Math.abs(x)<3.6||Math.hypot(x-17,z-31)<5||(Math.abs(x)<11.5&&Math.abs(z-29)<10.8))continue;
  const n=new T.Vector3(x,140,z).normalize(),h=departureTerrain('aster',n.toArray());
  if(h<.1)continue;
  const size=i<0?.27+rand()*.69:rand()*.79+.16;
  const m=new T.Matrix4().compose(n.clone().multiplyScalar(140+h-.08*size),
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a)),
    new T.Vector3(size,size*(.74+rand()),size));
  if(minerals||!(i%3))add(rows,i%3?'quartz':'cinder',m,new T.Color(i%4?'#b0e3fc':'#ffbd9b'));
 }
 // Flight may unload this body while the shared kit remains in use.
 const banks=batches(terrain,rows,k=>{
  const template=(k==='cinder'?kit:minerals).getObjectByName(k);
  const material=k==='glint'?distant:template.material.clone();
  if(viewer.walking&&k!=='glint')revealWalker(material,viewer);
  if(k==='cinder')stoneFace(material,atlas);
  if(k==='quartz'){
   // Preserve the walker cutaway, then catch a cool glint on cleaved
   // faces. Depth stays opaque, including on low-power phone GPUs.
   const before=material.onBeforeCompile;
   material.customProgramCacheKey=()=>('cleavage-'+Number(!!viewer.walking)+Number(!!atlas));
   material.onBeforeCompile=function(s,r){
    before.call(this,s,r);
    s.vertexShader='varying vec3 ore;varying float umber;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     ore=position;
     umber=step(instanceColor.b,instanceColor.r);
    `);
    const grit=atlas?'texture2D(stratum,.012+.474*(1.-abs(2.*fract(vec2(ore.x+.64*ore.z,ore.y-.26*ore.z)*1.53)-1.))).g':'.17';
    if(atlas)s.uniforms.stratum={value:atlas};
    s.fragmentShader='varying vec3 ore;varying float umber;uniform sampler2D stratum;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     float mica=${grit};
     float gem=smoothstep(.046,.29,max(diffuseColor.b,diffuseColor.g));
     float seam=smoothstep(.023,.16,diffuseColor.r-diffuseColor.g);
     float rim=1.-abs(dot(normal,normalize(vViewPosition)));
     float planes=abs(fract(ore.y*9.2-ore.x*6.34+ore.z*1.3+mica*.67)-.5);
     float trace=1.-smoothstep(.004,.037,planes);
     vec3 facet=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.15,.58,.73)))*vec3(1.64,.80,.34),umber*gem);
     vec3 flashed=mix(vec3(.15,.43,.39),vec3(.73,.35,.11),umber);
     diffuseColor.rgb=facet*(.77+.53*smoothstep(.029,.25,mica));
     roughnessFactor=mix(.91,.27,gem);
     totalEmissiveRadiance+=gem*(.49*facet+flashed*(rim*rim+trace*.17))+
      vec3(.97,.43,.093)*seam*(.16+trace*.32)+vec3(.054,.042,.049)*(1.-gem);

    `);
   };
  }
  return {geometry:template.geometry.clone(),material};
 });
 if(viewer.walking){
  // Both batches share an immutable source and own their GPU buffers on
  // this visit. Never dispose geometry still needed by a later landing.
  for(const [form,source,key] of [['quartz',minerals,'crystals'],['cinder',kit,'shelves']]){
   if(!source)continue;
   const bank=banks.find(o=>o.name==='Horizon '+form);
   const detail=bank.geometry;
   bank.userData.form=form;
   bank.geometry=source.getObjectByName(form+'Soft').geometry.clone();
   const pose=new T.Matrix4(),bounds=new T.Sphere();
   bank.geometry.computeBoundingSphere();
   for(let i=0;i<bank.count;i++){
    bank.getMatrixAt(i,pose);
    bank.boundingSphere.union(bounds.copy(bank.geometry.boundingSphere).applyMatrix4(pose));
   }
   viewer[key]=rosettes({root:terrain},bank,detail,true);
  }
 }
 return banks;
}

// New shoots grow from existing walk-through shrubs. The height of a
// stool follows its distance from the keeper. Leave the seed sequence
// and the terrain anchors of every individual plant unchanged.
function trainHazel(rows,guide,plant,clear){
 if(!guide)return;
 const centre=vec(guide.normal),taken=[];
 for(const {matrix} of rows.get('oak')||[]){
  const p=new T.Vector3().setFromMatrixPosition(matrix).normalize();
  const d=p.distanceTo(centre)*WORLD_RADIUS;
  if(d<3.5||d>23||!clear(p.toArray(),1.25)||taken.some(n=>p.distanceToSquared(n)<(4.4/WORLD_RADIUS)**2))continue;
  const angle=Math.atan2(matrix.elements[2],matrix.elements[0]);
  const k=.83+.21*Math.cos(7*angle)+.17*Math.sin(d);
  plant('hazel',p.toArray(),k,angle,1,new T.Color().setRGB(1,.96,.83),false,.01);
  taken.push(p);
 }
}
function hazelLeaves(map,clock,day,contacts,sight){
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:1,alphaTest:.38,alphaToCoverage:true});
 mat.customProgramCacheKey=()=>'catkin';
 mat.onBeforeCompile=s=>{
  sight?.bind(s);
  s.uniforms.treeTime=clock;s.uniforms.treeDay=day;
  Object.assign(s.uniforms,contacts.uniforms);
  s.vertexShader=brushContact+'uniform float treeTime;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=uv.x<.005?vec2(0.):vec2(.5+.5*uv.x,1.-.5*uv.y);
  `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 base=instanceMatrix[3].xyz;
    float bend=smoothstep(.04,3.6,position.y);
    float phase=dot(base,vec3(.24,.2,-.15))+treeTime*1.47;
    transformed.xz+=bend*vec2(.097*sin(phase)+.033*sin(phase*2.3),.054*cos(phase*.9));
    vec3 offset=nearestBoot(base);
    float lean=1.-smoothstep(.14,1.24,length(offset));
    transformed.xz+=lean*smoothstep(.04,1.7,position.y)*vec2(dot(offset,instanceMatrix[0].xyz),dot(offset,instanceMatrix[2].xyz));
  `);
  s.fragmentShader='uniform float treeDay;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec4 leaf=texture2D(map,vMapUv);
   diffuseColor*=vMapUv.x<.25?vec4(1.):leaf;
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.51+mat3(viewMatrix)*normalize(cameraPosition)*.74);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*(.015+treeDay*.31);
  `);
 };
 return mat;
}
