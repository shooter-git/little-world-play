import {MeshStandardMaterial,DoubleSide,Color,Vector3,MathUtils} from '../../../vendor/three.module.min.js';
import {natureUniforms} from '../../art/natural-art.mjs';

// Shingle colours are local to the settlement. Field stations carry a compass,
// trail lodges carry twin peaks. Both keep the common walkable shell.
const tiles={fernwood:0x488f95,clover:0x994443,sunstone:0xbc6242,shell:0x4270a2,tideglass:0x238980,ember:0x654771,northlight:0x4d6297};
// Fixed to the order of the eight paintings on lanternlight.png.
const doors=['fernwood','clover','sunstone','shell','tideglass','ember','northlight'];
const flowers=[0xf85136,0xffb323,0xfb7231,0xff4784,0xdf68ff,0xf28618,0x96d6ff];
export function furnishCottage(obj,poi,atlas,print,crests){
 const shell=obj.getObjectByName('hearth-shell');
 if(!shell)return;
 const low=obj.getObjectByName('hearth-far');
 const lodge=poi.id.endsWith('-building-2');
 const room=obj.getObjectByName(lodge?'hearth-lodge':'hearth-station');
 obj.getObjectByName(lodge?'hearth-station':'hearth-lodge')?.removeFromParent();
 obj.getObjectByName(lodge?'hearth-compass':'hearth-peaks')?.removeFromParent();
 const finish=new MeshStandardMaterial({map:atlas||null,vertexColors:true,roughness:.88,side:DoubleSide,name:'Hearth · '+poi.region});
 const dye=new Color(tiles[poi.region]||tiles.fernwood);
 if(lodge)dye.multiplyScalar(.88);
 const cell=Math.max(0,doors.indexOf(poi.region));
 const bloom=new Color(flowers[cell]);
 const shutter=new Color(tiles[poi.region]||tiles.fernwood);
 finish.customProgramCacheKey=()=>'hearth-8-'+Boolean(print)+'-'+Boolean(crests);
 finish.onBeforeCompile=s=>{
  if(crests){
   s.uniforms.medallion={value:crests};
   s.fragmentShader='#define HEARTH_BADGE\nuniform sampler2D medallion;\n'+s.fragmentShader;
  }
  if(print){
   s.uniforms.hearthPrint={value:print};
   s.fragmentShader='#define HEARTH_PRINT\nuniform sampler2D hearthPrint;\n'+s.fragmentShader;
  }
  Object.assign(s.uniforms,natureUniforms,{roofDye:{value:dye},paneIndex:{value:cell},bloom:{value:bloom},shutter:{value:shutter}});
  s.vertexShader='uniform float natureTime,natureWind,paneIndex; uniform vec3 bloom,shutter; varying vec2 vWash;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vWash=uv;
   #ifdef USE_COLOR
    // Only Fernwood has the route to Heartwood. Elsewhere the surveyor
    // uses the Aven chart and the local keeper's botanical notes.
    if(paneIndex>0. && vColor.r<.01 && vColor.g>.99 && vColor.b>.99 && (uv.x<.5 || (uv.x<.75 && uv.y<.5))){
     vColor.rgb=vec3(1.,0.,1.);
     vWash=uv.x<.5 ? vec2(.516,.016)+uv*vec2(.936,.468) : vec2(.016,.516)+(uv-vec2(.5,0.))*vec2(1.872,.936);
    }
    if(uv.x>.985 && uv.y>.6 && vColor.r>.01){
     vec2 idx=vec2(mod(paneIndex,4.),floor(paneIndex*.25));
     vec2 page=(uv-vec2(.987,.62))/vec2(.011,.31);
     vWash=vec2(1.,.7)+(idx+mix(vec2(.071),vec2(.929),page))*vec2(.25,.25);
    }
    if(uv.x>.985 && abs(uv.y-.4)<.001)vColor.rgb*=bloom;
    if(uv.x>.985 && abs(uv.y-.5)<.001)vColor.rgb*=shutter;
    if(vColor.r>.99 && vColor.g<.01 && vColor.b>.99 && vWash.x<.5 && vWash.y<.5){
     vec2 cell=vec2(mod(paneIndex,4.),floor(paneIndex*.25));
     vec2 page=(uv-.016)/.468;
     if(position.x<0.)page.x=1.-page.x;
     vWash=(cell+mix(vec2(.055,.036),vec2(.945,.964),page))*vec2(.125,.25);
    }
   #endif
   // Stonecrop rosettes in the dry valleys, shorter foliage above
   // the snow line. The bearing points stay inside the window boxes.
   if(position.z>3.355 && abs(position.x)>1.56 && !(uv.x>.985 && abs(uv.y-.07)<.001) && position.y<1.965 && position.y>.52){
    float dry=(paneIndex==2.||paneIndex==5.) ? 1. : (paneIndex==6. ? .73 : 0.);
    if(position.z>3.536 || position.y>1.27 || position.y<.99)
     transformed.y=mix(position.y,1.27+(position.y-1.27)*.57,dry);
    #ifdef USE_COLOR
     if(vColor.g>vColor.r && vColor.g>vColor.b)vColor.rgb=mix(vColor.rgb,vec3(.35,.46,.27),dry*.7);
    #endif
   }
   // Rook’s barometer. Only the enamel pointer rotates about the brass pin.
   if(paneIndex==5. && abs(uv.x-.979)<.00002 && abs(uv.y-.58)<.00002){
    float angle=.36*min(1.,natureWind)*sin(.76*natureTime);
    vec2 pivot=vec2(0.,6.415);
    transformed.xy=pivot+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy-pivot);
   }
   // Hanging drops on the two Tideglass awnings. UV.y measures the
   // distance below the fixed bead. Reduced motion sets the breeze to zero.
   if(paneIndex==4. && abs(uv.x-.982)<.00002 && uv.y>.609){
    float arm=max(0.,uv.y-.61);
    float swing=.235*min(natureWind,1.)*sin(natureTime*2.26+position.x*2.1);
    transformed.x+=arm*sin(swing);
    transformed.y+=arm*(1.-cos(swing));
   }
   if(uv.x>.985 && abs(uv.y-.3)<.001 && position.y>5.9){
    float angle=.37+sin(natureTime*.83)*min(.89,natureWind);
    transformed.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xz;
   }`);
  s.fragmentShader='uniform float paneIndex; varying vec2 vWash;uniform vec3 roofDye; uniform float natureDay;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    bool paper=vColor.r<.01 && vColor.g>.99 && vColor.b>.99;
    bool painted=vColor.r>.99 && vColor.g<.01 && vColor.b>.99;
    bool pane=painted && vWash.x<.5 && vWash.y<.5;
    bool accent=vWash.x>.985;
    bool roof=vWash.x<.5 && vWash.y>.5;
    if(roof)diffuseColor.rgb=roofDye;
    #ifdef USE_MAP
     float pigment=texture2D(map,vWash).r;
     if(!accent)diffuseColor.rgb*=clamp(1.+(pigment-.56)*(roof?2.32:1.6),.29,2.16);
    #endif
   `).replace('#include <color_fragment>',`
    #include <color_fragment>
    if(vWash.x>1.){
     #ifdef HEARTH_BADGE
      diffuseColor.rgb=texture2D(medallion,vWash-vec2(1.,.7)).rgb*1.6;
     #else
      diffuseColor.rgb=vec3(.98,.63,.23);
     #endif
    }
    if(paper){
     #ifdef HEARTH_PRINT
      diffuseColor.rgb=texture2D(hearthPrint,vec2(vWash.x,(2.+vWash.y)/3.)).rgb*1.24;
     #else
      diffuseColor.rgb=vec3(.87,.67,.35);
     #endif
    }else if(painted){
     #ifdef HEARTH_PRINT
      vec3 ink=texture2D(hearthPrint,vWash*vec2(1.,2./3.)).rgb;
      if(pane&&paneIndex==2.){
       // The same inset UV rectangle on both arches, mirrored east to west.
       vec2 glass=(vWash-vec2(.25,0.))*vec2(8.,4.);
       float band=smoothstep(.45,.5,glass.y+.15*glass.x-.035*sin(glass.x*9.));
       float gleam=1.-smoothstep(.013,.035,abs(glass.x+.41*glass.y-.63));
       vec3 light=mix(vec3(.023,.107,.21),vec3(.105,.39,.56),glass.y)+vec3(.35,.115,.027)*band;
       ink=light*(.81+.43*ink.g)+gleam*vec3(.099,.144,.158);
      }
      diffuseColor.rgb=pane?mix(vec3(.92,.42,.08),ink,natureDay*.96):ink*1.35;
     #else
      diffuseColor.rgb=pane?vec3(.72,.34,.04):vec3(.76,.51,.25);
     #endif
    }
   `).replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*vec3(.085,.081,.10)*(.31+.87*natureDay);
     // Stained lantern glass, with its own pigment rather than a point light.
     if(paneIndex==6. && abs(vWash.x-.977)<.00002 && abs(vWash.y-.433)<.00002)
       outgoingLight+=diffuseColor.rgb*(.31+1.09*(1.-natureDay));
     if(!paper && accent && vWash.x<=1. && abs(vWash.y-.1)<.001 && vColor.r>.36 && vColor.g>.15)
       outgoingLight+=diffuseColor.rgb*(1.-natureDay)*.55;
     if(pane)outgoingLight+=mix(vec3(1.95,.74,.14),diffuseColor.rgb*.44,natureDay);
     if(!paper && accent && vWash.y>.15 && vWash.y<.25)outgoingLight+=vec3(1.,.48,.094)*mix(2.1,.23,natureDay);
     #include <opaque_fragment>`);
 };
 for(const n of obj.children)if(n.isMesh){
  n.material=finish;
  if(n!==shell)n.castShadow=false;
 }
 low.visible=false;
 const detail=obj.getObjectByName('hearth-carving');
 return function update(distance,tier,map){
  const limit=tier==='performance'?20:29;
  const far=distance>limit*(low.visible?.88:1)||map>.4;
  low.visible=far;
  shell.visible=!far;
  if(detail)detail.visible=!far;
  if(room)room.visible=!far;
 };
}

