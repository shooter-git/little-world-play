// The near court is a separate flight-only stream. Keep the original socket
// hierarchy with the far silhouette so a failed detail request remains usable.
import {TextureLoader,SRGBColorSpace} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SALTWAKE} from './saltwake-art.mjs';
export async function loadSaltwake(loader,assets){
 const load=file=>loadSculpture(loader,SALTWAKE[file],file);
 const jobs=[
  load('aster-shore.task').then(root=>assets.set('aster-shore',root)),
  load('shore-receiver.task').then(root=>assets.set('shore-receiver',root)),
  load('saltwake.task').catch(()=>null),
  new TextureLoader().loadAsync('./assets/stream/'+SALTWAKE.stone+'.webp').catch(()=>null)
 ];
 const [, ,detail,paint]=await Promise.allSettled(jobs);
 const shore=assets.get('aster-shore'),receiver=assets.get('shore-receiver');
 const court=detail.value?.getObjectByName('court'),map=paint.value;
 if(court&&shore)shore.getObjectByName('aster-shore').add(court);
 else if(court){court.geometry.dispose();court.material.dispose()}
 if(!shore||!receiver){map?.dispose();throw Error('Missing shore or receiver')}
 if(map){map.flipY=false;map.colorSpace=SRGBColorSpace}
 for(const root of [shore,receiver])root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  // The shelf and lamp share a glTF material in the archive.
  if(mesh.name==='tide-case'||mesh.name==='tide-glass')mesh.visible=false;
  if(mesh.name==='saltwake-far'||mesh.name==='tide-glass')mesh.material=mesh.material.clone();
  const apron=mesh.name==='court'||mesh.name==='saltwake-far';
  mesh.material.map=map;
  mesh.material.roughness=mesh.name==='mending' ? .49 : .84;
  mesh.material.emissive.setRGB(.072,.076,.089);
  mesh.material.emissiveMap=map;
  mesh.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance*=vColor.rgb;
    float seam=smoothstep(.41,.74,min(vColor.g,vColor.b)-vColor.r);
    totalEmissiveRadiance+=seam*vec3(.022,.52,.48);
   `);
   if(apron){
    shader.vertexShader='varying vec3 paving;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n paving=position;');
    shader.fragmentShader='varying vec3 paving;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(abs(paving.y)<.025){
      vec2 p=paving.xz;
      vec2 leg=vec2(abs(p.x)-4.65,p.y+6.);
      vec2 cup=p-vec2(-4.,-2.);
      vec2 pair=vec2(p.x<0.?p.x+7.:p.x-8.,p.y+7.);
      vec2 edge=vec2(abs(p.x)-9.,p.x<0.?p.y+2.:p.y-4.);
      vec2 ledge=vec2(abs(p.x)-8.,p.y-(p.x<0.?4.:6.));
      float boulder=min(min(dot(edge,edge),dot(pair,pair)),dot(ledge,ledge)+1.36);
      float shade=min(smoothstep(.1,2.21,dot(cup,cup)),smoothstep(.41,4.,dot(leg,leg)));
      shade=min(shade,smoothstep(.8,7.7,boulder));
      vec2 castOffset=(cup-vec2(.29,.24))*vec2(.91,1.15);
      shade*=.62+.38*smoothstep(.54,1.29,dot(castOffset,castOffset));
      outgoingLight*=mix(vec3(.21,.24,.33),vec3(1.),shade);
     }
     #include <opaque_fragment>`);
   }
  };
  mesh.material.customProgramCacheKey=()=>apron?'saltwake-court-2':'saltwake-metal-2';
 });
}
export function frameSaltwake(shore,receiver,eye){
 const dock=shore.getObjectByName('court'),close=receiver.getObjectByName('listening');
 const show=!!dock && eye.distanceToSquared(shore.position)<(dock.visible?34*34:29*29);
 if(dock)dock.visible=show;
 shore.getObjectByName('mending').visible=show;
 shore.getObjectByName('saltwake-far').visible=!show;
 close.visible=eye.distanceToSquared(receiver.position)<(close.visible?23*23:19*19);
 receiver.getObjectByName('listening-far').visible=!close.visible;
}
