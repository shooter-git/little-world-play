import {windwheels} from '../world/terrain/windwheel.mjs';
import {installBedrock,stoneFloor} from '../world/terrain/bedrock.mjs';
import {COAST} from '../world/coast-data.mjs';
import {campTime} from '../backpack/campsite.mjs';
import {WIND_LANDING} from '../movement/sailboard.mjs';
import {spillCanopy} from '../flight/canopy-landing.mjs';
import {createVisits} from '../story/window-flight.mjs';
import {prepareSights} from '../instruments/iris-rig.mjs';
import {prepareNets} from '../story/chapter-one/tideglass/reef-rig.mjs';
import {cabinFraming} from '../story/chapter-three/flight/cabin-framing.mjs';
import {fitInstrument,readInstrument} from '../story/chapter-two/observatory/azimuth.mjs';
import {fitSun,readSun} from '../story/chapter-one/sunstone/dawnwell.mjs';
import {fitOrrery} from '../story/chapter-two/observatory/solstice.mjs';
import {fitCoffer,openCoffer} from '../world/settlements/burl.mjs';
import {dressWaystone,turnWaystone,waystoneCamera,waystoneArrival} from '../world/settlements/meridian.mjs';
import {keeperCamera} from '../characters/keeper-camera.mjs';
import {furnishCottage,cottageCamera} from '../world/settlements/hearth.mjs';
import {followTips,forgetTips} from '../story/chapter-three/flight/slipstream.mjs';
import {motorState} from '../flight/flight.mjs';
import {wingCameraOffset} from '../flight/flight-motion.mjs';
import {loadLoom} from '../world/settlements/fairweek.mjs';
import {fitOrchard,mountOrchard,loadOrchard} from '../story/chapter-one/clover/loft.mjs';
import {paintCoast} from '../world/terrain/thrift.mjs';
import {sunstonePaint} from '../world/terrain/yardang.mjs';
import {paintClover} from '../story/chapter-one/clover/lea.mjs';
import {loadMeadow,paintPath,meadowContacts} from '../story/chapter-one/clover/meadow.mjs';
import {finishGarden,gardenDistance} from '../story/chapter-one/fernwood/heartwood.mjs';
import {habitatStream} from './habitat-stream.mjs';
import {installPigment} from './pigment.mjs';
import {batchArchitecture} from './architecture-batch.mjs';
import {dressCast,coatIndex} from '../characters/expedition-cast.mjs';
import {finishes,createHorizons} from '../world/terrain/horizons.mjs';
import {artLoader,loadQuarry} from './material-library.mjs';
import {createTerrainStream} from '../world/terrain/terrain-tiles.mjs';
import {departureSites} from '../story/chapter-three/departure.mjs';
import {createDepartureWearables} from '../story/chapter-three/aster/departure-wearables.mjs';
import {departureDisplayPlayer} from '../story/chapter-three/aster/departure-avatar.mjs';
import {createDepartureScene} from '../story/chapter-three/aster/departure-render.mjs';
import {placeWader,placeSurfaceSwimmer,SURFACE_SWIM_PITCH} from '../movement/surface-swim.mjs';
import {strokeContact} from '../movement/stroke-contact.mjs';
import {createSwimmerContact} from '../movement/swimmer-contact.mjs';
import {createTerrainGeometry} from '../world/terrain/terrain-geometry.mjs';
import {poolLight} from '../story/chapter-one/tideglass/reef-garden.mjs';
import {createLivingScene} from '../world/terrain/living-render.mjs';
import {DEEP_REEF,landscapeLocal,HIGH_MOUNTAIN} from '../world/terrain/living-landscape.mjs';
import {createTerrainContact} from '../world/terrain/terrain-contact.mjs';
import {createObservatoryScene} from '../story/chapter-two/observatory/observatory-render.mjs';
import {createHeightsScene} from '../story/chapter-two/heights/heights-render.mjs';
import {createCoastalScene} from '../story/chapter-two/coast/coastal-render.mjs';
import {millCamera} from '../story/chapter-one/clover/mill-camera.mjs';
import {createWhisperfallScene} from '../story/chapter-two/whisperfall/whisperfall-render.mjs';
import {sailSwell} from '../story/chapter-one/tideglass/sunskate.mjs';
import {placeSailRider} from '../movement/sail-rider.mjs';
import {installChapterArt,createChapterVisual,updateSailboardWorkbench} from '../story/chapter-one/chapter-one-visual.mjs';
import {BODY_BY_ID,celestialPosition,BACKGROUND_STAR_COUNT} from '../world/celestial-model.mjs';
import {loadFirmament,celestialArt} from '../world/firmament.mjs';
import {createCelestialLens} from '../story/chapter-one/celestial-lens.mjs';
import {createRemoteMotion} from '../core/remote-motion.mjs';
import {createWorldLabels} from '../interface/world-labels.mjs';
import {installExplorerSkin,disposeExplorerSkin,installPartySkin,updatePartySkin} from '../characters/explorer-skin.mjs';
import {installActorArt,animateGuide,updateGuideDetail} from '../characters/actor-art.mjs';
import {createTrailMask} from '../world/terrain/trail-surface.mjs';
import {createGraphicsRenderer} from './graphics-startup.mjs';
import {fitBankRoots} from '../world/terrain/bank-roots.mjs';
import {regionalBeds,fitCoppice,trailSight,slateShadow,oakShadow,windwardShadow,installNaturalArt,installArchitectureMaterials,installBotanicalProps,installLandmarkStone,regionalFoliage,updateNaturalArt} from '../art/natural-art.mjs';
import {createAirCurrentVisual} from '../world/air-current-visual.mjs';
import {installFlightVisual,updateFlightVisual,disposeFlightVisual} from '../flight/flight-visual.mjs';
import {installExplorerRoll,applyExplorerRoll} from '../characters/explorer-roll.mjs';
import {createAdaptiveQuality,applyGraphicsProfile,installShadowQuality,setShadowQuality,skipHiddenSceneTransforms} from './graphics-quality.mjs';
import {animateExplorer,explorerRig,bootPlant} from '../characters/explorer-animation.mjs';
export {animateExplorer} from '../characters/explorer-animation.mjs';
import {createSecretsScene} from '../story/secrets-render.mjs';
import {trailSign} from '../world/settlements/trail-sign.mjs';
import {loadNursery,plantBed,isDewBed,tend} from '../story/chapter-one/clover/dew-seeds.mjs';
import {loadOptics,welcomeObserver,updatePost,createObservationPost,observationAnimal,updateObservationFocus} from '../interface/observation-markers.mjs';
import {createMarine} from '../wildlife/marine.mjs';
import {prepareMoorings} from '../story/chapter-one/shell/mooring.mjs';
import {createOcean,setOceanLanterns} from '../world/terrain/ocean.mjs';
import {createGroundCover} from '../world/terrain/ground-cover.mjs';
import {createSky,lightingFor} from '../world/sky.mjs';
import {bindWildlife,wildlifeFinish} from '../wildlife/wildlife-skin.mjs';
import {articulation,updateWildlifeActor} from '../wildlife/wildlife-render.mjs';
import {clampMapDistance,followBearing,sailFollowAngle,groundCameraForward,clipCameraToWater,diveOrbitPitch,frameSwimmer,glimpseRest,frameShoal} from '../controls/camera-controls.mjs';
import {createWeather} from '../world/squall.mjs';
import {sampleEnvironment} from '../world/environment.mjs';
import * as THREE from '../../vendor/three.module.min.js';
import {GLTFLoader} from '../../vendor/GLTFLoader.mjs';
import {PLAYER_HEIGHT, sampleAnimals, contextAction} from '../core/simulation.mjs';
import {scatterHabitat} from '../world/aven-habitat.mjs';
import {WORLD_RADIUS, WATER_LEVEL, FLIGHT_CLIFF, BIOMES, sampleSurface, biomeAt, positionAt, offsetNormal, tangentBasis} from '../world/world-data.mjs';
import {flightCases} from '../flight/quiver.mjs';
const UP = new THREE.Vector3(0,1,0);
const V = a=>new THREE.Vector3().fromArray(a);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function random(seed){let n=seed>>>0;return ()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function matrixAt(normal,position,yaw=0,scale=1){const n=V(normal);const f=V(tangentBasis(normal).forward).applyAxisAngle(n,yaw);const r=new THREE.Vector3().crossVectors(n,f).normalize();return new THREE.Matrix4().makeBasis(r,n,f).scale(new THREE.Vector3(scale,scale,scale)).setPosition(V(position));}
function spherePoint(rng){const y=rng()*2-1,a=rng()*Math.PI*2,s=Math.sqrt(1-y*y);return [s*Math.sin(a),y,s*Math.cos(a)];}
const landPalette=['#729547','#b9b05a','#e89055','#f4d5a0','#558b64','#795350','#dae9ff'].map(hex=>new THREE.Color(hex));
const landTint=new THREE.Color();
function colorFor(n,h){
 const weights=BIOMES.map(b=>Math.exp((n[0]*b.normal[0]+n[1]*b.normal[1]+n[2]*b.normal[2])*17));const sum=weights.reduce((a,b)=>a+b,0);const c=new THREE.Color(0,0,0);const substrates=[0,0,0,0];
 const palette=landPalette;
 weights.forEach((w,i)=>{const f=w/sum;c.add(landTint.copy(palette[i]).multiplyScalar(f));substrates[i===2||i===3?1:i===5?2:i===6?3:0]+=f;});
 // Break up the distant canopy and scree in world space once at build time.
 const x=n[0]*WORLD_RADIUS,y=n[1]*WORLD_RADIUS,z=n[2]*WORLD_RADIUS;
 const warp=Math.sin(z*.063+x*.082)+Math.cos(y*.095-x*.037);
 const wash=Math.sin(x*.115+2*warp)*Math.cos(z*.087+y*.142+warp);
 const shadow=Math.sin(y*.081+z*.13-warp)*Math.cos(x*.136+z*.116);
 const warm=.5+.25*(wash+shadow);
 c.r*=.65+.62*warm;c.g*=.71+.42*warm;c.b*=1.11-.37*warm;
 if(h>35&&landscapeLocal(n,HIGH_MOUNTAIN).distance<119){const alpine=smooth(35,74,h);c.lerp(new THREE.Color('#a2a9a3'),alpine*.7);substrates[2]+=1;substrates[3]+=alpine*2;}
 const shore=1-smooth(-.4,2.65,h);c.lerp(new THREE.Color('#e4d6a4'),shore*.58);substrates[1]+=shore*.7;
 const total=substrates.reduce((a,b)=>a+b,0);return {color:c,weights:substrates.map(x=>x/total)};
}
export function cameraFloorRadius(normal,diving=false,clearance=.7){
 const surface=sampleSurface(normal);return WORLD_RADIUS+(diving?surface:Math.max(WATER_LEVEL,surface))+clearance;
}
export function makeTerrain(texture,trailMask=null,brush=null,watch=null,saddle=null){
 const geo=createTerrainGeometry();const p=geo.attributes.position,colors=[],blend=[];
 for(let i=0;i<p.count;i++){const n=new THREE.Vector3().fromBufferAttribute(p,i),h=n.length()-WORLD_RADIUS,c=colorFor(n.normalize().toArray(),h);colors.push(c.color.r,c.color.g,c.color.b);blend.push(...c.weights);}
 // Follow the existing sandbar around the lee of the island.
 const beachUp=V(COAST.beach),out=V(tangentBasis(COAST.beach,COAST.arch).forward),east=beachUp.clone().cross(out),delta=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
  if(Math.abs(p.getX(i)-beachUp.x*WORLD_RADIUS)>22)continue;
  delta.fromBufferAttribute(p,i);
  if(delta.dot(beachUp)<WORLD_RADIUS-2.2)continue;
  const x=delta.dot(east),z=delta.dot(out),r=Math.hypot(x,z);
  if(r>=18)continue;
  const sand=smooth(6.4,10.2,r+.38*z+Math.sin(x*.82))*smooth(-10,3,z)*(1-smooth(14,17.1,r));
  const dune=(1-smooth(7,12,z))*(1-smooth(12,16,r));
  const path=1-smooth(1,4,Math.abs(x-.92*Math.sin(z*.67)));
  const grass=dune*(1-sand)*(1-path);
  const glint=.79+.18*Math.sin(x*1.13+z*.52);
  const fade=sand+.5*path*dune;
  for(let j=0;j<3;j++){
   const old=colors[i*3+j];
   colors[i*3+j]=old*(1-grass-fade)+grass*[.107,.385,.067][j]*glint+fade*[1.52,1.22,.82][j];
  }
 }
 // Paint the foot of the outcrop on the actual slope, including the strip
 // beside the compass. These vertex colours remain when the bank streams out.
 if(watch){
  const up=V(watch.normal),origin=V(watch.position),along=V(tangentBasis(watch.normal).forward);
  const side=up.clone().cross(along),delta=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
   delta.fromBufferAttribute(p,i).sub(origin);
   if(delta.lengthSq()>400)continue;
   const x=delta.dot(side),z=delta.dot(along);
   const d=Math.hypot((x+3.6)*1.52,z+.65)+.66*Math.sin(z*1.42+x*.9);
   const w=(1-smooth(5.1,12,d))*(1-smooth(-1.7,1.95,x));
   const seam=.5+.5*Math.cos(delta.dot(up)*2.8+.46*z);
   colors[3*i]*=1-w*(.76-.24*seam);
   colors[3*i+1]*=1-w*(.85-.08*seam);
   colors[3*i+2]*=1-w*(.62-.14*seam);
  }
 }
 // Copperwind's exposed bank carries ochre paths between the clumps.
 // Bake the same bands used by the planting survey into Aven's existing
 // vertices. No second surface, texture fetch or per-frame work.
 if(saddle){
  const {right,forward}=tangentBasis(saddle.normal);
  const ox=saddle.position[0],oy=saddle.position[1],oz=saddle.position[2];
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)-ox;
   if(Math.abs(u)>23)continue;
   const v=p.getY(i)-oy,w=p.getZ(i)-oz;
   if(u*u+v*v+w*w>529)continue;
   const x=u*right[0]+v*right[1]+w*right[2],z=-u*forward[0]-v*forward[1]-w*forward[2];
   const bank=1-smooth(.79,1.38,Math.hypot(x/8,z/10.5));
   if(!bank)continue;
   const path=smooth(.26,1.5,Math.abs(z-.4*Math.sin(.81*x)));
   const meadow=.49+.26*Math.sin(2.6*x+.87*z)+.15*Math.cos(1.07*x-3.04*z)+.24*Math.cos(1.63*z+2.83*Math.sin(.73*x));
   const shade=clamp(.46+.43*meadow,.22,.95)*path;
   colors[i*3]*=1-bank*(.24+.76*shade);
   colors[i*3+1]*=1-bank*(.18+.38*shade);
   colors[i*3+2]*=1-bank*(.15+.37*shade);
  }
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('substrate',new THREE.Float32BufferAttribute(blend,4));geo.computeVertexNormals();geo.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:texture,roughness:.94,metalness:0});
 const soil=material.userData.soil={map:{value:null},weight:{value:0}};
 const shelf=new THREE.Matrix4();
 if(saddle){
  const {right,forward}=tangentBasis(saddle.normal);
  shelf.makeBasis(V(right),V(saddle.normal),V(forward).negate()).setPosition(V(saddle.position)).invert();
 }
 material.onBeforeCompile=shader=>{
  const summit=new THREE.Vector3(...HIGH_MOUNTAIN);
  const east=new THREE.Vector3(0,0,-1).cross(summit).normalize();
  shader.uniforms.fellFrame={value:new THREE.Matrix3().set(east.x,east.y,east.z,summit.x,summit.y,summit.z,...summit.clone().cross(east).toArray())};
  shader.uniforms.schist=material.userData.schist??={value:null};
  shader.uniforms.glen=material.userData.glen??={value:null};
  shader.uniforms.fellWeight=material.userData.fellWeight??={value:0};
  shader.uniforms.turf=soil.map;shader.uniforms.turfWeight=soil.weight;
  shader.uniforms.shelf={value:shelf};
  shader.uniforms.bankContact=material.userData.bankContact??={value:null};
  shader.uniforms.bankWeight=material.userData.bankWeight??={value:new THREE.Vector2()};
  shader.uniforms.bankGrain=material.userData.bankGrain??={value:null};
  const b=tangentBasis(DEEP_REEF);
  shader.uniforms.grotto={value:new THREE.Matrix4().makeBasis(V(b.right),V(DEEP_REEF),V(b.forward).negate()).setPosition(V(DEEP_REEF).multiplyScalar(WORLD_RADIUS-43)).invert()};
  shader.uniforms.grottoTime={value:0};
  shader.uniforms.tidalTime={value:0};shader.uniforms.tidalLight={value:0};const route=material.userData.route||trailMask;shader.uniforms.trailMask={value:route};shader.uniforms.hasTrails={value:route?1:0};shader.uniforms.hazeColor=material.userData.haze??={value:new THREE.Color('#c2dfe1')};material.userData.shader=shader;
  shader.vertexShader='varying vec2 vTrailUV; attribute vec4 substrate; varying vec4 vSubstrate; varying vec3 vGroundPosition; varying vec3 vGroundNormal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTrailUV=uv;vSubstrate=substrate;vGroundPosition=position;vGroundNormal=normal;');
  shader.fragmentShader=poolLight+'uniform mat3 fellFrame;uniform sampler2D schist,glen;uniform float fellWeight;uniform mat4 grotto,shelf;uniform sampler2D turf;uniform float turfWeight;uniform float grottoTime;uniform sampler2D bankGrain,bankContact;uniform vec2 bankWeight;uniform float tidalTime,tidalLight;uniform sampler2D trailMask;uniform float hasTrails;varying vec2 vTrailUV;uniform vec3 hazeColor; varying vec4 vSubstrate; varying vec3 vGroundPosition; varying vec3 vGroundNormal;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 gN=pow(abs(normalize(vGroundNormal)),vec3(5.0));gN/=max(dot(gN,vec3(1.0)),0.001);
   vec3 terrainTex=vec3(0.0);
   vec3 dx=dFdx(vGroundPosition)*.05025,dy=dFdy(vGroundPosition)*.05025;
   vec3 uvw=(1.-abs(fract((vGroundPosition+sin(vGroundPosition.yzx*.82)*.21)*.053)*2.-1.))*.474+.013;
   for(int layer=0;layer<4;layer++){
    float weight=vSubstrate[layer];
    if(weight<.002)continue;
    vec2 tile=vec2(float(layer==1||layer==3),float(layer<2))*.5;
    vec3 texel=vec3(0.);
    if(gN.x>.002)texel+=textureGrad(map,uvw.yz+tile,dx.yz,dy.yz).rgb*gN.x;
    if(gN.y>.002)texel+=textureGrad(map,uvw.xz+tile,dx.xz,dy.xz).rgb*gN.y;
    if(gN.z>.002)texel+=textureGrad(map,uvw.xy+tile,dx.xy,dy.xy).rgb*gN.z;
    terrainTex+=texel*weight;
   }
   vec3 radial=normalize(vGroundPosition);
   float slope=1.-clamp(dot(radial,normalize(vGroundNormal)),0.,1.);
   float altitude=length(vGroundPosition)-${WORLD_RADIUS}.;
   vec3 fold=sin(vGroundPosition*.105+vGroundPosition.zxy*.059);
   float mottling=fold.x*fold.z+terrainTex.r-.48;
   float vein=sin(altitude*2.1+mottling+terrainTex.r*3.);
   diffuseColor.rgb*=mix(vec3(.95),terrainTex*2.44,.58);
   float meadow=vSubstrate.x*smoothstep(.3,3.,altitude);
   float patches=clamp(.5+.45*fold.y*mottling+terrainTex.g-.42,0.,1.);
   diffuseColor.rgb*=mix(vec3(.77,.94,.98),vec3(1.15,1.07,.82),.5+.5*mottling);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.61,1.29,.74),meadow*(1.-patches*.73));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.204,.18)*(.8+terrainTex.r+vein*.12),
     smoothstep(.14,.63,slope)*smoothstep(5.,23.,altitude)*.65);
   if(altitude<0.){
    float caustic=sin(dot(vGroundPosition,vec3(1.34,.77,1.05))+tidalTime)+sin(dot(vGroundPosition,vec3(.5,1.25,-.96))-tidalTime*.81+terrainTex.g);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.92,.98),smoothstep(0.,17.,-altitude));
    diffuseColor.rgb+=vec3(.11,.21,.18)*smoothstep(1.48,1.98,caustic)*tidalLight*smoothstep(-27.,-1.,altitude);
   }
   // Patches of ochre on the slopes and shaded pools between sunlit banks.
   float broad=fold.y*fold.z;
   float broken=fold.x*fold.y+.58*mottling+terrainTex.g-.45;
   float dapple=smoothstep(-.78,.86,broken*.82+broad*.42);
   diffuseColor.rgb*=mix(vec3(.43,.68,.89),vec3(1.48,1.30,1.04),dapple);
   float snow=smoothstep(51.,72.,altitude+6.*broad-24.*slope);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.89,.98)*(.82+terrainTex.r*.45),snow);
   vec4 printMask=texture2D(trailMask,vTrailUV);
   vec3 route=printMask.rgb*hasTrails;
   float path=route.r;
   float tide=altitude+sin(tidalTime+vGroundPosition.x*.24)*.12;
   float wash=(1.-smoothstep(.04,1.28,abs(tide)))*vSubstrate.y;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.70,.79),wash);
   // Chalk, salt and warm quartz. Select the local chart by slope, fading
   // the grain inland. Use gradients from the continuous ground position.
   float beach=(1.-smoothstep(.18,1.36,abs(altitude)))*(1.-smoothstep(.12,.28,slope));
   if(beach>.001){
    vec3 sandUv=vGroundPosition*.342+vec3(.086,.074,.064)*mottling;
    vec3 tint=abs(radial);tint*=tint;tint*=tint;tint/=dot(tint,vec3(1.));
    float layer=0.;
    if(tint.x>.001)layer+=textureGrad(bankGrain,sandUv.yz,dx.yz*6.8,dy.yz*6.8).r*tint.x;
    if(tint.y>.001)layer+=textureGrad(bankGrain,sandUv.zx,dx.zx*6.8,dy.zx*6.8).r*tint.y;
    if(tint.z>.001)layer+=textureGrad(bankGrain,sandUv.xy,dx.xy*6.8,dy.xy*6.8).r*tint.z;
    float sand=clamp((layer-.701)*4.4,-.47,.44);
    vec3 pearl=mix(vec3(.8,.56,.33),vec3(.42,.49,.5),vSubstrate.z+vSubstrate.w);
    float waterMark=altitude+.025*sin(tidalTime*1.4+broken)+.065*sand;
    vec3 dry=mix(diffuseColor.rgb,pearl,.54);
    vec3 damp=dry*vec3(.53,.68,.77);
    vec3 beachTone=mix(damp,dry,smoothstep(.015,.21,waterMark));
    float film=1.-smoothstep(.005,.038,abs(waterMark-.014));
    vec3 froth=mix(beachTone*(1.+sand),vec3(.86,.96,.91),film*.73);
    diffuseColor.rgb=mix(diffuseColor.rgb,froth,beach*step(.15,layer));
   }
   float litSeabed=smoothstep(-39.,-2.,altitude)*(1.-smoothstep(-2.,0.,altitude));
   vec3 lens=vGroundPosition*.91+sin(vGroundPosition.zxy*1.7+tidalTime*.8)*.44;
   float lace=abs(sin(lens.x-lens.y*.66)+sin(lens.z+tidalTime*.34));
   diffuseColor.rgb+=vec3(.069,.18,.13)*tidalLight*litSeabed*(1.-smoothstep(.01,.13,lace));
   // Wind-polished sand, iron-rich volcanic gravel and bands of old snow.
   float strata=.5+.5*sin(altitude*.86+3.2*broad+terrainTex.g*4.);
   diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.86,.75,.61),vec3(1.24,1.11,.98),strata),vSubstrate.y);
   diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.61,.66,.79),vec3(1.69,1.1,.84),strata),vSubstrate.z);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.81,.94,1.19),vSubstrate.w*(1.-strata));
   float contact=smoothstep(.02,.91,route.g);
   float verge=smoothstep(.01,.27,path)*(1.-smoothstep(.24,.81,path));
   float wear=.5+.5*sin(vGroundPosition.x*9.1+sin(vGroundPosition.z*13.))*sin(vGroundPosition.y*11.3+vGroundPosition.z*4.1);
   path=smoothstep(.03+wear*.15,.76,path);
   vec3 earth=mix(vec3(.42,.196,.062),vec3(.75,.48,.255),wear*.45+.2);
   earth=mix(earth,vec3(.19,.122,.105),vSubstrate.z*.66);
   earth=mix(earth,vec3(.38,.48,.55),vSubstrate.w);
   diffuseColor.rgb=mix(diffuseColor.rgb,earth*(.62+.60*dapple)*(.73+terrainTex.r*.67),path*.94);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.53),contact);
   diffuseColor.rgb*=1.-verge*.27;
   // Cool shadow at the roots, warmer raised ridges in the sun.
   float bed=smoothstep(.015,.78,route.b)*(1.-contact*.7);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.48,.54),bed);
   float fleck=clamp((terrainTex.r-.45)*4.+.24*broken,-1.,1.);
   diffuseColor.rgb*=mix(vec3(.77,.86,.91),vec3(1.21,1.12,.98),smoothstep(-.9,.9,fleck));
  `);
  paintPath(shader,brush);
  paintClover(shader,material.userData);
  sunstonePaint(shader,material.userData);
  paintCoast(shader,material.userData);
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float flowerBank=(1.-printMask.a)*hasTrails*smoothstep(.28,.87,altitude)*(1.-path);
   if(flowerBank>.001){
    float light=clamp(.59+.74*broken+.45*broad+.6*(terrainTex.r-.46),0.,1.);
    vec3 meadowWash=mix(vec3(.048,.23,.044),vec3(.97,.59,.089),light);
    diffuseColor.rgb=mix(diffuseColor.rgb,meadowWash*(.61+.58*dapple),flowerBank*.94);
   }
   float hollow=0.;
   if(fellWeight!=0.&&altitude>7.&&length(vViewPosition)<80.){
    vec3 q=fellFrame*vGroundPosition;
    if(q.y>${WORLD_RADIUS-8}.){
     vec2 loc=q.xz*(${WORLD_RADIUS}./q.y);
     float w=(1.-smoothstep(78.,110.,length(loc)))*smoothstep(7.,18.,altitude)*(1.-smoothstep(52.,80.,length(vViewPosition)));
     if(w>.001){
      vec3 px=fellFrame*dx/.05025,py=fellFrame*dy/.05025;
      vec2 uv=(loc+vec2(64.,96.))/128.;
      float mask=0.;
      if(fellWeight>0.&&max(abs(uv.x-.5),abs(uv.y-.5))<.5){
       vec2 gx=(px.xz-q.xz*(px.y/q.y))*(1.875/q.y);
       vec2 gy=(py.xz-q.xz*(py.y/q.y))*(1.875/q.y);
       mask=textureGrad(glen,uv,gx,gy).r*2.-1.004;
      }
      hollow=w*clamp(-mask*1.65,0.,1.);
      // Project along the dominant rock face to preserve detail on cliffs.
      vec3 face=abs(fellFrame*normalize(vGroundNormal));
      vec3 weight=pow(face,vec3(6.));
      weight/=max(dot(weight,vec3(1.)),.001);
      vec3 slab=vec3(0.);
      vec3 ridge=q*.173+sin(q.zxy*.43)*.071;
      if(weight.y>.005)slab+=weight.y*textureGrad(schist,ridge.xz,px.xz*.173,py.xz*.173).rgb;
      if(weight.x>.005)slab+=weight.x*textureGrad(schist,ridge.yz,px.yz*.173,py.yz*.173).rgb;
      if(weight.z>.005)slab+=weight.z*textureGrad(schist,ridge.xy,px.xy*.173,py.xy*.173).rgb;
      float sunSide=clamp(.54+.29*broken+.24*strata,0.,1.);
      float lane=smoothstep(.06,.84,mask+.11*wear);
      vec3 ledge=slab*mix(vec3(.74,.8,.95),vec3(1.6,1.28,1.15),sunSide);
      ledge=mix(ledge,slab*vec3(2.32,1.64,1.09)+vec3(.06,.025,.01),lane*.87);
      float frost=snow*smoothstep(.12,.35,slab.g+broken*.064)*(1.-lane);
      ledge=mix(ledge,vec3(.42,.52,.65)+slab*.7,frost*.87);
      diffuseColor.rgb=mix(diffuseColor.rgb,ledge,w*.9);
     }
    }
   }
  `).replace('#include <opaque_fragment>',`
   outgoingLight*=mix(vec3(1.),vec3(.19,.24,.34),hollow);
   #include <opaque_fragment>`);

  if(saddle)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Evaluate only on this shelf. dx and dy come from the continuous
   // world position, taken before any per-pixel material branches.
   if(turfWeight>0.){
    vec3 here=(shelf*vec4(vGroundPosition,1.)).xyz;
    if(dot(here,here)<529.&&max(abs(here.x),abs(here.z))<12.){
     vec2 uv=.5+here.xz/24.;
     vec2 sx=(mat3(shelf)*dx).xz/(24.*.05025),sy=(mat3(shelf)*dy).xz/(24.*.05025);
     float root=textureGrad(turf,uv,sx,sy).r;
     outgoingLight*=mix(vec3(1.),vec3(.18,.34,.32),root*turfWeight);
    }
   }
   #include <opaque_fragment>`);
  // Paint directly on the actual seabed. Keep this pass off the shelves,
  // land and the other hemisphere, including while the vault is streamed.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`

   if(altitude < -14. && length(vViewPosition)<76.){
    vec3 q=(grotto*vec4(vGroundPosition,1.)).xyz;
    if(abs(q.x)<20. && abs(q.z)<45.){
     float cut=(1.-smoothstep(19.,29.,abs(q.z)))*(1.-smoothstep(10.5,15.,abs(q.x)))*(1.-smoothstep(2.,7.,abs(q.y)));
     if(cut>0.){
      float edge=smoothstep(2.,10.8,abs(q.x)+.76*sin(1.45*q.z));
      float sunray=pool(q.xz*.94+.3*q.y,grottoTime);
      float field=cut*(1.-smoothstep(32.,51.,length(vViewPosition)));
      vec3 gleam=mix(vec3(1.46,1.11,.41),vec3(.12,1.36,1.77),smoothstep(-12.,11.,q.z));
      outgoingLight*=mix(vec3(1.),mix(vec3(.48,.52,.83),vec3(.061,.204,.41),edge),field*tidalLight);
      outgoingLight+=field*(1.-.94*edge)*((.083+sunray)*gleam*tidalLight+vec3(.005,.029,.048)*(.61+sunray)*(1.-tidalLight));
     }
     // Light in the water above the rising bed. It narrows naturally with
     // distance and disappears when leaving a mouth or looking from above.
     vec3 eye=(grotto*vec4(cameraPosition,1.)).xyz;
     float inside=(1.-smoothstep(11.,18.,abs(eye.x)))*(1.-smoothstep(21.,32.,abs(eye.z)))*(1.-smoothstep(14.,20.,eye.y));
     float side=inside*smoothstep(18.,29.,abs(q.z))*(1.-smoothstep(38.,45.,abs(q.z)))
               *(1.-smoothstep(14.,20.,abs(q.x)))*(1.-smoothstep(-20.,-14.,altitude));
     if(side>0.){
      // Sunlight enters from above. Break up the rising shelf with three
      // currents at different scales, one sliding across the other two.
      float t=grottoTime*.48;
      float slant=(q.x-.36*q.y)*(1.+.019*q.y)+.43*sin(.48*q.x+.16*q.y+t*.4)+.19*terrainTex.r;
      float rays=sin(2.48*slant+.94*sin(.92*slant-t*.32)+t*.27);
      float shaft=smoothstep(-.44,1.,rays)*(.26+.74*smoothstep(-1.,1.,cos(1.17*slant+.29*q.y-t*.38)));
      float rise=smoothstep(.8,10.,q.y);
      float edge=abs(q.x+.34*(q.y-10.)+1.77*sin(.28*q.y+.11*q.z)+.57*sin(.52*q.x+.14*q.y));
      float shaftWidth=(1.-smoothstep(.17,13.-1.73*rise,edge));
      float ripples=pool(vec2(q.x*.92+.12*q.y,1.39*q.y+.27*abs(q.z))+.61*terrainTex.r,t);
      float chatter=sin(q.y*3.1+.49*q.x+3.8*terrainTex.r+.87*sin(1.13*q.x));
      float grain=clamp(terrainTex.g*2.1,.11,.88);
      // Project the beach brush along the incline. Keep the pale ribbons
      // in lit sand, with blue-green troughs and dark pockets under stone.
      vec2 axis=vec2(q.x,q.y*.73+abs(q.z)*.82);
      mat3 projection=mat3(grotto);
      vec3 across=projection*dx*9.,down=projection*dy*9.;
      vec2 grade=vec2(.73,.82*sign(q.z));
      float sand=textureGrad(bankGrain,axis*.452+.05*chatter,
       vec2(across.x,dot(across.yz,grade)),vec2(down.x,dot(down.yz,grade))).r;
      float silt=clamp((sand-.7)*3.7,-.42,.45)*step(.1,sand);
      float scour=smoothstep(-.54,.76,chatter*.55+sin(axis.y*1.7+.42*q.x+terrainTex.r*4.)+.48*silt);
      float ray=shaftWidth*(.16+.36*rise+.24*shaft+.11*grain);
      vec3 shell=mix(vec3(.021,.057,.106),vec3(.151,.266,.238),scour);
      vec3 sun=shell*(.66+.66*ray+silt)+vec3(.016,.25,.27)*ray;
      sun+=vec3(.18,.47,.49)*ripples*(.24+.56*ray+.22*scour);
      // Preserve lantern falloff, haze and distant fog through this grade.
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.53,.58,.65)+sun*(.044+.956*tidalLight),side);
     }
     float contactDepth=q.z>0.?q.z-24.:-q.z-18.;
     float weight=q.z>0.?bankWeight.x:bankWeight.y;
     if(weight>0.&&abs(q.x)<12.&&contactDepth>0.&&contactDepth<12.){
      vec2 uv=vec2(.5+q.x/24.,contactDepth/24.+(q.z>0.?0.:.5));
      vec3 ax=mat3(grotto)*dx/.05025,ay=mat3(grotto)*dy/.05025;
      vec2 span=vec2(1.,sign(q.z))/24.;
      float imprint=textureGrad(bankContact,uv,ax.xz*span,ay.xz*span).r;
      float shade=weight*(1.-smoothstep(.01,.98,imprint));
      outgoingLight*=mix(vec3(1.),vec3(.08,.145,.244),shade);
     }
    }
   }
   #include <opaque_fragment>`);

  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float detailHeight=dot(terrainTex,vec3(.2126,.7152,.0722))*.017;
   vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);vec3 rx=cross(ty,normal),ry=cross(normal,tx);float determinant=dot(tx,rx);
   vec3 seam=abs(fract(vGroundPosition*.075)-.5);float detailWeight=(1.-smoothstep(.43,.495,max(seam.x,max(seam.y,seam.z))))*(1.-smoothstep(30.,110.,length(vViewPosition)));
   normal=normalize(abs(determinant)*normal-sign(determinant)*(dFdx(detailHeight)*rx+dFdy(detailHeight)*ry)*detailWeight);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,hazeColor,(1.-exp(-length(vViewPosition)*.0036*mix(1.,.12+.88*smoothstep(40.,150.,length(vViewPosition)),vSubstrate.z)))*clamp(('+(WORLD_RADIUS+210)+'.-length(cameraPosition))/180.,0.,1.));\n#include <opaque_fragment>');
 };
 const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;mesh.name='Continuous sculpted terrain';return mesh;
}
function addCraftSurfaceDetail(kit,atlas){
 const visited=new Set();kit.traverse(o=>{for(const material of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){if(visited.has(material)||!/(?:stone|rock|wood|bark|leaf|roof)/.test(material.name))continue;visited.add(material);const stone=/stone|rock/.test(material.name);material.roughness=Math.max(.74,material.roughness||0);material.onBeforeCompile=shader=>{shader.uniforms.craftAtlas={value:atlas};shader.vertexShader='varying vec3 vCraftPosition;varying vec3 vCraftNormal;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCraftPosition=position;vCraftNormal=normal;');shader.fragmentShader='uniform sampler2D craftAtlas;varying vec3 vCraftPosition;varying vec3 vCraftNormal;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 craftNormal=abs(normalize(vCraftNormal));craftNormal/=max(dot(craftNormal,vec3(1.)),.001);
 vec2 craftTile=vec2(0.,${stone?'0.':'0.5'});
 vec3 craftGrain=texture2D(craftAtlas,fract(vCraftPosition.yz*.42)*.474+.013+craftTile).rgb*craftNormal.x+texture2D(craftAtlas,fract(vCraftPosition.xz*.42)*.474+.013+craftTile).rgb*craftNormal.y+texture2D(craftAtlas,fract(vCraftPosition.xy*.42)*.474+.013+craftTile).rgb*craftNormal.z;
 float craftLuma=dot(craftGrain,vec3(.2126,.7152,.0722));diffuseColor.rgb*=mix(.88,1.08,clamp(craftLuma*1.7,0.,1.));
 `);};material.customProgramCacheKey=()=>`crafted-grain-${stone?'mineral':'organic'}`;}});
}
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function makeLabel(text,sub=''){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.Texture(),visible:false,transparent:true,opacity:0,colorWrite:false,depthWrite:false,depthTest:false}));sprite.scale.set(4.8,1.2,1);sprite.userData.worldLabel={text,sub};return sprite;}
function requiredModel(kit,kind){const exact=kit.getObjectByName(kind);if(!exact)throw new Error(`The world artwork is missing its ${kind} model. Please retry loading.`);return exact;}
const modelAlias={farm:'pavilion',arch:'pavilion',observatory:'pavilion',flowers:'flower',crystal:'resource-crystal'};
// Visual identity is explicit; legacy model names still define shared collision footprints.
export const LANDMARK_MODELS=Object.freeze({fernwood:'conservatory',clover:'windmill',sunstone:'pavilion',shell:'lighthouse',tideglass:'tide-beacon',ember:'weather-station',northlight:'orrery'});
export function installCrowns(kit,crowns){
 const bronze=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.18});
 for(const [region,model] of Object.entries(LANDMARK_MODELS)){
  const trim=requiredModel(crowns,'crown-'+region);
  trim.material=bronze;
  requiredModel(kit,model).add(trim);
 }
}
export function resolveModel(poi){let kind=poi.model;if(poi.kind==='landmark'){kind=LANDMARK_MODELS[poi.region];if(!kind)throw new Error(`Missing landmark artwork mapping for ${poi.region}`);}else if(poi.kind==='resource')kind=modelAlias[kind]||(kind==='flowers'?'resource-flower':kind);else kind=modelAlias[kind]||kind;return kind;}
export function validateKit(kit,world){explorerRig(requiredModel(kit,'explorer'));for(const name of ['explorer','npc','deer','fox','turtle','penguin','rabbit','tree','pine','palm','rock','flower','cottage','pavilion','lighthouse','shrine','bridge','boat','chest','resource-crystal','resource-wood','resource-flower','windmill','conservatory','mirror','valve','lens','reef-net',...world.pois.filter(p=>!['coastal','heights','landscape','departure'].includes(p.kind)).map(resolveModel)])requiredModel(kit,name);return true;}
// Camera collision needs solid geometry only. Sprite.raycast requires a camera
// and decorative halos must never obstruct the view, even when hidden.
function cameraSurfaces(roots){
 const surfaces=[];
 for(const root of roots){root.updateWorldMatrix(true,true);root.traverse(object=>{if(object.isMesh)surfaces.push(object);});}
 return surfaces;
}
export function findCameraObstruction(raycaster,roots){
 return raycaster.intersectObjects(cameraSurfaces(roots),false)[0];
}
function makeModel(kit,kind){const model=requiredModel(kit,kind).clone(true);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return model;}

function addInstances(scene,prototype,matrices,name){
 prototype.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(prototype.matrixWorld).invert(),objects=[];
 prototype.traverse(part=>{if(!part.isMesh)return;const local=new THREE.Matrix4().multiplyMatrices(inv,part.matrixWorld),inst=new THREE.InstancedMesh(part.geometry,part.material,matrices.length);inst.name=name;inst.castShadow=false;inst.receiveShadow=true;matrices.forEach((m,i)=>inst.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(m,local)));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();
 if((name==='Habitat palm'||name==='Habitat pine')&&part.material.alphaTest)inst.customDepthMaterial=windwardShadow(part.material);
 if(name==='Habitat tree')inst.customDepthMaterial=oakShadow(part.material);
 if(name==='Habitat rock'&&part.material.map&&part.geometry.hasAttribute('_spur'))inst.customDepthMaterial=slateShadow();
 if(name.endsWith('abitat tree'))inst.boundingSphere.radius+=7;
 inst.userData.partTransform=local;scene.add(inst);objects.push(inst);});return objects;
}
export function regionalRock(kit,region,lod=false){const bed=region==='sunstone'&&kit.getObjectByName(lod?'sandstone-lod':'sandstone'),source=bed||requiredModel(kit,lod?'rock-lod':'rock'),root=source.clone(true),materials=new Map(),palette={fernwood:'#626859',clover:'#78745b',sunstone:'#b7a085',shell:'#bcb198',tideglass:'#788b80',ember:'#79736c',northlight:'#6d7c83'};root.traverse(o=>{if(!o.isMesh)return;if(!materials.has(o.material)){const material=o.material.clone();material.color.set(palette[region]||palette.fernwood);material.userData.stoneRegion=region;material.onBeforeCompile=o.material.onBeforeCompile;material.customProgramCacheKey=o.material.customProgramCacheKey;materials.set(o.material,material);}o.material=materials.get(o.material);});return root;}
// A shared foot can support two palms. Turn the lean of each spindle
// away from its closest neighbour without moving the planted collider.
// Evaluate once before either detail level computes its bounds.
function splayPalms(matrices,ground){
 const bases=matrices.map(m=>new THREE.Vector3().setFromMatrixPosition(m));
 const away=new THREE.Vector3(),up=new THREE.Vector3(),forward=new THREE.Vector3();
 for(let i=0;i<bases.length;i++){
  const m=matrices[i],at=bases[i];
  // Let the old root flare wrap the top of a low chalk spur. Limit the
  // adjustment to the foot so an overhead arch can never hoist a tree.
  if(ground){
   up.copy(at).normalize();
   const scale=m.getMaxScaleOnAxis(),soil=at.length()+.04*scale-WORLD_RADIUS;
   const shelf=stoneFloor(up.toArray(),soil,scale*.65);
   if(shelf>soil){
    at.addScaledVector(up,shelf-soil);
    m.setPosition(at);
   }
  }
  let best=1.45*1.45,other;
  for(let j=0;j<bases.length;j++)if(i!==j){
   const d=at.distanceToSquared(bases[j]);
   if(d<best){other=bases[j];best=d;}
  }
  if(!other)continue;
  up.copy(at).normalize();
  away.subVectors(at,other).projectOnPlane(up);
  if(away.lengthSq()<1e-8)continue;
  away.normalize();
  forward.crossVectors(away,up);
  const size=m.getMaxScaleOnAxis();
  m.makeBasis(away.multiplyScalar(size),up.multiplyScalar(size),forward.multiplyScalar(size)).setPosition(at);
 }
}
export function createScatter(scene,kit,world,ground=null){
 const chunks=new Map(),countByKind={},rockPrototypes=new Map(),rockBounds=new THREE.Box3().setFromObject(requiredModel(kit,'rock'));
 scatterHabitat(world,(kind,n,s,yaw,pos,region)=>{
  // Share one upload per species, region and detail level. The stream culls
  // individual plants before filling these batches, even across a sector edge.
  const key=kind+':'+region;let group=chunks.get(key);if(!group){group={kind,region,normal:n,center:V(pos),matrices:[]};chunks.set(key,group);}group.matrices.push(ground?ground.matrix(n,yaw,s,kind==='rock'?rockBounds:null,kind==='rock'):matrixAt(n,pos,yaw,s));countByKind[kind]=(countByKind[kind]||0)+1;});
 const cost=root=>{let n=0;root.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});return n;};
 for(const ch of chunks.values())if(ch.kind==='palm')splayPalms(ch.matrices,ground);
 const result=[];for(const ch of chunks.values()){const rock=lod=>{const key=`${ch.region}:${lod}`;if(!rockPrototypes.has(key))rockPrototypes.set(key,regionalRock(kit,ch.region,lod));return rockPrototypes.get(key);};const prototype=ch.kind==='rock'?rock(false):regionalFoliage(kit,ch.kind,ch.region)||requiredModel(kit,ch.kind),low=ch.kind==='rock'?rock(true):regionalFoliage(kit,ch.kind,ch.region,true);ch.objects=addInstances(scene,prototype,ch.matrices,`Habitat ${ch.kind}`);ch.lowObjects=low?addInstances(scene,low,ch.matrices,`Distant habitat ${ch.kind}`):[];ch.cost=cost(prototype);ch.lowCost=low?cost(low):ch.cost;ch.positions=ch.matrices.map(m=>new THREE.Vector3().setFromMatrixPosition(m));ch.selected=[];ch.lowSelected=[];
  if(ch.kind==='tree'){
   fitCoppice(ch,ground);
   fitBankRoots(ch,scene,kit.getObjectByName('bank-roots'),ground);
  }
  result.push(ch);
 }
 return {chunks:result,countByKind,triangles:0};
}


// Preserve the local silhouette while multiple explorers occupy one spawn.
// Hysteresis keeps a stationary pair from flickering on small corrections.
export function overlapsExplorer(distanceSquared,wasHidden=false){
 const limit=wasHidden ? .48 : .36;
 return distanceSquared<limit*limit;
}

// Report completed asset groups, not bytes. Leave the final step for the first frame.
export function loadArtwork(groups,onProgress){
 let done=0;
 const total=groups.length+1;
 onProgress(done,total);
 return Promise.all(groups.map(async request=>{
  const result=await request;
  onProgress(++done,total);
  return result;
 }));
}
export async function createRenderer(canvas,world,{onProgress=()=>{},qualityStorage,onLandingRoll=()=>{},onStroke=()=>{},onStep=()=>{},onTravel=()=>{},onPlayerWaypoint=()=>{}}={}){
 installShadowQuality(THREE.ShaderChunk);installPigment(THREE.ShaderChunk);
 const renderer=createGraphicsRenderer(canvas);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 let graphicsFailure=null;const onContextLost=event=>{event.preventDefault();graphicsFailure=new Error('The graphics connection was interrupted. Please reload the expedition.');};canvas.addEventListener('webglcontextlost',onContextLost);renderer.debug.onShaderError=()=>{graphicsFailure=new Error('A world material could not load on this device. Please retry the expedition.');};
 const worldLabels=createWorldLabels(canvas,{onActivate:onTravel,onPlayer:onPlayerWaypoint}),label=(text,sub)=>worldLabels.add(makeLabel(text,sub));const scene=new THREE.Scene();const stopTransformTracking=skipHiddenSceneTransforms(scene);scene.background=new THREE.Color('#182f4c');const camera=new THREE.PerspectiveCamera(55,1,.15,10000);
 // A returning player can spawn in front of either cottage. Start the
 // small silhouette kit alongside the common art so the first view is stable.
 const roofKit=loadOrchard(new GLTFLoader()).catch(()=>null);
 const loader=artLoader(new GLTFLoader()),departureWearables=createDepartureWearables(loader);const [gltf,atlas,moonMap,secretsKit,secretsAtlas,naturalKit,foliageAtlas,structureAtlas,cast,actorAtlas,coverAtlas,chapterKit,dressing,canopy,wildflowers,cumulus,wardrobe,crowns,treasures,meadow,loom,optics,nursery,heavens]=await loadArtwork([loader.loadAsync('./assets/landmarks.task'),new THREE.TextureLoader().loadAsync('./assets/natural-terrain.webp'),new THREE.TextureLoader().loadAsync('./assets/moon-albedo.webp'),loader.loadAsync('./assets/secrets-kit.task'),new THREE.TextureLoader().loadAsync('./assets/secrets-atlas.webp'),loader.loadAsync('./assets/natural-kit.task'),new THREE.TextureLoader().loadAsync('./assets/natural-foliage.webp'),new THREE.TextureLoader().loadAsync('./assets/natural-architecture.webp'),loader.loadAsync('./assets/actor-kit.task'),new THREE.TextureLoader().loadAsync('./assets/actor-materials.webp'),new THREE.TextureLoader().loadAsync('./assets/haytide.webp').catch(()=>null),loader.loadAsync('./assets/chapter-one-kit.task'),
  loader.loadAsync('./assets/horizons.task'),
  ...['canopy','wildflowers','cumulus'].map(name=>new THREE.TextureLoader().loadAsync('./assets/'+name+'.webp')),
  loader.loadAsync('./assets/expedition.task'),loader.loadAsync('./assets/crowns.task'),loader.loadAsync('./assets/treasures.task'),loadMeadow(loader),loadLoom(),loadOptics(loader),loadNursery(loader),loadFirmament(new GLTFLoader())
 ],onProgress);
 const decor=finishes(dressing.scene);
 const harvest=coverAtlas&&meadow?.kit.getObjectByName('rush-grain');
 const fieldAtlas=harvest?coverAtlas:await new THREE.TextureLoader().loadAsync('./assets/ground-botanicals-v2.webp');
 if(harvest)fieldAtlas.flipY=false;
 fieldAtlas.colorSpace=THREE.SRGBColorSpace;fieldAtlas.anisotropy=2;moonMap.colorSpace=THREE.SRGBColorSpace;
 const finds=finishes(treasures.scene);
 const kit=gltf.scene;kit.userData.optics=optics;installChapterArt(kit,chapterKit.scene);kit.add(...[...secretsKit.scene.children]);installActorArt(kit,cast.scene,actorAtlas);
 atlas.colorSpace=THREE.SRGBColorSpace;addCraftSurfaceDetail(kit,atlas);const sight=trailSight();installNaturalArt(kit,naturalKit.scene,foliageAtlas,atlas,sight);kit.updateMatrixWorld(true);validateKit(kit,world);installArchitectureMaterials(kit,structureAtlas);installBotanicalProps(kit,harvest?meadow.sheet:fieldAtlas,harvest?meadow.kit:null);installLandmarkStone(kit,wardrobe.scene,naturalKit.scene.userData.slate);atlas.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const terrain=makeTerrain(atlas,null,meadow?.trail,world.pois.find(p=>p.id==="ember-observation"),world.pois.find(p=>p.id==="ridge-approach"));
 const fittings={'field-house':'traveller-camp',spore:'luminous-mushroom',ephemeris:'echo-stone',geode:'resource-crystal'};
 for(const [prop,name] of Object.entries(fittings)){
  const trim=requiredModel(finds,prop),target=requiredModel(kit,name);
  // Keep each articulated lid and moving seal separate from its static hardware.
  if(prop==='spore'||prop==='ephemeris'){
   trim.material=trim.material.clone();
   trim.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.25,.95,diffuseColor.g)*.26;');
   };
  }
  target.add(trim);
 }
 const water=createOcean(chapterKit.scene.userData.wash),ocean=water.mesh,oceanUniforms=water.uniforms;scene.add(ocean);
 const ambient=new THREE.HemisphereLight('#d7eaff','#ce9a74',2.2);scene.add(ambient);const sun=new THREE.DirectionalLight('#fff0ce',3.5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:220});sun.shadow.bias=-.00035;sun.shadow.normalBias=.065;scene.add(sun,sun.target);
 const moonFill=new THREE.DirectionalLight('#93bdff',.35);scene.add(moonFill,moonFill.target);
 const sky=createSky(cumulus);scene.add(sky.dome,sky.clouds);
 const loadRiver=()=>new THREE.TextureLoader().loadAsync('./assets/river-of-stars.webp');
 const celestial=new THREE.Group();scene.add(celestial);const glow=glowTexture();const sunDisc=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffe4a5',transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));sunDisc.scale.setScalar(95);celestial.add(sunDisc);const orbits=celestialArt(heavens,moonMap);
 const {sunCore,moon,farPlanet}=orbits;
 celestial.add(sunCore,moon,farPlanet);
 const rng=random(world.seed^0x87651),starPos=[],starColors=[];for(let i=0;i<BACKGROUND_STAR_COUNT;i++){const n=spherePoint(rng),r=2200+rng()*800;starPos.push(...n.map(x=>x*r));const c=new THREE.Color().setHSL(.52+rng()*.17,.15+rng()*.3,.65+rng()*.3);starColors.push(c.r,c.g,c.b);}const starsGeo=new THREE.BufferGeometry();starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));starsGeo.setAttribute('color',new THREE.Float32BufferAttribute(starColors,3));const stars=new THREE.Points(starsGeo,new THREE.PointsMaterial({fog:false,sizeAttenuation:false,size:2.8,transparent:true,opacity:0,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending}));// Preserve every chart position. Give the bright points a small diffraction cross.
 stars.material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('gl_PointSize = size;',`
   float glint=fract(float(gl_VertexID)*.618034);
   gl_PointSize=size*(.7+glint*glint*glint*1.9);`);
  s.fragmentShader=s.fragmentShader.replace('#include <map_particle_fragment>',`
   vec2 p=abs(2.*gl_PointCoord-1.);
   float ray=(1.-smoothstep(.0,.18,min(p.x,p.y)))*(1.-max(p.x,p.y));
   diffuseColor.a*=min(1.,exp(-dot(p,p)*6.)+.56*ray);`);
 };
 celestial.add(stars);
 // Stream polar light independently from daylight entry and the globe.
 let curtains,curtainRequest,retryLight=0;
 function loadCurtains(){
  curtainRequest=import('../world/boreal.mjs').then(m=>{
   if(disposed)return;
   const b=tangentBasis(snowSlope.toArray());
   const frame=new THREE.Matrix4().makeBasis(V(b.right),snowSlope,V(b.forward).negate());
   return m.makeCurtains(new GLTFLoader(),frame,sheet=>disposed?null:renderer.compileAsync(sheet,camera,scene));
  }).then(kit=>{
   if(!kit)return;
   if(disposed)kit.dispose();
   else{curtains=kit;scene.add(kit.sheet);}
  }).catch(()=>{curtainRequest=null;retryLight=visualTime+18;});
 }
 installBedrock(decor);
 const ground=createTerrainContact(terrain.geometry),scatter=createScatter(scene,kit,world,ground);const contacts=meadowContacts();const groundCover=createGroundCover(scene,world,fieldAtlas,ground,finds.getObjectByName('daisy'),meadow,contacts,!!harvest);
 const vaultCentre=V(DEEP_REEF).multiplyScalar(WORLD_RADIUS-35);
 const vaultSky=new THREE.Color('#0aafbd'),vaultShade=new THREE.Color('#074766'),vaultEye=new THREE.Vector3();
 const horizons=createHorizons(scene,ground,world,decor,canopy,wildflowers,atlas,meadow,loom,contacts,sight,foliageAtlas);
 groundCover.setBlooms(horizons.blooms);
 const windflowers=windwheels(scene,world,ground,meadow,contacts);
 terrain.material.userData.route=createTrailMask(world,horizons.roots);
 const earth=createTerrainStream(terrain);scene.add(earth.mesh);
 dressCast(kit,wardrobe.scene);
 installCrowns(kit,crowns.scene);
 const oak=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.68,metalness:.072});
 for(const name of ['mill-base','mill-blades','crown-clover','shell-outer','crown-shell','tideglass-outer','crown-tideglass','ember-outer','crown-ember','ember-sock-far','ember-rotor'])requiredModel(kit,name).material=oak;
 finishGarden(kit.getObjectByName('conservatory'),gltf.scene.userData.garden,foliageAtlas,kit.userData.citrus,kit.userData.neroli);

 for(const name of new Set([...Object.values(LANDMARK_MODELS),'pavilion','bridge','shrine','chest','lighthouse'])){
  const model=kit.getObjectByName(name);
  if(model)batchArchitecture(model,findReactivePart(model,name));
 }
 let veil,veilTask;
 const marine=createMarine(scene,kit,world,ground),airCurrents=createAirCurrentVisual(scene,glow),floating=[];
 const observatoryScene=createObservatoryScene(scene,world,loader,secretsAtlas,ground,group=>renderer.compileAsync(group,camera,scene));
 const departureScene=createDepartureScene(scene,world,loader,group=>renderer.compileAsync(group,camera,scene),decor);
 const heightsScene=createHeightsScene(scene,world,loader,secretsAtlas,group=>renderer.compileAsync(group,camera,scene),terrain.material.userData.soil);
 const livingScene=createLivingScene(scene,world,loader,ground,secretsAtlas,group=>renderer.compileAsync(group,camera,scene),undefined,decor,terrain.material.userData,sight);
 const coastalScene=createCoastalScene(scene,world,loader,secretsAtlas,group=>renderer.compileAsync(group,camera,scene),ground);const whisperScene=createWhisperfallScene(scene,world,loader,secretsAtlas,kit,group=>renderer.compileAsync(group,camera,scene),fitStone);const chapterVisual=createChapterVisual(scene,kit,world,glow);const secretsScene=createSecretsScene(scene,kit,world,secretsAtlas,glow,wardrobe.scene.userData.tailor,orbits.aster,ground,renderer);const architecture=[...secretsScene.architecture,chapterVisual.arch,whisperScene.cameraShell,heightsScene.cameraShell,livingScene.cameraShell],staticObjects=[],workbenches=[],markers=[],reactive=[],actors=new Map(),displayedPlayers=new Map(),wildlife=new Map();
 const vBench=new THREE.Vector3();
 const pasture=V(BIOMES.find(b=>b.id==='clover').normal);
 const desertSky=V(BIOMES.find(b=>b.id==='sunstone').normal);
 let drySheet=null,retryDesert=0;
 async function seasonSand(){
  retryDesert=Infinity;
  let sheet;
  try{
   const [{YARDANG},{fragments}]=await Promise.all([import('../world/terrain/yardang-art.mjs'),import('../world/terrain/yardang-stones.mjs')]);
   if(disposed)return;
   sheet=await new THREE.TextureLoader().loadAsync('./assets/stream/'+YARDANG+'.webp');
   if(disposed){sheet.dispose();return;}
   sheet.flipY=false;sheet.colorSpace=THREE.SRGBColorSpace;
   groundCover.placeShale(fragments);
   drySheet=sheet;
   (terrain.material.userData.siroccoSheet??={value:null}).value=sheet;
  }catch{sheet?.dispose();retryDesert=visualTime+30;}
 }
 let retrySunshade=0,retryWadi=0,wadi;
 const coveSky=V(BIOMES.find(b=>b.id==='shell').normal);
 let strandSheet=null,retryCoast=0;
 async function paintStrand(){
  retryCoast=Infinity;
  let sheet;
  try{
   const [{THRIFT},{shore}]=await Promise.all([import('../world/terrain/thrift-art.mjs'),import('../world/terrain/thrift-stones.mjs')]);
   if(disposed)return;
   sheet=await new THREE.TextureLoader().loadAsync('./assets/stream/'+THRIFT+'.webp');
   if(disposed){sheet.dispose();return;}
   sheet.flipY=false;sheet.colorSpace=THREE.SRGBColorSpace;
   groundCover.plantStrand(shore);
   (terrain.material.userData.coastPaint??={value:null}).value=sheet;
   strandSheet=sheet;
  }catch{sheet?.dispose();retryCoast=visualTime+30;}
 }
 let retryStrandbell=0;
 const lagoonRidge=V(BIOMES.find(b=>b.id==='tideglass').normal);
 let retryTidespire=0;
 const emberSlope=V(BIOMES.find(b=>b.id==='ember').normal);
 let retryCragfox=0;
 const snowSlope=V(BIOMES.find(b=>b.id==='northlight').normal);
 let retrySnowglass=0;
 const fernwoodSky=V(BIOMES[0].normal);
 let paving,pendingPaving,pavingRetry=0;
 function prepareCrossroads(){
  if(disposed||paving||pendingPaving||visualTime<pavingRetry)return;
  pendingPaving=import('../world/terrain/setts.mjs').then(async m=>{
   if(disposed)return;
   const stage=await m.loadPaving(new GLTFLoader(),ground);
   try{
    if(!disposed)await renderer.compileAsync(stage.mesh,camera,scene);
    if(disposed){stage.dispose();return}
    scene.add(stage.mesh);
    paving=stage;
   }catch(e){stage.dispose();throw e}
  }).catch(()=>{pavingRetry=visualTime+30}).finally(()=>{pendingPaving=null});
 }
 function place(kind,p,scale=1){const obj=isDewBed(p)?plantBed(nursery,p,wardrobe.scene.userData.tailor):p.kind==='observation'&&!p.waterFeature?createObservationPost(kit):makeModel(kit,p.kind==='npc'?'npc-'+p.region:kind);obj.matrix.copy(matrixAt(p.normal,p.position,p.yaw||0,isDewBed(p)?1:(p.scale||1)*scale));obj.matrixAutoUpdate=false;scene.add(obj);if(p.kind==='npc')obj.updateMatrixWorld(true);return obj;}
 for(const poi of world.pois){if(poi.kind==='departure'||poi.kind==='landscape'||poi.kind==='heights'||poi.kind==='coastal'||poi.kind==='investigation'||poi.id==='fernwood-secret')continue;const kind=resolveModel(poi);
  const obj=poi.kind==='secret'?new THREE.Group():place(kind,poi);
  if(poi.kind==='secret'&&!['sunstone','northlight'].includes(poi.region)){
   obj.matrixAutoUpdate=false;scene.add(obj);
  }
  if(poi.kind==='board-work')workbenches.push(obj);if(poi.waterFeature)floating.push({obj,poi});if(isDewBed(poi)){reactive.push({poi,obj,bed:true,origin:V(poi.position)});}else if(['landmark','shrine','resource','cache'].includes(poi.kind)){const part=findReactivePart(obj,kind);if(part){const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:poi.region==='ember'?'#ffc092':poi.region==='northlight'?'#9ce9ff':'#a7f5e0',transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending}));halo.position.copy(part.position).add(new THREE.Vector3(0,.3,0));halo.scale.setScalar(4);if(kind==='mirror')halo.material.opacity=.12;part.parent.add(halo);reactive.push({poi,obj,part,rest:part.position.clone(),rotation:part.rotation.clone(),partScale:part.scale.clone(),halo});}else if(poi.region!=='clover'&&(kind==='flower'||kind==='resource-flower')){reactive.push({poi,obj,growth:true,base:obj.matrix.clone()});}}const details=obj.children.filter(o=>o.name.includes('-details-'));for(const detail of details){detail.castShadow=false;detail.visible=false;}staticObjects.push({obj,details,garden:['valve','lens','mirror'].includes(kind)?fitInstrument(obj,kind,kit.userData.azimuth):kind==='pavilion'?fitSun(obj,kit.userData.dawnwell,sight):kind==='orrery'?fitOrrery(obj,gltf.scene.userData.garden):kind==='chest'?fitCoffer(obj,kit.userData.burl):kind==='shrine'?dressWaystone(obj,poi,kit.userData.crests):kind==='conservatory'?gardenDistance(obj):kind==='cottage'?furnishCottage(obj,poi,kit.userData.hearth,kit.userData.print,kit.userData.crests):null,position:V(poi.position),distance:poi.kind==='landmark'?230:115,poi});if(poi.kind==='landmark'||poi.kind==='building'||['pavilion','shrine','lighthouse'].includes(kind))architecture.push(obj);
  if(poi.kind==='landmark'||poi.kind==='shrine'||poi.kind==='npc'||poi.kind==='resource'||poi.kind==='observation'||poi.kind==='secret'||poi.kind==='specimen'||['board-work','channel-marker','coast-watch','flight-trail'].includes(poi.kind)){const sprite=label(poi.kind==='observation'?(poi.waterFeature?'Reef fish lookout':`${BIOMES.find(b=>b.id===poi.region).animal.replace(/^./,c=>c.toUpperCase())} lookout`):poi.kind==='board-work'?'Sailboard workbench':poi.name,poi.kind==='board-work'?'COASTAL WORKBENCH':poi.kind==='specimen'?'FIELD SPECIMEN':poi.kind==='secret'?(['sunstone-secret','northlight-secret'].includes(poi.id)?'FIELD INSTRUMENT':'ROWAN’S RECORD'):poi.kind==='observation'?(poi.waterFeature?'REEF BUOY':'BINOCULAR POST'):poi.kind==='npc'?'REGIONAL GUIDE':poi.kind==='shrine'?'WAYSTONE':poi.kind==='resource'?'RESTORATION SITE':'REGIONAL LANDMARK');sprite.position.copy(V(poi.position)).addScaledVector(V(poi.normal),poi.kind==='landmark'?11:4);scene.add(sprite);const ring=trailSign(poi,ground);scene.add(ring);markers.push({poi,sprite,ring,obj});}
 }
 // Quest buildings use authored world descriptors and the matching shared collision manifest.
 for(const region of ['shell','tideglass']){const site=world.marine.find(r=>r.region===region);if(site){const n=offsetNormal(site.normal,-7,-4);if(sampleSurface(n)<-1.5){const p={normal:n,position:n.map(x=>x*(WORLD_RADIUS-.3)),yaw:1,scale:.7},obj=place('boat',p);floating.push({obj,poi:p});staticObjects.push({obj,position:V(p.position),distance:110});}}}

 const fur=wildlifeFinish(actorAtlas),animalCache=new Map();
 for(const animal of world.animals){const name=animal.model;const root=makeModel(kit,name);const coat=bindWildlife(root,fur,animalCache,wardrobe.scene);root.scale.setScalar(animal.scale||1);scene.add(root);wildlife.set(animal.id,{root,coat,display:V(animal.position),fresh:true,world,joints:articulation(root),descriptor:animal,last:V(animal.position)});}
 const wildlifeFocus=new Map();let focusedAnimal='';for(const b of BIOMES){const sprite=label(b.animal.replace(/^./,c=>c.toUpperCase()),'WILDLIFE');sprite.scale.multiplyScalar(.58);sprite.material.depthTest=true;sprite.visible=false;scene.add(sprite);wildlifeFocus.set(b.id,sprite);}
 const mapMarkers=new THREE.Group();scene.add(mapMarkers);for(const b of BIOMES){const marker=label(b.name);marker.position.copy(V(b.normal).multiplyScalar(WORLD_RADIUS+27));marker.scale.multiplyScalar(4.5);marker.userData.normal=b.normal;marker.userData.worldLabel.waystoneId=b.id+'-shrine';mapMarkers.add(marker);}mapMarkers.visible=false;
 const routeGeometry=new THREE.BufferGeometry(),routeLine=new THREE.Line(routeGeometry,new THREE.LineDashedMaterial({color:'#ffe7a6',dashSize:1.6,gapSize:1,transparent:true,opacity:.8,depthWrite:false}));scene.add(routeLine);
 const weather=createWeather(scene,ground);
 scatter.quarry=regionalBeds(scatter,()=>loadQuarry(loader),()=>disposed);
 const refreshHabitat=habitatStream(scatter,WORLD_RADIUS),lastView=new THREE.Quaternion(),lastLodPosition=new THREE.Vector3();
 const remoteMotion=new Map(),indigo=new THREE.Color('#6474a8'),lilac=new THREE.Color('#efbbb0'),golden=new THREE.Color('#ffb777'),midday=new THREE.Color('#fff2d9'),teal=new THREE.Color('#286986'),clear=new THREE.Color('#b6dfee');
 let railView=0,fovSpeed=0,wingOffset=0,framingGuide=false;
 const landedAtDial=waystoneArrival(world.pois,PLAYER_HEIGHT),clearDial=waystoneCamera(world.pois),frameDoor=cottageCamera(architecture),frameKeeper=keeperCamera(world.pois),frameMill=millCamera(whisperScene.group.matrix);
 const orbitTurn=new THREE.Vector3(),sightPoint=new THREE.Vector3(),sightNormal=new THREE.Vector3(),sightArray=[0,0,0],sightTargets=[],sightHits=[];
 // The open court uses the canopy cutaway when a column crosses the
 // explorer. Keep the roof solid from above and on steep camera orbits.
 let inCourt=false;
 const addSightTarget=o=>{if(o.userData.noSight||o.name.startsWith('cuprum-'))return;if(inCourt&&(o.name==='dawnwell-court'||o.name==='dawnwell-sight'))return;if(o.isMesh&&o.layers.mask!==0&&(!o.name.startsWith('hearth-')||o.name==='hearth-shell')&&o.name!=='dawnwell-far'&&o.name!=='dawnwell-sight-far'&&o.name!=='solstice-far'&&o.name!=='solstice-planets-far'&&o.name!=='meridian-far'&&o.name!=='equatorial-far'&&o.name!=='heartwood-far'&&!o.name.startsWith('heartwood-sprout'))sightTargets.push(o);};
 const transportForward=V(tangentBasis(V(world.spawn).normalize().toArray()).forward),previousUp=V(world.spawn).normalize(),previousPlayerPosition=V(world.spawn),travelStep=new THREE.Vector3(),lastGroundForward=transportForward.clone(),cameraTarget=V(world.spawn),cameraPosition=V(world.spawn),raycaster=new THREE.Raycaster();let initialized=false,coverPrepared=false,disposed=false,visualTime=0,lodTimer=1,lastRoute='',mapBlend=0,lastSnapshot=null,lastLocalId=null;
 const roofs=await roofKit;
 let retryLoft=roofs?Infinity:0;
 if(roofs)mountOrchard(roofs,staticObjects,()=>disposed);
 const inscriptions=staticObjects.filter(q=>q.poi?.kind==='secret'&&q.obj.parent===scene);
 const studies=staticObjects.filter(entry=>entry.poi?.kind==='specimen');
 let mist,requestingMist=false,nextStudy=0;
 async function streamStudies(){
  requestingMist=true;
  try{
   const {loadMist}=await import('../journal/mist.mjs');
   if(disposed)return;
   const specimens=await loadMist(loader,wardrobe.scene.userData.tailor,group=>disposed?undefined:renderer.compileAsync(group,camera,scene));
   if(disposed){specimens.dispose();return;}
   specimens.install(studies,ground,secretsScene);
   mist=specimens;lodTimer=1;
  }catch(e){
   nextStudy=visualTime+20;
   console.warn('Field studies unavailable',e);
  }finally{requestingMist=false;}
 }
 const havens=staticObjects.filter(item=>item.poi?.kind==='landmark'&&['shell','tideglass','ember'].includes(item.poi.region));
 for(const {obj,poi} of havens)fitSignal(obj,poi.region,oak);
 let havensReady=false,loadingHavens=false,retryHavens=0;
 async function streamHavens(){
  loadingHavens=true;
  let parts;
  try{
   const {loadHavens}=await import('../world/settlements/havens.mjs');
   if(disposed)return;
   parts=await loadHavens(loader,havens);
   if(!disposed)await renderer.compileAsync(parts.art,camera,scene);
   if(disposed){parts.dispose();return;}
   parts.install();havensReady=true;lodTimer=1;
  }catch(error){parts?.dispose();retryHavens=visualTime+30;console.warn('Landmark detail unavailable',error);}
  finally{loadingHavens=false;}
 }
 const cedarSite=staticObjects.find(i=>i.poi?.id==='fernwood-cache');
 let snag,cedarPending,retryCedar=0;
 async function streamCedar(){
  cedarPending=true;
  let model;
  try{
   const {cedar}=await import('../story/chapter-one/fernwood/cedar.mjs');
   if(disposed)return;
   model=await cedar(cedarSite,loader);
   if(!disposed)await renderer.compileAsync(model.art,camera,scene);
   if(disposed)model.dispose();else{model.install();snag=model;}
  }catch(e){model?.dispose();retryCedar=visualTime+15;console.warn('Cedar unavailable',e)}
  finally{cedarPending=false}
 }
 const plots=staticObjects.filter(i=>i.poi?.kind==='resource'&&i.poi.region==='clover');
 let fields,loadingFields=false,retryFields=0;
 async function streamFields(){
  loadingFields=true;
  let model;
  try{
   const {terraces,addWicket}=await import('../story/chapter-one/clover/sheaf.mjs');
   if(disposed)return;
   model=await terraces(plots,loader);
   if(!disposed)await renderer.compileAsync(model.art,camera,scene);
   if(disposed)model.dispose();else{
    model.install();fields=model;
    const jun=world.npcs.find(n=>n.id==='clover-npc');
    if(jun)void import('../story/chapter-one/clover/oat.mjs').then(m=>disposed?null:m.outfit({loader,kit,ground,material:fields.stone,
     root:staticObjects.find(a=>a.poi===jun||a.poi?.id===jun.id).obj})).then(stage=>{
      if(stage){if(disposed)stage.dispose();else fields.orchard=stage}
     }).catch(e=>console.warn('Jun’s fitting unavailable',e));
    if(jun)void addWicket(fields,loader,jun,ground,scene,a=>renderer.compileAsync(a,camera,scene),()=>disposed)
     .catch(e=>console.warn('Orchard gate unavailable',e));
   }
  }catch(e){model?.dispose();retryFields=visualTime+10;console.warn('Terraces unavailable',e)}
  finally{loadingFields=false}
 }
 const cliff=staticObjects.find(item=>item.poi?.kind==='flight-trail');
 const meadowCamp=V(positionAt(WIND_LANDING));
 const freight=staticObjects.filter(i=>i.poi?.kind==='resource'&&i.poi.region==='shell');
 let sounding,soundTask,pearl,pearlWait=0,opal,opalWait=0,salt,saltWait=0,wick,wickWait=0,jetty,jettyWait=0;
 const vPearl=new THREE.Color('#cdedff');
 const iona=staticObjects.find(i=>i.poi?.id==='tideglass-npc');
 let shore,shoreWait=0;
 const nori=staticObjects.find(i=>i.poi?.id==='shell-npc');
 const beaconSite=havens.find(item=>item.poi.region==='tideglass');
 const lighthouse=havens.find(item=>item.poi.region==='shell'),watchBuoy=floating.find(i=>i.poi.id==='tideglass-coast-watch');
 let kindling,loadingKindling=false,retryKindling=0,campOwner,packed=false,unfold;
 async function streamKindling(){
  loadingKindling=true;
  let stage;
  try{
   const {loadKindling}=await import('../backpack/kindling.mjs');
   if(disposed)return;
   stage=await loadKindling(loader,ground,groundCover,kit);
   if(!disposed)await renderer.compileAsync(stage.art,camera,scene);
   if(disposed){stage.dispose();return}
   kindling=stage;fitStone();scene.add(stage.art);
  }catch(e){
   stage?.dispose();retryKindling=visualTime+12;
   console.warn('Tent unavailable',e);
  }finally{loadingKindling=false}
 }
 let letters,loadingLetters=false,retryLetters=0;
 async function streamLetters(){
  loadingLetters=true;
  let stage;
  try{
   const {loadLetters}=await import('../story/chapter-one/clover/wind-letters.mjs');
   if(disposed)return;
   stage=await loadLetters(loader,ground,cliff.poi);
   if(!disposed)await renderer.compileAsync(stage.art,camera,scene);
   if(disposed){stage.dispose();return}
   letters=stage;scene.add(stage.art);
  }catch(e){
   stage?.dispose();retryLetters=visualTime+12;
   console.warn('Wind ribbon kit unavailable',e);
  }finally{loadingLetters=false}
 }
 const mill=staticObjects.find(item=>item.poi?.id==='clover-landmark');
 let pendingMill=false,retryMill=0,hopper,loadingHopper=false,retryHopper=0;
 async function streamHopper(){
  loadingHopper=true;
  let model;
  try{
   const {loadHopper}=await import('../story/chapter-one/clover/hopper.mjs');
   if(disposed)return;
   model=await loadHopper(mill.obj,loader,kit);
   if(!disposed)await renderer.compileAsync(model.art,camera,scene);
   if(disposed)model.dispose();else{model.install();hopper=model}
  }catch(e){model?.dispose();retryHopper=visualTime+15;console.warn('Hopper unavailable',e)}
  finally{loadingHopper=false}
 }
 async function streamMill(){
  pendingMill=true;
  let kit;
  try{
   const {loadMill}=await import('../story/chapter-one/clover/cuprum.mjs');
   if(disposed)return;
   kit=await loadMill(loader);
   if(!disposed)await renderer.compileAsync(kit.art,camera,scene);
   if(disposed){kit.dispose();return;}
   mill.garden=kit.install(mill.obj);
   mill.casters??=[];
   for(const mesh of ['cuprum-sails','cuprum-tower','cuprum-gear']){
    const part=mill.obj.getObjectByName(mesh);
    part.castShadow=!!mill.shadowed;mill.casters.push(part);
   }
   lodTimer=1;
  }catch(error){kit?.dispose();retryMill=visualTime+30;console.warn('Copperwind detail unavailable',error);}
  finally{pendingMill=false;}
 }
 const terrace=staticObjects.find(item=>item.poi?.id==='ember-observation');
 let firebell,pendingFirebell=false,retryFirebell=0;
 async function streamFirebell(){
  pendingFirebell=true;
  try{
   const {loadBank,firebellBank}=await import('../story/chapter-two/heights/firebell.mjs');
   if(disposed)return;
   const bank=firebellBank(await loadBank(loader),terrace.obj,terrain.material.userData.haze??={value:scene.background.clone()});
   if(disposed){bank.dispose();return;}
   scene.add(bank.mesh);firebell=bank;
  }catch(error){retryFirebell=visualTime+30;console.warn('Ember scree unavailable',error)}
  finally{pendingFirebell=false;}
 }
 const sights=prepareSights(staticObjects,loader,glow,kit);
 const cases=flightCases(loader),feet=footShadows(scene,glow),visits=createVisits(staticObjects,scene,loader,glow,kit);const offstage=[];
 const nets=prepareNets(staticObjects,ground,loader,glow);
 const updateMoorings=prepareMoorings(floating,scene,kit,ground);
 const buoys=floating.filter(item=>item.poi.kind==='channel-marker');
 const quietSite=staticObjects.find(a=>a.poi?.id==='shell-coast-watch');
 const counter=world.pois.find(a=>a.id==='salt-winch');
 const fishSite=world.pois.find(p=>p.id==='reef-ravine-observation');
 const shoalCentre=fishSite&&V(fishSite.position).addScaledVector(V(fishSite.normal),1.82);
 const restSite=world.pois.find(p=>p.id==='lamp-rest-observation'),restFace=restSite&&V(restSite.position);
 const springSite=world.pois.find(a=>a.id==='salt-float'),crossing=world.pois.find(a=>a.id==='ridge-bridge');
 const springBase=springSite&&V(springSite.position);
 let beach,beachWait=0,spring,springWait=0;
 const narrows=[chapterVisual.arch.position,...buoys.map(item=>V(item.poi.position))];
 let crescent,breathWait=0,marl,loadingMarl=false,retryMarl=0;
 async function streamMarl(){
  loadingMarl=true;
  try{
   const {loadMarl,installMarl,disposeMarl}=await import('../story/chapter-one/shell/marl.mjs');
   if(disposed)return;
   const detail=await loadMarl(loader);
   if(disposed){disposeMarl(detail);return;}
   marl=installMarl(detail,chapterVisual.arch,buoys);
  }catch(err){retryMarl=visualTime+30;console.warn('Channel carving unavailable',err)}
  finally{loadingMarl=false;}
 }
 const quality=createAdaptiveQuality({storage:qualityStorage,onChange:()=>{lodTimer=1;resize();}});
 let traces,fetchingTraces=false,retryTraces=0;
 async function streamTraces(){
  fetchingTraces=true;
  try{
   const {loadTraces}=await import('../movement/tread.mjs');
   if(disposed)return;
   const deck=await loadTraces(loader,ground);
   if(disposed){deck.dispose();return;}
   traces=deck;scene.add(deck.root);
  }catch(e){retryTraces=visualTime+30;console.warn('Footprints unavailable',e)}
  finally{fetchingTraces=false;}
 }
 let echo,echoPending=false,retryEcho=0;
 async function streamEcho(){
  echoPending=true;
  try{
   const {readEchoKit,seatEchoes,disposeEchoKit}=await import('../journal/echo.mjs');
   if(disposed)return;
   const kit=await readEchoKit(loader);
   if(disposed){disposeEchoKit(kit);return;}
   echo=seatEchoes(kit,inscriptions,ground);fitStone();
  }catch(e){retryEcho=visualTime+30;console.warn('Inscription unavailable',e)}
  finally{echoPending=false;}
 }
 let road,roadPending=false,retryRoad=0;
 function fitStone(){
  const coast=strand?.stoneLift,slab=road?.lift,seal=echo?.lift;
  ground.diveLift=seal;
  ground.stoneLift=point=>Math.max(coast?.(point)||0,slab?.(point)||0,seal?.(point)||0,kindling?.lift(point)||0,jetty?.lift(point)||0,whisperScene.lift(point),sights.lift(point),wadi?.lift(point)||0);
 }
 async function streamRoad(){
  roadPending=true;
  try{
   const {loadWay}=await import('../world/terrain/causeway.mjs');
   if(disposed)return;
   const built=await loadWay(loader);
   if(disposed){built.dispose();return;}
   road=built;fitStone();scene.add(built.root);
  }catch(e){retryRoad=visualTime+30;console.warn('Path detail unavailable',e)}
  finally{roadPending=false;}
 }
 let strand,bankPending=false,retryBank=0;
 async function streamBank(){
  bankPending=true;
  try{
   const {loadStrand}=await import('../world/terrain/strand.mjs');
   if(disposed)return;
   const bank=await loadStrand(loader);
   if(disposed){bank.dispose();return;}
   strand=bank;fitStone();scene.add(bank.root);
   (terrain.material.userData.bankGrain??={value:null}).value=bank.sand;
  }catch(e){retryBank=visualTime+30;console.warn('Shore detail unavailable',e)}
  finally{bankPending=false;}
 }
 let foam,streamingFoam=false;
 async function streamFoam(){
  streamingFoam=true;
  try{
   const {loadBrine}=await import('../story/chapter-one/tideglass/brine.mjs');
   if(disposed)return;
   const wet=await loadBrine(loader);
   if(disposed){wet.dispose();return}
   foam=wet;scene.add(...wet.list);
  }catch(e){console.warn('Water spray unavailable',e)}
 }
 let testOrbit=null;
 const frameCabin=cabinFraming(camera);
 function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);applyGraphicsProfile({renderer,scene,sun,groundCover},quality.profile,{dpr:window.devicePixelRatio||1,width:w,height:h});const size=renderer.getSize?.(new THREE.Vector2());if(!size||size.x!==w||size.y!==h)renderer.setSize(w,h,false);frameCabin.resize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}resize();
 // In this Three WebGL build the shadow pass and next colour pass
 // share a frame id. After the last shadow pass, advance once so both
 // instance buffers and skeletons upload before the unshadowed draw.
 // Otherwise the first dusk frame can draw yesterday's instance list
 // with today's count and freeze that canopy until the next camera move.
 let shadowRefreshed=false;
 scene.onBeforeRender=function refreshUploads(renderer,currentCameraScene,view){
  if(ocean.visible)water.update(view,earth.innerRadius);
  if(view!==camera)return;
  const refresh=sun.shadow.autoUpdate||sun.shadow.needsUpdate;
  if(shadowRefreshed&&!refresh)renderer.info.render.frame++;
  shadowRefreshed=refresh;
 };
 let farewell;
 async function stageFarewell(turn){
  const {createShot}=await import('../story/chapter-three/workshop/cradle.mjs');
  if(turn.closed||disposed)return;
  const shot=await createShot({kit,loader,aster:orbits.aster,knock:turn.knock});
  if(turn.closed||disposed){shot.dispose();return}
  farewell?.dispose();
  const release=shot.dispose;
  farewell=turn.shot=shot;
  shot.dispose=()=>{if(farewell===shot){turn.shot=farewell=null;release()}};
 }
 let rotors,loadingDrive=false,retryDrive=0;
 const ridgeAxis=V(FLIGHT_CLIFF);
 let wall,retryWall=0,clocks,retryClocks=0;
 let lea=null,loadingLea=false,retryLea=0;
 async function streamLea(){
  loadingLea=true;
  try{
   const {trefoil}=await import('../story/chapter-one/clover/trefoil.mjs');
   if(disposed)return;
   const plants=await trefoil(loader);
   if(disposed){plants.dispose();return;}
   lea=plants;
   groundCover.plantClover(lea);
   (terrain.material.userData.mead??={value:null}).value=lea.sheet;
  }catch{retryLea=visualTime+30;}
  finally{loadingLea=false;}
 }
 let chartView=null,openingAtlas=false,retryAtlas=0,readingAtlas=false;
 function requestAtlas(){
  if(chartView||openingAtlas||disposed||performance.now()<retryAtlas)return;
  openingAtlas=true;
  import('../interface/armillary.mjs').then(m=>disposed?null:m.createArmillary({canvas,world,loader,onTravel,onPlayerWaypoint}))
   .then(chart=>{if(disposed)chart?.dispose();else chartView=chart})
   .catch(()=>{retryAtlas=performance.now()+30000;})
   .finally(()=>{openingAtlas=false});
 }
 function update(sim,localId,dt,options={}){
  if(!rotors&&!loadingDrive&&sim.wingTier===2&&performance.now()>=retryDrive){
   loadingDrive=true;
   import('../flight/rotor.mjs').then(m=>disposed?null:m.loadRotors(loader)).then(art=>{
    if(disposed)art?.dispose();else rotors=art;
   }).catch(()=>{loadingDrive=false;retryDrive=performance.now()+30000});
  }
  const reel=options.cradle;
  if(reel?.shot&&!disposed&&!reel.closed){
   reel.shot.draw(renderer,camera.aspect,Math.max(0,Math.min(.08,dt)),reel.i-1,options.reducedMotion,reel.full);
   initialized=false;return;
  }
  const capture=options.performanceCapture,workStart=capture?performance.now():0;
  if(disposed)return;if(graphicsFailure)throw graphicsFailure;dt=clamp(Number.isFinite(dt)?dt:0,0,.08);visualTime+=dt;lastSnapshot=sim;lastLocalId=localId;const players=Object.fromEntries(Object.entries(sim.players).map(([id,p])=>[id,departureDisplayPlayer(sim,id,p)]).filter(([,p])=>p));for(const id of remoteMotion.keys())if(!players[id])remoteMotion.delete(id);if(sim._networkSnapshot)for(const [id,p]of Object.entries(players))if(id!==localId){if(!remoteMotion.has(id))remoteMotion.set(id,createRemoteMotion());players[id]=remoteMotion.get(id).update(p,sim._networkSnapshot,dt);}const local=players[localId]||Object.values(players)[0];if(!local)return;
  if(options.map&&!options.reel){
   if(!chartView)requestAtlas();
   else{
    readingAtlas=true;
    chartView.draw(renderer,options,players,localId,sim,dt);
    return;
   }
  }
  if(readingAtlas){
   chartView.hide();readingAtlas=false;initialized=false;mapBlend=0;
  }
  ground.setCrossing(sim.heights?.bridge?crossing:null);
  for(const [id,p] of Object.entries(players)){const target=V(p.position);let shown=displayedPlayers.get(id);if(!shown){shown={position:target.clone(),teleported:true};displayedPlayers.set(id,shown);}else{const gap=shown.position.distanceToSquared(target);shown.teleported=gap>625||(gap>9&&p.grounded&&landedAtDial(target));if(shown.teleported)shown.position.copy(target);else if(id!==localId&&sim._networkSnapshot)shown.position.copy(target);else shown.position.lerp(target,1-Math.exp(-dt*(id===localId?18:10)));}
   // Standing feet meet the visible triangles; airborne height continues to follow physics.
   // Preserve horizontal smoothing and companion interpolation while airborne.
   if(id===localId||p.grounded){const shownUp=shown.position.clone().normalize();const radius=p.grounded?ground.characterRadius(shownUp.toArray(),p.normal,target.length()):target.length();shown.position.copy(shownUp).multiplyScalar(radius);}
  }const pos=displayedPlayers.get(local.id)?.position.clone()||V(local.position);travelStep.subVectors(pos,previousPlayerPosition);if(travelStep.lengthSq()>625||displayedPlayers.get(local.id)?.teleported)initialized=false;previousPlayerPosition.copy(pos);const up=pos.clone().normalize(),transport=new THREE.Quaternion().setFromUnitVectors(previousUp,up);transportForward.applyQuaternion(transport).projectOnPlane(up).normalize();previousUp.copy(up);
  const yaw=Number.isFinite(options.yaw)?options.yaw:0,pitch=clamp(Number.isFinite(options.pitch)?options.pitch:.32,.08,1.25),distance=clamp(Number.isFinite(options.distance)?options.distance:14,5,36),freeForward=transportForward.clone().applyAxisAngle(up,yaw).normalize(),forward=V(groundCameraForward(up.toArray(),freeForward.toArray(),local.heading,options.follow));
  if(initialized&&options.follow&&!options.map&&mapBlend<.01&&
     (local.mode==='walk'||local.mode==='run'||local.mode==='idle')&&!sim.departure?.crew[localId]?.working){
   lastGroundForward.applyQuaternion(transport).projectOnPlane(up).normalize();
   followBearing(orbitTurn,lastGroundForward,forward,up,distance,dt);
  }
  lastGroundForward.copy(forward);
  const diving=!!(local.diving||local.mode==='dive'),waterCeiling=WORLD_RADIUS+WATER_LEVEL-.45;
  const work=sim.departure?.crew[localId]?.working;
  // Portrait framing needs a head start. The wing can be wider than
  // the view by the time the two camera springs have caught up.
  const launching=local.flight?.phase==='launch';
  const settling=actors.get(localId)?.layTime;
  const desiredOffset=options.follow&&(settling>0&&settling<.82||local.mode==='glide'||launching)&&!options.map&&!work?
   wingCameraOffset(camera.aspect,local.flight?.gear||0,distance):0;
  wingOffset+=(desiredOffset-wingOffset)*(1-Math.exp(-dt*(desiredOffset>wingOffset?6:3.5)));
  if(wingOffset<.0001)wingOffset=0;
  frameCabin.update(local.departureCabin&&!options.map,true);
  const orbitRange=local.departureCabin?Math.max(17,distance):distance+(diving||work?0:wingOffset);
  const target=pos.clone().addScaledVector(up,diving?.58:1.03);if(!work&&!options.map&&!local.departureCabin)frameSwimmer(target,sightPoint,up,forward,local,camera.aspect,diving);if(['form','roll'].includes(work)){const site=departureSites(world)[0],b=tangentBasis(site.normal),w=sim.departure.workshop;target.copy(V(site.position)).addScaledVector(V(b.right),work==='form'?-5:w.cradle.x).addScaledVector(V(b.forward),work==='form'?0:-w.cradle.z).addScaledVector(V(site.normal),work==='form'?1.6:1.3);}if(diving&&target.length()>waterCeiling-.2)target.setLength(waterCeiling-.2);const orbitPitch=diving?diveOrbitPitch(pitch,target.length(),waterCeiling):pitch,wanted=target.clone().addScaledVector(forward,-orbitRange*Math.cos(orbitPitch)).addScaledVector(up,orbitRange*Math.sin(orbitPitch));
  // Over the windward rail, keep the bow in sight and the print visible.
  // Free orbit, maps and cutaways always have exclusive control.
  const riding=options.follow&&!options.map&&!work&&!options.reducedMotion&&!options.reel&&!local.departureCabin;
  if(!riding||!initialized)railView=0;
  const offset=riding&&local.mode==='sail'?sailFollowAngle(camera.aspect,local.sail.bank):0;
  railView+=(offset-railView)*(1-Math.exp(-dt*5));
  if(railView>.0001){
   wanted.sub(target).applyAxisAngle(up,-railView).add(target);
   // Slide the view across the deck instead of turning further away from
   // the course. Leave room for the sail on a narrow portrait screen.
   sightPoint.crossVectors(up,forward).multiplyScalar(Math.min(1.18,orbitRange*railView*1.06));
   wanted.add(sightPoint);target.add(sightPoint);
  }
  const onFoot=local.mode==='walk'||local.mode==='run'||local.mode==='idle';
  const normalView=!work&&!options.map&&!diving&&!options.reducedMotion&&mapBlend<.01&&(onFoot||local.mode==='jump');
  framingGuide=frameKeeper(target,wanted,up,forward,pitch,orbitRange,dt,normalView&&onFoot&&local.grounded,!initialized||!normalView,options.follow?null:yaw,!sim.quests.fernwood);
  if(frameMill(target,wanted,forward,options.follow?null:yaw,pitch,orbitRange,dt,normalView&&onFoot&&local.grounded&&!framingGuide,!initialized))framingGuide=true;
  if(options.fleche&&options.fleche.aisle(target,wanted,normalView&&options.follow&&onFoot&&local.grounded&&!framingGuide,dt))framingGuide=true;
  if(options.barometer&&options.barometer.aisle(target,wanted,normalView&&options.follow&&onFoot&&local.grounded&&!framingGuide,dt))framingGuide=true;
  if(normalView&&onFoot&&options.follow&&local.grounded&&!framingGuide&&!options.reel)livingScene.ascent(target,wanted,up,forward,pitch,orbitRange);
  if(diving&&riding&&mapBlend<.01&&restFace)framingGuide=glimpseRest(target,wanted,up,forward,restFace,sightPoint,camera.aspect);
  if(diving&&riding&&mapBlend<.01&&!framingGuide&&shoalCentre){
   framingGuide=frameShoal(target,wanted,up,forward,shoalCentre,sightPoint,camera.aspect,orbitRange,pitch);
  }
  if(!work&&!options.map&&!diving&&onFoot)frameDoor(target,wanted);
  // Stop the camera before terrain and actual architectural surfaces along its sightline.
  const moving=local.mode==='run'||local.mode==='glide'||local.mode==='sail',speed=Math.hypot(...local.velocity);
  const widening=options.reducedMotion||options.map||work||!moving?0:Math.min(5,speed*.29);
  fovSpeed+=(widening-fovSpeed)*(1-Math.exp(-dt*3.5));
  if(Math.abs(camera.fov-55-fovSpeed)>.01){camera.fov=55+fovSpeed;camera.updateProjectionMatrix();}
  const direction=wanted.clone().sub(target),rayLength=direction.length();direction.normalize();let safeDistance=clearDial(target,direction,rayLength);
  for(let i=1;i<=20;i++){const d=rayLength*i/20;if(d>safeDistance)break;const p=sightPoint.copy(target).addScaledVector(direction,d),n=sightNormal.copy(p).normalize();if(p.length()<Math.max(ground.radiusAt(n.toArray(sightArray))+.65,diving?-Infinity:WORLD_RADIUS+WATER_LEVEL+.65)){safeDistance=Math.max(1.2,d-rayLength/20-.5);break;}}
  raycaster.set(target,direction);raycaster.far=safeDistance;sightTargets.length=0;
  for(const list of [architecture,livingScene.cameraObjects,departureScene.cameraObjects])for(const o of list){
   if(o.position.distanceToSquared(pos)>3025&&sightPoint.setFromMatrixPosition(o.matrix).distanceToSquared(pos)>3025)continue;
   inCourt=o.name==='pavilion'&&onFoot&&!work&&!options.map&&pitch<.4&&sightPoint.setFromMatrixPosition(o.matrix).distanceToSquared(pos)<49;
   o.updateWorldMatrix(true,true);o.traverse(addSightTarget);
  }
  // A separate sightline for each nearby arch keeps its passage hollow.
  // Select first so an abrupt change of region never uses last frame's bank.
  if(mapBlend<.3)for(const zone of horizons.ranges){
   if(zone.anchor.distanceToSquared(pos)>165*165)continue;
   zone.selectVista(pos,diving);
   const bank=zone.meshes[0];
   if(bank.visible&&bank.boundingSphere.distanceToPoint(pos)<rayLength+5)sightTargets.push(bank);
  }
  const solidFaces=sightTargets;sightHits.length=0;const hit=raycaster.intersectObjects(solidFaces,false,sightHits)[0];if(hit)safeDistance=Math.max(1.1,hit.distance-.45);wanted.copy(target).addScaledVector(direction,safeDistance);
  // Keep jump bob gentle. For a real drop, carry the same radial
  // displacement as the explorer, including the last step onto land.
  // The old speed cap left the camera metres above a fast touchdown.
  if(initialized&&!work&&!options.map&&mapBlend<.01){
   let fall=0;
   if(options.follow&&!options.reel&&!local.departureCabin&&!diving){
    const previous=actors.get(localId)?.airFallSpeed||0;
    if((local.mode==='jump'&&!local.grounded)||(onFoot&&local.grounded&&previous>12)){
     const delta=Math.min(0,travelStep.dot(up));
     const speed=Math.max(previous,-local.velocity[0]*up.x-local.velocity[1]*up.y-local.velocity[2]*up.z);
     const u=clamp((speed-10)/12,0,1);
     const gentle=local.grounded?0:.88*clamp(delta+dt*3,-dt*30,0);
     fall=gentle+(delta-gentle)*u*u*(3-2*u);
    }
   }
   travelStep.projectOnPlane(up).clampLength(0,dt*32).multiplyScalar(.88).addScaledVector(up,fall);
   cameraTarget.add(travelStep);
   cameraPosition.add(travelStep);
  }
  const blend=1-Math.exp(-dt*8);mapBlend+=(Number(!!options.map)-mapBlend)*(1-Math.exp(-dt*5));const mapYaw=Number.isFinite(options.mapYaw)?options.mapYaw:0,mapPitch=clamp(Number.isFinite(options.mapPitch)?options.mapPitch:.25,-1.45,1.45),globe=new THREE.Vector3(Math.sin(mapYaw)*Math.cos(mapPitch),Math.sin(mapPitch),Math.cos(mapYaw)*Math.cos(mapPitch)).multiplyScalar(clampMapDistance(options.mapDistance));const finalTarget=target.clone().lerp(new THREE.Vector3(),mapBlend),finalPosition=wanted.clone().lerp(globe,mapBlend);
  if(!initialized){cameraPosition.copy(finalPosition);cameraTarget.copy(finalTarget);initialized=true;}else{cameraPosition.lerp(finalPosition,blend);cameraTarget.lerp(finalTarget,blend);}const cn=cameraPosition.clone().normalize(),minimum=cameraFloorRadius(cn.toArray(),local.diving||local.mode==='dive');if(cameraPosition.length()<minimum)cameraPosition.copy(cn).multiplyScalar(minimum);if(mapBlend<.1){const finalRay=cameraPosition.clone().sub(cameraTarget);const finalRange=finalRay.length();finalRay.normalize();raycaster.set(cameraTarget,finalRay);raycaster.far=clearDial(cameraTarget,finalRay,finalRange);if(raycaster.far<finalRange)cameraPosition.copy(cameraTarget).addScaledVector(finalRay,raycaster.far);const obstruction=raycaster.intersectObjects(solidFaces,false)[0];if(obstruction)cameraPosition.copy(cameraTarget).addScaledVector(finalRay.normalize(),Math.max(.8,obstruction.distance-.4));}if(diving&&mapBlend<.1){if(cameraTarget.length()>waterCeiling-.2)cameraTarget.setLength(waterCeiling-.2);cameraPosition.fromArray(clipCameraToWater(cameraPosition.toArray(),cameraTarget.toArray(),waterCeiling));}// Match the fleet transform exactly through the steep vertical climb.
  const craft=local.departureCabin&&sim.departure.flight.players[localId];
  if(craft&&!options.map&&!options.reel&&(!sim.departure.flags.includes('hop')||sim.departure.crew[localId]?.flightTest===2||craft.mode==='pod')){
   const pod=craft.mode==='pod'?1:0;
   testOrbit??={yaw,pitch,wide:pod};
   testOrbit.wide+=(pod-testOrbit.wide)*(options.reducedMotion?1:1-Math.exp(-dt*7));
   const wide=testOrbit.wide,range=Math.max(10,6.8/camera.aspect)*(1+.72*wide)*clamp(distance/14,.88,1.5);
   const angle=clamp(.125+pitch-testOrbit.pitch+.13*wide,.05,1.12);
   direction.set(.28,0,1).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,up)).applyAxisAngle(up,yaw-testOrbit.yaw);
   cameraTarget.fromArray(craft.position).addScaledVector(up,.35+wide*2.95);
   cameraPosition.copy(cameraTarget).addScaledVector(direction,range*Math.cos(angle)).addScaledVector(up,range*Math.sin(angle));
   cn.copy(cameraPosition).normalize();
   cameraPosition.setLength(Math.max(cameraPosition.length(),cameraFloorRadius(cn.toArray(),false)));
  }else testOrbit=null;
  camera.position.copy(cameraPosition);camera.up.copy(up).lerp(UP,mapBlend).normalize();camera.lookAt(cameraTarget);
  mapMarkers.visible=mapBlend>.65;if(mapMarkers.visible)for(const marker of mapMarkers.children){marker.visible=V(marker.userData.normal).dot(camera.position.clone().normalize())>.1;marker.userData.worldLabel.unlocked=sim.unlocked.includes(marker.userData.worldLabel.waystoneId);}
  const time=Number.isFinite(sim.time)?sim.time:visualTime,environment=sampleEnvironment(biomeAt(up.toArray()).id,sim.players?campTime(sim,localId):time,up.toArray()),sunDir=V(environment.sunDirection),localDay=environment.daylight,light=lightingFor(environment,mapBlend);sun.position.copy(pos).addScaledVector(sunDir,100);sun.target.position.copy(pos);sun.intensity=light.sun;setShadowQuality(sun,quality.profile.shadows&&mapBlend<.35&&light.sun>=.02);ambient.intensity=light.ambient;ambient.position.copy(up).lerp(UP,mapBlend);moonFill.position.copy(pos).addScaledVector(sunDir,-120);moonFill.target.position.copy(pos);moonFill.intensity=light.moon;sunDisc.position.fromArray(celestialPosition('home-sun',time));sunCore.position.copy(sunDisc.position);moon.position.fromArray(celestialPosition('pale-moon',time));stars.material.opacity=light.stars;scene.background.set('#081323').lerp(new THREE.Color('#c2dfe1'),localDay*(1-mapBlend));scene.background.lerp(new THREE.Color('#798d99'),environment.cloudiness*localDay*.32*(1-mapBlend));if(terrain.material.userData.shader){const u=terrain.material.userData.shader.uniforms;u.hazeColor.value.copy(scene.background);if(u.wetPath)u.wetPath.value=light.shower;u.tidalTime.value=visualTime;u.grottoTime.value=options.reducedMotion?0:time;u.tidalLight.value=localDay;}scene.fog??=new THREE.FogExp2('#779daf',.002);scene.fog.color.copy(scene.background);scene.fog.density=(.0045+environment.cloudiness*.003+light.shower*.0065)*Math.max(0,1-(camera.position.length()-WORLD_RADIUS)/160);renderer.toneMappingExposure=light.exposure;oceanUniforms.time.value=time;oceanUniforms.sunDirection.value.copy(sunDir);oceanUniforms.daylight.value=localDay;sky.update(camera,sunDir,environment.cloudiness,time,quality.profile.id,light.shower);
  // The daytime title scene needs no stars. Fetch on the first real
  // expedition frame, even in daylight, so sunset needs no new request.
  if(!paving&&localId!=='preview'&&up.dot(fernwoodSky)>.974)prepareCrossroads();
  paving?.update(cameraPosition,light.shower);
  if(localId!=='preview')sky.prepareNight(loadRiver);if(!coverPrepared){groundCover.prepare(pos);coverPrepared=true;}
  if(localId!=='preview'&&mapBlend<.1&&up.dot(desertSky)>.805){
   if(visualTime>=retryDesert)void seasonSand();
   const fade=terrain.material.userData.siroccoFade;
   if(drySheet&&fade&&fade.value<1)fade.value=Math.min(1,fade.value+dt*1.6);
  }
  if(visualTime>=retryWadi&&localId!=='preview'&&mapBlend<.1&&up.dot(desertSky)>.92){
   retryWadi=Infinity;
   import('../story/chapter-one/sunstone/wadi.mjs').then(m=>disposed?null:m.irrigate({scene,loader,world,ground,contacts,horizons,groundCover,closed:()=>disposed})).then(result=>{
    if(disposed)result?.dispose();else if(result){wadi=result;fitStone();}
   }).catch(()=>{retryWadi=visualTime+25;});
  }
  if(visualTime>=retrySunshade&&localId!=='preview'&&mapBlend<.1&&up.dot(desertSky)>.77){
   retrySunshade=Infinity;
   import('../story/chapter-one/sunstone/sunshade.mjs').then(m=>disposed?null:m.fitSunstone(loader,staticObjects,()=>disposed)).catch(()=>{retrySunshade=visualTime+20;});
  }
  if(localId!=='preview'&&mapBlend<.1&&Math.max(up.dot(coveSky),up.dot(lagoonRidge))>.823){
   if(visualTime>=retryCoast)void paintStrand();
   const wash=terrain.material.userData.coastReady;
   if(strandSheet&&wash&&wash.value<1)wash.value=Math.min(1,wash.value+dt*1.8);
  }
  if(visualTime>=retryStrandbell&&localId!=='preview'&&mapBlend<.1&&up.dot(coveSky)>.77){
   retryStrandbell=Infinity;
   import('../world/settlements/strandbell.mjs').then(m=>disposed?null:m.fitShellCove(loader,staticObjects,()=>disposed)).catch(()=>{retryStrandbell=visualTime+20;});
  }
  if(visualTime>=retryTidespire&&localId!=='preview'&&mapBlend<.1&&up.dot(lagoonRidge)>.77){
   retryTidespire=Infinity;
   import('../world/settlements/tidespire.mjs').then(m=>disposed?null:m.fitTideglass(loader,staticObjects,()=>disposed)).catch(()=>{retryTidespire=visualTime+20;});
  }
  if(visualTime>=retryCragfox&&localId!=='preview'&&mapBlend<.1&&up.dot(emberSlope)>.77){
   retryCragfox=Infinity;
   import('../world/settlements/cragfox.mjs').then(m=>disposed?null:m.fitEmber(loader,staticObjects,()=>disposed)).catch(()=>{retryCragfox=visualTime+20;});
  }
  if(visualTime>=retrySnowglass&&localId!=='preview'&&mapBlend<.1&&up.dot(snowSlope)>.77){
   retrySnowglass=Infinity;
   import('../world/settlements/snowglass.mjs').then(m=>disposed?null:m.fitNorthlight(loader,staticObjects,()=>disposed)).catch(()=>{retrySnowglass=visualTime+20;});
  }
  if(!clocks&&localId!=='preview'&&!diving&&mapBlend<.1&&visualTime>=retryClocks&&up.dot(ridgeAxis)>.924){
   retryClocks=Infinity;
   import('../world/terrain/pappus.mjs').then(m=>disposed?null:m.loadClocks(loader,ground,contacts)).then(art=>{
    if(!art)return;
    if(disposed){art.dispose();return;}
    clocks=art;scene.add(art.root);
   }).catch(()=>{retryClocks=visualTime+22;});
  }
  if(wall)wall.update(camera.position,mapBlend);
  if(localId!=='preview'&&mapBlend<.1&&visualTime>=retryWall&&up.dot(ridgeAxis)>.68){
    retryWall=Infinity;
    import('../story/chapter-one/clover/sundrop.mjs').then(m=>disposed?null:m.loadEscarpment(loader)).then(art=>{
     if(!art)return;
     if(disposed){art.dispose();return;}
     wall=art;wall.update(camera.position,mapBlend);scene.add(art.mesh);
    }).catch(()=>{retryWall=visualTime+22});
  }
  if(localId!=='preview'&&mapBlend<.1&&up.dot(pasture)>.804){
   if(visualTime>=retryLoft){
    retryLoft=Infinity;
    fitOrchard(loader,staticObjects,()=>disposed).catch(()=>{retryLoft=visualTime+30});
   }
   if(!lea&&!loadingLea&&visualTime>=retryLea)void streamLea();
   const fade=terrain.material.userData.pastureFade;
   if(lea&&fade&&fade.value<1)fade.value=Math.min(1,fade.value+dt*1.8);
  }
  if(!strand&&!bankPending&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryBank&&
   (Math.abs(pos.length()-WORLD_RADIUS)<2.45||
    (lodTimer>.23&&Math.abs(pos.length()-WORLD_RADIUS)<8&&
     Math.abs(ground.radiusAt(local.normal)-WORLD_RADIUS)<1.75)))void streamBank();
  if(!havensReady&&!loadingHavens&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryHavens){
   for(const site of havens)if(pos.distanceToSquared(site.position)<76*76){void streamHavens();break;}
  }
  if(cedarSite&&!snag&&!cedarPending&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryCedar&&pos.distanceToSquared(cedarSite.position)<27*27)void streamCedar();
  if(!fields&&!loadingFields&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryFields&&plots.some(i=>pos.distanceToSquared(i.position)<58*58))void streamFields();
  if(cliff&&!letters&&!loadingLetters&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryLetters&&
     pos.distanceToSquared(cliff.position)<(sim.quests.clover===4?158:59)**2)void streamLetters();
  if(!pearl&&iona&&localId!=='preview'&&mapBlend<.1&&visualTime>=pearlWait&&
    (pos.distanceToSquared(iona.position)<32**2||sim.quests.tideglass===4&&(visualTime>6||diving||local.mode==='swim'))){
   pearlWait=Infinity;
   import('../story/chapter-one/tideglass/pearl.mjs').then(m=>disposed?null:m.loadPearl(loader,kit,iona,ground)).then(a=>{
    if(disposed)a?.dispose();else pearl=a;
   }).catch(()=>pearlWait=visualTime+6);
  }
  options.pearl=pearl;
  if(!jetty&&nori&&localId!=='preview'&&mapBlend<.1&&visualTime>=jettyWait&&pos.distanceToSquared(nori.position)<105**2){
   jettyWait=Infinity;
   import('../story/chapter-one/shell/jetty.mjs').then(m=>disposed?null:m.loadJetty(loader,nori,ground,scene,kit)).then(a=>{
    if(disposed)a?.dispose();else{jetty=a;fitStone()}
   }).catch(e=>{jettyWait=visualTime+8;console.warn('Pier unavailable',e)});
  }
  if(jetty&&mapBlend<.1&&visualTime>=shoreWait&&pos.distanceToSquared(nori.position)<84**2){
   shoreWait=Infinity;
   import('../story/chapter-one/shell/skitter.mjs').then(m=>disposed?null:m.loadShore(loader,jetty,scene,ground,contacts,()=>disposed)).then(a=>{
    if(disposed)a?.dispose();else shore=a;
   }).catch(()=>{shoreWait=visualTime+20;});
  }
  options.jetty=jetty;
  if(springSite&&localId!=='preview'){
   const d=pos.distanceToSquared(springBase);
   if(!spring&&d<72**2&&mapBlend<.1&&visualTime>=springWait){
    springWait=Infinity;
    import('../story/chapter-two/coast/limpet.mjs').then(m=>disposed?null:m.loadSpring(loader,springSite,kit)).then(b=>{
     if(disposed)b?.dispose();else{spring=b;scene.add(b.root);coastalScene.coverSpring()}
    }).catch(e=>{springWait=visualTime+8;console.warn('Tidal well unavailable',e)});
   }
   spring?.update(d,!!sim.coastal?.float,dt,options.reducedMotion,mapBlend,options.field?.springPull);
  }
  if(!beach&&quietSite&&counter&&localId!=='preview'&&mapBlend<.1&&visualTime>=beachWait&&pos.distanceToSquared(quietSite.position)<116**2){
   beachWait=Infinity;
   import('../story/chapter-one/tideglass/sickle.mjs').then(m=>disposed?null:m.loadBeach(loader,ground,quietSite,counter,kit)).then(b=>{
    if(disposed)b?.dispose();else{beach=b;scene.add(b.group);coastalScene.coverWinch()}
   }).catch(e=>{beachWait=visualTime+8;console.warn('Quiet Landing unavailable',e)});
  }
  if(beach)beach.update(pos.distanceToSquared(quietSite.position),sim.coastal?.winch,dt,options.reducedMotion,quality.profile.id==='performance',mapBlend,options.field?.gateTurn,pos);
  if(!opal&&beaconSite&&localId!=='preview'&&mapBlend<.1&&visualTime>=opalWait&&pos.distanceToSquared(beaconSite.position)<126**2){
   opalWait=Infinity;
   import('../story/chapter-one/shell/opal.mjs').then(m=>m.loadOpal(loader,beaconSite,ground,nets.sites,glow)).then(a=>{
    if(disposed)a.dispose();else{opal=a}
   }).catch(()=>opalWait=visualTime+8);
  }
  options.opal=opal??(Number.isFinite(opalWait)&&opalWait>visualTime?false:null);
  if(!wick&&lighthouse&&localId!=='preview'&&mapBlend<.1&&sim.quests.shell>=2&&visualTime>=wickWait&&pos.distanceToSquared(lighthouse.position)<65**2){
   wickWait=Infinity;
   import('../story/chapter-one/shell/wick.mjs').then(m=>m.loadWick(loader,lighthouse,terrain,glow)).then(a=>{
    if(disposed)a.dispose();else{wick=a;scene.add(a.out)}
   }).catch(()=>wickWait=visualTime+8);
  }
  options.wick=wick??(Number.isFinite(wickWait)&&wickWait>visualTime?false:null);
  if(!salt&&visualTime>=saltWait&&localId!=='preview'&&mapBlend<.1&&freight.some(i=>pos.distanceToSquared(i.position)<96**2)){
   saltWait=Infinity;
   import('../story/chapter-one/shell/saltbox.mjs').then(m=>m.loadSalt(loader,freight,ground,kit,glow)).then(a=>{
    if(disposed)a.dispose();else{salt=a;scene.add(a.art)}
   }).catch(()=>saltWait=visualTime+8);
  }
  options.salt=salt??(Number.isFinite(saltWait)&&saltWait>visualTime?false:null);
  options.letters=letters;options.kindling=kindling;
  if(!kindling&&localId!=='preview'){
   // The first pitch away from the meadow can start the stream itself.
   if(!local.camp||campOwner!==localId)unfold=undefined;
   else if(packed)unfold=localId;
   campOwner=localId;packed=!local.camp;
  }
  if(!kindling&&!loadingKindling&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryKindling&&
     ((sim.quests.clover===4&&pos.distanceToSquared(meadowCamp)<125**2)||Object.values(players).some(p=>p.camp)))void streamKindling();
  options.terraces=fields??(retryFields>visualTime?false:null);
  if(mill&&!mill.garden&&!pendingMill&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryMill&&pos.distanceToSquared(mill.position)<75*75)void streamMill();
  if(mill?.garden&&!hopper&&!loadingHopper&&mapBlend<.1&&visualTime>=retryHopper&&pos.distanceToSquared(mill.position)<23*23)void streamHopper();
  options.hopper=hopper??(Math.max(retryMill,retryHopper)>visualTime?false:null);
  if(terrace){
   if(firebell)firebell.update(camera.position.distanceToSquared(terrace.position),mapBlend,visualTime,options.reducedMotion,environment.wind);
   else if(!pendingFirebell&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryFirebell&&pos.distanceToSquared(terrace.position)<78*78)void streamFirebell();
  }
  if(!marl&&!loadingMarl&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryMarl)
   for(const site of narrows)if(pos.distanceToSquared(site)<84*84){void streamMarl();break;}
  if(!crescent&&localId!=='preview'&&sim.chapterOne?.sailStage>=2&&visualTime>=breathWait&&mapBlend<.1&&
     (pos.distanceToSquared(narrows[1])<62**2||pos.distanceToSquared(narrows[2])<58**2)){
   breathWait=Infinity;
   import('../story/chapter-one/tideglass/crescent.mjs').then(m=>disposed?null:m.loadCrescent(loader,scene)).then(a=>{
    if(disposed)a?.dispose();else crescent=a;
   }).catch(e=>{breathWait=visualTime+10;console.warn('Bay wildlife unavailable',e)});
  }
  crescent?.update(sim,local,pos,camera,options,dt,time,localDay);
  marl?.update(camera.position,sim.chapterOne?.markers||0,time,options.reducedMotion,localDay);
  if(!echo&&!echoPending&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryEcho)
   for(const q of inscriptions)if(pos.distanceToSquared(q.position)<78*78){void streamEcho();break;}
  echo?.update(pos,quality.profile.id,sim.secrets?.echoes,visualTime,options.reducedMotion);
  if(!road&&!roadPending&&localId!=='preview'&&mapBlend<.1&&visualTime>=retryRoad&&
    !diving&&BIOMES.some(b=>up.x*b.normal[0]+up.y*b.normal[1]+up.z*b.normal[2]>.958))void streamRoad();
  road?.update(pos,quality.profile.id,mapBlend>.14||diving,time,options.reducedMotion,localDay);
  strand?.update(pos,time,mapBlend>.14,options.reducedMotion,quality.profile.id,environment.wind);
  contacts.update(players,displayedPlayers,PLAYER_HEIGHT,options.reducedMotion);
  groundCover.update(pos,options.reducedMotion?0:time,environment.wind,mapBlend,localDay);
  updateNaturalArt(options.reducedMotion?0:time,options.reducedMotion?0:environment.wind,localDay);
  // Tinted bounce follows the local horizon on the spherical planet.
  const warmth=1-smooth(.06,.55,environment.sunElevation);
  sun.color.copy(midday).lerp(golden,warmth*(1-mapBlend));
  ambient.color.copy(indigo).lerp(clear,localDay*(1-warmth*.45)).lerp(lilac,warmth*localDay*.32);
  ambient.groundColor.copy(teal).lerp(lilac,localDay*.62);
  ambient.intensity*=1.23;
  // Recover the moonlit side of the traveller at night in Fernwood.
  // This is the existing hemisphere and fill pair, with no extra pass.
  if(!diving&&localDay<.36&&mapBlend<1){
   const night=(1-smooth(.015,.36,localDay))*(1-mapBlend)*smooth(.934,.978,up.dot(fernwoodSky));
   ambient.intensity+=.21*night;
   moonFill.intensity+=.28*night;
  }
  if(!diving){
   scene.fog.color.copy(scene.background).lerp(clear,.36*localDay).lerp(golden,.19*warmth*localDay);
   scene.fog.density*=1.18;
  }
  if(diving)setShadowQuality(sun,false);
  wadi?.update(pos,visualTime,mapBlend,diving,options.reducedMotion,quality.profile.id);
  horizons.update(pos,visualTime,localDay,mapBlend,diving,options.reducedMotion,quality.profile.id,displayedPlayers.size);
  sun.color.set('#ffe1af').lerp(new THREE.Color('#ffebc6'),smooth(.06,.45,environment.sunElevation));
  for(const [id,p] of Object.entries(players)){let actor=actors.get(id);if(!actor){const root=makeModel(kit,'explorer'),cloth=new Map(),playerColor=['#166978','#b74b2a','#65416c','#a27925'][coatIndex(id,options.identities,players)];root.traverse(o=>{if(o.isMesh&&['teal','actor-cloth'].includes(o.material?.name)){if(!cloth.has(o.material)){const material=o.material.clone();material.color.set(playerColor);material.onBeforeCompile=o.material.onBeforeCompile;material.customProgramCacheKey=o.material.customProgramCacheKey;cloth.set(o.material,material);}o.material=cloth.get(o.material);}});scene.add(root);actor={root,fresh:true,phase:actors.size*1.37,joints:articulation(root),glider:root.getObjectByName('explorer-glider'),paraglider:root.getObjectByName('explorer-paraglider'),motor:root.getObjectByName('explorer-paramotor'),customMaterials:[...cloth.values()],nameplate:label(id===localId?'You':`Explorer ${actors.size+1}`),last:V(p.position)};installExplorerSkin(actor);actor.swimmerContact=createSwimmerContact(actor);
    // The shared contact layer packs just the visible feet after camera cuts.
    actor.shadow=new THREE.Object3D();
    actor.shadow.opacity=0;
    installExplorerRoll(actor);installFlightVisual(actor);if(id!==localId)installPartySkin(actor,wardrobe.scene);scene.add(actor.nameplate);actors.set(id,actor);}const ap=displayedPlayers.get(id)?.position.clone()||V(p.position),an=p.mode==='sail'?V(p.normal):ap.clone().normalize(),heading=Array.isArray(p.heading)?V(p.heading).projectOnPlane(an).normalize():forward.clone();if(heading.lengthSq()<.1)heading.copy(forward);const right=new THREE.Vector3().crossVectors(an,heading).normalize();actor.root.position.copy(ap).addScaledVector(an,-PLAYER_HEIGHT);placeWader(actor,ground,an.toArray(),p.mode,dt,displayedPlayers.get(id)?.teleported);const facing=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,an,heading));if(p.mode==='swim'||p.mode==='dive')facing.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),p.mode==='swim'?SURFACE_SWIM_PITCH:1.05));if(actor.fresh||p.mode==='sail'||displayedPlayers.get(id)?.teleported)actor.root.quaternion.copy(facing);else actor.root.quaternion.slerp(facing,1-Math.exp(-dt*(id===localId?18:10)));actor.fresh=false;const speed=Array.isArray(p.velocity)?V(p.velocity).projectOnPlane(an).length():ap.distanceTo(actor.last)/Math.max(dt,.016);if(id!==localId)updatePartySkin(actor,ap.distanceTo(pos),quality.profile.id,camera.position.distanceTo(ap));const clearance=ap.length()-WORLD_RADIUS-PLAYER_HEIGHT-Math.max(sampleSurface(p.normal),stoneFloor(p.normal,ap.length()-WORLD_RADIUS-PLAYER_HEIGHT),WATER_LEVEL),flightVisual=updateFlightVisual(actor,{mode:p.mode,clearance,gear:p.flight?.gear||0,speed,verticalVelocity:V(p.velocity||[0,0,0]).dot(an),normal:an.toArray(),heading:heading.toArray(),wind:environment.wind,energy:p.flight?.energy??1,drive:motorState(p.flight)==='on',reducedMotion:options.reducedMotion,teleported:displayedPlayers.get(id)?.teleported},dt);animateExplorer(actor,visualTime,speed,p.mode,dt,p.flight?.gear||0,p.flight?.energy??1,{ground,braking:p.flight?.braking,sail:p.sail,reducedMotion:options.reducedMotion,phase:actor.phase,wind:environment.wind,crosswind:departureScene.crosswind(ap,right),headwind:-departureScene.crosswind(ap,heading),heading:p.heading,normal:p.normal,flightSway:flightVisual.legSway,propSpeed:flightVisual.propSpeed,verticalVelocity:V(p.velocity||[0,0,0]).dot(an),jumpAge:Math.max(0,sim.time-(p.jumpAt||0)),clearance,onLandingRoll:id===localId?onLandingRoll:undefined,lanternOn:p.lanternOn,flightCancelled:p.flight?.reason==='cancelled',teleported:displayedPlayers.get(id)?.teleported});
   // A landing roll needs the current case for ground contact. In other
   // poses, wait for the opening scene to finish dressing the explorer.
   if(actor.rollRemaining>0)cases.update(actor,sim,id,localId==='preview'||(localId===id&&!!options.field?.wearingJet));
   applyExplorerRoll(actor,ground);rotors?.update(actor);actor.root.position.addScaledVector(an,actor.bodyOffset||0);if(actor.layTime)spillCanopy(actor,ground);placeSurfaceSwimmer(actor,an.toArray(),p.mode,time,dt);actor.swimmerContact.update(ground,an.toArray(),p.mode==='dive',dt,p.lanternOn);if(p.mode==='sail'){placeSailRider(actor,p,time,options.reducedMotion);actor.root.position.addScaledVector(an,sailSwell(p.normal,time));}const contact=strokeContact(actor,p.mode,speed,p.lanternOn,time,displayedPlayers.get(id)?.teleported);
   if(contact>=0&&id===localId)onStroke(p,time,speed);
   if(id===localId&&id!=='preview'){
    const side=bootPlant(actor,speed,time,mapBlend>.1||displayedPlayers.get(id)?.teleported);
    if(!traces&&!fetchingTraces&&visualTime>=retryTraces&&speed>.3&&mapBlend<.1&&(p.mode==='walk'||p.mode==='run'))void streamTraces();
    if(side>=0){
     const region=biomeAt(p.normal).id;
     onStep(region,side,speed,actor.wading>.025,actor.rig.feet[side].stone>.008);
     if(!actor.rig.feet[side].stone)traces?.plant(actor,side,region,speed,visualTime);
    }
   }
   if((p.mode==='swim'||actor.wading>.025)&&!streamingFoam&&localId!=='preview')void streamFoam();
   actor.overlap=id!==localId&&overlapsExplorer(ap.distanceToSquared(pos),actor.overlap);
   actor.last.copy(ap);const identity=options.identities?.find(p=>p.id===id);if(identity){actor.nameplate.userData.worldLabel.text=`${identity.symbol} ${identity.label}`;actor.nameplate.userData.worldLabel.color=identity.color;}actor.nameplate.userData.worldLabel.playerId=id;actor.nameplate.userData.worldLabel.trackable=id!==localId&&!!identity;actor.nameplate.userData.worldLabel.compact=mapBlend>.65;actor.nameplate.userData.worldLabel.symbol=identity?.symbol||'◆';actor.nameplate.userData.worldLabel.priority=identity?2:0;actor.nameplate.position.copy(ap).addScaledVector(an,2.1);if(mapBlend>.65)actor.nameplate.position.copy(an).multiplyScalar(WORLD_RADIUS+16);actor.nameplate.visible=mapBlend>.65?an.dot(camera.position.clone().normalize())>.15:(!actor.overlap&&id!==localId&&ap.distanceTo(pos)<55&&mapBlend<.3);const fitting=id===localId&&options.field?.wearingJet;
   departureWearables.update(actor,fitting?{departurePack:true,departureAir:false,departureFolded:false}:p,dt,options.reducedMotion);
   if(actor.departureWearables){
    const rig=actor.departureWearables;
    if(fitting&&!rig.fittedAt)rig.fittedAt=performance.now();
    rig.jet.position.y=1.04-(actor.rig?.chest?1.02:0)+(fitting&&!options.reducedMotion?.24*Math.max(0,1-(performance.now()-rig.fittedAt)/480)**2:0);
    if(!fitting)rig.fittedAt=null;
   }
   const shadow=actor.shadow;
   shadow.visible=!actor.overlap&&mapBlend<.2&&!p.departureCabin&&['walk','run','jump','idle'].includes(p.mode);
   if(shadow.visible){
    const hit=ground.footing(an.toArray(),ap.length()-PLAYER_HEIGHT),lift=ap.length()-PLAYER_HEIGHT-Math.hypot(...hit.position);
    shadow.visible=lift<4;
    shadow.position.fromArray(hit.position).addScaledVector(an,.024+(ground.stoneLift?.(hit.position)||0));
    shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),V(hit.normal));
    shadow.opacity=.58*(1-smooth(0,4,lift));
    shadow.scale.setScalar(1+clamp(lift,0,4)*.18);
   }
   if(id!==localId){
    const casts=quality.profile.id==='ultra';
    if(actor.partyShadow!==casts){
     actor.partyShadow=casts;
     actor.shadowParts??=[];if(!actor.shadowParts.length)actor.root.traverse(m=>{if(m.castShadow)actor.shadowParts.push(m);});
     for(const part of actor.shadowParts)part.castShadow=casts;
    }
   }
   actor.root.visible=!actor.overlap&&!p.departureCabin&&(mapBlend<.95||id===localId);
   if(actor.flightMotion.active||actor.draft)followTips(actor,scene,camera,dt,localDay,
    options.reducedMotion||diving||mapBlend>.05||!!options.reel||displayedPlayers.get(id)?.teleported||
    (id!==localId&&(actor.partySuit?.low.visible||quality.profile.id==='performance')));
  }
  traces?.update(pos,visualTime,localDay,mapBlend>.1||diving,options.reducedMotion,quality.profile.id==='performance',environment.wind);
  foam?.update(actors,camera.position,time,localDay,mapBlend>.1||diving,options.reducedMotion,quality.profile.id==='performance');
  // Frame the corrected swimmer, not the buried point used by movement physics.
  const swimmerLift=(actors.get(localId)?.wadeOffset||0)+(actors.get(localId)?.swimmerContact?.offset||0)+(actors.get(localId)?.surfaceSwimOffset||0);
  if(swimmerLift&&mapBlend<.1){
   const focus=cameraTarget.clone().addScaledVector(up,swimmerLift);camera.position.addScaledVector(up,swimmerLift);
   const direction=camera.position.clone().sub(focus),length=direction.length();direction.normalize();
   for(let i=1;i<=20;i++){const d=length*i/20,point=sightPoint.copy(focus).addScaledVector(direction,d),n=sightNormal.copy(point).normalize();const floor=ground.radiusAt(n.toArray(sightArray))+.65;if(point.length()<floor){camera.position.copy(focus).addScaledVector(direction,Math.max(.2,d-length/20));break;}}
   raycaster.set(focus,camera.position.clone().sub(focus).normalize());raycaster.far=camera.position.distanceTo(focus);const obstruction=raycaster.intersectObjects(solidFaces,false)[0];if(obstruction)camera.position.copy(focus).addScaledVector(raycaster.ray.direction,Math.max(.2,obstruction.distance-.4));
   const n=camera.position.clone().normalize(),floor=Math.max(Math.hypot(...ground.sample(n.toArray()).position)+.65,diving?-Infinity:cameraFloorRadius(n.toArray(),false));if(camera.position.length()<floor)camera.position.setLength(floor);
   if(diving)camera.position.fromArray(clipCameraToWater(camera.position.toArray(),focus.toArray(),waterCeiling));camera.lookAt(focus);
  }
  for(const [id,a] of actors)if(!players[id]){scene.remove(a.root,a.nameplate);departureWearables.detach(a);forgetTips(a);rotors?.remove(a);disposeFlightVisual(a);disposeExplorerSkin(a);a.nameplate.material.map.dispose();a.nameplate.material.dispose();for(const m of a.customMaterials)m.dispose();actors.delete(id);displayedPlayers.delete(id);}
  const animalPoses=sampleAnimals(sim);
  for(const [id,a] of wildlife){const state=animalPoses[id];if(state)updateWildlifeActor(a,state,dt,visualTime+(a.descriptor.phase||0),pos,mapBlend,ground,displayedPlayers.get(state.focus)?.position,options.reducedMotion);}
  contacts.wildlife(wildlife,pos,options.reducedMotion);
  sight.update(camera,pos,mapBlend<.1&&!work&&localId!=='preview'&&!local.departureCabin);
  lodTimer+=dt;
  if(lodTimer>.25||lastView.angleTo(camera.quaternion)>.14||pos.distanceToSquared(lastLodPosition)>16){
   lastView.copy(camera.quaternion);lastLodPosition.copy(pos);lodTimer=0;
   if(!mist&&!requestingMist&&localId!=='preview'&&mapBlend<.3&&visualTime>=nextStudy&&
    studies.some(site=>site.position.distanceToSquared(pos)<84*84))void streamStudies();
   if(localId!=='preview'&&mapBlend<.3)scatter.quarry.approach(pos,visualTime);
   refreshHabitat(pos,camera,mapBlend,quality.profile.id);
   for(const item of staticObjects){const distance=item.position.distanceTo(pos);item.obj.visible=distance<(item.poi?.kind==='observation'||item.poi?.kind==='specimen'?54:quality.profile.id==='performance'&&(item.poi?.kind==='cache'||item.poi?.kind==='resource')?42:item.distance)||mapBlend>.5&&item.poi?.kind==='landmark';if(item.obj.visible){
 if(item.poi?.kind==='observation'&&!item.poi.waterFeature)updatePost(item.obj,distance);
 const shadows=distance<32&&(distance<16||item.poi?.kind==='landmark'||item.poi?.kind==='building'||item.poi?.kind==='npc');
 if(shadows!==item.shadowed){
  item.casters??=[];if(item.shadowed===undefined)item.obj.traverse(o=>{if(o.castShadow)item.casters.push(o);});
  for(const o of item.casters)o.castShadow=shadows;item.shadowed=shadows;
 }
}
item.garden?.(distance,quality.profile.id,mapBlend);for(const detail of item.details||[])detail.visible=distance<(quality.profile.id==='performance'?16:28)&&mapBlend<.3;}for(const m of markers){const dist=V(m.poi.position).distanceTo(pos);m.sprite.visible=dist<(m.poi.id==='fernwood-flora-observation'?4.5:18)&&mapBlend<.3;m.ring.visible=dist<24&&mapBlend<.5;}}
  hopper?.set(dt,sim.quests.clover,pos.distanceToSquared(mill.position),options.reel,options.reducedMotion);
  fields?.gate?.set(pos,displayedPlayers,visualTime,dt,options.reducedMotion,options.map||options.reel?null:options.knock);
  fields?.set(sim.workProgress,dt,visualTime,pos,options.reel,options.reducedMotion);
  mist?.update(pos,visualTime,options.reducedMotion);
  for(const r of reactive){
   if(r.bed)tend(r.obj,sim.workProgress[r.poi.id].phase,visualTime,dt,options.reducedMotion,pos.distanceTo(r.origin));
   else updateReactive(r,sim,visualTime,options.reducedMotion,environment.wind);
  }
  const nearbyAction=contextAction(sim,localId),observation=nearbyAction?.kind==='observation'?world.pois.find(p=>p.id===nearbyAction.id):null;const watched=observationAnimal(sim,observation,focusedAnimal);focusedAnimal=watched?.id||'';for(const [region,sprite]of wildlifeFocus){
   updateObservationFocus(sprite,observation?.region===region?watched:null,mapBlend);
   if(sprite.visible){
    const a=wildlife.get(watched.id);
    if(a?.shelter)sprite.position.add(a.root.position).sub(a.display);
   }
   sprite.userData.lookout=sprite.visible?observation:null;
  }
  visits.opening(sim.quests.fernwood,actors,options,pos,sim.completed&&!sim.investigation?.sketch,localId==='preview');
  for(const [id,a] of actors)if(!(a.rollRemaining>0))cases.update(a,sim,id,localId==='preview'||(localId===id&&!!options.field?.wearingJet));
  for(const item of staticObjects)if(item.poi?.kind==='npc'&&item.obj.visible&&updateGuideDetail(item.obj,item.position.distanceTo(pos)*(quality.profile.id==='performance'?1.65:1)))animateGuide(item.obj,visualTime,pos,dt,options.reducedMotion,options.reel?.id===item.poi.id,item===iona&&!!pearl?.rail);
  for(const m of markers){if(m.poi.kind==='secret'&&!sim.completed&&!sim.secrets?.echoes.includes(m.poi.region)){m.sprite.visible=m.ring.visible=false;continue;}if(m.poi.kind==='observation'){const selected=observation?.id===m.poi.id;if(!m.poi.waterFeature)welcomeObserver(m.obj,selected,dt,options.reducedMotion);m.sprite.visible=V(m.poi.position).distanceTo(pos)<18&&mapBlend<.2;m.ring.visible=selected&&mapBlend<.2;m.ring.material.color.set('#ffe2a2');m.ring.material.opacity=.85;continue;}m.ring.material.opacity=options.reducedMotion?.64:.64+Math.sin(visualTime*1.6)*.09;const restored=sim.restored?.includes?.(m.poi.id)||sim.landmarks?.[m.poi.id]?.restored||sim.quests?.[m.poi.region]>=3;const work=sim.workProgress?.[m.poi.id];m.ring.material.color.set(restored||work?.complete?'#85ffd0':m.poi.kind==='npc'?'#ffe2a2':'#9bf2d4');if(work?.complete)m.ring.material.opacity=.8;}
  const polarDistance=up.dot(snowSlope);
  if(!curtainRequest&&polarDistance>.70&&localDay<.87&&localId!=='preview'&&visualTime>=retryLight)loadCurtains();
  const route=typeof options.routeTarget==='string'?world.pois.find(p=>p.id===options.routeTarget):options.routeTarget;const routeKey=route?`${route.id||'point'}:${(route.position||route.normal).map(v=>Math.round(v*(route.position?1/3:1000))).join(',')}:${Math.round(pos.x/3)}:${Math.round(pos.z/3)}`:'';if(routeKey!==lastRoute){lastRoute=routeKey;if(route){const destination=V(route.normal||route.position).normalize(),points=[],arc=new THREE.Quaternion().setFromUnitVectors(up,destination);for(let i=0;i<=64;i++){const n=up.clone().applyQuaternion(new THREE.Quaternion().slerp(arc,i/64)).normalize();points.push(n.multiplyScalar(WORLD_RADIUS+Math.max(WATER_LEVEL,sampleSurface(n.toArray()))+.35));}routeGeometry.setFromPoints(points);routeLine.computeLineDistances();}routeLine.visible=!!route;}
  const plume=pearl?.water(scene,actors.get(localId),local,camera,dt,time,localDay,options,quality.profile.id==='performance',mapBlend>.1||!!options.reel||sim.quests.tideglass!==4);
  windflowers?.update(pos,camera,quality.profile.id,mapBlend>.1||diving,time,environment.wind,options.reducedMotion);
  clocks?.update(pos,camera,time,quality.profile.id==='performance',mapBlend>.1||diving,options.reducedMotion);
  airCurrents.update(pos,time,mapBlend,quality.profile,options.reducedMotion,!!clocks);marine.update(pos,time,mapBlend,Object.values(players),options.reducedMotion,quality.profile.id,nets.open,plume);updateMoorings(pos,time,options.reducedMotion,environment.wind,mapBlend,quality.profile.id,localDay);
  for(const model of workbenches)updateSailboardWorkbench(model,sim,vBench.setFromMatrixPosition(model.matrix).distanceTo(pos));chapterVisual.update(sim,actors,pos,time,mapBlend,options.reducedMotion,camera.position,localDay,players,loader,lighthouse,watchBuoy,options.reel?null:local.mode);departureScene.update(sim,players[localId],time,options.reducedMotion,options.field?.gustGesture);whisperScene.update(sim,pos,time,mapBlend,options.reducedMotion,localId!=='preview',players[localId]?.lanternOn,dt,players[localId]?.mode==='glide');observatoryScene.update(sim,sim.players[localId],time,mapBlend,localId!=='preview',options.field,options.reducedMotion);heightsScene.update(sim,sim.players[localId],time,mapBlend,options.reducedMotion,localId!=='preview',options.field?.atChime,options.field,localDay,ground);const depths=secretsScene.update(sim,localId,camera,mapBlend,time,actors,quality.profile,options.reducedMotion,!!(options.field?.atReef||options.field?.atMill),!!kindling,dt);livingScene.update(sim,sim.players[localId],time,mapBlend,options.reducedMotion,localId!=='preview',quality.profile.id,depths.heldLamp,localDay);coastalScene.update(sim,sim.players[localId],time,mapBlend,options.reducedMotion,localId!=='preview',!options.map&&!options.reel&&options.field?.atReef,depths.heldLamp,localDay);setOceanLanterns(oceanUniforms,depths.lanterns);const underwater=depths.underwater&&mapBlend<.2;
  curtains?.update(polarDistance,localDay,environment.cloudiness,time,dt,options.reducedMotion,quality.profile.id==='performance'||camera.position.length()>415,underwater||mapBlend>.1);
  if(underwater&&!veilTask)veilTask=import('./sunveil.mjs').then(({createVeil})=>{
   if(!disposed)veil=createVeil(scene);
  }).catch(e=>console.warn('Sea light unavailable',e));
  veil?.update(underwater,pos,sunDir,localDay,visualTime,options.reducedMotion,quality.profile.id,local.lanternOn);
  sunDisc.visible=sunCore.visible=moon.visible=!underwater;if(underwater){const deep=smooth(5,43,WORLD_RADIUS-camera.position.length());scene.background.set('#05283d').lerp(new THREE.Color('#078891'),localDay).lerp(new THREE.Color('#061d3a'),deep*.88);
   // Clearer water where the two mouths meet. Fade it out before the surface.
   const pool=localDay*deep*(1-smooth(17,36,camera.position.distanceTo(vaultCentre)));
   const basin=terrain.material.userData.shader?.uniforms.grotto.value;
   if(basin)vaultEye.copy(camera.position).applyMatrix4(basin);
   const clear=basin?(1-smooth(11,18,Math.abs(vaultEye.x)))*(1-smooth(20,31,Math.abs(vaultEye.z)))*(1-smooth(15,20,vaultEye.y)):0;
   scene.background.lerp(vaultSky,.74*pool).lerp(vaultShade,.92*clear*localDay);
   scene.fog.color.copy(scene.background);scene.fog.density=(.032+deep*.014-.011*pool)*(1-clear)+.021*clear;
   if(terrain.material.userData.shader)terrain.material.userData.shader.uniforms.hazeColor.value.copy(scene.background);sky.dome.visible=false;sky.clouds.visible=false;stars.visible=false;}else{sky.dome.visible=true;sky.clouds.visible=true;stars.visible=true;}for(const marker of markers){const d=marker.sprite.position.distanceTo(camera.position);if(marker.sprite.visible&&d<4)marker.sprite.visible=false;marker.sprite.scale.set(4.8,1.2,1).multiplyScalar(clamp(d/20,.3,1));}nets.update(pos,sim,localId,options,camera,dt,visualTime,quality.profile.id,localDay);
  sights.update(pos,sim,localId,options,camera,visualTime,quality.profile.id,localDay,mapBlend);
  salt?.draw(sim,pos,options,camera,dt,actors.get(localId)?.coat?.material);
  if(options.reel?.bench)options.reel.draw(workbenches[0],kit,camera,options.reducedMotion);
  if(options.reel?.net){
   ambient.color.set('#ffefcb');ambient.groundColor.set('#92deda');
   ambient.intensity=2.08;
   moonFill.position.copy(camera.position).addScaledVector(up,1);
   moonFill.target.position.copy(pos).addScaledVector(up,-1.3);
   moonFill.color.set('#fff0c5');moonFill.intensity=1.23*(1-localDay);
  }
  if(options.reel?.bench||options.reel?.salt||options.reel?.keeper||options.reel?.basin||options.reel?.sheaf)ambient.intensity=Math.max(ambient.intensity,1.95);
  const atDesk=visits.update(options.reel,camera,options.reducedMotion,visualTime);
  pearl?.dress(actors,players,localId,sim.quests.tideglass===4);
  if(iona&&localId!=='preview'&&sim.coastal?.account&&mapBlend<.1&&!soundTask&&pos.distanceToSquared(iona.position)<27**2){
   soundTask=import('../story/chapter-two/coast/soundpost.mjs').then(m=>m.fitPost(loader,iona.obj)).then(b=>{
    if(disposed)b.dispose();else{scene.add(b.scene);sounding=b}
   }).catch(error=>console.warn('Pier detail unavailable',error));
  }
  if(sounding){
   sounding.draw(mapBlend||!sim.coastal?.account?Infinity:pos.distanceTo(iona.position),sim.coastal?.iona,options.field?.soundpost,localDay);
  }
  const passing=pearl?.draw(options.reel,camera,options.reducedMotion,sim.quests.tideglass===4,dt);
  shore?.update(pos,dt,visualTime,mapBlend>.1||diving,options.reducedMotion,quality.profile.id==='performance',localDay);
  const showing=jetty?.draw(options,pos,mapBlend,camera,time,local,localDay,quality.profile.id==='performance');
  sights.returnLight(options.reel,camera,options.reducedMotion,sim,pos,mapBlend);
  const teaching=options.reel?.fleche||options.reel?.sunkey||options.reel?.barometer||sights.demonstrate(options.reel,camera,options.reducedMotion,localDay);
  if(teaching&&options.reel.fleche){
   const close=options.reel.age<.55||options.reducedMotion;
   const pulse=close?0:Math.sin(Math.PI*clamp((options.reel.age-.55)/1.09,0,1));
   const chill=close?0:Math.sin(Math.PI*clamp((options.reel.age-1.64)/1.4,0,1));
   ambient.intensity=close?1.58:1.09;ambient.color.set('#c7e1ff');ambient.groundColor.set('#a1b3e6');
   moonFill.position.copy(camera.position).addScaledVector(up,1.24);
   camera.getWorldDirection(vBench);moonFill.target.position.copy(camera.position).addScaledVector(vBench,3);
   moonFill.intensity=close?.58:.29+pulse*.85+chill*1.26;
   ambient.intensity+=pulse*.28+chill*.25;
  }else if(teaching){
   moonFill.position.copy(camera.position).addScaledVector(up,.68);
   moonFill.target.position.copy(pos);
   moonFill.color.set('#ffdc9a');moonFill.intensity=1.55*(1-smooth(.24,.78,localDay));
   ambient.intensity=Math.max(2.14,ambient.intensity);ambient.color.set('#ffe5c5');ambient.groundColor.set('#dac4d1');
  }
  const giving=!!(options.reel?.margin||atDesk||teaching||passing||showing||jetty&&options.reel?.handoff&&options.reel.mode==='talk');
  if(giving&&options.reel.handoff&&options.reel.page===4)marl?.update(camera.position,sim.chapterOne?.markers||0,time,options.reducedMotion,localDay);
  if((giving&&!options.reel.sunkey&&!options.reel.barometer&&!options.reel.fleche&&(!options.reel.handoff||options.reel.page!==4)||options.reel?.bench)&&localDay<.7){
   ambient.intensity=Math.max(ambient.intensity,1.68);
   moonFill.color.set('#ffd492');moonFill.intensity=Math.max(.92,moonFill.intensity);
  }
  if(showing){
   ambient.intensity=1.63;
   ambient.color.set('#ffe2bf');ambient.groundColor.set('#a6a0c5');
   moonFill.position.copy(camera.position).addScaledVector(up,.48);
   moonFill.target.position.copy(nori.position).addScaledVector(up,1.12);
   moonFill.color.set('#ffc37b');moonFill.intensity=1.64;
  }
  if(passing&&localDay<.55){
   // Brass bounce at the waterline. Reuse the moon fill, then let the
   // regular sky take over as soon as the conversation ends.
   const night=1-smooth(.03,.55,localDay);
   ambient.color.lerp(vPearl,night*.58);
   ambient.groundColor.lerp(lilac,night*.28);
   moonFill.position.copy(camera.position).addScaledVector(up,.36);
   moonFill.target.position.copy(iona.position).addScaledVector(up,1.2);
   moonFill.intensity+=.62*night;
  }
  fields?.orchard?.draw(options.reel,camera,options.reducedMotion,dt,sim.quests.clover,visualTime,options.knock,actors.get(localId),fields.gate,localDay);
  if(kindling?.set(sim,pos,camera,visualTime,options.reducedMotion,mapBlend,localDay,options.reel?.tent,options.knock,actors.get(localId)?.coat?.material,unfold))fitStone();
  if(letters){
   cliff.obj.visible=false;
   letters.set(sim,pos,camera.position,visualTime,options.reducedMotion,quality.profile.id,mapBlend,options.reel,options.knock);
   if(options.reel?.windLetter)letters.camera(camera);
  }
  if(options.reel?.hopper){ambient.intensity=Math.max(2.32,ambient.intensity);hopper.camera(options.reel,camera,options.reducedMotion,actors.get(localId))}
  if(options.reel?.sheaf)fields.frame(options.reel,camera,options.reducedMotion);
  options.field?.stow?.();
  const workLens=!options.reel&&!options.map&&(options.field?.view(camera,whisperScene.group,coastalScene.stations,heightsScene.chimes,observatoryScene.glass,observatoryScene.crown,heightsScene.survey,departureScene.pump,departureScene.gust,actors.get(localId),beach,spring,heightsScene.rigging,sounding,kit,ground,glow)||options.workbench&&departureScene.workshopView(options.workbench,sim.departure.workshop,camera.aspect));
  if(workLens)ambient.intensity=Math.max(ambient.intensity,2.12);
  if(workLens&&(options.field?.atGate||options.field?.atMill||options.field?.atReef||options.field?.atChime||options.field?.atSurvey||options.field?.atPump||options.field?.atGust||options.field?.atGlass)){
   // The local lantern borrows the existing fill. Restore sky lighting
   // on the next world frame, even when the player skips the cutaway.
   ambient.color.set('#ffecd2');ambient.groundColor.set('#a8baca');
   ambient.intensity=2.45;
   moonFill.target.position.copy(workLens.position).addScaledVector(up,-1.15);
   workLens.getWorldDirection(vBench);
   moonFill.target.position.addScaledVector(vBench,2.7);
   moonFill.position.copy(workLens.position).addScaledVector(up,.65);
   moonFill.color.set('#ffd893');moonFill.intensity=2.85;
   if(options.field?.atGate||options.field?.listening){
    ambient.intensity=1.75;moonFill.intensity=1.56-.71*localDay;
    for(const other of actors.values())if(other===actors.get(localId)||other.root.position.distanceToSquared(workLens.position)<42){
     other.root.visible=other.shadow.visible=other.nameplate.visible=false;
    }
   }
   if(options.field?.atGust){
    ambient.color.set('#fff0da');ambient.groundColor.set('#90afcd');
    ambient.intensity=1.54;moonFill.color.set('#ffe3b7');moonFill.intensity=1.57-.71*localDay;
   }
   if(options.field?.atSurvey){
    ambient.color.set('#fff5e2');ambient.groundColor.set('#96c7db');
    ambient.intensity=1.91;moonFill.color.set('#ffe9c4');moonFill.intensity=1.86-.82*localDay;
   }
   if(options.field?.atMill){ambient.intensity=1.68;moonFill.intensity=1.82}
   if(options.field?.atReef){
    ambient.color.set('#fff1dc');ambient.groundColor.set('#afdcfa');ambient.intensity=2.38;
    moonFill.color.set('#fff4d7');moonFill.intensity=2.42;
    scene.fog.density=.088;
   }
  }else if(options.reel?.tent){
   // Borrow the moon fill for a low amber bounce from the lantern.
   ambient.color.set('#ffebdd');ambient.groundColor.set('#bbadbb');ambient.intensity=1.63;
   camera.getWorldDirection(vBench);
   moonFill.target.position.copy(camera.position).addScaledVector(vBench,2);
   moonFill.position.copy(camera.position).addScaledVector(up,-1.16);
   vBench.cross(up).normalize();moonFill.position.addScaledVector(vBench,-1.51);
   moonFill.color.set('#ffbd70');moonFill.intensity=1.97;
  }else moonFill.color.set(options.reel?.fleche&&options.reel.age<1.64?'#ffcb73':'#93bdff');
  const nearBeforeLens=camera.near;
  opal?.draw(sim,camera,options,localDay,pos,mapBlend,dt);
  const inside=wick?.draw(sim,camera,options,localDay,pos,mapBlend);
  weather.update(pos,environment,time,quality.profile.weatherDensity,options.reducedMotion,
   inside||diving||underwater||mapBlend>=.1||!!options.reel||!!workLens||localId==='preview');
  if(camera.near!==nearBeforeLens){
   ambient.intensity=1.38;
   ambient.color.set('#ffead6');ambient.groundColor.set('#ffe0cf');
   moonFill.position.copy(camera.position).addScaledVector(up,.8);
   moonFill.target.position.copy(lighthouse.position).addScaledVector(up,8.82);
   moonFill.color.set('#fff0cf');moonFill.intensity=.97;
   chapterVisual.beacon.visible=false;
   for(const r of reactive)if(r.poi===lighthouse.poi)r.halo.visible=false;
  }
  if((options.reel||workLens)&&actors.has(localId)){
   if(giving||options.reel?.net||options.reel?.bench||options.reel?.opal||options.reel?.wick||options.reel?.salt||options.reel?.basin||options.reel?.sheaf||options.reel?.hopper||options.reel?.windLetter||options.reel?.tent)for(const other of actors.values())if(other.root.position.distanceToSquared(pos)<36){
    other.root.visible=false;
    if(giving||options.reel.net||options.reel.bench||options.reel.opal||options.reel.wick||options.reel.salt||options.reel.hopper||options.reel.windLetter||options.reel.tent)other.shadow.visible=other.nameplate.visible=false;
   }
   const actor=actors.get(localId);
   actor.root.visible=!options.reel?.tent&&!!(options.field?.wearingJet&&actor.departureWearables?.jet.visible);
  }
  for(const m of markers){
   if(options.reel||workLens)m.sprite.visible=m.ring.visible=false;
   else {if(m.poi.model==='reef-net')m.ring.visible=false;if(m.poi.id===options.promptSite&&!options.map)m.sprite.visible=false;}
  }
  const visibleLabels=markers.filter(m=>m.sprite.visible).sort((a,b)=>a.sprite.position.distanceTo(pos)-b.sprite.position.distanceTo(pos));for(const marker of visibleLabels.slice(2))marker.sprite.visible=false;if(capture)capture.phase('sceneUpdate',performance.now()-workStart);const renderStart=capture?performance.now():0;earth.update(workLens||camera);
  // The folded book scene has its own cast. Cull the distant village and
  // ocean only for this draw, even when entering or leaving between LOD ticks.
  if((giving&&!options.reel.sunkey&&!options.reel.barometer&&(!options.reel.handoff||options.reel.page!==4))||options.reel?.returnBook&&options.reel.inkReady&&options.reel.mode==='talk'){
   if(ocean.visible){offstage.push(ocean);ocean.visible=false;}
   for(const item of staticObjects)if(item.obj.visible&&item.position.distanceToSquared(camera.position)>18*18){
    offstage.push(item.obj);item.obj.visible=false;
   }
   for(const other of actors.values())if(other.root.visible){
    offstage.push(other.root);other.root.visible=false;
   }
  }
  feet(actors);try{if(teaching&&options.reel.smith&&options.reel.mode==='talk'&&options.reel.skyline)options.reel.skyline.render(renderer);else if(inside)renderer.render(wick.room,wick.view);else{renderer.render(scene,workLens||camera);}}finally{
   if(camera.near!==nearBeforeLens){camera.near=nearBeforeLens;camera.updateProjectionMatrix()}
   while(offstage.length)offstage.pop().visible=true;
  }
  if(capture)capture.phase('renderSubmission',performance.now()-renderStart);const labelsStart=capture?performance.now():0;worldLabels.update(scene,workLens||camera);if(capture)capture.phase('labels',performance.now()-labelsStart);if(graphicsFailure)throw graphicsFailure;
 }
 let celestialLens=null;const celestialObjects={'home-sun':sunCore,'pale-moon':moon,'ringed-world':farPlanet,'aster':secretsScene.celestial.aster};
 function releaseCelestialLens(){celestialLens?.dispose();celestialLens=null;}
 function renderCelestialLens(canvas,view,observer,time){celestialLens??=createCelestialLens(renderer,celestialObjects,orbits.close);return celestialLens.render(canvas,view,observer,time);}
 function getForward(normal,steering=false){const n=V(normal).normalize(),actual=mapBlend<.2&&!(steering&&framingGuide)?cameraTarget.clone().sub(cameraPosition).projectOnPlane(n):lastGroundForward.clone().projectOnPlane(n);return (actual.lengthSq()>1e-6?actual.normalize():lastGroundForward.clone().projectOnPlane(n).normalize()).toArray();}
 function getOrbitYaw(){const n=previousUp.clone().normalize(),base=transportForward.clone().projectOnPlane(n).normalize(),facing=lastGroundForward.clone().projectOnPlane(n).normalize();return Math.atan2(n.dot(new THREE.Vector3().crossVectors(base,facing)),base.dot(facing));}
 function dispose(){if(disposed)return;disposed=true;paving?.dispose();windflowers?.dispose();clocks?.dispose();strandSheet?.dispose();drySheet?.dispose();wadi?.dispose();curtains?.dispose();chartView?.dispose();wall?.dispose();lea?.sheet.dispose();veil?.dispose();rotors?.dispose();spring?.dispose();beach?.dispose();crescent?.dispose();sounding?.dispose();pearl?.dispose();shore?.dispose();jetty?.dispose();wick?.dispose();opal?.dispose();salt?.dispose();kindling?.dispose();letters?.dispose();hopper?.dispose();fields?.orchard?.dispose();fields?.gate?.dispose();fields?.dispose();snag?.dispose();farewell?.dispose();marine.dispose();nets.dispose();sights.dispose();cases.dispose();visits.dispose();mist?.dispose();strand?.dispose();road?.dispose();marl?.dispose();firebell?.dispose();echo?.dispose();traces?.dispose();foam?.dispose();water.uniforms.wash?.value?.dispose();sky.dispose();orbits.dispose();terrain.geometry.dispose();departureWearables.dispose();secretsScene.dispose();departureScene.dispose();livingScene.dispose();observatoryScene.dispose();heightsScene.dispose();coastalScene.dispose();whisperScene.dispose();chapterVisual.dispose();celestialLens?.dispose();stopTransformTracking();worldLabels.dispose();canvas.removeEventListener('webglcontextlost',onContextLost);const geometries=new Set(),materials=new Set(),textures=new Set([kit.userData.crests,kit.userData.citrus,kit.userData.neroli,kit.userData.print,kit.userData.hearth,loom,meadow?.sheet,meadow?.trail,terrain.material.userData.route,canopy,wildflowers,atlas,glow,actorAtlas,structureAtlas,coverAtlas,fieldAtlas,foliageAtlas,moonMap,secretsAtlas,terrain.material.userData.shader?.uniforms.trailMask.value].filter(Boolean));scene.traverse(o=>{if(o.customDepthMaterial)materials.add(o.customDepthMaterial);if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.geometry)geometries.add(o.geometry);if(o.userData.gate){geometries.add(o.userData.gate.near);geometries.add(o.userData.gate.far);}for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});for(const t of textures)t.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();renderer.dispose();}
 return {schoolStatus:livingScene.schoolStatus,retrySchool:livingScene.retrySchool,stageFarewell,requestAtlas,update,resize,dispose,renderCelestialLens,releaseCelestialLens,celestialLensStats:()=>celestialLens?.stats()||null,celestialState:()=>Object.fromEntries(Object.entries(celestialObjects).map(([id,o])=>[id,{position:o.position.toArray(),radius:BODY_BY_ID[id].radius}])),getForward,getOrbitYaw,sampleQuality:(seconds,options)=>quality.sample(seconds,options),setQuality:mode=>quality.setMode(mode),getQuality:()=>quality.status(),resetQuality:()=>quality.reset(),getCameraState:()=>({position:camera.position.toArray(),target:cameraTarget.toArray(),forward:lastGroundForward.toArray()}),stats:()=>({memory:{...renderer.info.memory},programs:renderer.info.programs?.length??null,quality:quality.status(),pixelRatio:renderer.getPixelRatio(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,scatter:scatter.countByKind,visibleHabitatTriangles:scatter.triangles,groundCover:groundCover.stats(),marine:marine.stats(),observatory:observatoryScene.stats(),heights:heightsScene.stats(),living:livingScene.stats(),departure:departureScene.stats(),coast:coastalScene.stats(),whisperfall:whisperScene.stats()})};
}

export function fitSignal(root,region,base){
 const rotor=root.getObjectByName(region+'-rotor'),pivot=rotor.parent;
 pivot.signal={value:0};
 if(region==='ember')pivot.socks=[root.getObjectByName('ember-sock-far')];
 else{
  rotor.material=base.clone();
  rotor.material.emissive.set(region==='shell'?'#ffae23':'#3ff6ff');
  pivot.glass=rotor.material;
 }
}
export function cupTurn(r,lit,t,reduced){
 if(!lit){r.spinning=false;return 0}
 if(r.spinning===false)r.began=t;
 r.spinning=true;
 if(reduced)return 0;
 if(r.began===undefined)return 1.4*t;
 const u=Math.max(0,t-r.began);
 return 1.4*(u<1.2?u*u/2.4:u-.6);
}
function illuminate(r,lit,t,reduced,wind){
 const part=r.part;
 const power=lit?reduced?1.04:1.05+.14*Math.sin(t*1.4):0;
 part.signal.value=power;
 if(part.glass)part.glass.emissiveIntensity=power;
 r.halo.position.copy(r.rest);
 r.halo.material.opacity=power*.36;
 r.halo.material.color.set(part.socks?0xffbf7c:part.name==='beacon_lens'?0xffd08b:0x83ffed);
 if(part.socks){
  part.rotation.y+=cupTurn(r,!!lit,t,reduced);
  for(const sock of part.socks){
   sock.rotation.z=reduced?-.11:-.41+.48*wind+.046*Math.sin(t*3.41);
   sock.rotation.y=reduced?0:.165*Math.sin(t*1.76);
  }
 }else if(lit&&!reduced&&part.name==='beacon_lens')part.rotation.y+=t*.55;
}
export function findReactivePart(obj,kind){return obj.getObjectByName('orrery-motion')||obj.getObjectByName('weather-cups')||obj.getObjectByName('tide-beacon-light')||obj.getObjectByName('windmill-rotor')||obj.getObjectByName('mirror-panel')||obj.getObjectByName('valve-wheel')||obj.getObjectByName('lens-ring')||obj.getObjectByName('reef-net-weave')||obj.getObjectByName('objective_lens')||obj.getObjectByName('beacon_lens')||obj.getObjectByName('equatorial_rim')||obj.getObjectByName('arched_lid')||(kind==='conservatory'?obj.getObjectByName('planted_tree'):null);}
export function millTurn(now,start){
 if(start===undefined)return now*.7;
 const t=now-start-1.08;
 if(t<=0)return 0;
 // A tooth takes up the slack. The wind then drives a smooth acceleration.
 const push=Math.max(0,t-.16);
 const travel=push<1.3?.35*push*push/1.3:.7*(push-.65);
 return travel-.027*Math.sin(23*t)*Math.exp(-6*t);
}
const growthVector=new THREE.Vector3();
export function updateReactive(r,sim,visualTime,reduced=false,wind=.5){const work=sim.workProgress?.[r.poi.id],awake=sim.restored?.includes(r.poi.id)||sim.unlocked?.includes(r.poi.id)||work?.complete;if(r.growth){const growth=1+(work?.phase||0)*.16;if(growth!==r.lastGrowth){r.obj.matrix.copy(r.base).scale(growthVector.setScalar(growth));r.obj.matrixWorldNeedsUpdate=true;r.lastGrowth=growth;}return;}r.halo.visible=!!awake;r.part.position.copy(r.rest);r.part.rotation.copy(r.rotation);if(r.part.signal){illuminate(r,awake,visualTime,reduced,wind);return;}if(r.part.indicator)readInstrument(r.part,work);if(r.part.sundial){readSun(r,sim,awake,visualTime,reduced);}else if(r.part.coffer){openCoffer(r,work,sim.collected,visualTime,reduced);}else if(r.part.meridian){turnWaystone(r,awake,visualTime,reduced);}else if(r.part.name==='orrery-motion'){if(r.part.luminous)r.part.luminous.value=awake?1:0;if(awake&&!reduced)r.part.rotation.y+=visualTime*.08;}else if(r.part.name==='weather-cups'){r.part.rotation.y+=cupTurn(r,!!awake,visualTime,reduced);}else if(r.part.name==='tide-beacon-light'){r.halo.material.opacity=.28+Math.sin(visualTime*1.4)*.10;}else if(r.part.name==='planted_tree'){r.part.scale.copy(r.partScale).multiplyScalar(awake?1.18:1);}else if(r.part.name==='arched_lid'){if(work?.phase>0||sim.collected?.includes(r.poi.id)){r.part.position.y+=.5;r.part.rotation.x-=.7;}}else if(r.part.name==='reef-net-weave'){if(r.part.haul)r.halo.visible=false;else r.part.visible=!awake;}else if(r.part.name==='windmill-rotor'){// A restored save is already turning. A live unlock starts from the resting angle.
 if(!awake){r.stoppedAt=visualTime;r.spinStart=undefined}
 else if(r.spinStart===undefined)r.spinStart=r.stoppedAt;
 const turn=awake&&!reduced?millTurn(visualTime,r.spinStart):0;r.part.rotation.z+=turn;if(r.part.millGear)r.part.millGear.rotation.z=-2*turn;}else if(r.part.name==='valve-wheel'){r.part.rotation.z+=(work?.setting||0)*Math.PI*.33;}else if(r.part.name==='mirror-panel'||r.part.name==='lens-ring'){r.part.rotation.y+=(work?.setting||0)*Math.PI*.5;}else{r.part.rotation.y+=(work?.setting||0)*Math.PI*.5;if(awake){r.part.rotation.y+=visualTime*.55;r.part.position.y+=Math.sin(visualTime*1.2)*.12;r.halo.material.opacity=.28+Math.sin(visualTime*1.4)*.10;}}}

// Transparent contact patches share one draw. Instance alpha follows each
// jump independently. Never reuse a previous party's count on disconnect.
function footShadows(scene,glow){
 const geo=new THREE.PlaneGeometry(1.75,1.75);
 const material=new THREE.MeshBasicMaterial({map:glow,color:0x09111b,transparent:true,depthWrite:false,
  vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1});
 let mesh,colors;
 function reserve(n){
  if(mesh){scene.remove(mesh);mesh.dispose();}
  colors=new THREE.InstancedBufferAttribute(new Float32Array(n*4).fill(1),4);
  geo.setAttribute('color',colors);
  mesh=new THREE.InstancedMesh(geo,material,n);
  mesh.name='Trail contacts';mesh.frustumCulled=false;
  scene.add(mesh);
 }
 reserve(4);
 return actors=>{
  if(actors.size>colors.count)reserve(actors.size);
  let n=0;
  for(const {shadow} of actors.values()){
   if(!shadow.visible||shadow.opacity<=0)continue;
   shadow.updateMatrix();
   mesh.setMatrixAt(n,shadow.matrix);colors.setW(n++,shadow.opacity);
  }
  mesh.visible=n>0;mesh.count=n;
  if(n){mesh.instanceMatrix.needsUpdate=true;colors.needsUpdate=true;}
 };
}
