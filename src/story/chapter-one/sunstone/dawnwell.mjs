import {MeshStandardMaterial,DoubleSide,Vector3} from '../../../../vendor/three.module.min.js';

// The three arcs in the floor read the mirror locks. The sight remains
// suspended so that the route through the court stays open.
export function fitSun(root,paint,sight){
 const court=root.getObjectByName('dawnwell-court');
 if(!court)return;
 const pivot=root.getObjectByName('objective_lens');
 const near=[court,root.getObjectByName('crown-sunstone'),root.getObjectByName('dawnwell-sight')];
 const far=[root.getObjectByName('dawnwell-far'),root.getObjectByName('dawnwell-sight-far')];
 const state=pivot.sundial={split:{value:0},light:{value:0},locks:{value:new Vector3()}};
 const finish=new MeshStandardMaterial({name:'Dawnwell · limestone and peacock enamel',map:paint||null,vertexColors:true,side:DoubleSide,metalness:.095,roughness:.57});
 finish.customProgramCacheKey=()=>'dawnwell-'+!!paint;
 finish.onBeforeCompile=s=>{
  sight?.bind(s,'columnHeight>.12 && columnHeight<3.24 && columnRadius>2.88');
  s.uniforms.sunSplit=state.split;s.uniforms.dawnLight=state.light;s.uniforms.dawnLocks=state.locks;
  const uv='varying float columnHeight,columnRadius;varying vec2 craft,ceiling;\n';
  s.vertexShader=uv+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ceiling=position.xz;craft=uv;columnHeight=position.y;columnRadius=length(position.xz);');
  s.fragmentShader=uv+'uniform float sunSplit,dawnLight;uniform vec3 dawnLocks;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   float tileBlend=1.-smoothstep(.09,.42,87.*fwidth(craft.x)+23.*fwidth(craft.y));
   #include <clipping_planes_fragment>
  `).replace('#include <map_fragment>',`
   bool inlay=abs(craft.y-.5)<.002;
   bool floorTile=craft.x<.5&&craft.y<.498;
   bool rays=craft.x>.5&&craft.y>.502;
   #ifdef USE_MAP
    vec3 brush=texture2D(map,vMapUv).rgb;
    if(inlay)diffuseColor.rgb*=.8;
    else if(floorTile)diffuseColor.rgb=brush;
    else if(craft.y<.5)diffuseColor.rgb*=.68+.61*brush.r;
    else if(!rays){
    // Broken overlapping tile rows follow the UV wrap. Filter out
    // individual scales when their grout narrows below one pixel.
    vec2 tile=vec2(craft.x*87.,craft.y*23.);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 q=fract(tile)-.5;
    float edge=smoothstep(.32,.46,q.y+.86*q.x*q.x);
    float joint=smoothstep(.415,.495,abs(q.x));
    float ceramic=step(diffuseColor.r,diffuseColor.g);
    diffuseColor.rgb*=(.57+1.96*brush.g)*(1.-tileBlend*ceramic*(.46*max(edge,joint)+q.y*.19));
   }
    else diffuseColor.rgb*=.68+.72*brush.g;
   #endif
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*(.075+.06*dawnLight);
   if(floorTile)outgoingLight+=diffuseColor.rgb*vec3(.13,.15,.19);
   if(inlay){
    float lock=craft.x<.33?dawnLocks.x:craft.x<.67?dawnLocks.y:dawnLocks.z;
    outgoingLight=mix(outgoingLight*.42,vec3(.12,1.32,1.)+diffuseColor.rgb*.53,lock);
   }
   // Project from the lens onto the existing enamel and underside ribs.
   if(sunSplit>.0 && columnHeight>3.52 && columnHeight<3.84 && columnRadius<3.55){
    vec2 p=ceiling-vec2(0.,.82);
    float reach=length(p);
    float a=atan(p.x,p.y+.00001);
    float wash=.5+.5*cos(9.*a-.32*reach);
    vec3 light=vec3(.55)+.45*cos(3.*a+.37*reach+vec3(-.3,1.8,3.95));
    float focus=1.-smoothstep(3.9*sunSplit-.77,3.9*sunSplit,reach);
    outgoingLight+=light*focus*(.063+.32*wash+.62*pow(wash,15.));
   }
   if(rays)outgoingLight+=diffuseColor.rgb*(.12+1.08*dawnLight);
   #include <opaque_fragment>
  `);
 };
 for(const o of [...near,...far])o.material=finish;
 for(const o of far)o.visible=false;
 return (distance,tier,map)=>{
  const low=map>.35||distance>(tier==='performance'?27:36)*(far[0].visible?.86:1);
  if(low===far[0].visible)return;
  for(const o of near)o.visible=!low;
  for(const o of far)o.visible=low;
 };
}

export function readSun(r,sim,awake,t,reduced){
 const {light,locks}=r.part.sundial,w=sim.workProgress;
 const v=locks.value;
 if(awake)v.set(1,1,1);
 else v.set(Number(!!w?.['sunstone-resource']?.complete),Number(!!w?.['sunstone-resource-2']?.complete),Number(!!w?.['sunstone-resource-3']?.complete));
 light.value=awake?1:(v.x+v.y+v.z)/12;
 if(!awake)r.part.sundial.split.value=0;
 if(awake){
  r.part.rotation.y+=reduced?0:t*.55;
  r.halo.material.opacity=reduced?.28:.28+Math.sin(t*1.4)*.10;
 }
}
