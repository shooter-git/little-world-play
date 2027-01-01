import {natureUniforms} from '../../../art/natural-art.mjs';
import {MeshStandardMaterial,MeshDepthMaterial,RGBADepthPacking,DoubleSide} from '../../../../vendor/three.module.min.js';

export function finishGarden(root,atlas,foliage,citrus){
 const frame=root.getObjectByName('heartwood-frame');
 if(!frame)return;
 const finish=new MeshStandardMaterial({name:'Heartwood enamel',vertexColors:true,roughness:.79,map:atlas||null,side:DoubleSide});
 // Sprays occupy the 1.5% gutter left unused by the four building
 // swatches. Use identical cutouts in the light and shadow passes.
 const sprays=citrus||foliage;
 const sample=`
  varying vec2 vOrchard;
  uniform sampler2D orchard;
  vec4 spray(){
   vec2 cell=vec2(vOrchard.x/.015,vOrchard.y);
   return texture2D(orchard,${citrus?'cell':'vec2(.514,.516)+.469*vec2(fract(cell.x*2.),1.-fract(cell.y*2.))'});
  }
 `;
 function cut(s,shadow=false){
  s.uniforms.orchard={value:sprays};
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
   }else if(position.y>7. && position.x>.08){
    float ripple=sin(3.1*natureTime-4.2*position.x)*smoothstep(.09,1.8,position.x);
    transformed.z+=ripple*(.035+.19*natureWind);
    transformed.y+=ripple*.047;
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
 }
 finish.customProgramCacheKey=()=>'heartwood-3-'+!!citrus;
 const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide});
 depth.customProgramCacheKey=()=>'heartwood-shade-3-'+!!citrus;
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
    #ifdef USE_MAP
     ${plant?'':`if(vMapUv.x>.5 && vMapUv.y>.5){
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
 leaves.customProgramCacheKey=()=>'heartwood-leaf-3-'+!!citrus;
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
