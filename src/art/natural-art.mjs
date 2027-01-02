import * as THREE from '../../vendor/three.module.min.js';
export const natureUniforms={natureTime:{value:0},natureWind:{value:.4},natureDay:{value:1}};
export const REGION_ART=Object.freeze({fernwood:{leaf:'#c3e99b',season:0},clover:{leaf:'#ffe8c9',season:1},sunstone:{leaf:'#d6bc78',season:1},shell:{leaf:'#a3dec2',season:0},tideglass:{leaf:'#98d6b6',season:0},ember:{leaf:'#c9a58d',season:1},northlight:{leaf:'#ecfaff',season:0}});
export function updateNaturalArt(time,wind,day){natureUniforms.natureTime.value=time;natureUniforms.natureWind.value=wind;natureUniforms.natureDay.value=day;}
// Cut back only the part of a canopy between the eye and the explorer.
// Work in camera space so FOV changes, portrait layouts and local gravity
// need no special cases. Leave the shadow pass and survey cameras alone.
export function trailSight(){
 const focus={value:new THREE.Vector4(0,0,0,0)};
 return {
  focus,
  update(camera,point,enabled){
   const p=focus.value;
   if(!enabled){p.w=0;return;}
   camera.updateMatrixWorld();
   p.set(point.x,point.y,point.z,1).applyMatrix4(camera.matrixWorldInverse);
   p.w=p.z<-.25?-1/p.z:0;
  },
  bind(shader,mask='true',spray=false,wood=false){
   shader.uniforms.trailFocus=focus;
   shader.fragmentShader='uniform vec4 trailFocus;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    ${spray?'float nearSpray=1.;':''}
    float depthFraction=vViewPosition.z*trailFocus.w;
    if((${mask}) && depthFraction>0. && depthFraction<1.04){
     vec2 off=vViewPosition.xy+trailFocus.xy*depthFraction;
     off.y*=.72;
     float width=${spray?'.76+.76*depthFraction':'.48+.59*depthFraction'};
     float edge=dot(off,off)/(width*width);
     if(edge<2.8){
      float keep=max(smoothstep(.83,2.8,edge),smoothstep(.95,1.04,depthFraction));
      ${spray?'nearSpray=keep;':wood?`
       // Leaves and terrain have already rendered. Soften the narrow
       // border without a screen-door pattern or an extra colour pass.
       if(keep<.02)discard;
       diffuseColor.a*=keep;`:`
       float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       if(keep<=threshold)discard;`}
     }
    }`);
  }
 };
}
// Grow close stems apart above the common foot. Each immutable planting
// matrix keys one four-byte local vector. Neither the collision cylinder
// nor the orientation used to seed the original growth changes.
export function fitCoppice(ch,ground){
 const vectors=new Map(),v=new THREE.Vector3(),u=new THREE.Vector3();
 const right=new THREE.Vector3(),forward=new THREE.Vector3(),up=new THREE.Vector3();
 const sizes=ch.matrices.map(m=>m.getMaxScaleOnAxis());
 for(const [i,m] of ch.matrices.entries()){
  right.setFromMatrixColumn(m,0).normalize();forward.setFromMatrixColumn(m,2).normalize();
  const pos=ch.positions[i],h=sizes[i];
  let closest=Infinity,neighbour=-1;
  for(let j=0;j<ch.positions.length;j++){
   if(i===j)continue;
   const d=pos.distanceToSquared(ch.positions[j]);
   if(d<closest){closest=d;neighbour=j}
  }
  const packed=new Int8Array(4);
  if(neighbour>=0){
   const crowd=Math.max(0,1-Math.sqrt(closest)/(.61*(h+sizes[neighbour])));
   if(crowd>0){
    v.subVectors(pos,ch.positions[neighbour]).normalize();
    // Split the angle between close neighbours. For an almost straight
    // row, the middle stem reaches perpendicular to its neighbours.
    for(let j=0;j<ch.positions.length;j++){
     if(j===i||j===neighbour||pos.distanceToSquared(ch.positions[j])>(.61*(h+sizes[j]))**2)continue;
     if(u.subVectors(pos,ch.positions[j]).normalize().dot(v)<-.65){
      if(u.dot(v)<-.98)v.cross(up.copy(pos).normalize()).normalize();
      else v.add(u).normalize();
      break;
     }
    }
    const strength=Math.sqrt(crowd)*115;
    packed[0]=Math.round(strength*v.dot(right));
    packed[1]=Math.round(strength*v.dot(forward));
   }
  }
  if(ground?.sample){
   const face=ground.sample(up.copy(pos).normalize().toArray()).normal;
   if(face){
    u.fromArray(face);
    const grade=63/Math.max(.5,u.dot(up));
    packed[2]=Math.round(grade*u.dot(right));
    packed[3]=Math.round(grade*u.dot(forward));
   }
  }
  vectors.set(m,packed);
 }
 for(const mesh of [...ch.objects,...ch.lowObjects]){
  // Share the immutable vertex/index buffers, but never share an
  // instance attribute across regions or detail levels.
  const src=mesh.geometry,geo=new THREE.BufferGeometry();
  geo.setIndex(src.index);
  for(const [name,attr] of Object.entries(src.attributes))geo.setAttribute(name,attr);
  geo.boundingSphere=src.boundingSphere;geo.boundingBox=src.boundingBox;
  const attr=new THREE.InstancedBufferAttribute(new Int8Array(ch.matrices.length*4),4,true);
  ch.matrices.forEach((m,i)=>attr.array.set(vectors.get(m),4*i));
  geo.setAttribute('stool',attr.setUsage(THREE.DynamicDrawUsage));
  mesh.geometry=geo;
 }
 ch.coppice=vectors;
}
// Both the colour and depth passes use the same local deformation.
function dressOak(shader,leaves){
 const shape=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
   vec3 root=instanceMatrix[3].xyz;
   vec3 seed=fract(root.yzx*.1437+root.zxy*.3017+root.xyz*.0763)*2.-1.;
   float fork=smoothstep(1.86,6.95,position.y);
   // The same fork value on bark and leaves, at both distances and in depth.
   float spread=smoothstep(-.67,.67,dot(seed,vec3(.64,.52,.52)));
   float form=clamp(spread+seed.z*.32*fract(_growth.w*255.*.618),0.,1.);
   transformed+=(_growth.xyz*255.-128.)*(.016*form);
   vec2 reach=position.xz;
   transformed.xz+=fork*(seed.xy*1.26+reach*(seed.z*.19-seed.yx*.106));
   transformed.y+=fork*(seed.x*1.17+dot(reach,seed.yz)*.245);
   ${leaves?'':`
    if(uv.x>.984&&uv.x<.999){
     float shelf=position.y>1.2?seed.y:seed.z;
     vec2 core=vec2(-.047,-.038);
     vec2 offset=position.xz-core;
     // Some trees host a high shelf, some a low one, others both.
     transformed.xz=core+(shelf<-.23?offset*.14:offset+vec2(-offset.y,offset.x)*shelf*.12);
     transformed.y+=.085*shelf;
    }
    #ifdef USE_COLOR
     vColor.rgb*=vec3(1.+.18*seed.z,1.-.14*seed.z,1.+.16*seed.y);
    #endif
   `}
   // Keep the whole leaf pad and twig rigid together above the split.
   // Roots follow the bank. Draw the downhill face in above the buried rim.
   vec4 forkFit=stool;
   // Shear through the collars. The upper branches share a translation.
   float splitHeight=clamp((transformed.y-.72)*.46,0.,1.);
   transformed.xz+=forkFit.xy*(1.14*splitHeight);
   ${leaves?'':`
    float foot=smoothstep(-2.15,-.23,position.y)*(1.-smoothstep(.07,.56,position.y));
    if(foot>0.&&!(uv.x>.984&&uv.x<.999)){
     float grade=dot(position.xz,forkFit.zw);
     transformed.y-=foot*clamp(grade*1.7,-.18,.92);
     // Expose the separate descending roots on steep slopes. Leave the
     // planted rim, the shelf collar and shallow plantings in place.
     float bank=smoothstep(.20,.32,length(forkFit.zw));
     float drop=bank*foot*smoothstep(.0,.18,grade);
     transformed.xz*=1.-.32*drop;
     transformed.y-=.37*drop;
     #ifdef USE_COLOR
      vColor.rgb*=1.-.34*drop;
     #endif
    }
    #ifdef USE_COLOR
     float hollow=max(0.,-dot(position.xz,forkFit.xy));
     vColor.rgb*=1.-min(.46,hollow*1.45)*(1.-smoothstep(1.55,2.7,position.y));
    #endif
   `}
  #endif
 `;
 shader.vertexShader='attribute vec4 stool;attribute vec4 _growth;\n'+shader.vertexShader.replace('#include <begin_vertex>',shape);
 if(!leaves)return;
 shader.vertexShader='uniform float natureTime,natureWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 base=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
     #ifdef USE_INSTANCING
      base=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
     #endif
     float phase=dot(base,vec3(.11,.17,.08));
     float wave=sin(natureTime*1.35+phase+position.y*.7);
     #ifdef USE_COLOR
      vColor.rgb*=mix(vec3(.63,.93,1.18),vec3(1.36,1.08,.81),.5+.5*sin(phase*7.31));
     #endif
     transformed.x+=wave*natureWind*.145;
     transformed.y+=sin(natureTime*1.82+position.x*1.8+phase)*natureWind*.075;
    `);
}
// Origin stays fixed while the stream repacks instances. Use the same
// Blender shape key for depth and colour, including the far mesh.
function spur(s){
 s.vertexShader='attribute vec4 _spur,_facet,_saddle,_ridge;\n'+s.vertexShader
  .replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    transformed+=spurWeight*(_spur.xyz*255.-128.)*.0075;
    transformed+=saddleWeight*(_saddle.xyz*255.-128.)*.0075;
   #endif`)
  .replace('void main() {',`void main() {
   #ifdef USE_INSTANCING
    float vein=fract(dot(instanceMatrix[3].xyz,vec3(.331,.217,.719)));
    float spurWeight=smoothstep(.18,.42,vein)*(1.-smoothstep(.52,.76,vein));
    float saddleWeight=smoothstep(.52,.76,vein);
   #endif`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   #ifdef USE_INSTANCING
    objectNormal=normalize(objectNormal*(1.-spurWeight-saddleWeight)
      +((_facet.xyz*255.-128.)*spurWeight+(_ridge.xyz*255.-128.)*saddleWeight)/127.);
   #endif`)
  .replace('#include <uv_vertex>',`#include <uv_vertex>
   #if defined(USE_INSTANCING) && defined(USE_MAP)
    vMapUv.x+=vein*2.38;
   #endif`);
}
export function slateShadow(){
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
 depth.onBeforeCompile=spur;
 depth.customProgramCacheKey=()=>'spur-shadow';
 return depth;
}
export function oakShadow(material){
 const leaf=material.name==='natural-leaves';
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:material.map,alphaTest:material.alphaTest,side:material.side});
 depth.onBeforeCompile=s=>{
  Object.assign(s.uniforms,natureUniforms);
  dressOak(s,leaf);
  if(leaf&&material.userData.natureSeason)s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv-=vec2(.5);');
 };
 depth.customProgramCacheKey=()=>leaf?'sunleaf-shadow-'+material.userData.natureSeason:'bark-shadow';
 return depth;
}
// Apply the same sway to the colour and depth passes. The motion runs
// along each painted midrib, with zero flex at its attachment to the wood.
function windward(shader){
 Object.assign(shader.uniforms,natureUniforms);
 shader.vertexShader='uniform float natureTime,natureWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
   // Blender stores length from stalk to tip. The flipped foliage sheet
   // places both cut stems at the bottom of their respective half.
   #ifdef USE_MAP
    vMapUv.y=floor(uv.y*2.)+.5-uv.y;
   #endif
   vec3 base=instanceMatrix[3].xyz;
   float phase=dot(base,vec3(.11,.17,.08));
   float stem=clamp((.484-mod(uv.y,.5))/.468,0.,1.);
   float wave=sin(phase+1.5*natureTime+position.y*.41);
   float flick=sin(phase*2.91+2.64*natureTime+position.x-position.z);
   float bend=stem*stem*natureWind;
   if(uv.y>.5){
    // Vary the curl with the original planting, keeping the attachment fixed.
    float gust=sin(phase*4.73);
    transformed.y+=stem*stem*(.38*gust+.12*wave*natureWind);
    transformed.z+=stem*(.36*gust+.07*flick*natureWind);
   }
   transformed.xz+=bend*wave*vec2(.18,.06);
   transformed.y+=bend*(.11*flick+.08*wave);
   #ifdef USE_COLOR
    vColor.rgb*=mix(vec3(.81,.94,1.),vec3(1.11,1.,.86),.5+.5*sin(phase*2.17));
   #endif
  #endif
 `);
}
export function windwardShadow(m){
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:m.side});
 depth.onBeforeCompile=windward;
 depth.customProgramCacheKey=()=>'windward-shade';
 return depth;
}
export function installNaturalArt(kit,nature,foliage,terrain,sight){
 foliage.colorSpace=THREE.SRGBColorSpace;foliage.flipY=true;foliage.anisotropy=4;
 for(const name of ['tree','tree-lod','pine','pine-lod','palm','palm-lod','rock','rock-lod']){
  const old=kit.getObjectByName(name),fresh=nature.getObjectByName(name);if(!fresh)throw new Error(`Natural scenery is missing ${name}.`);old?.removeFromParent();kit.add(fresh);
 }
 const bank=nature.getObjectByName('bank-roots');
 if(bank)kit.add(bank);
 for(const name of ['sandstone','sandstone-lod']){
  const bed=nature.getObjectByName(name);
  if(bed)kit.add(bed);
 }
 const visited=new Set();kit.traverse(o=>{if(!o.isMesh||!o.material?.name.startsWith('natural-')||visited.has(o.material))return;const m=o.material;visited.add(m);const leaves=/leaves|needles|palm/.test(m.name);m.side=leaves?THREE.DoubleSide:THREE.FrontSide;m.roughness=.92;
  if(m.name==='natural-mineral'&&nature.userData.slate){
   m.map=nature.userData.slate;m.map.wrapS=THREE.RepeatWrapping;
   m.color.set('#757971');
   m.onBeforeCompile=function(shader){
    spur(shader);
    const r=this.userData.stoneRegion;
    // One paint lookup. The full width wraps around the bed. Leave
    // room between the three mineral bands for the distant mip levels.
    const strip=r==='sunstone'||r==='shell'?0:r==='ember'||r==='northlight'?1:2;
    shader.uniforms.slateGrade={value:new THREE.Vector3(strip,r==='northlight'?1:0,
     ({clover:.13,shell:.58,tideglass:.28,northlight:.28})[r]||0)};
    // The caps have their own UV islands. Accumulate snow from the local
    // up direction and sculpted height so there is no seam through the drift.
    shader.vertexShader='varying float driftDepth;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     driftDepth=.58*transformed.y+.63*objectNormal.y;
     #include <project_vertex>`);
    shader.fragmentShader='varying float driftDepth;uniform vec3 slateGrade;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 strata=vec2(vMapUv.x,(slateGrade.x+.046+.908*vMapUv.y)/3.);
     vec3 mineral=texture2D(map,strata).rgb;
     float value=dot(mineral,vec3(.22,.70,.08));
     vec3 shade=mix(mineral,vec3(value)*(.65+diffuseColor.rgb*1.9),slateGrade.z);
     float cap=smoothstep(.52,.85,driftDepth+.12*value);
     vec3 stone=shade*(.45+.65*vColor.rgb);
     diffuseColor.rgb=mix(stone,vec3(.79,.89,.97),cap*slateGrade.y);
    `);
   };
   m.customProgramCacheKey=()=>'painted-quarry-v1';
   return;
  }
  if(m.name==='natural-woodgrain'){
   m.map=nature.userData.grain||null;
   // Keep depth writes so the hidden side of a trunk never shows through.
   // This single-sided material only blends where a bough meets the lens.
   m.transparent=!!sight;m.depthWrite=true;
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,natureUniforms);
    dressOak(shader,false);sight?.bind(shader,'true',false,true);
    shader.vertexShader='varying vec3 fan;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     fan=vec3((uv.x-.985)/.013,uv.y,float(uv.x>.984&&uv.x<.999));
    `);
    shader.fragmentShader='varying vec3 fan;\nuniform float natureDay;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #ifdef USE_MAP
      // Mirror at each repeat so no texture seam crosses a root.
      vec2 grainUv=1.-abs(fract(vMapUv*vec2(1.,2.19))*2.-1.);
      float rill=texture2D(map,grainUv).r;
      if(fan.z>.5){
       float v=fan.y,u=fan.x;
       float ridge=v+.021*sin(27.*u+v*6.)+.009*cos(57.*u-v*11.);
       float poreScale=fwidth(u)*59.+fwidth(v)*43.;
       if(v>.45){
        // Terraces from the turned edge to the old core.
        vec3 honey=mix(vec3(1.,.93,.65),vec3(1.12,.57,.095),smoothstep(.49,.55,ridge));
        honey*=mix(vec3(1.),vec3(.87,.47,.59),smoothstep(.598,.628,ridge));
        honey*=mix(vec3(1.),vec3(.73,.33,.57),smoothstep(.67,.698,ridge));
        honey*=.90+.10*cos(88.*ridge+2.*sin(36.*u));
        diffuseColor.rgb*=honey*1.22;
       }else{
        vec2 cells=vec2(u*59.,v*43.);
        cells+=.47*sin(cells.yx*vec2(.38,.59)+.28*cells);
        vec2 grain=fract(floor(cells)*mat2(.34,.83,.77,.48));
        vec2 f=fract(cells)-.5+.28*(grain.yx-.5);
        float dots=(1.-smoothstep(.07,.22+grain.x*.13,length(f)))*(1.-smoothstep(.32,.395,v));
        dots*=1.-smoothstep(.44,1.,poreScale);
        diffuseColor.rgb*=vec3(1.04,.86,.71)*(1.-.39*dots);
       }
      }else diffuseColor.rgb*=clamp(-.38+3.82*rill,.23,1.88);
     #endif
    `).replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*(.04+.24*natureDay);
     #include <opaque_fragment>`);
   };
   m.customProgramCacheKey=()=>'oak-bark';
   return;
  }
  if(m.name==='natural-leaves'){
   m.map=foliage;m.alphaTest=.42;m.transparent=false;m.color.set('#cde9bb');
   m.userData.natureSeason=0;
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,natureUniforms);
    shader.uniforms.natureSeason={value:0};
    dressOak(shader,true);sight?.bind(shader,'true',true);
    shader.fragmentShader='#define SUNLEAF 1\nuniform float natureDay,natureSeason;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     // Keep broad highlights on the tuft. A grazing view of a leaf
     // card edge should never have the solid rim of polished metal.
     outgoingLight=diffuseColor.rgb*vec3(.89,.98,1.)*(.046+.63*natureDay)
       +reflectedLight.directDiffuse*.7+reflectedLight.indirectDiffuse*.8;
     #include <opaque_fragment>`);
    // Treat the entire tuft as a round volume on both sides. Avoid
    // alternating black and white strips where two leaf fans meet.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     #ifdef DOUBLE_SIDED
      normal*=faceDirection;
     #endif
    `).replace('#include <map_fragment>',`
     vec2 leafUV=vMapUv;
     leafUV.y-=natureSeason*.5;
     leafUV.x-=natureSeason*.5;
     vec4 sprig=texture2D(map,leafUV);
     // Thin the actual leaves as they pass the eye without stippling them.
     ${sight?'sprig.a*=nearSpray*smoothstep(.2,1.42,vViewPosition.z);':''}
     diffuseColor*=sprig;
    `);
   };
   m.customProgramCacheKey=()=>'sunleaf';
   return;
  }
  if(leaves){m.map=foliage;m.alphaTest=.42;m.transparent=false;m.color.set('#e9f2cc');m.userData.natureSeason=0;}
  const bark=m.name==='natural-bark';
  if(bark)m.map=nature.userData.grain||null;
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,natureUniforms);
   shader.uniforms.natureAtlas={value:terrain};shader.uniforms.natureSeason={value:0};
   if(leaves||bark)sight?.bind(shader);
   if(leaves){
    windward(shader);
    // Let the lens pass through individual needles without stripping the tree.
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
     diffuseColor.a*=smoothstep(.13,1.22,vViewPosition.z);
     #include <alphatest_fragment>`);
   }
   shader.vertexShader='varying vec3 vNaturePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vNaturePosition=position;');
   shader.fragmentShader='varying vec3 vNaturePosition;uniform sampler2D natureAtlas;uniform float natureDay;\n'+shader.fragmentShader;
   if(m.name==='natural-needles'){
    // Snow is already painted on each tuft. Keep the penumbra cool and
    // prevent the afternoon sun from bleaching its shadow into the sky.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight=diffuseColor.rgb*(.055+natureDay*vec3(.38,.424,.52))
      +reflectedLight.indirectDiffuse*.71+reflectedLight.directDiffuse*.49;
     #include <opaque_fragment>`);
   }
   else if(leaves){
    // Keep the vein visible against the sky. A two-sided leaf otherwise
    // receives the whole silhouette rim across its back-facing surface.
    shader.fragmentShader='#define SUNLEAF 1\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    #ifdef DOUBLE_SIDED
     normal*=faceDirection;
    #endif
   `).replace('#include <map_fragment>',`vec4 leafTexel=texture2D(map,vMapUv);diffuseColor*=leafTexel;
    float crownSun=smoothstep(1.75,7.25,vNaturePosition.y+.5*sin(vNaturePosition.z*2.23+vNaturePosition.x));
    float pigment=dot(leafTexel.rgb,vec3(.22,.68,.10));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.30,.18)*(.35+pigment),.34*(1.-crownSun));
    diffuseColor.rgb*=mix(vec3(.71,.89,1.12),vec3(1.36,1.27,.87),crownSun);
    diffuseColor.rgb+=vec3(.043,.065,.01)*crownSun*smoothstep(.28,.56,pigment);`);
    // Preserve the blue-green underside even at a glancing sun angle.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float feather=1.-abs(dot(normal,normalize(vViewPosition)));
     vec3 edgeLight=vec3(.35,.36,.08)*feather*feather;
     outgoingLight=diffuseColor.rgb*(.05+natureDay*(vec3(.37+.23*crownSun)+edgeLight))
      +reflectedLight.directDiffuse*.72+reflectedLight.indirectDiffuse*.84;
     #include <opaque_fragment>`);
   }
   else if(bark){
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #ifdef USE_MAP
      vec2 strip=1.-abs(fract(vMapUv*vec2(1.,2.))*2.-1.);
      diffuseColor.rgb*=clamp(.32+1.87*texture2D(map,strip).r,.5,1.38);
     #endif
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*(.025+.19*natureDay);
    `);
   }
   else {
    const rock=/mineral/.test(m.name);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 ns=abs(normalize(cross(dFdx(vNaturePosition),dFdy(vNaturePosition))));ns/=max(dot(ns,vec3(1.)),.001);
     vec2 tile=vec2(0.,${rock?'0.':'.5'});vec3 p=vNaturePosition*${rock?'1.1':'vec3(3.,.45,3.)'};
     vec3 detail=texture2D(natureAtlas,fract(p.yz)*.46+.02+tile).rgb*ns.x+texture2D(natureAtlas,fract(p.xz)*.46+.02+tile).rgb*ns.y+texture2D(natureAtlas,fract(p.xy)*.46+.02+tile).rgb*ns.z;
     float luma=dot(detail,vec3(.2126,.7152,.0722));diffuseColor.rgb*=mix(.50,1.6,luma);
     ${rock?'float strata=.94+.06*sin(vNaturePosition.y*57.+vNaturePosition.x*3.);diffuseColor.rgb*=strata;':''}`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float relief=${rock?'dot(detail,vec3(.2126,.7152,.0722))*.008':'sin(vNaturePosition.y*14.+sin(vNaturePosition.x*45.)*2.)*.009'};
     vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec3 r1=cross(q1,normal),r2=cross(normal,q0);float det=dot(q0,r1);normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));`);
   }
  };m.customProgramCacheKey=()=>`natural-v1-${m.name}-${m.userData.natureSeason||0}`;
 });kit.updateMatrixWorld(true);return kit;
}
export function regionalFoliage(kit,kind,region,lod=false){const root=kit.getObjectByName(kind+(lod?'-lod':''))?.clone(true);if(!root)return null;const art=REGION_ART[region]||REGION_ART.fernwood;root.traverse(o=>{if(!o.isMesh||!/natural-(leaves|needles|palm)/.test(o.material.name))return;const original=o.material,m=original.clone();m.color.set(kind==='tree'&&region==='fernwood'?'#f4e5c2':art.leaf);m.userData={natureSeason:kind==='tree'?art.season:0};m.onBeforeCompile=shader=>{original.onBeforeCompile(shader);shader.uniforms.natureSeason.value=m.userData.natureSeason;};m.customProgramCacheKey=()=>`regional-nature-${kind}-${region}`;o.material=m;});return root;}
// Architectural materials are scoped to buildings; skin, clothing and quest instruments retain their own surfaces.
export function installArchitectureMaterials(kit,atlas){atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;const roots=['cottage','pavilion','lighthouse','bridge','windmill','conservatory','shrine','orrery','weather-station','tide-beacon'];let count=0;
 for(const name of roots){const root=kit.getObjectByName(name);if(!root)continue;const copies=new Map();root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const old=o.material,key=old.name;if(!/wood|bark|cream|stone|roof/.test(key))return;if(copies.has(old)){o.material=copies.get(old);return;}const tile=/roof/.test(key)?[0,0]:/wood|bark/.test(key)?[0,.5]:/cream/.test(key)?[.5,.5]:[.5,0];const m=old.clone();copies.set(old,m);o.material=m;m.roughness=.9;m.color.set(/roof/.test(key)?'#adb8ca':/stone/.test(key)?'#c2bbaa':'#dedad0');count++;
  m.onBeforeCompile=shader=>{shader.uniforms.structureAtlas={value:atlas};shader.vertexShader='varying vec3 vStructurePosition;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStructurePosition=position;');shader.fragmentShader='uniform sampler2D structureAtlas;varying vec3 vStructurePosition;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=abs(normalize(cross(dFdx(vStructurePosition),dFdy(vStructurePosition))));n/=max(dot(n,vec3(1.)),.001);
   vec3 p=vStructurePosition*${/wood|bark/.test(key)?'vec3(.85,.3,.85)':'vec3(.4)'};vec2 tile=vec2(${tile[0].toFixed(1)},${tile[1].toFixed(1)});
   vec3 grain=texture2D(structureAtlas,fract(p.yz)*.46+.02+tile).rgb*n.x+texture2D(structureAtlas,fract(p.xz)*.46+.02+tile).rgb*n.y+texture2D(structureAtlas,fract(p.xy)*.46+.02+tile).rgb*n.z;
   diffuseColor.rgb*=mix(vec3(.5),grain*1.8,.8);`);shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float structureHeight=dot(grain,vec3(.2126,.7152,.0722))*.025;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec3 r1=cross(q1,normal),r2=cross(normal,q0);float determinant=dot(q0,r1);
   normal=normalize(abs(determinant)*normal-sign(determinant)*(dFdx(structureHeight)*r1+dFdy(structureHeight)*r2));`);};m.customProgramCacheKey=()=>`natural-architecture-${key}`;
 });}return count;
}

export function installBotanicalProps(kit,atlas,meadow=null){
 atlas.colorSpace=THREE.SRGBColorSpace;
 for(const name of ['flower','resource-flower','grotto-fern']){
  const old=kit.getObjectByName(name);if(!old)continue;
  const specimen=meadow?.getObjectByName(name==='grotto-fern'?'meadow-fern':'meadow-daisy');
  let geometry;
  if(specimen){
   geometry=specimen.geometry;
  }else{
  const fern=name==='grotto-fern',h=fern?.8:.65,w=fern?1.2:.65,points=[],uv=[],tile=fern?[0,0]:[.5,0];
  for(let k=0;k<3;k++){const angle=k*Math.PI/3,c=Math.cos(angle)*w/2,s=Math.sin(angle)*w/2,p=[[-c,0,-s],[c,0,s],[c,h,s],[-c,h,-s]],t=[[.012,.012],[.488,.012],[.488,.488],[.012,.488]];for(const i of [0,1,2,0,2,3]){points.push(...p[i]);uv.push(tile[0]+t[i][0],tile[1]+t[i][1]);}}
  geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  }
  const material=new THREE.MeshStandardMaterial({name:'botanical-'+name,map:atlas,vertexColors:!!specimen,color:specimen?'#fffff9':'#d9ddbe',alphaTest:.42,roughness:.95,side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,natureUniforms);shader.vertexShader='uniform float natureTime;uniform float natureWind;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(natureTime*1.2+position.y*2.)*position.y*position.y*natureWind*.10;');shader.fragmentShader='uniform float natureDay;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*natureDay*.46;');};material.customProgramCacheKey=()=> 'botanical-prop-v1';
  const root=new THREE.Group();root.name=name;root.add(new THREE.Mesh(geometry,material));old.removeFromParent();kit.add(root);
 }
 // Retain beds, soil and openings; replace only the planted placeholder trees.
 const garden=kit.getObjectByName('conservatory'),planters=[];garden?.traverse(o=>{if(!o.isMesh&&/planted.tree/i.test(o.name))planters.push(o);});
 for(const planter of planters){if(planter.userData.atelier)continue;planter.clear();const tree=kit.getObjectByName('tree').clone(true);tree.name='Conservatory botanical specimen';planter.add(tree);}
}

export function installLandmarkStone(kit,wardrobe,slate){
 const old=kit.getObjectByName('waterfall-grotto');
 if(!old)return;
 const grotto=new THREE.Group();grotto.name='waterfall-grotto';
 const span=wardrobe.getObjectByName('moonwake-arch').clone();
 span.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86});
 // Wrap the same mineral pigments as Tideglass around the curved vault.
 // The continuous object-space projection spans the sculpt and both LODs.
 if(slate){
  const m=span.material;
  m.customProgramCacheKey=()=>'limestone-reef';
  m.onBeforeCompile=shader=>{
   shader.uniforms.limestone={value:slate};
   shader.vertexShader='varying vec3 shell;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    shell=position;`);
   shader.fragmentShader='uniform sampler2D limestone;varying vec3 shell;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float plane=shell.y+.136*shell.z+.086*sin(2.7*shell.x+.6*shell.z)+.096*sin(3.2*shell.z);
    vec2 uvBed=vec2(.39*shell.x+.28*shell.z,.29*plane);
    uvBed.y=(2.06+.88*abs(2.*fract(uvBed.y)-1.))/3.;
    vec3 sourceRock=texture2D(limestone,uvBed).rgb;
    float chalk=dot(sourceRock,vec3(.23,.66,.11));
    vec3 weather=diffuseColor.rgb*(.69+2.5*chalk)+.15*sourceRock;
    float warm=smoothstep(.06,.28,diffuseColor.r-diffuseColor.b);
    diffuseColor.rgb=mix(weather,diffuseColor.rgb,warm);`);
  };
 }
 span.userData.shelf=span.name;
 const far=wardrobe.getObjectByName(span.name+'-shoalview');
 kit.add(far.clone());
 grotto.add(span);
 old.removeFromParent();kit.add(grotto);kit.updateMatrixWorld(true);
}

// Reuse the original instances, placement matrices, depth program and
// regional pigments. Until the complete pair arrives both cuts use slate.
const beds={clover:'fold',shell:'strand',tideglass:'strand',northlight:'drumlin',ember:'column'};
export function regionalBeds(scatter,load,closed){
 const groups=scatter.chunks.filter(c=>c.kind==='rock'&&beds[c.region]);
 let next=0;
 const state={installed:false,ready:null,approach(pos,time){
  if(state.installed||state.ready||time<next)return;
  for(const c of groups){
   if(c.bound.distanceToPoint(pos)>195)continue;
   if(!c.positions.some(p=>p.distanceToSquared(pos)<195*195))continue;
   state.ready=install(time);
   break;
  }
 }};
 async function install(time){
  let art;
  try{
   art=await load();
   if(closed())return;
   const changes=[];
   for(const c of groups)for(const low of [false,true]){
    const mesh=(low?c.lowObjects:c.objects)[0];
    const g=art.getObjectByName(beds[c.region]+(low?'-lod':'')).geometry;
    if(!g.hasAttribute('_spur')||!g.index)throw Error('Incomplete regional model');
    changes.push({mesh,g,c,low});
   }
   for(const {mesh,g,c,low} of changes){
    mesh.geometry=g;
    c[low?'lowCost':'cost']=g.index.count/3;
   }
   state.installed=true;
  }catch(error){
   next=time+30;state.ready=null;
   console.warn('Using local slate',error);
  }finally{
   art?.traverse(o=>{
    o.material?.dispose();
    if(!state.installed)o.geometry?.dispose();
   });
  }
 }
 return state;
}
