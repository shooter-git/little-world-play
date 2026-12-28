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
  s.vertexShader='varying vec2 vOrchard;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vOrchard=uv;');
  s.fragmentShader=sample+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(vOrchard.x<.016){
    vec4 ink=spray();
    if(ink.a<.39)discard;
    ${shadow?'':'diffuseColor.rgb=ink.rgb*vColor.rgb;'}
   }
  `);
 }
 finish.customProgramCacheKey=()=>'heartwood-2-'+!!citrus;
 const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide});
 depth.customProgramCacheKey=()=>'heartwood-shade-2-'+!!citrus;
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
  // Aven wind drives the banner. Keep the pole and all anchor points fixed.
  Object.assign(s.uniforms,natureUniforms);
  s.vertexShader='uniform float natureTime,natureWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(position.y>7. && position.x>.08){
    float ripple=sin(3.1*natureTime-4.2*position.x)*smoothstep(.09,1.8,position.x);
    transformed.z+=ripple*(.035+.19*natureWind);
    transformed.y+=ripple*.047;
   }
  `);
 };
 const leaves=finish.clone();
 leaves.name='Heartwood espalier';
 leaves.customProgramCacheKey=()=>'heartwood-leaf-2-'+!!citrus;
 leaves.onBeforeCompile=s=>{
  cut(s);paint(s,true);
  Object.assign(s.uniforms,natureUniforms);
  s.vertexShader='uniform float natureTime,natureWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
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
   float field=smoothstep(.08,.35,pane.y);
   diffuseColor.rgb*=clamp(.37+1.22*bubble,.56,1.37);
   diffuseColor.a=mix(.93,.29,openPane*field);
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
