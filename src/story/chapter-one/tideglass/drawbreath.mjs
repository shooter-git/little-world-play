// Tideglass · the Siphon draws air only once the mouth passes through water.
// All effects are local. Simulation, inventory and remote pose packets stay intact.
import * as T from '../../../../vendor/three.module.min.js';
import {OCEAN_RADIUS,waveHeight} from '../../../world/terrain/ocean.mjs';
import {sampleSurface,WORLD_RADIUS} from '../../../world/world-data.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {DRAWBREATH} from './drawbreath-art.mjs';
const V=T.Vector3,M=T.Matrix4;
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>sat(x)**2*(3-2*sat(x));
const cycle=4.72;
const taps=[0,.042,.103,.148,.22,.30,.336,.406,.475,.595,.638,.746,.86,.93,1.09,1.21];

// Filtered air moving through quartz, then short rising bubble resonances.
// The effects bus caches one mono buffer. No audio work on an idle surface.
export function rush(rate){
 const out=new Float32Array(Math.ceil(rate*2.36));
 let seed=76319,low=0,mid=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const air=seed/2147483648-1;
  low+=(air-low)*.023;mid+=(air-mid)*.22;
  const draw=Math.sin(Math.PI*sat(t/.73));
  const plume=Math.sin(Math.PI*sat((t-.81)/1.54));
  out[i]=(mid-low)*(.17*draw*draw+.085*plume)+low*.42*draw;
 }
 for(let i=0;i<taps.length;i++){
  const start=Math.round((.83+taps[i])*rate),hz=370+790*((i*.622)%1);
  for(let j=0;j<.15*rate&&j+start<out.length;j++){
   const t=j/rate;
   out[start+j]+=.086*Math.sin(Math.PI*2*hz*t*(1+1.6*t))*Math.exp(-44*t)*Math.min(1,t*890);
  }
 }
 return out;
}
function mirror(group,rig,clock,light){
 const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:true,side:T.BackSide});
 mat.onBeforeCompile=s=>{
  s.uniforms.surfaceClock=clock;s.uniforms.surfaceLight=light;
  s.vertexShader='uniform float surfaceClock;varying float silver;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec3 point=(modelMatrix*vec4(transformed,1.)).xyz;
   float z=length(point);vec3 n=point/z;
   float swell=sin(point.x*.075+point.z*.06+surfaceClock*.8)*.075+sin(point.y*.14-point.z*.11-surfaceClock*1.15)*.035;
   float h=z-(${OCEAN_RADIUS}+swell);
   vec3 ray=normalize(cameraPosition-point);
   float slant=clamp(dot(n,ray),0.,1.);
   float ripple=sin(125.*h+surfaceClock*3.7)+.56*sin(207.*h-surfaceClock*4.2);
   vec3 reflected=point-2.*h*n+cross(ray,n)*(.002+.012*h)*ripple;
   silver=smoothstep(.001,.022,h)*(1.-smoothstep(.29,.57,h))*(.62-.28*slant)*(.8+.2*ripple);
   silver*=smoothstep(.015,.22,dot(cameraPosition,n)-${OCEAN_RADIUS}-swell);
   silver*=1.-smoothstep(5.,10.,length(cameraPosition-point));
   vec4 mvPosition=viewMatrix*vec4(reflected,1.);
   gl_Position=projectionMatrix*mvPosition;
  `);
  s.fragmentShader='uniform float surfaceLight;varying float silver;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(silver<.02)discard;
   diffuseColor.a*=silver;
   outgoingLight=(outgoingLight*vec3(.67,.85,.94)+vec3(.012,.061,.087))*(.14+.86*surfaceLight);
   #include <opaque_fragment>
  `);
 };
 const pairs=[rig.face,rig.eyes].map(src=>{
  const image=new T.Mesh(src.geometry,mat);
  image.name='Swell · '+src.name;
  image.matrixAutoUpdate=false;image.frustumCulled=false;image.renderOrder=3;
  image.morphTargetInfluences=src.morphTargetInfluences;group.add(image);
  return {src,image};
 });
 return {rig,show(visible){
  for(const {src,image} of pairs){
   image.visible=visible;
   if(visible){src.updateWorldMatrix(true,false);image.matrix.copy(src.matrixWorld);image.matrixWorldNeedsUpdate=true}
  }
 },dispose(){for(const {image}of pairs)image.removeFromParent();mat.dispose()}};
}