// In doorway coordinates the underside of the beam is 2.76 m up.
// Ease in before the sight ray catches it. Keep the normal wall and floor tests.
export function cottageCamera(architecture){
 const doors=architecture.filter(o=>o.name==='cottage').map(o=>({
  matrix:o.matrix,centre:new Vector3().setFromMatrixPosition(o.matrix),inverse:o.matrix.clone().invert()
 }));
 const aim=new Vector3(),eye=new Vector3(),offset=new Vector3();
 const fade=MathUtils.smoothstep;
 return (target,wanted)=>{
  for(const door of doors){
   if(door.centre.distanceToSquared(target)>81)continue;
   aim.copy(target).applyMatrix4(door.inverse);
   if(aim.z<=-3||aim.z>=6.9||Math.abs(aim.x)>=2.25||aim.y>3.3)continue;
   eye.copy(wanted).applyMatrix4(door.inverse);
   offset.subVectors(eye,aim);
   const facing=fade(offset.z/offset.length(),.70,.95);
   const weight=facing*(1-fade(Math.abs(aim.x),1,2.25))*(1-fade(aim.z,.5,6.9))
    *fade(aim.z,-3,-2)*(1-fade(aim.y,2.45,3.3));
   if(weight===0)continue;
   offset.clampLength(0,3.8);
   eye.addVectors(aim,offset);
   eye.y=Math.min(eye.y,Math.max(aim.y,2.31));
   wanted.lerp(eye.applyMatrix4(door.matrix),weight);
  }
 };
}
