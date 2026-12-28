import {MeshStandardMaterial,DoubleSide} from '../../../../vendor/three.module.min.js';

// Both levels share the original pivot. The crown travels in the separate
// regional kit, while the small model includes it in the base draw.
export function fitOrrery(root,sheet){
 const court=root.getObjectByName('solstice-court');
 if(!court)return;
 const motion=root.getObjectByName('orrery-motion');
 const full=[court,root.getObjectByName('crown-northlight'),root.getObjectByName('solstice-planets')];
 const far=[root.getObjectByName('solstice-far'),root.getObjectByName('solstice-planets-far')];
 const luminous=motion.luminous={value:0};
 const finish=new MeshStandardMaterial({name:'Solstice · gilt and lapis',side:DoubleSide,vertexColors:true,map:sheet||null,metalness:.12,roughness:.55});
 finish.customProgramCacheKey=()=>'solstice-'+!!sheet;
 finish.onBeforeCompile=s=>{
  s.uniforms.awake=luminous;
  s.vertexShader='varying vec2 polish;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n polish=uv;');
  s.fragmentShader='uniform float awake;varying vec2 polish;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    float lightness=texture2D(map,vMapUv).r;
    diffuseColor.rgb*=clamp(1.+(lightness-.56)*1.35,.64,1.46);
   #endif
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.11,.12,.16);
   if(polish.x>.5&&polish.y>.5)outgoingLight+=diffuseColor.rgb*vec3(1.5,.83,.21)*(.21+awake);
   #include <opaque_fragment>
  `);
 };
 for(const m of [...full,...far])m.material=finish;
 for(const m of far)m.visible=false;
 return (distance,tier,map)=>{
  const limit=tier==='performance'?25:33;
  const low=map>.35||distance>limit*(far[0].visible?.87:1);
  if(low===far[0].visible)return;
  for(const part of full)part.visible=!low;
  for(const part of far)part.visible=low;
 };
}
