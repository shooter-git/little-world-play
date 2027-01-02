import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
import {fitJets,fireJets,retireJets} from './wisp.mjs';
import {STARLING} from './starling-art.mjs';import {makeStake,updateStake,retireStake,finishStakes} from './starling.mjs';import {WISP} from './wisp-art.mjs';
import {RIDGE,atHollow,departureSites} from '../departure.mjs';
import {loadSaltwake,frameSaltwake} from './saltwake.mjs';
import {loadGyre,coastWater} from '../../../world/gyre.mjs';
import {cabinFraming} from './cabin-framing.mjs';
import {plateShell} from '../workshop/shipwright.mjs';
import {fitVessel,flyVessel} from './departure-fleet.mjs';
import {dressCast} from '../../../characters/expedition-cast.mjs';
import {installExplorerSkin,disposeExplorerSkin,installPartySkin,updatePartySkin} from '../../../characters/explorer-skin.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {FAIRWEEK} from '../../../world/settlements/fairweek-art.mjs';
import {finishes,crystalCoast,avenRanges} from '../../../world/terrain/horizons.mjs';
import {artLoader} from '../../../rendering/material-library.mjs';
import {starRiver,orbitalAven} from '../../../art/orbital-art.mjs';
import {createAdaptiveQuality,graphicsPixelRatio,skipHiddenSceneTransforms} from '../../../rendering/graphics-quality.mjs';
import {createRemoteMotion} from '../../../core/remote-motion.mjs';
import {asterFieldTarget} from '../aster/departure-fieldwork.mjs';
import * as T from '../../../../vendor/three.module.min.js';
import {GLTFLoader} from '../../../../vendor/GLTFLoader.mjs';
import {createGraphicsRenderer} from '../../../rendering/graphics-startup.mjs';
import {makeTerrain} from '../../../rendering/render.mjs';
import {createTerrainStream} from '../../../world/terrain/terrain-tiles.mjs';
import {excursionGround} from '../../../world/terrain/terrain-contact.mjs';
import {createDepartureScene} from '../aster/departure-render.mjs';
import {BODIES,environment,EXPLORER_CLEARANCE,surfaceFrame} from './departure-flight.mjs';
import {ASTER_SHORE_NORMAL,departureGround} from '../aster/departure-ground.mjs';
import {mountEquipment,deployEquipment,createPorterLibrary,detachEquipment} from '../aster/departure-wearables.mjs';
import {animateExplorer,explorerRig} from '../../../characters/explorer-animation.mjs';
import {installActorArt} from '../../../characters/actor-art.mjs';
const V=a=>new T.Vector3().fromArray(a),Y=new T.Vector3(0,1,0);
export function disposeTree(root){const g=new Set(),m=new Set(),t=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)g.add(o.geometry);if(o.isSkinnedMesh)o.skeleton.dispose();for(const a of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){m.add(a);for(const v of Object.values(a))if(v?.isTexture)t.add(v);}});for(const x of t)x.dispose();for(const x of g)x.dispose();for(const x of m)x.dispose();}
// Coordinates in Saltwake's Y-up frame. The original cup and passage collider stay fixed.
function makeSignal(shore){
 const bail=shore.getObjectByName('fern-bail'),housing=shore.getObjectByName('tide-case'),glass=shore.getObjectByName('tide-glass');
 const glow=new T.Mesh(new T.SphereGeometry(.224,10,7),new T.MeshBasicMaterial({color:0xffe9a2,toneMapped:false}));
 glow.name="ridge-reply";glow.position.set(-1.1,2.32,-46.21);shore.add(glow);
 const halo=new T.Sprite(new T.SpriteMaterial({color:0xffc049,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),wash=ctx.createRadialGradient(32,32,0,32,32,32);
 wash.addColorStop(0,'#fff');wash.addColorStop(.3,'#ffffff77');wash.addColorStop(1,'#ffffff00');
 ctx.fillStyle=wash;ctx.fillRect(0,0,64,64);halo.material.map=new T.CanvasTexture(canvas);
 halo.scale.setScalar(3.32);glow.add(halo);
 const cameraAt=new T.Vector3(),look=new T.Vector3(),inland=glow.position.clone();
 let pickup=null,answer=null,flash=null,seen=false,first=false;
 return function(o,simTime,walking,near,desired,target,steady){
  if(o.signalAge!=null)answer=simTime;
  const t=o.signalAge,light=o.ridgeLit||t>=RIDGE[0]&&(t<RIDGE[0]+.21||t>=RIDGE[1]&&t<RIDGE[1]+.21);
  if(o.bail&&!seen&&near)pickup=simTime;
  if(o.firstFlash&&!first&&near)flash=simTime;
  first=o.firstFlash;seen=o.bail;glow.visible=!!light;
  const elapsed=pickup===null?Infinity:simTime-pickup;
  const focus=near&&walking&&elapsed<2.25&&!first;
  bail.visible=!o.bail||focus;
  housing.visible=glass.visible=!!o.bail&&!o.ridgeLit;
  glass.material.emissive.setHex(t!=null?t<.23?0xffbc59:0x191012:flash!=null&&simTime-flash<.26?0xfffbbe:o.firstFlash?0x211315:0xffa13a);
  glass.material.emissiveIntensity=t!=null&&t>=.23?.15:2;
  if(!near||!walking)return false;
  if(focus){
   cameraAt.set(-3.56,1.96,-.94);look.set(-3.75,1.26,-1.75);
  }else if(t!=null||o.ridgeLit&&answer!==null&&simTime-answer<2.9){
   cameraAt.set(-2.34,1.95,-2.58);look.copy(inland);look.y-=4.15;
  }else return false;
  desired.copy(shore.localToWorld(cameraAt));target.copy(shore.localToWorld(look));
  return true;
 };
}
export async function createFlightView(canvas,world,options={}){
 const renderer=createGraphicsRenderer(canvas);const quality=createAdaptiveQuality({storage:options.qualityStorage,onChange:()=>resize()});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene();scene.background=new T.Color('#030c1a');const camera=new T.PerspectiveCamera(58,1,.08,12000),loader=artLoader(new GLTFLoader());
 const spaceSky=new T.Color("#c7dced"),spaceGround=new T.Color("#696156"),spaceSun=new T.Color("#fff3d2");
 const ambient=new T.HemisphereLight('#c7dced','#696156',2.2),sun=new T.DirectionalLight('#fff3d2',3);sun.position.set(-300,600,-250);scene.add(ambient,sun);
 const stopTracking=skipHiddenSceneTransforms(scene),motions=new Map();
 const panorama=new T.TextureLoader().loadAsync('./assets/river-of-stars.webp').catch(()=>{
  // The craft remains controllable even if the decorative sky cannot be fetched.
  const fallback=new T.DataTexture(new Uint8Array([7,19,39,255]),1,1);fallback.needsUpdate=true;return fallback;
 });
 const names=['expedition','horizons','wayfarer-frame','wayfarer-cabin','wayfarer-drive','wayfarer-cooler','wayfarer-hatch','trailjet','breathing-mantle','aster-terrain','drive-plume'];
 const assets=new Map(),porters=createPorterLibrary(loader);
 let disposed=false,actorMap,terrainMap,sky,gyre;
 // Wait for the complete batch even on failure so late loaders cannot leak resources.
 try{
  const textures=new T.TextureLoader();
  const jobs=[
   loadSculpture(new GLTFLoader(),WISP,'wisp.task').then(group=>assets.set('jets',group)).catch(()=>console.warn('Flight effect unavailable')),
   loadSaltwake(new GLTFLoader(),assets),loadSculpture(new GLTFLoader(),STARLING,'route-marker.task').then(root=>assets.set('route-marker',finishStakes(root))),
   loader.loadAsync('./assets/drogue.task').then(({scene:rig})=>{
    const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});
    rig.traverse(o=>{if(o.isMesh){o.material.dispose();o.material=cloth;}});
    assets.set('drogue',rig);
   }).catch(error=>console.warn('Recovery sail unavailable',error)),
   // Keep decorative minerals off the initial Aven download. Losing both
   // forms of the art stream must never strand a crew on approach.
   loadSculpture(new GLTFLoader(),FAIRWEEK.geode,'geode.task').then(group=>{
    assets.set('geode',finishes(group));
   }).catch(()=>{}),
   loadGyre(new GLTFLoader(),true).then(art=>{gyre=art.globe;scene.add(gyre)}),
   panorama.then(map=>{sky=starRiver(map);scene.add(sky.dome);}),
   textures.loadAsync('./assets/actor-materials.webp').then(map=>{actorMap=map;}),
   textures.loadAsync('./assets/natural-terrain.webp').then(map=>{terrainMap=map;map.colorSpace=T.SRGBColorSpace;}),
   ...[...names,'actor-kit'].map(async name=>assets.set(name,plateShell((await loader.loadAsync('./assets/'+name+'.task')).scene,name)))
  ];
  const failed=(await Promise.allSettled(jobs)).find(job=>job.status==='rejected');
  if(failed)throw failed.reason;
  finishes(assets.get('horizons'));
  const kit=new T.Group();
  assets.set('cast-resources',kit);
  installActorArt(kit,assets.get('actor-kit'),actorMap);
  dressCast(kit,assets.get('expedition'));
  assets.set('explorer',kit.getObjectByName('explorer'));
 }catch(error){
  stopTracking();actorMap?.dispose();terrainMap?.dispose();sky?.dome.material.uniforms.skyMap.value.dispose();
  disposeTree(scene);for(const asset of assets.values())disposeTree(asset);renderer.dispose();throw error;
 }
 const distant=new Map();for(const b of BODIES){const globe=b.id==='aster'?gyre:orbitalAven(b);if(globe===gyre)globe.position.fromArray(b.centre);else scene.add(globe);distant.set(b.id,globe);}
 const chase=new T.PerspectiveCamera(44,1,.08,12000),stageUp=new T.Vector3(),lateral=new T.Vector3(),look=new T.Vector3();
 // Restrict the small optical return view to the stage, the home globe and sky.
 // Reuse the same scene and WebGL context. No post pass or second texture.
 chase.layers.set(2);
 for(const node of [sun,ambient,sky.dome,distant.get('little-world')])node.layers.enable(2);
 let port,rect;
 const forgetRect=()=>{rect=null};
 const watch=typeof ResizeObserver==='function'?new ResizeObserver(forgetRect):null;
 function followStage(local,model){
  const unit=local.parts[0];
  if(!unit?.returning||unit.rested||unit.age<=.55||!model)return;
  const slot=document.getElementById('return-glass');
  if(!slot?.isConnected||slot.hidden||document.body.matches('.modal,.chat-composing,.map-view'))return;
  if(port!==slot){watch?.disconnect();watch?.observe(slot);port=slot;rect=null;}
  if(!rect){rect=slot.getBoundingClientRect();rect.cw=canvas.clientWidth;rect.ch=canvas.clientHeight;}
  if(rect.width<1||rect.height<1){rect=null;return}
  if(!model.rig){slot.dataset.missing='';return;}
  const stage=model.stage,far=model.distant.visible,high=model.cloth.visible;
  if(!model.optical){stage.traverse(n=>n.layers.enable(2));model.optical=true;}
  stageUp.fromArray(unit.position).normalize();
  lateral.set(0,0,1).applyQuaternion(stage.quaternion).projectOnPlane(stageUp).normalize();
  if(lateral.lengthSq()<.2)lateral.fromArray(surfaceFrame(unit.position).forward);
  const k=T.MathUtils.smoothstep(unit.fill||0,0,1);
  look.fromArray(unit.position).addScaledVector(stageUp,-.36+2.6*k);
  // Keep the true limb of Aven in the bottom third of the glass on descent.
  const globe=distant.get('little-world'),visible=globe.visible;
  const pitch=T.MathUtils.clamp(Math.acos(Math.min(1,R/look.length()))-.23,.12,.74);
  const distance=7.2+6.4*k;
  chase.position.copy(look).addScaledVector(lateral,Math.cos(pitch)*distance).addScaledVector(stageUp,Math.sin(pitch)*distance);
  chase.up.copy(stageUp);chase.lookAt(look);
  globe.visible=true;model.distant.visible=false;model.cloth.visible=true;
  sky.dome.position.copy(chase.position);
  const left=rect.left,bottom=rect.ch-rect.bottom,w=rect.width,h=rect.height;
  renderer.setViewport(left,bottom,w,h);renderer.setScissor(left,bottom,w,h);renderer.setScissorTest(true);
  renderer.info.autoReset=false;
  try{renderer.render(scene,chase)}finally{
   renderer.info.autoReset=true;renderer.setScissorTest(false);
   renderer.setViewport(0,0,rect.cw,rect.ch);
   sky.dome.position.copy(camera.position);globe.visible=visible;model.distant.visible=far;model.cloth.visible=high;
  }
 }
 const localViewer={value:new T.Vector3(),walking:{value:0}};
 const arm=new T.Vector3(),toHull=new T.Vector3();
 let ranges=[],signal=null,surface=null,sea=null,terrain=null,contact=null,terrainBody=null,avenScene=null,shore=null,receiver=null;const vehicles=new Map(),avatars=new Map(),markers=new Map();let target=new T.Vector3(),lastForward=[0,0,1],lastCourse=[0,0,1],first=true;
 function changeWorld(id){if(id===terrainBody)return;
  for(const z of ranges){scene.remove(z.root);z.meshes[0].dispose();}
  ranges[0]?.meshes[0].material.dispose();ranges=[];
  surface=null;localViewer.shelves=localViewer.crystals=null;
  if(terrainBody==='aster'&&sea){
   // The orbital mesh owns these shared textures across re-entry and ascent.
   sea.mesh.material.map=sea.mesh.material.emissiveMap=null;
  }
  sea=null;if(terrain){scene.remove(terrain);terrain.material.map=null;disposeTree(terrain);terrain=null;}avenScene?.dispose();avenScene=null;if(shore){scene.remove(shore);
   const reply=shore.getObjectByName('ridge-reply');if(reply){reply.children[0].material.map.dispose();reply.children[0].material.dispose();reply.geometry.dispose();reply.material.dispose();}
   signal=null;shore=null;}if(receiver){scene.remove(receiver);receiver=null;}contact=null;terrainBody=id;
  for(const [key,obj] of distant)obj.visible=key!==id;
  if(id==='space')return;
  const body=BODIES.find(b=>b.id===id),aven=id==='little-world'?makeTerrain(terrainMap):null,geometry=aven?aven.geometry:(()=>{const root=assets.get('aster-terrain');root.updateMatrixWorld(true);let mesh;root.traverse(o=>{if(o.isMesh)mesh=o;});return mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);})();
  geometry.computeVertexNormals();geometry.computeBoundingSphere();contact=excursionGround(geometry,body);
  terrain=aven||new T.Mesh(geometry,new T.MeshStandardMaterial({color:'#c8b8b3',roughness:1,map:terrainMap}));if(!aven){
   terrain.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vAsterPosition;varying vec3 vAsterNormal;\n'+s.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvAsterPosition=position;vAsterNormal=normal;');
    s.fragmentShader='varying vec3 vAsterPosition;varying vec3 vAsterNormal;\n'+s.fragmentShader
     .replace('#include <map_fragment>',`
      vec3 w=pow(abs(normalize(vAsterNormal)),vec3(5.));w/=max(w.x+w.y+w.z,.001);
      vec3 rock=vec3(0.);
      vec3 uvw=(1.-abs(fract((vAsterPosition+sin(vAsterPosition.yzx*.77)*.21)*.13)*2.-1.))*.474+.013;
      vec3 dx=dFdx(vAsterPosition)*.12324,dy=dFdy(vAsterPosition)*.12324;
      if(w.x>.005)rock+=textureGrad(map,uvw.yz,dx.yz,dy.yz).rgb*w.x;
      if(w.y>.005)rock+=textureGrad(map,uvw.xz,dx.xz,dy.xz).rgb*w.y;
      if(w.z>.005)rock+=textureGrad(map,uvw.xy,dx.xy,dy.xy).rgb*w.z;
      float h=length(vAsterPosition)-140.;
      float band=sin(dot(vAsterPosition,vec3(.52,.15,.32))+rock.g*3.);
      float veins=sin(h*4.+dot(vAsterPosition,vec3(.05,.14,.07))+rock.x*2.+band*.61);
      float strata=smoothstep(-.7,4.7,h+.43*veins+.64*band);
      vec3 mineral=mix(vec3(.057,.46,.54),vec3(.98,.51,.31),strata);
      vec3 rift=mix(vec3(.064,.189,.245),vec3(.64,.21,.114),strata);
      diffuseColor.rgb*=mix(mineral,rift,smoothstep(.28,.99,veins)*.41);
      float seam=h*8.+band*1.68+rock.b*1.66;
      float frost=(1.-smoothstep(.042,.19,abs(sin(seam))))*(1.-smoothstep(.17,.82,fwidth(seam)));
      float facets=smoothstep(.056,.223,rock.g);
      diffuseColor.rgb*=mix(vec3(.54,.62,.77),vec3(1.23,1.04,.92),.5+.5*band);
      diffuseColor.rgb*=mix(.61,1.45,facets);
      diffuseColor.rgb+=vec3(.09,.16,.17)*exp(-abs(h+.16)*6.)+vec3(.054,.102,.135)*frost;
      vec2 shelf=vAsterPosition.xz-vec2(0.,28.4);
      float shade=length(shelf);
      diffuseColor.rgb*=.68+.32*smoothstep(2.,10.,shade);
      vec2 footprint=vec2(abs(vAsterPosition.x)-4.72,vAsterPosition.z-23.07);
      diffuseColor.rgb*=.53+.47*smoothstep(.24,2.18,length(footprint));
     `).replace('#include <opaque_fragment>',`
      vec3 rim=vec3(.29,.64,.74)*smoothstep(.16,.98,1.-abs(dot(normal,normalize(vViewPosition))));
      outgoingLight+=.087*rim;
      outgoingLight=mix(outgoingLight,vec3(.48,.66,.69),.61*smoothstep(29.,137.,length(vViewPosition)));
      #include <opaque_fragment>
     `);
   };
  }
  surface=aven?createTerrainStream(terrain):createTerrainStream(terrain,48,24);
  terrain=surface.mesh;
  terrain.position.fromArray(body.centre);terrain.updateMatrix();scene.add(terrain);
  const water=id==='aster'?coastWater(gyre,body.radius):
   new T.Mesh(new T.SphereGeometry(body.radius-.2,96,48),new T.MeshStandardMaterial({color:'#397a87',roughness:.4,transparent:true,opacity:.72}));
  sea=createTerrainStream(water,24,12);terrain.add(sea.mesh);
  if(id==='little-world')ranges=avenRanges(scene,assets.get('horizons'),localViewer,terrainMap);
  if(id==='little-world')avenScene=createDepartureScene(scene,world,loader,undefined,assets.get('horizons'));
  else{crystalCoast(terrain,assets.get('horizons'),localViewer,terrainMap,assets.get('geode'));shore=assets.get('aster-shore').clone(true);const n=V(ASTER_SHORE_NORMAL),p=n.clone().multiplyScalar(body.radius+departureGround('aster',ASTER_SHORE_NORMAL));shore.position.copy(p).add(V(body.centre)).addScaledVector(n,.035);shore.quaternion.setFromUnitVectors(Y,n);scene.add(shore);signal=makeSignal(shore);receiver=assets.get('shore-receiver').clone(true);const rn=asterFieldTarget({x:17,z:31});receiver.position.fromArray(rn.map((v,i)=>v*(140+departureGround('aster',rn))+(i===0?1600:0)));receiver.quaternion.setFromUnitVectors(Y,V(rn));scene.add(receiver);}
 }
 function craft(id){
  if(!vehicles.has(id))vehicles.set(id,fitVessel(scene,assets));
  return vehicles.get(id);
 }
 const skyUp=pos=>environment(pos).up;
 function explorer(id,remote){if(avatars.has(id))return avatars.get(id);const root=assets.get('explorer').clone(true);for(const name of ['explorer-glider','explorer-paraglider','explorer-paramotor','explorer-backpack']){const obj=root.getObjectByName(name);if(obj)obj.visible=false;}const actor=installExplorerSkin({root});if(remote){actor.glider=root.getObjectByName('explorer-glider');actor.paraglider=root.getObjectByName('explorer-paraglider');actor.motor=root.getObjectByName('explorer-paramotor');installPartySkin(actor,assets.get('expedition'));}const jet=assets.get('trailjet').clone(true);const air=assets.get('breathing-mantle').clone(true);mountEquipment(actor,jet,air);
  fitJets(actor,assets.get('jets'));
  const shadow=new T.Mesh(new T.CircleGeometry(.58,24),new T.MeshBasicMaterial({color:'#061016',transparent:true,opacity:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));shadow.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.12,.5,length(vUv-vec2(.5)));');s.vertexShader='#define USE_UV\n'+s.vertexShader;s.fragmentShader='#define USE_UV\n'+s.fragmentShader;};scene.add(shadow);Object.assign(actor,{rig:actor.rig||explorerRig(root),jet,air,shadow});scene.add(root);avatars.set(id,actor);return actor;}
 // The contact disc must lie on the slope, including for remote explorers.
 const yard=departureSites(world)[0],yardUp=V(yard.normal),yardOrigin=V(yard.position);
 const footLocal=new T.Vector3(),discAxis=new T.Vector3(0,0,1),slope=new T.Vector3();
 function placeShadow(actor,ep,ground){
  if(!ground||ep.clearance>EXPLORER_CLEARANCE+5){actor.shadow.visible=false;return;}
  const last=actor.lastFooting??={up:new T.Vector3(),ground:null};
  actor.shadow.visible=true;
  if(last.ground===ground&&last.up.x===ep.up[0]&&last.up.y===ep.up[1]&&last.up.z===ep.up[2])return;
  last.ground=ground;last.up.fromArray(ep.up);
  const hit=ground.sample(ep.up,ep.body.radius+ep.floor);
  slope.fromArray(hit.normal);
  actor.shadow.position.fromArray(hit.position).addScaledVector(slope,.014);
  // The flat stone deck sits 35 mm above the underlying planet.
  if(avenScene&&actor.shadow.position.distanceToSquared(yardOrigin)<8.7**2){
   slope.copy(yardUp);
   const height=footLocal.copy(actor.shadow.position).sub(yardOrigin).dot(slope);
   actor.shadow.position.addScaledVector(slope,.048-height);
  }
  if(shore){
   // The paving and its flush inlays are just above the planet triangles.
   const q=footLocal.copy(actor.shadow.position).sub(shore.position);
   const z=q.z*ASTER_SHORE_NORMAL[1]-q.y*ASTER_SHORE_NORMAL[2];
   if(Math.abs(q.x)<10&&Math.abs(z)<9){
    slope.fromArray(ASTER_SHORE_NORMAL);
    actor.shadow.position.addScaledVector(slope,Math.max(0,.018-q.dot(slope)));
   }
  }
  actor.shadow.quaternion.setFromUnitVectors(discAxis,slope);
 }
 function update(sim,id,dt,opts={}){if(disposed)return;const local=sim.departure.flight.players[id];if(!local)return;const e=environment(local.position);changeWorld(e.world);const centre=V(local.position),up=V(e.up),heading=V(local.heading);ambient.position.copy(up);const detailed=e.world==='little-world'||e.world==='aster';scene.background.set(detailed&&e.density>.08?(e.world==='aster'?'#1d3036':'#699cba'):'#030c1a');
  if(terrain)localViewer.value.copy(centre).sub(terrain.position);localViewer.shelves?.select(localViewer.value,quality.profile.id);
  for(const z of ranges){z.root.visible=true;z.selectVista(localViewer.value);}
  localViewer.crystals?.select(localViewer.value,quality.profile.id);
  // Less scattered daylight on air-poor Aster, with a cooler ground bounce.
  const aster=terrainBody==='aster';
  ambient.color.set(aster?'#97ddf4':'#c7dced');ambient.groundColor.set(aster?'#6d678a':'#696156');
  ambient.intensity=aster?1.86:2.2;sun.color.set(aster?'#ffdab0':'#fff3d2');
  if(aster){
   const blend=T.MathUtils.smoothstep(e.altitude,16,e.body.atmosphere);
   ambient.color.lerp(spaceSky,blend);ambient.groundColor.lerp(spaceGround,blend);
   ambient.intensity+=.34*blend;sun.color.lerp(spaceSun,blend);
  }
  const ships=sim.departure.flight.players;
  for(const [key,vehicle] of vehicles)if(!ships[key]){
   scene.remove(vehicle.root,vehicle.stage);vehicles.delete(key);motions.delete(key);
   const actor=avatars.get(key);
   if(actor){scene.remove(actor.root,actor.shadow);disposeTree(actor.shadow);retireJets(actor);detachEquipment(actor);disposeExplorerSkin(actor);avatars.delete(key);}
  }
  for(const [key,marker]of markers)if(!sim.departure.crew[key]?.marker){retireStake(marker);markers.delete(key);}
  for(const [key,state]of Object.entries(ships)){
   let p=state;
   if(key!==id&&sim._networkSnapshot){
    if(!motions.has(key))motions.set(key,createRemoteMotion({flight:true}));
    p=motions.get(key).update(state,sim._networkSnapshot,dt);
   }
   const model=craft(key),same=p.world===local.world;
   model.root.visible=same;
   if(same)flyVessel(model,p,sim.departure.flags,sim.time,opts.reducedMotion,centre,skyUp,sim.departure.crew[key]);
   else model.stage.visible=false;
   const actor=avatars.get(key)||(same&&p.mode==='excursion'?explorer(key,key!==id):null);if(!actor)continue;actor.root.visible=same&&p.mode==='excursion';actor.shadow.visible=actor.root.visible;if(actor.root.visible){const ep=environment(p.position),n=V(ep.up),fwd=V(p.heading).projectOnPlane(n).normalize();if(fwd.lengthSq()<.01)fwd.fromArray(surfaceFrame(p.position).forward);const right=new T.Vector3().crossVectors(n,fwd).normalize();actor.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,n,fwd));actor.root.position.fromArray(p.position).addScaledVector(n,-EXPLORER_CLEARANCE);animateExplorer(actor,sim.time,V(p.velocity).projectOnPlane(n).length(),ep.clearance<=EXPLORER_CLEARANCE+.025&&V(p.velocity).dot(n)<=.2?'walk':'jump',dt,0,1,{ground:contact,lowGravity:ep.body.id==='aster',airDensity:ep.density,jetThrust:p.thrust,verticalVelocity:V(p.velocity).dot(n),clearance:ep.clearance-EXPLORER_CLEARANCE,reducedMotion:opts.reducedMotion,heading:p.heading,normal:ep.up});actor.root.position.addScaledVector(n,actor.bodyOffset||0);placeShadow(actor,ep,contact);actor.shadow.material.opacity=.24*Math.max(0,1-(ep.clearance-EXPLORER_CLEARANCE)/5);if(key!==id){
    const eyeRange=camera.position.distanceTo(actor.root.position);
    // On the far side of a party the camera can be a full boom length
    // farther away than the pilot. Keep nearby faces on the detailed rig.
    const pilotRange=centre.distanceTo(actor.root.position);
    const distant=quality.profile.id==='performance'&&pilotRange>3&&eyeRange>(actor.partySuit?.low.visible?8.2:9.2);
    updatePartySkin(actor,distant?eyeRange:pilotRange,quality.profile.id,eyeRange);
    porters.update(actor,p.qualifiedPack,p.qualifiedAir);
   }
   deployEquipment(actor,p.qualifiedPack,p.qualifiedAir,p.packFolded,dt,opts.reducedMotion);
   fireJets(actor,assets.get('jets'),p,ep,sim.time,opts.reducedMotion,camera.position.distanceTo(actor.root.position));
  }}
  for(const [id,c]of Object.entries(sim.departure.crew)){if(!c.marker)continue;let marker=markers.get(id);if(local.world!=='aster'){if(marker)marker.visible=false;continue}if(!marker){marker=makeStake(assets.get('route-marker'));scene.add(marker);markers.set(id,marker)}marker.visible=true;updateStake(marker,c.marker,contact,camera.position,dt,opts.reducedMotion,avatars)}
  avenScene?.update(sim,{position:local.position,flightScene:true},sim.time,opts.reducedMotion);
  const walking=local.mode==='excursion';
  frameCabin.update(!walking);
  localViewer.walking.value=walking?1:0;
  // Radial ascent and descent must never put the look vector parallel to camera up.
  // Hold the last course until there is a meaningful horizontal bearing again.
  const fwd=V(surfaceFrame(local.position).forward);
  if(!walking&&e.clearance>=25){
   const course=heading.clone().projectOnPlane(up);
   if(course.lengthSq()>.012)fwd.copy(course.normalize());
   else if(!first&&camera.position.distanceTo(centre)<70){
    const previous=V(lastCourse).projectOnPlane(up);
    if(previous.lengthSq()>.01)fwd.copy(previous.normalize());
   }
  }
  lastCourse=fwd.toArray();
  if(!opts.follow)fwd.applyAxisAngle(up,Number.isFinite(opts.yaw)?opts.yaw:0);const distance=Math.max(walking?7:17,Math.min(32,Number.isFinite(opts.distance)?opts.distance:walking?7:16)),pitch=Math.max(.08,Math.min(1.25,Number.isFinite(opts.pitch)?opts.pitch:.32)),desired=centre.clone().addScaledVector(fwd,-distance*Math.cos(pitch)).addScaledVector(up,distance*Math.sin(pitch));target.copy(centre).addScaledVector(up,walking?.5:0);const camEnv=environment(desired.toArray());if(camEnv.clearance<2)desired.addScaledVector(V(camEnv.up),2-camEnv.clearance);
  const framing=signal?.(sim.departure.observations,sim.time,walking,atHollow(local),desired,target,options.reducedMotion);
  if(first||framing||camera.position.distanceTo(desired)>65){camera.position.copy(desired);first=false;}else camera.position.lerp(desired,1-Math.exp(-dt*7));// Parked Wayfarer can completely eclipse a walker at the short end of the yard.
  // Sweep the sight line against the occupied height of each parked hull.
  if(walking){
   arm.subVectors(camera.position,target);
   const span=arm.lengthSq();
   if(span>.01)for(const [key,v] of vehicles){
    if(ships[key]?.mode!=='excursion'||!v.root.visible)continue;
    toHull.subVectors(v.root.position,target);
    const t=Math.max(0,Math.min(1,toHull.dot(arm)/span));
    toHull.addScaledVector(arm,-t);
    const y=-toHull.dot(up);
    if(y>-.4&&y<9&&toHull.lengthSq()-y*y<2.5**2)v.root.visible=false;
   }
  }
  camera.up.copy(up);camera.lookAt(target);lastForward=fwd.toArray();if(shore)frameSaltwake(shore,receiver,camera.position);sky.update(camera,e);surface?.update(camera);sea?.update(camera);renderer.render(scene,camera);followStage(local,vehicles.get(id));
 }
 const frameCabin=cabinFraming(camera);
 function resize(){rect=null;const r=canvas.getBoundingClientRect();const ratio=graphicsPixelRatio(quality.profile,devicePixelRatio,r.width,r.height);if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);frameCabin.resize(r.width,r.height);camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);camera.updateProjectionMatrix();}
 function dispose(){if(disposed)return;disposed=true;watch?.disconnect();porters.dispose();for(const actor of avatars.values())retireJets(actor);stopTracking();actorMap?.dispose();sky.dome.material.uniforms.skyMap.value.dispose();avenScene?.dispose();disposeTree(scene);for(const a of assets.values())disposeTree(a);terrainMap.dispose();renderer.dispose();}
 resize();return {update,resize,dispose,getForward:()=>lastForward,getCameraState:()=>({position:camera.position.toArray(),target:target.toArray(),forward:lastForward}),stats:()=>({memory:{...renderer.info.memory},drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,world:terrainBody,vehicles:vehicles.size,quality:quality.status(),programs:renderer.info.programs.length}),sampleQuality:quality.sample,resetQuality:quality.reset,getQuality:quality.status,setQuality:quality.setMode,getOrbitYaw:()=>0};
}
