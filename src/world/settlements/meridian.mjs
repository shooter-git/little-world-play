import {positionAt,offsetNormal} from '../world-data.mjs';
import {DoubleSide,MeshStandardMaterial,Vector2,Color} from '../../../vendor/three.module.min.js';

const places=['fernwood','clover','sunstone','shell','tideglass','ember','northlight'];
const enamel=['#186a47','#659827','#bf5717','#ab213e','#0059b3','#8e3343','#3858a6'];

// A single shader program for all seven stations. The UV strip above
// the stone distinguishes the crest, solid castings and crystal facets.
export function dressWaystone(root,poi,atlas){
 const dial=root.getObjectByName('meridian-dial');
 if(!dial)return;
 const far=root.getObjectByName('meridian-far');
 const needle=root.getObjectByName('equatorial_rim');
 const small=root.getObjectByName('equatorial-far');
 const index=Math.max(0,places.indexOf(poi.region));
 const material=new MeshStandardMaterial({name:'Meridian · '+poi.region,side:DoubleSide,vertexColors:true,map:atlas||null,roughness:.54,metalness:.14});
 const badge=new Vector2(index%4*.25,Math.floor(index/4)*.25);
 const lit={value:0};
 material.customProgramCacheKey=()=>'meridian-v1-'+!!atlas;
 material.onBeforeCompile=s=>{
  s.uniforms.meridianCrest={value:badge};
  s.uniforms.meridianLight=lit;
  s.uniforms.meridianTint={value:tint};
  s.vertexShader='varying vec2 vDial;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDial=uv;');
  s.fragmentShader='varying vec2 vDial;uniform vec2 meridianCrest;uniform vec3 meridianTint;uniform float meridianLight;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    bool badge=vDial.x<.26&&vDial.y<.27;
    bool crystal=vDial.x>.76&&vDial.y<.23;
    if(!crystal&&!badge&&vDial.y<.5&&diffuseColor.r<.016)diffuseColor.rgb=meridianTint;
    #ifdef USE_MAP
     vec3 pigment=texture2D(map,vDial+(badge?meridianCrest:vec2(0.))).rgb;
     if(badge){
      // Reserve the brightest strokes for the shell ridges, foam and gold leaf.
      float enamel=1.-smoothstep(.10,.47,pigment.r+pigment.b*.3);
      diffuseColor.rgb*=mix(pigment,meridianTint*(.66+pigment.g),enamel);
     }
     if(vDial.y>.5){
      if(vDial.x>.5&&vDial.x<.75)diffuseColor.rgb=pigment;
      else diffuseColor.rgb*=clamp(.68+pigment*.78,.72,1.42);
     }
    #else
     if(badge)diffuseColor.rgb=vec3(.13,.37,.29);
    #endif
  `).replace('#include <opaque_fragment>',`
    if(crystal)outgoingLight=mix(outgoingLight*vec3(.24,.32,.43),outgoingLight*vec3(.57,.81,.84)+.51*diffuseColor.rgb,meridianLight);
    else outgoingLight+=diffuseColor.rgb*(.125+meridianLight*(badge?.32:.047));
    #include <opaque_fragment>
  `);
 };
 for(const part of [dial,far,needle,small])part.material=material;
 const tint=new Color(enamel[index]);

 small.visible=far.visible=false;
 needle.castShadow=small.castShadow=false;
 const mechanism={small,lit};
 needle.meridian=mechanism;
 return (distance,tier,map)=>{
  const limit=tier==='performance'?14:20;
  const low=map>.35||distance>limit*(far.visible?.85:1);
  small.visible=far.visible=low;needle.visible=dial.visible=!low;
 };
}

export function turnWaystone(r,awake,time,reduced){
 const {small,lit}=r.part.meridian;
 lit.value=awake?1:0;
 r.halo.visible=!!awake;
 r.halo.material.opacity=reduced?.28:.3+.064*Math.sin(1.4*time);
 r.halo.position.y=r.rest.y;
 r.halo.scale.setScalar(2.15);
 // Sleeping markers settle back onto the same compass bearing, including
 // after a restore, a quality change, or a reduced-motion preference change.
 r.part.rotation.y=r.rotation.y+(awake&&!reduced?time*.29:0);
 small.rotation.copy(r.part.rotation);
}

// A single centre ray can pass right through the instrument's open hoop
// while its lower half occludes the traveller. Keep the camera in front
// of the dial and feather the transition as the player orbits past it.
export function waystoneCamera(pois){
 const hubs=pois.filter(p=>p.kind==='shrine').map(p=>p.position.map((x,i)=>x+p.normal[i]*1.85));
 return (target,axis,range)=>{
  for(let i=0;i<hubs.length;i++){
   const hub=hubs[i],x=hub[0]-target.x,y=hub[1]-target.y,z=hub[2]-target.z;
   const d=x*axis.x+y*axis.y+z*axis.z;
   if(d<=0||d>=range+1.45)continue;
   const h=x*x+y*y+z*z-d*d;
   if(h>=4.41)continue;
   const t=Math.min(1,(4.41-h)/(4.41-1.44));
   const safe=Math.max(1.05,d-Math.sqrt(Math.max(.64,1.69-h)));
   if(safe<range)range+=(safe-range)*t*t*(3-2*t);
  }
  return range;
 };
}

// A short hop within Fernwood is below the renderer's global teleport
// threshold. Only snap an abrupt move to a known shrine arrival point.
export function waystoneArrival(pois,height){
 const landings=pois.filter(q=>q.kind==='shrine').map(q=>positionAt(offsetNormal(q.normal,0,4),height));
 return target=>{
  for(let i=0;i<landings.length;i++){
   const p=landings[i];
   if(Math.abs(p[0]-target.x)<.002&&Math.abs(p[1]-target.y)<.002&&Math.abs(p[2]-target.z)<.002)return true;
  }
  return false;
 };
}
