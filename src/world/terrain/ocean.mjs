import * as THREE from '../../../vendor/three.module.min.js';
import {WORLD_RADIUS,sampleSurface} from '../world-data.mjs';
export const OCEAN_RADIUS=WORLD_RADIUS+.015;
// Aven's sea is a single transparent draw. Keep the original order of
// overlapping faces (including both sides of a wave at the waterline).
// Compact only the index buffer, and only when the set of tiles changes.
function oceanView(geometry){
 const attr=geometry.index.setUsage(THREE.DynamicDrawUsage),indices=attr.array,original=indices.slice();
 const position=geometry.attributes.position,point=new THREE.Vector3();
 const stride=geometry.parameters.widthSegments+1,columns=(stride-1)/8;
 const cells=[],bins=[],runs=[];
 // The first corner identifies a bin. Bound all three corners, including
 // the shared vertices at the seam and the single triangles at the poles.
 let previous;
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],id=Math.floor(a/(stride*8))*columns+Math.floor((a%stride)/8);
  let cell=bins[id];
  if(!cell){
   cell=bins[id]={box:new THREE.Box3(),sphere:new THREE.Sphere(),visible:true};
   cells.push(cell);
  }
  if(cell!==previous){
   runs.push({cell,start:i,end:i});
   previous=cell;
  }
  runs[runs.length-1].end=i+3;
  for(let j=i;j<i+3;j++)cell.box.expandByPoint(point.fromBufferAttribute(position,indices[j]));
 }
 for(const cell of cells){
  const b=cell.box.getBoundingSphere(cell.sphere);
  // Both terms in oceanSwell can peak together. Include 1 cm for roundoff.
  b.radius+=.075+.035+.01;
  const d=b.center.length();
  cell.axis=b.center.clone().normalize();
  cell.arc=Math.asin(b.radius/d);
  cell.outer=d+b.radius;
 }
 const view=new THREE.Frustum(),matrix=new THREE.Matrix4(),eye=new THREE.Vector3();
 let core=-1;
 return function update(camera,innerRadius){
  // Called from scene.onBeforeRender after the active lens matrices update.
  // The opaque terrain encloses this sphere, even below the deepest trench.
  if(core!==innerRadius){
   core=innerRadius;
   for(const cell of cells){
    const arc=Math.acos(core/cell.outer)+cell.arc;
    cell.cos=Math.cos(arc);cell.sin=Math.sin(arc);
   }
  }
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const d=eye.setFromMatrixPosition(camera.matrixWorld).length();
  const horizon=camera.isPerspectiveCamera&&d>core&&core>0;
  if(horizon)eye.multiplyScalar(1/d);
  const c=horizon?core/d:0,s=Math.sqrt(1-c*c);
  let changed=false;
  for(const cell of cells){
   const hit=(!horizon||eye.dot(cell.axis)>=c*cell.cos-s*cell.sin)&&view.intersectsSphere(cell.sphere);
   if(cell.visible!==hit){changed=true;cell.visible=hit;}
  }
  if(!changed)return;
  let count=0;
  for(const run of runs)if(run.cell.visible){
   for(let j=run.start;j<run.end;j++)indices[count++]=original[j];
  }
  geometry.setDrawRange(0,count);
  if(count){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count);attr.needsUpdate=true;
  }
 };
}
const WAVE_GLSL='float oceanSwell(vec3 p,float t){return sin(p.x*.075+p.z*.06+t*.8)*.075+sin(p.y*.14-p.z*.11-t*1.15)*.035;}';
export function waveHeight(p,time){return Math.sin(p[0]*.075+p[2]*.06+time*.8)*.075+Math.sin(p[1]*.14-p[2]*.11-time*1.15)*.035;}
export const WATER_VERTEX=`#include <fog_pars_vertex>
attribute float seaDepth;uniform float time;varying float vSeaDepth;varying vec3 vWorld;
${WAVE_GLSL}
void main(){vSeaDepth=seaDepth;vec3 n=normalize(position);float swell=oceanSwell(position,time);vec3 p=position+n*swell*smoothstep(.15,2.,seaDepth);vWorld=(modelMatrix*vec4(p,1.)).xyz;vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
export const WATER_FRAGMENT=`#include <fog_pars_fragment>
#ifdef PAINTED_WATER
uniform sampler2D wash;
#endif
uniform vec3 lanternPositions[4];uniform vec3 lanternColors[4];uniform float lanternPower[4];uniform float lanternRange[4];uniform float time;uniform vec3 sunDirection;uniform float daylight;varying float vSeaDepth;varying vec3 vWorld;
${WAVE_GLSL}
void main(){
// Transparent water does not write depth. Its far, submerged face must not
// paint through the near surface when the camera is above the ocean.
// Keep the underside for an actually submerged camera, including wave height.
if(!gl_FrontFacing&&length(cameraPosition)>${OCEAN_RADIUS}+oceanSwell(cameraPosition,time))discard;
vec3 up=normalize(vWorld),view=normalize(cameraPosition-vWorld);float depth=max(vSeaDepth,0.);float lit=smoothstep(-.16,.12,dot(up,sunDirection));
vec3 gradient=vec3(.075,0.,.06)*cos(vWorld.x*.075+vWorld.z*.06+time*.8)*.075+vec3(0.,.14,-.11)*cos(vWorld.y*.14-vWorld.z*.11-time*1.15)*.035;
gradient+=vec3(.35,.12,.4)*cos(dot(vWorld,vec3(.35,.12,.4))+time*1.7)*.026;
float rangeToEye=length(cameraPosition-vWorld);
float nearField=1.-smoothstep(12.,58.,rangeToEye);
vec2 capillary=sin(vec2(dot(vWorld,vec3(1.77,.68,-1.2))+time*2.2,dot(vWorld,vec3(2.1,-1.43,1.17))-time*1.5));
// Weight the three planes by the local radial normal. A projection
// approaching edge-on fades out before it stretches into stripes.
float trough=0.,crest=0.;
#ifdef PAINTED_WATER
vec3 weight=up*up;
weight*=weight;weight/=dot(weight,vec3(1.));
// A long offshore swell shifts the short strokes without locking their
// repeats to each other. Keep the existing three texture samples.
// Shear the weave in world space and stagger the three periods. Off-axis
// drift breaks up the straight bands without extra samples or UV seams.
vec3 st=vWorld*vec3(.087,.119,.102)+vWorld.zxy*vec3(.016,-.024,.019)
       +vec3(.016,-.008,.023)*time;
vec3 drift=sin(vWorld.zxy*.26+vWorld.yzx*.19+time*.27);
st+=.124*drift+.065*drift.yzx+.035*gradient;
vec3 paint=vec3(texture2D(wash,st.yz).r,
                texture2D(wash,st.zx).r,
                texture2D(wash,st.xy).r)-.56;
float ink=dot(weight,paint)+.012;
// Only individual whitecaps in a gust catch full light. Modulate the
// rest with the broad cross-swell rather than repeating a bright motif.
float gust=.54+.46*dot(drift.zxy,weight);
crest=smoothstep(.052,.169,ink)*nearField*(.22+.78*gust);
trough=clamp(ink*3.2,-.28,.27)*nearField;
gradient+=(paint*weight).yzx*(.47*nearField);
capillary*=.53;
#endif
gradient+=vec3(capillary,capillary.x*capillary.y)*(.029*nearField);
// Damp high-angle reflection bands where grazing ripples fall below
// a pixel. The same analytic swell still moves the board and the shore.
vec3 n=normalize(up-(gradient-up*dot(gradient,up))*(.63+1.67*nearField));float fresnel=.025+.975*pow(1.-max(dot(n,view),0.),5.);
float ripple=sin(dot(vWorld,vec3(.44,.17,.29))+time)*sin(dot(vWorld,vec3(-.19,.36,.27))-time*.73);
vec3 shallow=vec3(.032,.57,.445),deep=vec3(.004,.067,.163);vec3 water=mix(shallow,deep,smoothstep(.3,11.,depth));water*=.93+ripple*.075*nearField;water+=vec3(.008,.106,.095)*exp(-abs(depth-4.)*.45);
float sunUp=max(dot(up,sunDirection),0.);vec3 reflection=mix(vec3(.025,.044,.09),vec3(.27,.48,.66),lit);reflection=mix(reflection,vec3(.57,.66,.69)*(.12+lit*.88),pow(1.-abs(dot(up,reflect(-view,n))),3.)*.42);
water*=1.+trough;
vec3 color=mix(water*(.13+lit*.78+sunUp*.2),reflection,fresnel*.75);
color+=vec3(.23,.49,.45)*crest*(.056+.59*lit);
float sparkle=pow(max(dot(reflect(-sunDirection,n),view),0.),160.);float glimmer=smoothstep(.84,1.,capillary.x*capillary.y)*nearField;
color+=vec3(1.,.85,.62)*(sparkle*1.7+glimmer*pow(sparkle,.25))*sunUp;
float moonGlint=max(dot(reflect(sunDirection,n),view),0.);
color+=vec3(.23,.39,.56)*pow(moonGlint,95.)*(1.-lit);
// The bright rim follows the actual depth isoline. A second swash
// approaches the rim from seaward, breaks, then loses its white tips.
float edge=vSeaDepth+.066*trough+.012*capillary.x;
float shore=1.-smoothstep(.05,1.9,depth);
float swell=sin(.57*dot(vWorld,vec3(.67,-.45,.92))+time*1.19+ripple*.55);
float moving=edge+.021*swell-.033;
float rim=1.-smoothstep(.012,.046,abs(moving));
float curl=sin(edge*13.8+time*1.44+.89*ripple+.91*swell+trough*2.);
float foam=shore*(.073+.28*crest+.56*rim+.48*smoothstep(.68,.992,curl)*(.58+.42*capillary.y));
foam=clamp(foam,0.,.89)*nearField;
vec3 pearl=vec3(.87,.98,.93)*(.085+.915*lit);
color=mix(color,pearl,foam);
float alpha=mix(.47,.94,smoothstep(.29,6.,depth))+fresnel*.10+foam*.35;
// The air-side Fresnel reflection is not valid when seen from beneath.
// A submerged ray terminates at this surface instead of revealing sky meshes.
if(!gl_FrontFacing){
 // A ripple bends the edge of the sky window. Outside it the water
 // mirrors the reef. Use the same painted ridges as the sunlit face.
 float incidence=dot(-view,n);
 float windowLight=smoothstep(.60,.76,incidence+.053*trough);
 vec3 ray=normalize(up+.76*(sunDirection-up*dot(up,sunDirection)));
 float glint=clamp(dot(-view,ray)+.49*dot(n-up,view),0.,1.);
 float streak=clamp(.25+.36*ripple+trough+.6*crest,0.,1.);
 vec3 glass=mix(vec3(.011,.065,.105),vec3(.012,.44,.49),lit);
 vec3 transmission=glass*(.54+.55*streak+.19*crest);
 transmission+=windowLight*(glass*.39+vec3(.065,.13,.10)*lit);
 transmission+=vec3(1.,.93,.58)*lit*windowLight*(.2+1.6*streak)*pow(glint,24.);
 float absorption=1.-exp(-rangeToEye*.053);
 color=mix(transmission,vec3(.007,.034,.045),absorption);
 alpha=1.;
}
for(int i=0;i<4;i++){vec3 delta=lanternPositions[i]-vWorld;float d=max(length(delta),.5);vec3 L=delta/d;float attenuation=pow(clamp(1.-pow(d/max(lanternRange[i],.1),4.),0.,1.),2.)/(d*d);color+=lanternColors[i]*lanternPower[i]*attenuation*(.012*max(dot(gl_FrontFacing?n:-n,L),0.)+.03*pow(max(dot(reflect(-L,n),view),0.),48.));}
gl_FragColor=vec4(color,gl_FrontFacing?clamp(alpha,.30,.96):1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
export function createOcean(wash=null){const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),lanternPositions:{value:Array.from({length:4},()=>new THREE.Vector3())},lanternColors:{value:Array.from({length:4},()=>new THREE.Vector3())},lanternPower:{value:new Float32Array(4)},lanternRange:{value:new Float32Array(4)},time:{value:0},sunDirection:{value:new THREE.Vector3(1,1,1).normalize()},daylight:{value:1}};const material=new THREE.ShaderMaterial({uniforms,fog:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:WATER_VERTEX,fragmentShader:WATER_FRAGMENT});if(wash){
 wash.wrapS=wash.wrapT=THREE.MirroredRepeatWrapping;
 wash.needsUpdate=true;uniforms.wash={value:wash};material.defines.PAINTED_WATER=1;
}
const geometry=new THREE.SphereGeometry(OCEAN_RADIUS,256,128),depth=[];const n=new THREE.Vector3();for(let i=0;i<geometry.attributes.position.count;i++){n.fromBufferAttribute(geometry.attributes.position,i).normalize();depth.push(-sampleSurface(n.toArray()));}geometry.setAttribute('seaDepth',new THREE.Float32BufferAttribute(depth,1));
// Preserve the complete coastal ring. Skip faces buried inland, keeping
// an extra ring of neighbours for the coarser ocean triangulation.
const index=geometry.index.array,visible=new Uint8Array(depth.length),water=[];
for(let i=0;i<index.length;i+=3){
 const a=index[i],b=index[i+1],c=index[i+2];
 if(Math.max(depth[a],depth[b],depth[c])>=-1)visible[a]=visible[b]=visible[c]=1;
}
for(let i=0;i<index.length;i+=3){
 const a=index[i],b=index[i+1],c=index[i+2];
 if(visible[a]||visible[b]||visible[c])water.push(a,b,c);
}
geometry.setIndex(water);
// Each ray has exactly one visible side. The fragment shader discards
// the far surface from above water and keeps the inside from below.
material.forceSinglePass=true;
const mesh=new THREE.Mesh(geometry,material);mesh.name='Depth-coloured ocean and moving shorebreak';mesh.renderOrder=2;return {mesh,uniforms,update:oceanView(geometry)};}

export function setOceanLanterns(uniforms,lights=[]){for(let i=0;i<4;i++){const light=lights[i];uniforms.lanternPower.value[i]=light?.intensity||0;uniforms.lanternRange.value[i]=light?.distance||13;if(light){uniforms.lanternPositions.value[i].copy(light.position);uniforms.lanternColors.value[i].set(light.color.r,light.color.g,light.color.b);}}}
