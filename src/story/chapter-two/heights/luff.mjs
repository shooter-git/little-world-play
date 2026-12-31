// Copperwind's rigging. All distances are local metres. Only the shared
// heights state can clear the route. A partial pull just moves the hardware.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {LUFF} from './luff-art.mjs';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>x*x*(3-2*x);
export async function loadRigging(loader,oak,prepare){
 const kit=await loadSculpture(loader,LUFF,'luff.task');
 // Keep the grain and oxidation but let vertex pigment carry the value.
 const timber=oak.clone();
 timber.color.set(0xffffff);
 timber.customProgramCacheKey=()=> 'copperwind-timber-1';
 timber.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,.52);
   #endif
  `);
 };
 const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98});
 const wind={value:0},gather={value:0},gust={value:0};
 cloth.customProgramCacheKey=()=> 'copperwind-pleats-1';
 cloth.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind,gather,flutter:gust});
  s.vertexShader='uniform float wind, gather, flutter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float u=clamp((position.x+2.77)/5.54,0.,1.);
   float loose=clamp((2.25-position.y)*.54,0.,1.);
   float wave=u*12.6+wind+loose*.8;
   float folded=sin(u*63.+loose*.3);
   transformed.x=mix(position.x,2.16+u*.62,gather);
   transformed.z+=loose*flutter*(sin(wave)+.34*sin(2.*wave));
   transformed.z+=gather*(.14*folded+.09);
   transformed.y+=loose*(.13*gather+flutter*.28*cos(wave));
  `);
 };
 const sets={},geometries=new Set();
 const dispose=()=>{
  for(const geo of geometries)geo.dispose();
  cloth.dispose();timber.dispose();
  for(const set of Object.values(sets))set.root.removeFromParent();
 };
 try{
  kit.traverse(o=>{
   if(!o.isMesh)return;
   geometries.add(o.geometry);o.material.dispose();o.material=o.name.startsWith('bunting')?cloth:timber;
   o.receiveShadow=true;
   if(o.name.startsWith('drawspan'))o.geometry.translate(0,0,-2);
   if(o.material===cloth)o.frustumCulled=false;
  });
  for(const [site,parts] of [['screen',['stays','bunting','eye']],['bridge',['landing','drawspan','drop']]]){
   const root=new T.Group();root.name='luff-'+site;
   const nodes=parts.map(name=>{
    const obj=kit.getObjectByName(name),proxy=kit.getObjectByName(name+'-bank');
    if(!obj||!proxy)throw Error('Missing Copperwind part '+name);
    root.add(obj);
    return {obj,near:obj.geometry,far:proxy.geometry};
   });
   const [,piece,catcher]=nodes.map(n=>n.obj);
   if(site==='bridge')piece.position.z=2;
   sets[site]={root,nodes,piece,catcher,opened:null,active:false,phase:0,handle:0};
  }
  // Both roots use the same programs and house paint.
  await prepare(sets.screen.root);
 }catch(e){dispose();throw e}
 const local=new T.Vector3(),focus=new T.Vector3();
 return {dispose,sets,
  update(site,range,time,reduced,done,field){
   if(timber.map!==oak.map){timber.map=oak.map;timber.needsUpdate=true}
   const r=sets[site],screen=site==='screen',now=performance.now();
   const inReach=range<65*65;
   const close=range<(r.close?25:22)**2;
   if(close!==r.close){
    r.close=close;
    for(const n of r.nodes)n.obj.geometry=close?n.near:n.far;
   }
   if(!inReach){r.active=false;return}
   if(r.opened!==done){
    r.opened=done;r.start=now;
    r.phase=done&&(!r.active||reduced)?1:0;
   }
   r.active=true;
   if(done&&r.phase<1)r.phase=reduced||!field&&range<2.25?1:clamp((now-r.start)/(screen?810:920));
   const pull=field?.releaseSite==='ridge-'+site?field.releasePull:0;
   r.handle=done?1:pull;
   if(screen){
    gather.value=smooth(r.phase);
    wind.value=time*3.9;gust.value=reduced?0:.105-.06*gather.value;
    // Lift off the horn, then carry the slack across with the leading seam.
    r.catcher.position.set(gather.value*4.93,.33*r.handle,.04*r.handle);
   }else{
    r.piece.rotation.x=-1.2*(1-smooth(r.phase));
    r.catcher.position.y=-.51*r.handle;
   }
  },
  frame(site,lens,box,W,H){
   const r=sets[site],screen=site==='screen';
   if(!r.active||!r.root.parent?.visible)return;
   r.root.updateWorldMatrix(true,false);
   const mat=r.root.matrixWorld;
   // Follow the release into a wider view so the opened route is legible.
   const t=smooth(r.phase);
   if(screen){
    lens.position.set(-2.21+2.6*t,1.35+.53*t,.73+5.5*t);
    focus.set(-2.88+2.88*t,1.08+.15*t,-.47-.33*t);
    local.set(-2.95,1.024+.33*r.handle,-.38+.04*r.handle);
   }else{
    lens.position.set(.54-.88*t,1.39+1.03*t,-.26-2.83*t);
    focus.set(1.36-1.36*t,.90-.64*t,1.17+1.85*t);
    local.set(1.39,1.11-.51*r.handle,1.086);
   }
   lens.position.applyMatrix4(mat);lens.up.set(0,1,0).transformDirection(mat);
   focus.applyMatrix4(mat);lens.lookAt(focus);
   const span=(screen?1.62:1.83)+t*(screen?5.95:3.68);
   const fit=Math.min(box.width/span,box.height/(1.63+t*2.02));
   lens.near=.052;lens.far=380;
   lens.fov=2*Math.atan(H/(2*lens.position.distanceTo(focus)*fit))*180/Math.PI;
   lens.setViewOffset(W,H,(W-box.width)*.5-box.left,(H-box.height)*.5-box.top,W,H);
   lens.updateMatrixWorld();
   local.applyMatrix4(mat).project(lens);
   return {x:(1+local.x)*W/2-box.left,y:(1-local.y)*H/2-box.top,scale:fit};
  }};
}
