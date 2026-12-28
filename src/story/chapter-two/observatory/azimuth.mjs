import {DoubleSide,MeshStandardMaterial} from '../../../../vendor/three.module.min.js';

// The smaller brass index reports the actual setting even if the lens is
// edge-on. The glowing inlay confirms a lock, never a mere adjustment.
export function fitInstrument(root,kind,paint){
 const base=root.getObjectByName(kind+'-stand');
 if(!base)return;
 const axis=root.getObjectByName({lens:'lens-ring',mirror:'mirror-panel',valve:'valve-wheel'}[kind]);
 const index=root.getObjectByName(kind+'-index');
 const near=root.getObjectByName(kind+'-face'),far=root.getObjectByName(kind+'-face-far');
 const shoe=root.getObjectByName(kind+'-stand-far');
 const finish=new MeshStandardMaterial({vertexColors:true,map:paint||null,roughness:.55,metalness:.14,side:DoubleSide,name:'Azimuth · '+kind});
 const locked={value:0};
 finish.customProgramCacheKey=()=>'azimuth-1-'+!!paint;
 finish.onBeforeCompile=s=>{
  s.uniforms.locked=locked;
  s.vertexShader='varying vec2 plate;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plate=uv;');
  s.fragmentShader='varying vec2 plate;uniform float locked;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   bool needle=abs(plate.y-.5)<.003;
   bool glass=plate.y<.495;
   #ifdef USE_MAP
    vec3 pigment=texture2D(map,vMapUv).rgb;
    if(glass)diffuseColor.rgb=pigment;
    else if(!needle)diffuseColor.rgb*=clamp(.71+pigment.r*.67,.71,1.35);
   #endif
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*.115;
   if(glass){
    float skim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    if(plate.x<.5){
     // Keep the sunrise legible when facing the sun. The raking glint
     // belongs to the brass lip, leaving colour in the painted shadows.
     vec3 wash=diffuseColor.rgb;
     outgoingLight=mix(min(outgoingLight,wash*1.06),wash*(.77+.11*locked),.84)+vec3(.06,.029,.012)*skim;
    }else outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.83+.48*locked),.74)+vec3(.16,.35,.42)*skim;
   }
   if(needle)outgoingLight+=mix(vec3(.28,.19,.04),vec3(.1,1.92,1.08),locked);
   #include <opaque_fragment>
  `);
 };
 for(const mesh of [base,near,far,shoe,index])mesh.material=finish;
 axis.indicator={index,locked};
 shoe.visible=far.visible=false;
 return (distance,tier,map)=>{
  const limit=tier==='performance'?12:17;
  const low=map>.35||distance>limit*(far.visible?.84:1);
  if(low===far.visible)return;
  near.visible=base.visible=index.visible=!low;
  shoe.visible=far.visible=low;
 };
}

export function readInstrument(axis,work){
 const {index,locked}=axis.indicator;
 index.rotation.z=(1.5-(work?.setting||0))*Math.PI/4;
 locked.value=work?.complete?1:0;
}
