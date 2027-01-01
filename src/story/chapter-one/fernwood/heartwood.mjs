import {natureUniforms} from '../../../art/natural-art.mjs';
import {MeshStandardMaterial,MeshDepthMaterial,RGBADepthPacking,DoubleSide} from '../../../../vendor/three.module.min.js';

export function finishGarden(root,atlas,foliage,citrus,neroli){
 const frame=root.getObjectByName('heartwood-frame');
 if(!frame)return;
 const finish=new MeshStandardMaterial({name:'Heartwood enamel',vertexColors:true,roughness:.79,map:atlas||null,side:DoubleSide});
 // Sprays occupy the 1.5% gutter left unused by the four building
 // swatches. Use identical cutouts in the light and shadow passes.
 const sprays=citrus||foliage;
 const sample=`
  varying vec2 vOrchard;
  uniform sampler2D orchard;
  ${neroli?'uniform sampler2D pennant;':''}
  vec4 spray(){
   vec2 cell=vec2(vOrchard.x/.015,vOrchard.y);
   return texture2D(orchard,${citrus?'cell':'vec2(.514,.516)+.469*vec2(fract(cell.x*2.),1.-fract(cell.y*2.))'});
  }
 `;
 function cut(s,shadow=false){
  s.uniforms.orchard={value:sprays};
  if(neroli&&!shadow)s.uniforms.pennant={value:neroli};
  Object.assign(s.uniforms,natureUniforms);
  // Frame and shadow use the same deformation. Only the fourth spray hangs.
  s.vertexShader='varying vec2 vOrchard; uniform float natureTime,natureWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vOrchard=uv;
   if(uv.x<.016){
    float hanging=step(.0075,uv.x)*step(.5,uv.y);
    float along=fract(uv.y*2.);
    float tip=smoothstep(.022,.98,mix(along,1.-along,hanging));
    float gust=2.17*natureTime+position.x*.96+position.z*.7;
    transformed.xz+=vec2(sin(gust),cos(.71*gust))*tip*(.008+.046*natureWind);
   }else if(uv.x>.9815){
    // The sleeve stays on the spindle. The two tapered ends catch gusts apart.
    float reach=clamp((uv.x-.982)/.017,0.,1.);
    float gust=clamp(natureWind,0.,1.);
    float phase=4.36*natureTime-6.26*reach+.61*uv.y;
    float billow=sin(phase)+.24*reach*sin(1.73*phase+3.1*uv.y);
    transformed.z+=reach*(.05+.18*gust)*billow;
    transformed.y+=reach*(.104*gust*cos(phase)+.066*gust);
    transformed.x-=.043*reach*gust*billow*billow;
   }
  `);
  if(!shadow)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   if(uv.x>.9815){
    float reach=clamp((uv.x-.982)/.017,0.,1.);
    float phase=4.36*natureTime-6.26*reach+.61*uv.y;
    objectNormal.x+=objectNormal.z*reach*(.2+.57*natureWind)*cos(phase);
   }
  `);
  s.fragmentShader=sample+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(vOrchard.x<.016){
    vec4 ink=spray();
    if(ink.a<.39)discard;
    ${shadow?'':'diffuseColor.rgb=ink.rgb*vColor.rgb;'}
   }
  `);
  // Read the embroidery after vertex colour, keeping the woven vertex
  // fallback for the bare GLB. Brass edging follows the actual fork cut.
  if(!shadow&&neroli)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vOrchard.x>.9815){
    vec2 st=vec2(clamp((vOrchard.x-.982)/.017,0.,1.),vOrchard.y);
    float edge=1.-.244*(1.-abs(2.*st.y-1.))-st.x;
    float trim=min(min(edge,st.x),.47*min(st.y,1.-st.y));
    float thread=1.-smoothstep(.008,.014,trim);
    vec3 silk=texture2D(pennant,st).rgb;
    silk+=vec3(.008,.105,.095)*(1.-smoothstep(.05,.42,silk.r));
    diffuseColor.rgb=mix(silk*1.23,vec3(1.,.59,.105),thread);
   }
  `);
 }
 finish.customProgramCacheKey=()=>'heartwood-4-'+!!citrus+'-'+!!neroli;
 const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide});
 depth.customProgramCacheKey=()=>'heartwood-shade-4-'+!!citrus;
 depth.onBeforeCompile=s=>cut(s,true);
 finish.orchardDepth=depth;
 function paint(s,plant=false){
  s.uniforms.natureDay=natureUniforms.natureDay;
  s.fragmentShader='uniform float natureDay;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    float brightness=texture2D(map,vMapUv).r;
    diffuseColor.rgb*=clamp(1.+(brightness-.56)*1.51,.63,1.44);
   #endif
  `).replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*vec3(.065,.076,.12);
    if(vOrchard.x>.9815)outgoingLight+=diffuseColor.rgb*.17*natureDay;
    #ifdef USE_MAP
     ${plant?'':`if(vMapUv.x>.5 && vMapUv.x<.9815 && vMapUv.y>.5){
      outgoingLight+=vec3(1.,.56,.134)*mix(2.8,.4,natureDay);
     }`}
    #endif
    #include <opaque_fragment>
  `);
 };
 finish.onBeforeCompile=s=>{
  cut(s);paint(s);
 };
 const leaves=finish.clone();
 leaves.name='Heartwood espalier';
 leaves.customProgramCacheKey=()=>'heartwood-leaf-4-'+!!citrus+'-'+!!neroli;
 leaves.onBeforeCompile=s=>{
  cut(s);paint(s,true);
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float bend=smoothstep(2.,7.,position.y)*(.015+.062*natureWind);
   transformed.xz+=bend*vec2(sin(2.5*natureTime+.66*position.x),cos(natureTime*1.67+.54*position.z));
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*natureDay*.34;
   #include <opaque_fragment>
  `);
 };
 // Keep the clear openings, the amber petals and the painted leaves
 // in one surface. Each owns a separate UV island on the existing KTX.
 const glazing=new MeshStandardMaterial({name:'Heartwood rose',map:atlas||null,roughness:.31,side:DoubleSide,transparent:true,vertexColors:true,depthWrite:false});
 glazing.forceSinglePass=true;
 glazing.onBeforeCompile=s=>{
  s.uniforms.natureDay=natureUniforms.natureDay;
  s.vertexShader='varying vec2 pane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pane=(uv-.519)/.462;');
  s.fragmentShader='varying vec2 pane; uniform float natureDay;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float bubble=.55;
   #ifdef USE_MAP
    bubble=texture2D(map,vMapUv).r;
   #endif
   float slot=pane.x*3.;
   float leaf=step(1.,slot),openPane=step(2.,slot);
   float border=abs(fract(slot)-.5);
   float aa=max(.003,fwidth(slot));
   float lead=smoothstep(.435-aa,.46+aa,border)*leaf*(1.-openPane);
   // Copper edge inside the glass petal. Widen the filter in distant views.
   float edge=1.-smoothstep(.013,.025+aa,abs(fract(slot)-.914));
   float enamel=edge*(1.-leaf)*(1.-smoothstep(.025,.13,aa));
   float field=smoothstep(.08,.35,pane.y);
   diffuseColor.rgb*=clamp(.37+1.22*bubble,.56,1.37);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.129,.018),.72*enamel);
   diffuseColor.a=mix(.93,.42,openPane*field);
  `).replace('#include <opaque_fragment>',`
   // Sun through the panes is visible on the shaded side too.
   vec3 light=diffuseColor.rgb*(.15+natureDay*1.23);
   outgoingLight=mix(outgoingLight*.39+light,vec3(.012,.068,.085)*(.23+natureDay),lead);
   #include <opaque_fragment>
  `);
 };
 root.traverse(n=>{
  if(!n.isMesh)return;
  n.material=n.name==='heartwood-glass'?glazing:/^heartwood-(specimen|sprout)/.test(n.name)?leaves:finish;
 });
 root.getObjectByName('heartwood-far').visible=false;
}
export function gardenDistance(root){
 const frame=root.getObjectByName('heartwood-frame');
 if(!frame)return;
 const low=root.getObjectByName('heartwood-far'),glass=root.getObjectByName('heartwood-glass');
 glass.castShadow=low.castShadow=false;
 // Cloning a THREE.Object3D drops custom depth material bindings.
 frame.customDepthMaterial=frame.material.orchardDepth;
 const crown=root.getObjectByName('crown-fernwood');
 if(crown)crown.customDepthMaterial=frame.customDepthMaterial;
 const beds=root.children.filter(o=>o.userData.atelier).map(b=>{
  const near=b.children.find(o=>o.name.startsWith('heartwood-specimen'));
  const distant=b.children.find(o=>o.name.startsWith('heartwood-sprout'));
  // The foliage fans are clipped in the colour pass. Avoid rectangular shadows.
  near.castShadow=distant.visible=distant.castShadow=false;
  return {near,distant};
 });
 return function update(distance,tier,map){
  const limit=tier==='performance'?19:30;
  const far=distance>limit*(low.visible?.88:1)||map>.4;
  frame.visible=!far;
  low.visible=far;
  for(const b of beds){b.near.visible=!far;b.distant.visible=far;}
  glass.visible=distance<85&&map<.4;
 };
}
