// The custom surface is loaded only on approach. Vertex pigment keeps the
// drawing readable during a failed image request. Neither trim nor instruments
// retain a material from the shared terrain library.
import * as T from '../../../../vendor/three.module.min.js';
export function makeBindery(){
 const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.69});
 surface.name='Cedar and survey paper';
 surface.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 yardPrint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n yardPrint=uv;');
  s.fragmentShader='varying vec2 yardPrint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
     vec3 sheet=texture2D(map,vMapUv).rgb;
     if(yardPrint.x>.01){
      if(yardPrint.y>.5)diffuseColor.rgb=mix(diffuseColor.rgb,sheet,.88);
      else if(yardPrint.x>.5)diffuseColor.rgb=mix(diffuseColor.rgb,sheet,.46);
      else if(diffuseColor.b>diffuseColor.r*.43){
       diffuseColor.rgb*=.69+sheet.r*.71;
      }else{
       diffuseColor.rgb=mix(diffuseColor.rgb,sheet*vec3(.91,1.31,1.24),.46);
      }
     }
    #endif
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(.185+(yardPrint.x<.01&&yardPrint.y<.01?1.56:0.));
  `);
 };
 let pending,retired=false;
 return {surface,
  dress(root){
   const olds=new Set();
   root.traverse(o=>{
    if(!o.isMesh)return;
    olds.add(o.material);o.material=surface;
   });
   for(const m of olds)if(m!==surface)m.dispose();
   if(!pending&&typeof document!=='undefined'){
    pending=new T.TextureLoader().loadAsync('./assets/bindery.webp').then(map=>{
     if(retired){map.dispose();return;}
     map.flipY=false;map.colorSpace=T.SRGBColorSpace;
     surface.map=map;surface.needsUpdate=true;
    }).catch(()=>{pending=null});
   }
   return pending;
  },
  dispose(){retired=true;surface.map?.dispose();surface.dispose()}
 };
}