export function makeBreath(scene,loader){
 const group=new T.Group();group.name='First breath';scene.add(group);
 const clock={value:0},light={value:1},mouth=new V(),ahead=new V(),up=new V(),side=new V();
 const size=new V(),v=new V(),m=new M(),xyz=[];
 const pockets=Array.from({length:taps.length},()=>({at:new V(),axis:new V(),out:new V(),right:new V(),live:false}));
 const target=new V(),fish=new V();
 // Guide the existing shoal around the head along two open, asymmetric
 // passes. Never yank a fish into a new pose or towards a moving diver.
 function pass(reef,i,t,motion,home,players){
  if(reef.site.region!=='tideglass'||reef.position.distanceToSquared(field.at)>49)return;
  const diver=field.diver;
  fish.fromArray(motion.position);
  for(const p of players)if(p!==diver&&fish.distanceToSquared(target.fromArray(p.position))<25)return;
  const radius=Math.min(WORLD_RADIUS-.53,field.at.length()+.31+.18*i);
  if(radius<WORLD_RADIUS-3.6)return;
  const lane=(i%2?1:-1)*(1.15+.4*Math.sin(t*.79+i*1.68));
  const run=.48+.67*Math.cos(t*.91+i*2.1);
  target.copy(field.at).addScaledVector(field.side,lane).addScaledVector(field.ahead,run).setLength(radius);
  if(radius<WORLD_RADIUS+sampleSurface(v.copy(target).normalize().toArray(xyz))+.64)return;
  target.lerp(v.fromArray(home.position),1-field.strength);
  // The normal player location is between the hips and shoulders. The
  // diver’s face can be another 1.5 m out along the swimming stroke.
  if(fish.distanceToSquared(field.at)<1.04){
   target.subVectors(fish,field.at).addScaledVector(field.side,lane*.32).normalize().multiplyScalar(1.36).add(field.at);
   target.setLength(radius);
  }
  target.toArray(motion.pass??=[0,0,0]);
  return diver;
 }
 const field={at:new V(),ahead:new V(),side:new V(),strength:0,pass};
 let wet=false,phase=0,index=0,image,art,batch,waiting=false,disposed=false,retry=0,silence=0;
 const last=new V();
 async function stream(){
  waiting=true;
  try{
   const model=await loadSculpture(loader,DRAWBREATH,'drawbreath.task');
   const near=model.getObjectByName('sea-lens'),low=model.getObjectByName('sea-lens-low');
   near.material.dispose();low.material.dispose();
   if(disposed){near.geometry.dispose();low.geometry.dispose();return}
   art={near:near.geometry,low:low.geometry};
   const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
   mat.forceSinglePass=true;
   // Use the active lens, including the camera after terrain correction.
   mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
     vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
     vec3 scaleLens=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vec3 upLens=(viewMatrix*instanceMatrix[1]).xyz;
     vec2 top=length(upLens.xy)>.12*scaleLens.y?normalize(upLens.xy):vec2(0.,1.);
     // Preserve a sliver of specular light even in the chase camera.
     float farLens=smoothstep(1.8,7.,-mvPosition.z);
     vec3 pt=transformed*scaleLens*(1.+.46*farLens);
     mvPosition.xyz+=vec3(pt.x*vec2(top.y,-top.x)+pt.y*top,pt.z);
     gl_Position=projectionMatrix*mvPosition;
    `);
   };
   batch=new T.InstancedMesh(art.near,mat,pockets.length);
   batch.name='Siphon · rising silver';batch.count=0;batch.renderOrder=4;
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;
   batch.visible=false;group.add(batch);
  }catch{retry=5}finally{waiting=false}
 }
 function clear(){
  wet=false;phase=index=0;field.strength=0;
  for(const b of pockets)b.live=false;
 }
 function surface(point,t){
  point.toArray(xyz);return OCEAN_RADIUS+waveHeight(xyz,t);
 }
 let atSurface=false;
 function view(camera,small){
  const d=camera.position.distanceToSquared(mouth);
  image?.show(atSurface&&d<110);
  if(batch)batch.geometry=d>(small?13:30)?art.low:art.near;
 }
 function draw(actor,p,camera,dt,t,day,options,small,hidden){
  const swimming=p.mode==='dive'||p.mode==='swim';
  silence=Math.max(0,silence-dt);
  const rig=actor?.rig;
  group.visible=!!(rig?.face&&rig.eyes&&swimming&&!hidden&&!p.departureCabin&&actor.root.visible);
  if(!group.visible){
   if(wet&&(!swimming||p.mode!=='dive'||p.departureCabin))clear();
   return null;
  }
  if(!batch&&!waiting&&loader&&(retry-=dt)<=0)void stream();
  const quiet=options.reducedMotion;
  rig.head.updateWorldMatrix(true,false);
  mouth.set(0,-.069,.138).applyMatrix4(rig.head.matrixWorld);
  const depth=surface(mouth,t)-mouth.length();
  if(image?.rig!==rig){image?.dispose();image=mirror(group,rig,clock,light);clear()}
  light.value=day;clock.value=t;
  atSurface=depth<.36&&depth>-.38;view(camera,small);
  if(batch){batch.visible=false;batch.count=0}
  if(mouth.distanceToSquared(last)>16)clear();
  last.copy(mouth);
  if(p.mode!=='dive'||depth<(wet?.055:.12)){if(wet)clear();return null}
  if(!wet){
   phase=0;wet=true;index=0;
   if(!silence){options.knock?.(rush,1,'siphon-inhale');silence=2.36}
  }
  up.copy(mouth).normalize();
  ahead.set(0,0,1).transformDirection(rig.head.matrixWorld);
  side.crossVectors(up,ahead).normalize();
  phase+=dt;
  if(phase>=cycle){phase%=cycle;index=0;for(const b of pockets)b.live=false}
  const blow=phase-.83;
  const pulse=ease((blow+.13)/.22)*(1-ease((blow-1.04)/.39));
  if(!quiet){
   rig.face.morphTargetInfluences[2]-=.95*pulse;
   rig.eyes.morphTargetInfluences[1]=Math.max(rig.eyes.morphTargetInfluences[1],.85*Math.exp(-((phase-.24)**2)/.008));
  }
  while(index<taps.length&&blow>=taps[index]){
   const b=pockets[index];
   b.live=true;b.axis.copy(up);b.out.copy(ahead);b.right.copy(side);
   b.at.copy(mouth).addScaledVector(ahead,.016);
   index++;
  }
  field.at.copy(mouth);field.ahead.copy(ahead).projectOnPlane(up).normalize();field.side.copy(side);
  field.diver=p;field.strength=ease((phase-.52)/.86)*(1-ease((phase-3.08)/1.64));
  if(batch){
   let count=0;
   for(let i=0;i<pockets.length;i++){
    const b=pockets[i];
    if(!b.live)continue;
    const a=blow-taps[i];
    if(a>3.1){b.live=false;continue}
    if(quiet&&i%5||small&&i%3===2)continue;
    const h=i*2.39996,w=.5+.5*Math.cos(4.41*i);
    const flow=1-Math.exp(-6*a);
    v.copy(b.at).addScaledVector(b.out,(.385+.062*Math.cos(h))*flow)
     .addScaledVector(b.axis,(.59+.32*w)*a*(1-.66*Math.exp(-5*a)))
     .addScaledVector(b.right,flow*(.078*Math.sin(h)+.089*a*Math.sin(h*.8)+.021*Math.sin(9*a+h)));
    const gap=surface(v,t)-v.length();
    if(gap<.009){b.live=false;continue}
    const radius=(.018+.032*w)*ease((a+.01)/.092)*ease(gap/.091)*(1-ease((a-2.46)/.64));
    if(radius<.0006)continue;
    const wobble=quiet?0:.117*Math.sin(a*7+h);
    m.makeBasis(b.right,b.axis,b.out).scale(size.set(radius*(1+wobble),radius*(1-wobble),radius)).setPosition(v);
    batch.setMatrixAt(count++,m);
   }
   batch.count=count;batch.visible=!!count;
   if(count){
    batch.material.color.setScalar(.6+day*1.18);batch.instanceMatrix.needsUpdate=true;
   }
  }
  return field.strength>0&&p.velocity&&v.fromArray(p.velocity).lengthSq()<2.7225?field:null;
 }
 return {group,field,view,update(actor,p,camera,dt,t,day,options,small,hidden){
  return draw(actor,p,camera,dt,t,day,options,small,hidden);
 },dispose(){
  disposed=true;image?.dispose();group.removeFromParent();
  if(batch){batch.dispose();batch.material.dispose();art.near.dispose();art.low.dispose()}
 }};
}
