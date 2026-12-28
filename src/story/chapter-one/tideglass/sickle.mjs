// Quiet Landing. The island is the original planet mesh, including its tide line.
import * as T from '../../../../vendor/three.module.min.js';
import {tangentBasis,WORLD_RADIUS} from '../../../world/world-data.mjs';
import {COAST} from '../../../world/coast-data.mjs';
import {SICKLE} from './sickle-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {rigWinch} from '../../chapter-two/coast/ratchet-rig.mjs';const V=T.Vector3;
export function mountBeach(source,ground,site,winch,kit){
 const group=new T.Group(),up=new V(...COAST.beach),along=new V(...tangentBasis(COAST.beach,COAST.arch).forward);
 const right=up.clone().cross(along);
 // The landing streams asynchronously between simulation and draw. Keep each
 // duplicate LOD out of the first draw until update has selected a single copy.
 group.visible=false;
 group.name='Quiet Landing';group.matrixAutoUpdate=false;
 group.matrix.makeBasis(right,up,along).setPosition(up.clone().multiplyScalar(WORLD_RADIUS));
 const inverse=group.matrix.clone().invert();
 const m=new T.Matrix4(),pt=new V(),axis=new V(),q=new T.Quaternion(),y=new V(0,1,0),scale=new V(),ray=[];
 // Root on the displayed triangle. Rigid timber stays plumb, ground cover follows the slope.
 function plant(x,z,a,size,slope=false,depth=0){
  axis.set(x,0,z).applyMatrix4(group.matrix).normalize();
  const hit=ground.sample(axis.toArray(ray));
  pt.fromArray(hit.position).applyMatrix4(inverse);pt.y-=depth;
  axis.fromArray(slope?hit.normal:ray).transformDirection(inverse);
  q.setFromUnitVectors(y,axis).multiply(turn.setFromAxisAngle(y,a));
  return m.compose(pt,q,scale.setScalar(size));
 }
 const turn=new T.Quaternion(),paint=new T.MeshStandardMaterial({roughness:.83,vertexColors:true,side:T.DoubleSide});
 const leaf=paint.clone(),clock={value:0};
 leaf.customProgramCacheKey=()=> 'trade-wind';
 leaf.onBeforeCompile=sh=>{
  sh.uniforms.tradeTime=clock;
  sh.vertexShader='uniform float tradeTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float reach=smoothstep(3.6,6.6,position.y);
   float gust=tradeTime+instanceMatrix[3].x*.24+position.z*.52;
   transformed.x+=reach*(.102*sin(gust)+.03*sin(2.3*gust));
   transformed.y+=reach*.048*sin(gust+1.6)*length(position.xz-vec2(2.,0.))*.42;`);
 };
 const originals=[...source.children];
 for(const p of originals)p.material.dispose();
 function single(name,parent=group){
  const o=source.getObjectByName(name);
  o.material=paint;o.receiveShadow=true;parent.add(o);return o;
 }
 const batches=[];
 function batch(name,placements,isLeaf=false){
  const o=new T.InstancedMesh(source.getObjectByName(name).geometry,isLeaf?leaf:paint,placements.length);
  o.name=name;o.receiveShadow=true;
  placements.forEach((a,i)=>o.setMatrixAt(i,plant(...a)));
  o.computeBoundingSphere();o.boundingSphere.radius+=.25;
  batches.push(o);group.add(o);return o;
 }
 const palms=[[-7.42,7.1,-2.71,1.07],[6.95,7.07,-.48,.89],[-8.56,-1.28,.23,.72],[8.62,-3.06,1.66,.86],[-6.17,-7.07,-2.17,.95]];
 const high=batch('windward',palms,true),low=batch('horizon',palms,true);
 const stones=palms.map(([x,z,a,s])=>[x,z,a,s*1.19,true,.08]);
 stones.push([-10.38,7.94,.32,1.24,true,.14],[10.62,5.79,1.48,1.42,true,.16],[4.8,-9.3,.77,1.35,true,.1],[-8.5,-8.46,-.43,1.82,true,.13]);
 const roots=batch('rootbank',stones),banks=batch('headland',stones);
 const flowers=[],shells=[];
 for(let i=0;i<29;i++){
  const a=i*2.4,r=7.3+3.5*Math.sin(i*.34);
  const x=r*Math.sin(a),z=r*Math.cos(a);
  if(z>0&&Math.abs(x)<3)continue;
  flowers.push([x,z,a,.66+.56*Math.abs(Math.sin(i)),true,.055]);
 }
 for(let i=0;i<10;i++){
  const a=(i-5)*.202,r=13.23+.26*Math.cos(i*2.7);
  shells.push([r*Math.sin(a),r*Math.cos(a),i*1.87,.74+.16*Math.sin(i),true,.008]);
 }
 const blooms=batch('saltflower',flowers),wrack=batch('cowries',shells);
 const sign=single('turtle-crossing');
 sign.matrixAutoUpdate=false;sign.matrix.copy(plant(0,0,.32,1));
 const stand=new T.Group();
 stand.matrixAutoUpdate=false;
 const base=new V(...winch.normal),front=along.clone().projectOnPlane(base).normalize();
 stand.matrix.makeBasis(up.clone().cross(along),base,front).setPosition(pt.fromArray(ground.sample(winch.normal).position)).premultiply(inverse);
 group.add(stand);
 const housing=single('capstan',stand),gate=single('floodgate',stand),weight=single('ballast',stand),wheel=single('turnspoke',stand);
 wheel.position.set(1.09,1.31,.465);
 const wind=rigWinch({kit,stand,source,single,wheel,gate,weight,paint,batches});
 // Make a sightline through the gantry on foot. Leave its silhouette intact
 // from the beach and keep the whole mechanism solid while operating it.
 const timber=paint.clone(),focus={value:new V()};
 for(const item of stand.children)if(item.isMesh)item.material=timber;
 timber.customProgramCacheKey=()=> 'landing-gantry';
 timber.onBeforeCompile=sh=>{
  sh.uniforms.quietEye=focus;
  sh.vertexShader='uniform vec3 quietEye;varying vec3 quietRay;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   quietRay=dot(quietEye,quietEye)>0.?(viewMatrix*vec4(quietEye,1.)).xyz:vec3(0.);`);
  sh.fragmentShader='varying vec3 quietRay;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   float t=dot(-vViewPosition,quietRay)/max(.001,dot(quietRay,quietRay));
   if(t>0. && t<1.05){
    vec3 delta=-vViewPosition-t*quietRay;
    float r=length(delta*vec3(1.,.56,1.))/max(t,.34);
    float keep=max(smoothstep(.62,.82,r),smoothstep(.985,1.05,t));
    if(keep<1. && keep<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
   }
   #include <map_fragment>`);
 };
 let sway=0;
 function update(d,raised,dt,reduced,compact,map,preview,hero){
  group.visible=d<112**2&&map<.4;
  if(!group.visible){wind(raised,0,true,null,false);return}
  if(hero&&preview==null&&d<16**2)focus.value.copy(hero).addScaledVector(base,.94);
  else focus.value.set(0,0,0);
  const near=d<((compact?27:34)+(high.visible?4:0))**2;
  high.visible=near;low.visible=!near;
  // The root banks are behind the operating face and fill a few pixels.
  roots.visible=near&&!(compact&&preview!=null);banks.visible=!roots.visible;
  sign.visible=d<46**2;
  stand.visible=d<65**2;
  blooms.visible=wrack.visible=d<24**2;
  high.castShadow=housing.castShadow=near&&(!compact||d<20**2);
  if(!reduced)sway+=dt*1.27;
  clock.value=sway;
  wind(raised,dt,reduced,preview,near);
 }
 const old=site.obj.children.map(o=>[o,o.visible]);
 for(const [o] of old)o.visible=false;
 const dial={};
 function frame(lens,rect,width,height){
  // Project the spindle onto the same centre used for the drag and tap zones.
  wheel.updateWorldMatrix(true,false);
  const size=Math.min(rect.width/5.94,rect.height/5.04,209);
  const x=rect.width*.5+.91*size,y=rect.height*.5+.58*size;
  const distance=5.5,rise=1.04,side=-2.32;
  lens.up.setFromMatrixColumn(stand.matrixWorld,1);
  pt.copy(wheel.position).applyMatrix4(stand.matrixWorld);
  lens.position.copy(pt).addScaledVector(axis.setFromMatrixColumn(stand.matrixWorld,2),distance).addScaledVector(axis.setFromMatrixColumn(stand.matrixWorld,0),side).addScaledVector(lens.up,rise);
  lens.lookAt(pt);
  const fov=360/Math.PI*Math.atan(height/(2*size*Math.hypot(distance,rise,side)));
  const ox=width/2-rect.left-x,oy=height/2-rect.top-y;
  if(lens.fov!==fov||!lens.view||lens.view.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullWidth!==width||lens.view.fullHeight!==height){
   lens.fov=fov;lens.setViewOffset(width,height,ox,oy,width,height);
  }
  dial.x=x;dial.y=y;dial.r=Math.max(32,.84*size);lens.updateMatrixWorld();
  pt.set(.32,0,.391).applyMatrix4(wheel.matrixWorld).project(lens);
  dial.pinX=(1+pt.x)*width*.5-rect.left;dial.pinY=(1-pt.y)*height*.5-rect.top;
  return dial;
 }
 return {group,update,frame,dispose(){
  wind.dispose();group.removeFromParent();
  for(const [o,v] of old)o.visible=v;
  for(const o of originals)o.geometry.dispose();
  for(const b of batches)b.dispose();
  leaf.dispose();paint.dispose();timber.dispose();
 }};
}
export async function loadBeach(loader,...args){
 return mountBeach(await loadSculpture(loader,SICKLE,'sickle.task'),...args);
}
