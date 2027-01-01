// Ember's acoustic hall. The simulation and the field camera keep the
// original local origins. Only the visible working parts change.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {CARILLON,SIROCCO} from './carillon-art.mjs';

const joints={
 entry:{},
 bypass:{link:'arm'},
 tension:{hub:'wheel',pawl:'pawl',weight:'weight',rope:'rope',bar:'needle'},
 phase:{pipes:'comb'},
 response:{gong:'gong',pin:'peg',hammer:'mallet'}
};
export async function loadHall(loader,oak,prepare){
 const [source,ink]=await hallAssets(loader);
 const spill=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 spill.forceSinglePass=true;
 const paint=oak.clone(),glass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 paint.color.set(0xffffff);paint.emissive.set(0xffffff);paint.emissiveIntensity=.165;
 const breath={value:0};
 const chisel=(s,inlay)=>{
  s.uniforms.bellows=breath;
  s.vertexShader='varying vec3 localCut; uniform float bellows;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localCut=position;
   #ifdef USE_COLOR_ALPHA
    transformed.x-=sign(position.x)*(1.-color.a)*bellows;
    vColor.a=1.;
   #endif`);
  s.fragmentShader='varying vec3 localCut;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',inlay?`
   #ifdef USE_MAP
    // The atlas modulates hand-set pigments. Leave unwrapped metal untouched.
    if(vMapUv.x>.001){
     vec3 ink=texture2D(map,vMapUv).rgb;
     // The slate foot uses only the luminance of hammered metal.
     float strength=vMapUv.y<.5?1.64:(vMapUv.x>.5?1.4:1.12);
     if(vMapUv.y<.5 && vMapUv.x>.5 && localCut.y<.61)
      diffuseColor.rgb*=.33+dot(ink,vec3(.76,1.6,.8));
     else diffuseColor.rgb*=ink*strength+vec3(.015);
    }
   #endif
  `:`
   #ifdef USE_MAP
    vec2 cell=floor(vMapUv*2.);
    vec2 plane=localCut.xy+vec2(.879,-.53)*localCut.z;
    vec2 uv=cell*.5+.019+.46*abs(fract(plane*mix(.41,.186,cell.y))*2.-1.);
    vec3 brush=texture2D(map,uv).rgb;
    float value=dot(brush,vec3(.36,.47,.17));
    diffuseColor.rgb*=mix(clamp(.77+brush*.68,.69,1.3),vec3(.49+value*1.17),cell.y);
    if(cell.y>.5 && cell.x<.5 && value>.49 && value<.61){
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.199,.038),.41);
    }
   #endif
  `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 paint.customProgramCacheKey=()=> 'ember-chisel-2';
 // One atlas shared across both distances and the travelling drawer.
 // If offline before the paint arrived, retain the baked vertex pigments.
 const organ=paint.clone();organ.map=null;
 paint.onBeforeCompile=s=>chisel(s,false);
 organ.onBeforeCompile=s=>chisel(s,true);
 organ.customProgramCacheKey=()=> 'sirocco-1';
 const geo=new Set(),retired=new Set(),sets=new Map();
 const dispose=()=>{
  for(const {root,prior,rig,original} of sets.values()){
   root.removeFromParent();
   if(prior)prior.visible=true;
   if(rig)Object.assign(rig,original);
  }
  sets.clear();
  for(const g of geo)g.dispose();
  organ.map?.dispose();organ.dispose();
  paint.dispose();glass.dispose();spill.dispose();
 };
 try{
  if(ink){ink.flipY=false;ink.colorSpace=T.SRGBColorSpace;organ.map=ink;}
  source.traverse(o=>{
   if(!o.isMesh)return;
   geo.add(o.geometry);retired.add(o.material);
   o.material=o.name==='carillon-glass'?glass:o.name==='carillon-lamplight'?spill:/^carillon-(phase|comb|choir)$/.test(o.name)?organ:paint;
   o.receiveShadow=true;
  });
  for(const m of retired)m.dispose();
  await prepare(source);
  for(const [kind,moving] of Object.entries(joints)){
   const entry=kind==='entry',root=new T.Group(),near=new T.Group();
   const part=k=>source.getObjectByName('carillon-'+k).clone();
   const far=part(entry?'silhouette':kind==='phase'?'choir':'case'),parts={};
   near.add(part(entry?'nave':kind));
   if(kind==='response'){
    const roll=part('drum'),pen=part('scribe'),paper=part('paper'),red=part('notch');
    const ink=Array.from({length:4},()=>part('ink'));
    paper.add(...ink,red);
    near.add(part('platen'),roll,pen,paper);
    parts.recorder={roll,pen,paper,ink,red};
   }
   if(kind==='phase')parts.bellows=breath;
   if(entry)near.add(part('glass'),part('lamplight'));
   for(const [joint,name]of Object.entries(moving)){
    parts[joint]=part(name);near.add(parts[joint]);
   }
   root.add(near,far);root.visible=false;
   sets.set(kind,{root,near,far,parts,original:{}});
  }
  return {
   mount(models,chimes,ground){
    for(const {poi,model}of models){
     const set=sets.get(poi.model);
     if(!set)continue;
     if(poi.model==='entry'){
      const patch=set.lamp=set.near.getObjectByName('carillon-lamplight');
      set.grounded=patch.visible=!!ground;
      if(ground){
       const a=patch.geometry.attributes.position,v=new T.Vector3(),direction=[];
       const inverse=model.matrix.clone().invert();
       for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(model.matrix).normalize();
        const radius=ground.radiusAt(v.toArray(direction));
        v.multiplyScalar(radius+.019).applyMatrix4(inverse);
        a.setXYZ(i,v.x,v.y,v.z);
       }
       a.needsUpdate=true;
       patch.geometry.computeBoundingSphere();
      }
     }
     set.prior=model.getObjectByName('heights-'+poi.model);
     set.rig=chimes.get(poi.id);
     for(const [key,m] of Object.entries(set.parts)){
      const old=set.original[key]=set.rig[key];
      if(key==='recorder'||key==='pawl'||key==='bellows'){set.rig[key]=m;continue}
      m.position.copy(old.position);m.rotation.copy(old.rotation);m.scale.copy(old.scale);
      set.rig[key]=m;
     }
     set.prior.visible=false;
     model.add(set.root);
    }
   },
   update(name,distance,active,day=1){
    const set=sets.get(name);
    if(!set)return;
    if(name==='entry'){
     organ.emissiveIntensity=paint.emissiveIntensity=.165+.194*(1-day);
     spill.opacity=(.021+.169*(1-day))*(1-T.MathUtils.smoothstep(distance,22*22,32*32));
     set.lamp.visible=spill.opacity>.001&&set.grounded;
    }
    const threshold=(name==='entry'?34:14)+(set.near.visible?3:0);
    set.root.visible=true;
    set.near.visible=active||distance<threshold*threshold;
    set.far.visible=!set.near.visible;
   },
   dispose
  };
 }catch(e){dispose();throw e}
}

// Start both requests on approach. A missing finish must never block play.
async function hallAssets(loader){
 const [hall,paint]=await Promise.allSettled([
  loadSculpture(loader,CARILLON,'carillon.task'),
  typeof document==='undefined'?null:new T.TextureLoader().loadAsync('./assets/stream/'+SIROCCO+'.webp')
 ]);
 if(hall.status==='rejected'){paint.value?.dispose();throw hall.reason}
 return [hall.value,paint.value];
}
