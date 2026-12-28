import {DoubleSide,MeshStandardMaterial} from '../../../vendor/three.module.min.js';
import {HAVENS,PAINT} from './havens-art.mjs';
import {loadSculpture} from '../../rendering/packed-sculpture.mjs';
import {unpackPigment} from '../../characters/atelier-cloth.mjs';

async function pigment(){
 const res=await fetch('./assets/stream/'+PAINT+'.task');
 if(!res.ok)throw Error('Havens pigments unavailable');
 const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const paint=unpackPigment(data,384);
 paint.name='Shell limestone, cedar, reef enamel and signal glass';
 return paint;
}

function finish(paint,signal,wave){
 const material=new MeshStandardMaterial({map:paint,vertexColors:true,side:DoubleSide,roughness:.685,metalness:.094});
 material.customProgramCacheKey=()=>'havens-'+!!paint;
 material.onBeforeCompile=s=>{
  s.uniforms.signal=signal;
  s.uniforms.tideFront=wave;
  const vary='varying vec2 cell; varying float tideHeight;\n';
  s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncell=uv;tideHeight=position.y+2.24*step(.5,uv.x)*step(.5,uv.y);');
  s.fragmentShader='uniform float signal,tideFront;\n'+vary+s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    diffuseColor.rgb*=.59+.83*texture2D(map,vMapUv).r;
   #endif
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.083,.081,.092);
   if(cell.x>.5&&cell.y>.5)outgoingLight+=signal*diffuseColor.rgb;
   if(tideFront>-2.){
    float lit=smoothstep(tideHeight-.4,tideHeight+.3,tideFront);
    if(cell.x>.5&&cell.y>.5)outgoingLight*=.32+.68*lit;
    else if(cell.y>.5)outgoingLight+=lit*vec3(.04,.21,.17)*diffuseColor.g;
   }
   if(tideFront>0.){
    float crest=1.-smoothstep(.02,.78,abs(tideHeight-tideFront));
    outgoingLight+=vec3(.44,1.19,.92)*crest*(.38+diffuseColor.g);
   }
   #include <opaque_fragment>
  `);
 };
 return material;
}

export async function loadHavens(loader,sites){
 const art=await loadSculpture(loader,HAVENS,'havens.task');
 const paint=await pigment().catch(()=>null),parts=art.children.slice();
 const plans=[];
 for(const item of sites){
  const root=item.obj,id=item.poi.region;
  const far=[root.getObjectByName(id+'-outer'),root.getObjectByName('crown-'+id),root.getObjectByName(id+'-rotor')];
  const pivot=far[2].parent;
  const near=[art.getObjectByName(id+'-inner'),art.getObjectByName(id+'-detail')];
  const wave=pivot.wave={value:-3};
  const mat=finish(paint,pivot.signal,wave);
  if(id==='ember'){
   far.push(root.getObjectByName('ember-sock-far'));
   near.push(art.getObjectByName('ember-sock'));
   near[2].position.copy(far[3].position);
  }
  for(const mesh of near){
   mesh.material.dispose();mesh.material=mat;
   mesh.receiveShadow=true;mesh.castShadow=true;
   mesh.userData.noSight=true;
  }
  plans.push({item,root,near,far,pivot,mat});
 }
 return {art,install(){
  for(const {item,root,near,far,pivot} of plans){
   root.add(near[0]);pivot.add(near[1]);
   if(near.length>2){root.add(near[2]);pivot.socks.push(near[2]);}
   for(const mesh of near){
    mesh.visible=false;
    if(item.casters){mesh.castShadow=item.shadowed;item.casters.push(mesh);}
   }
   item.garden=(distance,tier,map)=>{
    const low=map>.3||distance>(tier==='performance'?28:37)*(far[0].visible?.86:1);
    if(low===far[0].visible)return;
    for(const o of near)o.visible=!low;
    for(const o of far)o.visible=low;
   };
  }
 },dispose(){
  for(const mesh of parts)mesh.geometry.dispose();
  for(const {mat} of plans)mat.dispose();
  paint?.dispose();
 }};
}
