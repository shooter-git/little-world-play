// Shellsong. Bearings live on Aven, independent of view, heading or the HUD.
import * as T from '../../../../vendor/three.module.min.js';
import {COAST} from '../../../world/coast-data.mjs';
import {WORLD_RADIUS as R} from '../../../world/world-data.mjs';
import {waveHeight} from '../../../world/terrain/ocean.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SOUNDINGS,WASH} from './soundings-art.mjs';
const V=T.Vector3,{smoothstep}=T.MathUtils;
const centre=new V(...COAST.centre).multiplyScalar(R);
const lit={transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending};
const mistVertex=`varying vec2 coord;
 void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const mistFragment=`varying vec2 coord;
 uniform sampler2D brush;uniform float glow,swing,sweep;
 void main(){
  vec2 p=coord-.5;
  float t=p.x-.35*swing;
  float ribbon=exp(-68.*t*t);
  vec3 ink=texture2D(brush,coord).rgb;
  float slope=p.y+.139-abs(p.x)*.092;
  float shaft=exp(-1600.*slope*slope)*exp(-10.*p.x*p.x)*ribbon;
  float gleam=exp(-540.*p.x*p.x-2300.*(p.y+.13)*(p.y+.13));
  float heart=exp(-310.*p.x*p.x-910.*(p.y+.134)*(p.y+.134));
  vec3 haze=ink*(.34+.48*ribbon)+vec3(1.,.72,.33)*(.74*shaft+heart*.32+gleam*(.55+.52*sweep));
  gl_FragColor=vec4(haze,glow);
 }`;

// A thin broken path of gold on the same swell that lifts the board.
// Each stroke is a pair of triangles with its own uneven, tapering ends.
function glitter(gain){
 const positions=[],colors=[],indices=[];
 for(let i=0;i<64;i++){
  const f=i/64,d=5+34*f;
  const x=Math.sin(i*21.9)*(.34+1.6*f);
  const width=(.13+.7*f)*(.71+.47*Math.sin(i*7.42));
  const j=i*4;
  for(const sign of [-1,1])for(const edge of [-1,1]){
   positions.push(x+sign*width,0,d+sign*.02+edge*(.045+.134*f));
   colors.push(f,sign,i);
  }
  indices.push(j,j+1,j+2,j+1,j+3,j+2);
 }
 const g=new T.BufferGeometry();
 g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('mark',new T.Float32BufferAttribute(colors,3));
 const clock={value:0};
 const m=new T.ShaderMaterial({...lit,side:T.DoubleSide,uniforms:{gain,clock},
 vertexShader:`attribute vec3 mark;uniform float clock;varying vec3 data;
 void main(){
  vec3 n=normalize((modelMatrix*vec4(position,1.)).xyz),p=n*${R+.015};
  float a=sin(p.x*.075+p.z*.06+clock*.8);
  float b=sin(p.y*.14-p.z*.11-clock*1.15);
  vec3 hit=p+n*(.075*a+.035*b+.011);
  data=vec3(mark.xy,.5+.5*sin(mark.z*31.7+clock*2.1+.4*a));
  gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);
 }`,
 fragmentShader:`varying vec3 data;uniform float gain;
 void main(){
  float taper=smoothstep(0.,.18,data.x)*(1.-smoothstep(.71,1.,data.x));
  float shine=(1.-abs(data.y))*(.09+.91*data.z*data.z)*taper;
  gl_FragColor=vec4(1.,.66+.23*data.z,.36,gain*shine);
 }`});
 m.forceSinglePass=true;
 const strip=new T.Mesh(g,m);strip.name='Shellsong · glints';strip.renderOrder=4;
 return {strip,clock};
}

export function mountLight(scene,site,buoy,plate,kit,flare){
 const base=site.obj.matrix,pivot=site.obj.getObjectByName('beacon_lens');
 const target=new V().setFromMatrixPosition(base),towerUp=target.clone().normalize();
 const forward=new V(),across=new V(),vertical=new V(),observer=new V(),towards=new V(),basis=new T.Matrix4();
 const front=new V().setFromMatrixColumn(base,2).normalize(),right=new V().setFromMatrixColumn(base,0).normalize();
 const glow={value:0},swing={value:0},sweep={value:0},gain={value:0};
 const mist=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...lit,side:T.DoubleSide,uniforms:{brush:{value:plate},glow,swing,sweep},vertexShader:mistVertex,fragmentShader:mistFragment}));
 mist.material.forceSinglePass=true;mist.name='Shellsong · sea mist';mist.renderOrder=4;
 const {strip,clock}=glitter(gain);
 mist.visible=strip.visible=false;scene.add(mist,strip);
 let lamp,near,far,halo;
 if(kit&&buoy){
  lamp=new T.Group();lamp.name='Lookout · watch light';lamp.visible=false;buoy.obj.add(lamp);
  near=kit.getObjectByName('spindrift');far=kit.getObjectByName('spindrift-low');
  const ceramic=new T.MeshBasicMaterial({vertexColors:true});
  for(const m of [near,far]){m.material.dispose();m.material=ceramic;lamp.add(m)}
  halo=new T.Sprite(new T.SpriteMaterial({...lit,map:flare,color:'#83ffe6',opacity:.82}));
  halo.scale.set(1.27,1.27,1);halo.position.y=1.122;lamp.add(halo);
 }
 const samples=[];
 function draw(eye,pos,time,day,quiet,active){
  const night=1-smoothstep(day,.015,.46);
  if(lamp){
   const range=observer.fromArray(buoy.poi.position).distanceToSquared(eye);
   lamp.visible=active&&night>0&&range<58**2;
   near.visible=range<11**2;far.visible=!near.visible;
   halo.material.opacity=night*.58;
  }
  const distance=pos.distanceTo(target);
  const fade=night*(1-smoothstep(pos.distanceTo(centre),123,152));
  if(!active||!fade||pos.length()<R-.28||eye.length()<R+.1||distance<22||distance>266){
   mist.visible=strip.visible=false;return;
  }
  observer.copy(pos).normalize();
  forward.copy(target).projectOnPlane(observer).normalize();
  across.crossVectors(observer,forward);
  towards.copy(pos).projectOnPlane(towerUp).normalize();
  const angle=pivot.rotation.y-Math.atan2(towards.dot(right),towards.dot(front));
  const bright=quiet?.47:smoothstep(Math.cos(angle),.15,1);
  const level=quiet?.78:smoothstep(waveHeight(vertical.copy(observer).multiplyScalar(R+.015).toArray(samples),time),-.065,.034);
  // The tower disappears below the limb on a tiny planet. Carry its
  // bearing onto the visible sea haze, never lift the tower itself.
  const horizon=Math.sqrt(eye.lengthSq()-R*R);
  const range=Math.min(distance,horizon+27);
  const rim=1-smoothstep(distance,72,117);
  mist.position.copy(eye).addScaledVector(forward,range)
    .addScaledVector(observer,-range*horizon/R+.073*range+rim*range*.063);
  vertical.copy(observer);
  mist.quaternion.setFromRotationMatrix(basis.makeBasis(across,vertical,forward));
  mist.scale.set(.66*range,.18*range,1);
  mist.visible=distance>58;
  glow.value=fade*smoothstep(distance,58,98)*(.11+.75*level)*(.69+.29*bright);
  swing.value=quiet?0:Math.sin(angle);sweep.value=bright;
  gain.value=fade*(.14+.86*level)*(.58+1.33*bright)*smoothstep(distance,22,61);
  strip.visible=gain.value>.012;
  strip.position.copy(observer).multiplyScalar(R);
  strip.quaternion.copy(mist.quaternion);clock.value=time;
 }
 return {draw,dispose(){
  for(const m of [mist,strip]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
  plate.dispose();
  if(lamp){lamp.removeFromParent();near.geometry.dispose();far.geometry.dispose();near.material.dispose();halo.material.dispose()}
 }};
}

export async function lamplight(loader,scene,site,buoy,flare){
 const plate=await new T.TextureLoader().loadAsync('./assets/stream/'+WASH+'.webp');
 const kit=await loadSculpture(loader,SOUNDINGS,'soundings.task').catch(()=>null);
 return mountLight(scene,site,buoy,plate,kit,flare);
}
