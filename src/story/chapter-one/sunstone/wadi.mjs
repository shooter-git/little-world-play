import * as T from '../../../../vendor/three.module.min.js';
import {BIOMES} from '../../../world/world-data.mjs';
import {brushContact} from '../clover/meadow.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {WADI} from './wadi-art.mjs';

export function gardenFrame(world,ground){
 const n=BIOMES.find(b=>b.id==='sunstone').normal,up=new T.Vector3(...n);
 const north=world.pois.find(p=>p.id==='sunstone-landmark').normal;
 const z=new T.Vector3(...north).projectOnPlane(up).normalize().negate();
 return new T.Matrix4().makeBasis(up.clone().cross(z),up,z).setPosition(...ground.sample(n).position);
}
export function watercourse(frame){
 const v=new T.Vector3(),inv=frame.clone().invert();
 function occupied(points,i=0){
  v.fromArray(points,i).applyMatrix4(inv);
  return Math.abs(v.y)<3&&-v.z>6.05&&-v.z<25.42&&Math.abs(Math.abs(v.x)-2.26)<1.22;
 }
 function lift(point){
  if(!occupied(point))return 0;
  const t=-v.z,x=Math.abs(v.x);
  const basin=t<8,off=x-2.26,angle=Math.atan2(off,t-7.45);
  const edge=basin?Math.hypot(off,t-7.45)-.665-.06*Math.cos(8*angle):
   Math.max(Math.abs(off-.17*Math.sin((t-8)*.73))-.35,t-24.6);
  // Feet meet the submerged bed, with just the sole beneath the surface.
  const height=(basin||off<=0||t>24.6) ? .146 : .207;
  return (.006+(height-.006)*T.MathUtils.smoothstep(edge,-.145,-.012))*(1-T.MathUtils.smoothstep(edge,.18,.36));
 }
 return {occupied,lift};
}
function pigment(map,contacts,clock,leaf){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:.78});
 material.customProgramCacheKey=()=>leaf?'garden-leaf':'garden-rill';
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,contacts.uniforms,{gardenTime:clock});
  s.vertexShader=brushContact+'uniform float gardenTime;varying vec3 bed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float h=max(0.,position.y+.001166*dot(position.xz,position.xz));
   vec3 delta=nearestBoot((modelMatrix*vec4(position,1.)).xyz);
   bed=vec3(position.xz,length(delta));
   ${leaf?`
    float sway=sin(1.9*gardenTime+position.z*1.4+.47*position.x);
    float push=1.-smoothstep(.15,1.48,bed.z);
    if(uv.x<.5&&uv.y>.01){push=0.;sway=0.;}
    transformed.xz+=h*(vec2(.039,.013)*sway+push*(delta*mat3(modelMatrix)).xz*.68);
    transformed.y-=h*push*.36;`:`
    if(uv.x<.5&&uv.y>.5&&h>.08)transformed.y+=(h-.08)*.19*sin(6.*gardenTime+position.x*24.);`}
  `);
  s.fragmentShader='uniform float gardenTime;varying vec3 bed;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 ink=vMapUv;
   ${leaf?`
    if(ink.x>.01){vec3 dye=texture2D(map,ink).rgb;diffuseColor.rgb*=ink.y>.5?mix(dye,vec3(.31,.49,.27),.32):dye;}`:`
    if(ink.y>.5){
     float d=length(vec2(abs(bed.x)-2.26,bed.y+7.45));
     float rings=sin(27.*d-5.*gardenTime)*(1.-smoothstep(.15,.73,d));
     rings+=sin(23.*bed.z-7.*gardenTime)*(1.-smoothstep(.12,.96,bed.z));
     ink+=.007*vec2(sin(bed.y*9.+gardenTime)+rings,cos(bed.x*13.-gardenTime));
     vec3 pool=texture2D(map,ink).rgb;
     diffuseColor.rgb*=pool+vec3(.07,.17,.21)+.32*max(0.,rings)+.53*(1.-smoothstep(.07,.24,d));
    }else diffuseColor.rgb*=texture2D(map,ink).rgb;`}
  `);
 };
 return material;
}
export function plantGarden({scene,world,ground,contacts,horizons,groundCover},root,map){
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 const frame=gardenFrame(world,ground),clock={value:0},center=new T.Vector3(0,0,-15).applyMatrix4(frame);
 const {lift,occupied}=watercourse(frame);
 root.name='Dawnwell gardens';root.matrixAutoUpdate=false;root.matrix.copy(frame);
 const water=pigment(map,contacts,clock,false),leaf=pigment(map,contacts,clock,true);
 for(const m of root.children){
  m.material.dispose();m.material=m.name.startsWith('verge')?leaf:water;
  m.receiveShadow=true;m.visible=false;
 }
 const bank=horizons.zones.find(z=>z.root.name==='sunstone banks');
 function reserve(test){
  for(const key of ['aloe','poppy','flowers'])bank?.[key]?.reserve(test);
  groundCover.setCanal(test);
 }
 reserve(occupied);scene.add(root);
 let far=false;
 return {lift,update(pos,time,mapBlend,diving,reduced,tier){
  const d=pos.distanceToSquared(center);
  root.visible=mapBlend<.14&&!diving&&d<105**2;
  if(!root.visible)return;
  far=d>((tier==='performance'?30:43)+(far?-3:2))**2;
  for(const mesh of root.children)mesh.visible=mesh.name.endsWith('-far')===far;
  clock.value=reduced?0:time;
 },dispose(){
  reserve(null);scene.remove(root);water.dispose();leaf.dispose();map.dispose();
  for(const m of root.children)m.geometry.dispose();
 }};
}
export async function irrigate(options){
 const root=await loadSculpture(options.loader,WADI,'wadi.task');
 let map;
 try{
  if(options.closed())return;
  map=await new T.TextureLoader().loadAsync('./assets/wadi.webp');
  if(!options.closed())return plantGarden(options,root,map);
 }finally{
  if(!root.parent){
   map?.dispose();
   for(const m of root.children){m.geometry.dispose();m.material.dispose();}
  }
 }
}
