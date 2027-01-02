import {STAR_WASH} from '../story/chapter-one/star-wash.mjs';
import {HIGH_MOUNTAIN} from './terrain/living-landscape.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {WORLD_RADIUS} from './world-data.mjs';
export const ATMOSPHERE_RADIUS=WORLD_RADIUS+90;
export function atmosphereSegment(origin,direction){const b=origin.reduce((v,x,i)=>v+x*direction[i],0),c=origin.reduce((v,x)=>v+x*x,0)-ATMOSPHERE_RADIUS**2,h=b*b-c;if(h<0)return null;const near=Math.max(0,-b-Math.sqrt(h)),far=-b+Math.sqrt(h);return far>near?[near,far]:null;}
// A miss is an inverted interval. Never use its positive sentinel as a ground hit.
export const SKY_FRAGMENT=`varying vec3 vRay;uniform vec3 sunDirection;uniform float cloudiness;uniform float skyTime,shower;uniform vec3 mountainDirection;
uniform highp sampler3D cloudVolume;
uniform sampler2D cloudBank;uniform float paintedSky,stellarWash;
${STAR_WASH}
float cloudNoise(vec3 p){
 vec3 f=fract(p);
 return textureLod(cloudVolume,(floor(p)+f*f*(3.-2.*f)+.5)/64.,0.).r;
}
float cloudField(vec3 p){return cloudNoise(p)*.48+cloudNoise(p*2.03)*.26+cloudNoise(p*4.11)*.14+cloudNoise(p*8.23)*.08+cloudNoise(p*16.47)*.04;}
vec2 sphere(vec3 o,vec3 d,float r){float b=dot(o,d),h=b*b-dot(o,o)+r*r;if(h<0.)return vec2(1.,-1.);return vec2(-b-sqrt(h),-b+sqrt(h));}
void main(){vec3 ray=normalize(vRay),o=cameraPosition;vec2 hit=sphere(o,ray,${WORLD_RADIUS+90}.);float start=max(0.,hit.x),finish=hit.y;vec2 ground=sphere(o,ray,${WORLD_RADIUS-1}.);if(ground.y>=ground.x&&ground.x>0.)finish=min(finish,ground.x);vec3 color=vec3(.0015,.003,.008);
if(finish>start){float stepSize=(finish-start)/12.,depth=0.;vec3 scatter=vec3(0.);float facing=dot(ray,sunDirection),rayleigh=.75*(1.+facing*facing),mie=pow(max(facing,0.),20.);
for(int i=0;i<12;i++){vec3 p=o+ray*(start+(float(i)+.5)*stepSize);float altitude=max(0.,length(p)-${WORLD_RADIUS}.),density=exp(-altitude/26.)*stepSize*.022;float light=smoothstep(-.16,.12,dot(normalize(p),sunDirection));float extinction=exp(-depth);vec3 blue=mix(vec3(.063,.21,.51),vec3(.37,.45,.52),cloudiness*.7);vec3 sunset=vec3(1.,.43,.16)*pow(1.-abs(dot(normalize(p),sunDirection)),10.)*max(facing,0.);scatter+=extinction*density*(blue*rayleigh*light+sunset*.72+vec3(.006,.012,.026));depth+=density;}
color+=scatter;color+=vec3(1.,.8,.52)*mie*.07*(1.-exp(-depth));}
// Soft multiple-scattering fill keeps the usable flight band in a blue daytime atmosphere.
color+=vec3(.026,.070,.15)*smoothstep(-.16,.12,dot(normalize(o),sunDirection))*clamp((${WORLD_RADIUS+110}.-length(o))/80.,0.,1.);
float elevation=dot(normalize(o),ray);
float horizon=exp(-abs(elevation)*8.)*clamp((${WORLD_RADIUS+105}.-length(o))*.012,0.,1.);
float noon=smoothstep(-.17,.23,dot(normalize(o),sunDirection));
color+=horizon*mix(vec3(.006,.012,.023),vec3(.19,.165,.11),noon);
color+=vec3(.18,.195,.2)*smoothstep(${WORLD_RADIUS+28}.,${WORLD_RADIUS+82}.,length(o))*(1.-smoothstep(${WORLD_RADIUS+90}.,${WORLD_RADIUS+190}.,length(o)))*smoothstep(.04,.65,-elevation)*noon;
// Anchor the moving clouds to local up and the light to the solar orbit.
vec3 north=normalize(o);
vec3 east=cross(north,vec3(0.,1.,0.));
float polar=smoothstep(.015,.15,length(east));
east=normalize(east+vec3(.00001,0.,0.));
float bearing=atan(dot(ray,east),dot(ray,cross(east,north))+.000001);
float u=.18+north.y*.66+north.z*.44+bearing*.31830989+skyTime*.00024;
float v=.22+elevation*(1.23+.22*dot(ray,east));
vec3 wash=paintedStrip(cloudBank,vec2(u,clamp(v,0.,1.)));
float ink=dot(wash,vec3(.42,.48,.10));
float weather=clamp(cloudiness,0.,1.);
float lowAir=1.-smoothstep(${WORLD_RADIUS+25}.,${WORLD_RADIUS+68}.,length(o));
float visibility=paintedSky*polar*lowAir*(1.-smoothstep(.46,.73,elevation))*smoothstep(-.35,-.08,elevation);
float sunHeight=dot(north,sunDirection);
float rising=smoothstep(-.12,.12,dot(north,cross(vec3(0.,-.918,.398),sunDirection)));
float twilight=(1.-smoothstep(.015,.32,abs(sunHeight)));
float arc=max(0.,dot(ray,sunDirection));
float warm=arc*arc;
vec3 gold=mix(vec3(1.45,.29,.09),vec3(1.48,.72,.26),rising);
vec3 shade=mix(vec3(.15,.09,.28),vec3(.08,.22,.42),rising);
vec3 paper=mix(wash*vec3(.86,1.02,1.13),ink*vec3(.6,.72,.89),weather*.68);
vec3 edge=mix(shade,gold,clamp(.04+warm*.45+ink*.78,0.,1.));
paper=mix(paper,edge*(.14+ink*1.18)+wash*.15,twilight);
paper+=horizon*mix(vec3(.19,.22,.23),gold*(.22+warm),twilight);
color=mix(color,paper,visibility*noon*(1.-weather*.27));
color+=visibility*noon*pow(warm,5.)*vec3(.77,.38,.13);
color+=gold*twilight*horizon*(.13+.52*warm);
float dark=1.-smoothstep(-.25,.08,sunHeight);
vec3 night=sampleRiver(ray);
float window=smoothstep(-.1,.27,elevation);
color+=stellarWash*night*mix(dark*(.12+.88*window)*(1.-weather*.8),1.,smoothstep(${WORLD_RADIUS+50}.,${WORLD_RADIUS+127}.,length(o)));
color+=dark*lowAir*(vec3(.005,.012,.032)+vec3(.03,.053,.10)*ink*visibility);
// Cool diffuse skylight through a passing curtain of rain.
float veil=lowAir*noon*shower;
vec3 slate=mix(vec3(.23,.36,.51),vec3(.57,.72,.74),clamp(ink+warm*.35,0.,1.));
color=mix(color,slate,veil*.67);
gl_FragColor=vec4(color,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// Integrate a bounded cloud volume, so clouds have thickness when flown through.
export const CLOUD_FRAGMENT=SKY_FRAGMENT.slice(0,SKY_FRAGMENT.indexOf('void main(')).replace('varying vec3 vRay;','varying vec3 vCloudWorld;uniform float cloudSteps;')+`
uniform mat4 projectionMatrix;
// Noise lies in [0,1]. Stop evaluating octaves only when even their maximum
// remaining contribution cannot reach the cloud threshold. Density stays exact.
float cloudFieldThreshold(vec3 p,float threshold){
 float field=cloudNoise(p)*.48;if(field+.52+.00001<threshold)return 0.;
 field+=cloudNoise(p*2.03)*.26;if(field+.26+.00001<threshold)return 0.;
 field+=cloudNoise(p*4.11)*.14;if(field+.12+.00001<threshold)return 0.;
 field+=cloudNoise(p*8.23)*.08;if(field+.04+.00001<threshold)return 0.;
 return field+cloudNoise(p*16.47)*.04;
}
float volumeDensity(vec3 p){
 float altitude=length(p),envelope=smoothstep(${WORLD_RADIUS+51}.,${WORLD_RADIUS+57}.,altitude)*(1.-smoothstep(${WORLD_RADIUS+66}.,${WORLD_RADIUS+74}.,altitude));
 if(envelope<.001)return 0.;
 vec3 wind=vec3(skyTime*.003,0.,skyTime*.0014);
 float field=cloudFieldThreshold(p*vec3(.028,.044,.033)+wind,.64-cloudiness*.16);
 // The massif clears the low cloud deck; leave a soft opening around its high faces.
 float mountainClear=1.-smoothstep(.86,.95,dot(normalize(p),mountainDirection));
 return smoothstep(.64-cloudiness*.16,.76-cloudiness*.14,field)*envelope*mountainClear;
}
void main(){
 vec3 ray=normalize(vCloudWorld-cameraPosition);vec2 outer=sphere(cameraPosition,ray,${WORLD_RADIUS+74}.),inner=sphere(cameraPosition,ray,${WORLD_RADIUS+51}.);
 float start=max(0.,outer.x),finish=outer.y;
 vec2 ground=sphere(cameraPosition,ray,${WORLD_RADIUS-1}.);
 if(ground.y>=ground.x&&ground.x>0.)finish=min(finish,ground.x);
 if(finish<=start)discard;
 // Sample one continuous ray rather than redistributing a handful of samples
 // between near/far shell segments. That redistribution exposed concentric bands
 // at cloud altitude, especially on the mobile quality tier.
 float transmittance=1.,visibleDepth=finish;vec3 scatter=vec3(0.);
 float viewerDay=smoothstep(-.16,.12,dot(normalize(cameraPosition),sunDirection));
 vec3 haze=mix(vec3(.003,.008,.019),vec3(.22,.39,.57),viewerDay);
 for(int i=0;i<24;i++){
  if(float(i)>=cloudSteps)break;
  // Quadratic spacing resolves nearby clouds without abandoning the far shell.
  float a=float(i)/cloudSteps,b=(float(i)+1.)/cloudSteps;
  float nearDistance=mix(start,finish,a*a),farDistance=mix(start,finish,b*b);
  float distance=(nearDistance+farDistance)*.5,stepSize=farDistance-nearDistance;
  vec3 p=cameraPosition+ray*distance;float density=volumeDensity(p);
  if(density<.001)continue;
  float opacity=1.-exp(-density*stepSize*.14),day=smoothstep(-.16,.12,dot(normalize(p),sunDirection));
  if(opacity>.008)visibleDepth=min(visibleDepth,distance);
  float selfShadow=exp(-volumeDensity(p+sunDirection*3.)*2.4),silver=pow(max(dot(ray,sunDirection),0.),8.)*.22;
  float twilight=pow(1.-abs(dot(normalize(p),sunDirection)),12.);
  vec3 lit=mix(vec3(.35,.43,.53),vec3(1.02,1.,.93),selfShadow*.75+silver);
  lit=mix(lit,vec3(.94,.48,.28),twilight*.36);
  vec3 color=mix(vec3(.012,.020,.035),lit,day);
  // Haze belongs to each sample's distance, not the shell entry (which is
  // zero while flying inside it). Far night-side clouds must recede into air.
  float aerial=1.-exp(-distance*.008*exp(-max(0.,length(cameraPosition)-${WORLD_RADIUS}.)/90.));
  color=mix(color,haze,aerial*.85);
  scatter+=transmittance*opacity*color;transmittance*=1.-opacity;
 }
 float alpha=1.-transmittance;if(alpha<.008)discard;
 vec3 color=scatter/max(alpha,.001);
 gl_FragColor=vec4(color,alpha*mix(.54,1.,smoothstep(${WORLD_RADIUS+16}.,${WORLD_RADIUS+55}.,length(cameraPosition))));
 // Test the visible volume against the scene, not the shell's far-side triangle.
 // The far proxy surface otherwise clips near clouds at the planet silhouette.
 vec4 depthClip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray*visibleDepth,1.);
 gl_FragDepth=clamp(depthClip.z/depthClip.w*.5+.5,0.,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function createSky(paint=null,river=null){
 if(paint){paint.colorSpace=THREE.SRGBColorSpace;paint.wrapS=THREE.RepeatWrapping;}
 if(river){river.colorSpace=THREE.SRGBColorSpace;river.wrapS=THREE.RepeatWrapping;}

 // One hardware-filtered sample replaces eight procedural corner hashes per octave.
 const voxels=new Uint8Array(64**3);
 let seed=1317;
 for(let i=0;i<voxels.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;voxels[i]=seed>>>24;}
 const volume=new THREE.Data3DTexture(voxels,64,64,64);
 volume.format=THREE.RedFormat;
 volume.wrapS=volume.wrapT=volume.wrapR=THREE.RepeatWrapping;
 volume.magFilter=volume.minFilter=THREE.LinearFilter;volume.needsUpdate=true;
 const uniforms={skyMap:{value:river},stellarWash:{value:river?1:0},cloudBank:{value:paint},paintedSky:{value:paint?1:0},cloudVolume:{value:volume},mountainDirection:{value:new THREE.Vector3().fromArray(HIGH_MOUNTAIN)},sunDirection:{value:new THREE.Vector3(1,0,0)},cloudiness:{value:0},shower:{value:0},skyTime:{value:0},cloudSteps:{value:6}};
 const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms,vertexShader:'varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKY_FRAGMENT});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(8000,48,24),material);dome.frustumCulled=false;dome.renderOrder=-100;
 // Physical spherical cloud altitude lets terrain occlude the clouds and clouds occlude celestial bodies.
 const cloudMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:true,uniforms,vertexShader:'varying vec3 vCloudWorld;void main(){vCloudWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:CLOUD_FRAGMENT});
 // Camera-centred proxy only: the shader still locates clouds 51–74 metres above sea level.
 // A proxy at the physical shell clipped against the camera near plane, then
 // changed culling sides at the upper cloud edge, exposing a visible boundary across the sky.
 const clouds=new THREE.Mesh(new THREE.SphereGeometry(8000,48,24),cloudMaterial);clouds.frustumCulled=false;clouds.name='Wind-shaped atmospheric cloud field';clouds.renderOrder=3;
 let pending=false,disposed=false,retryAfter=0;
 function prepareNight(load){
  if(disposed||river||pending||performance.now()<retryAfter)return;
  pending=true;
  load().then(texture=>{
   pending=false;
   if(disposed){texture.dispose();return}
   texture.colorSpace=THREE.SRGBColorSpace;
   texture.wrapS=THREE.RepeatWrapping;
   river=uniforms.skyMap.value=texture;
   uniforms.stellarWash.value=1;
  },()=>{
   pending=false;
   retryAfter=performance.now()+30000;
  });
 }
 return {dome,clouds,material,prepareNight,dispose(){
  if(disposed)return;
  disposed=true;volume.dispose();paint?.dispose();river?.dispose();
 },update(camera,sun,cloudiness,time=0,quality='high',shower=0){uniforms.shower.value=shower;uniforms.cloudSteps.value=quality==='performance'?12:quality==='balanced'?16:24;uniforms.skyTime.value=time;dome.position.copy(camera.position);clouds.position.copy(camera.position);uniforms.sunDirection.value.copy(sun);uniforms.cloudiness.value=cloudiness;}};
}

// Keep terrain, water, clouds and the celestial backdrop on the same solar clock.
export function lightingFor(environment,mapBlend=0){const blend=Math.max(0,Math.min(1,mapBlend)),day=environment.daylight,cloud=environment.cloudiness;
 const sunAbove=Math.max(0,Math.min(1,(environment.sunElevation+.04)/.12));
 const shower=environment.particle==='rain'?environment.intensity**2*(1-blend):0;
 return {shower,sun:3.4*(1-.64*shower)*(sunAbove*sunAbove*(3-2*sunAbove)*(1-blend)+blend)*(1-cloud*.5),ambient:(.12+day*(.92+.27*shower))*(1-blend)+.22*blend,moon:.18*(1-day)*(1-blend)+.12*blend,stars:((1-day)*(1-blend)+blend)*.9,exposure:1.08};
}
