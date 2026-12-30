// Aven · a shower crosses the trail. Each column has a fixed home on
// the sphere. Only columns outside the view volume need new ground hits.
import * as T from '../../vendor/three.module.min.js';
import {BIOMES,WORLD_RADIUS,WATER_LEVEL,tangentBasis} from './world-data.mjs';
import {pigments,strokes} from './squall-art.mjs';
import {CLIMATES} from './environment.mjs';
const shapes=['rain','pollen','sand','spray','mist','ash','snow'];
const capacity=210,span=19,sea=WORLD_RADIUS+WATER_LEVEL;
const frames=shapes.map(particle=>{
 const b=BIOMES.find(q=>CLIMATES[q.id].particle===particle);
 const basis=tangentBasis(b.normal);
 return {normal:new T.Vector3(...b.normal),x:new T.Vector3(...basis.right),z:new T.Vector3(...basis.forward)};
});
const size=[.625,.112,1.14,.36,2.36,.073,.092];
const weight=[.91,.98,.54,.74,.23,1,.91];

// Keep all the paint on a single indexed stream. The two stages of a
// drop use one instance, so its impact cannot slide as the camera moves.
export function weatherGeometry(){
 const g=new T.InstancedBufferGeometry(),vertices=[],colors=[],indices=[],ranges=[];
 const inks=pigments.map(s=>new T.Color('#'+s));
 function add(name){
  const [raw,index]=strokes[name].map(atobText=>atob(atobText));
  const base=vertices.length/3;
  for(let i=0;i<raw.length;i+=6){
   const xy=raw.charCodeAt(i)|(raw.charCodeAt(i+1)<<8)|(raw.charCodeAt(i+2)<<16);
   vertices.push(((xy&4095)-2048)/2047,((xy>>12)-2048)/2047,(raw.charCodeAt(i+3)-128)/127);
   const c=inks[raw.charCodeAt(i+4)],a=raw.charCodeAt(i+5)/255;
   colors.push(c.r,c.g,c.b,name==='splash'?-a:a);
  }
  for(let i=0;i<index.length;i++)indices.push(base+index.charCodeAt(i));
 }
 for(const name of shapes){
  const start=indices.length;
  add(name);
  if(name==='rain'){
   // A second, fine shaft offset on the same run. Its paint has half
   // the coverage. Reserve a separate time marker in the alpha band.
   const offset=colors.length;
   add('rain');
   for(let i=offset+3;i<colors.length;i+=4)colors[i]+=2;
   add('splash');
  }
  ranges.push([start,indices.length-start]);
 }
 g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('ink',new T.Float32BufferAttribute(colors,4));
 const origin=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
 const seeds=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4);
 // A fixed, progressive low-discrepancy sequence avoids lines in the rain.
 for(let i=0;i<capacity;i++)seeds.setXYZW(i,(.41+i*.754877666)%1,(.16+i*.569840296)%1,(.37+i*.418724)%1,(.91+i*.316227766)%1);
 g.setAttribute('home',origin);g.setAttribute('drift',seeds);
 g.instanceCount=0;
 return {g,ranges};
}

const vertexShader=`
 attribute vec4 ink,drift;
 attribute vec3 home;
 uniform float kind,clock,reach,wind,value,opacity,fall,day;
 uniform vec3 breeze,eye;
 varying vec4 wash;
 void main(){
  vec3 up=normalize(home),across=normalize(breeze-dot(breeze,up)*up);
  float seed=drift.w,osc=clock*(.71+seed*.63)+drift.z*31.4;
  float scale=reach*(.58+.76*seed),spin=0.,lean=0.;
  float h=0.,sway=0.,alpha=1.;
  float raised=max(0.,length(eye)-length(home)-4.);
  float impact=0.;
  vec3 anchor=home;
  bool foam=ink.a<0.;
  if(kind<.5){
   bool fine=ink.a>1.5;
   float cycle=fract(drift.z+(fine?.47:0.)+clock*(.9+.23*seed)*fall/11.);
   if(fine)scale*=.67;
   float t=(cycle-.858)/.142;
   // Switch from the last inch of the shaft to a short ballistic fan.
   if(foam!=(t>=0.) || (foam && raised>1.)){
    gl_Position=vec4(2.,2.,2.,1.);wash=vec4(0.);return;
   }
   if(foam){
    scale=(.135+.12*seed);impact=t;
    alpha=(1.-smoothstep(.49,1.,t))*(1.-smoothstep(0.,1.,raised));
   }else{
    h=(.858-cycle)*11.;
    sway=-h*.21*wind;
    lean=-.21*wind;
    alpha=smoothstep(0.,.084,cycle)*(1.-smoothstep(.79,.858,cycle)*(fine?1.:min(1.,raised)));
   }
  }else{
   // Long strokes lift from the surface. Lightweight shapes tumble freely.
   float mist=1.-step(.45,abs(kind-4.));
   float spray=1.-step(.45,abs(kind-3.));
   float sand=1.-step(.45,abs(kind-2.));
   float extent=7.5-5.*sand-5.7*mist-4.8*spray;
   float t=fract(drift.z+clock*(.76+seed*.46)*abs(fall)/extent);
   alpha=smoothstep(0.,.15,t)*(1.-smoothstep(.75,1.,t));
   h=.18+extent*mix(t,1.-t,step(0.,fall));
   if(spray>.5)h=.04+extent*2.25*t*(1.-t);
   sway=wind*(t-.5)*(3.8+seed*2.)+.47*sin(osc);
   spin=(kind==1.||kind>4.5)?osc:sin(osc)*.12;
   if(mist>.5||sand>.5)h+=.17*sin(osc);
  }
  // Mountain and desert winds hug the surface. Never repeat an impact
  // in mid-air when the pilot climbs out of the shower.
  float lift=foam||kind==4.||kind==2.||kind==3.?0.:raised;
  anchor+=up*(h+lift)+across*sway;
  vec3 dir=cameraPosition-anchor;
  float dist=length(dir);
  vec3 side=cross(up,dir);
  side=dot(side,side)<.00001?across:normalize(side);
  vec3 face=normalize(cross(side,up));
  float edge=length(home-eye-up*dot(home-eye,up));
  alpha*=1.-smoothstep(6.1,9.4,edge);
  alpha*=smoothstep(1.2,2.9,dist)*(1.-smoothstep(17.,31.,dist));
  vec3 p=position;
  if(kind==0.&&!foam){
   p.x*=clamp(dist*.16,.54,1.84);
  }
  if(foam){
   float t=impact;
   p.x*=.4+1.12*t;
   p.y*=4.*t*(1.-t);
  }
  if(kind==1.||kind>4.5)p.x*=.38+.62*abs(sin(osc*.61));
  p.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xy;
  vec3 world=anchor+(side*p.x+up*p.y+face*p.z+across*(lean*p.y))*scale;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  float light=kind==5.?1.15:mix(.155,1.23,day);
  wash=vec4(ink.rgb*light,(ink.a>1.5?(ink.a-2.)*.65:abs(ink.a))*opacity*alpha*value);
 }`;
const fragmentShader=`
 varying vec4 wash;
 void main(){
  gl_FragColor=wash;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

export function createWeather(scene,ground){
 const {g,ranges}=weatherGeometry(),home=g.attributes.home,seeds=g.attributes.drift;
 const uniforms={breeze:{value:new T.Vector3()},eye:{value:new T.Vector3()}};
 for(const key of ['kind','clock','reach','wind','value','opacity','fall','day'])uniforms[key]={value:0};
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide});
 material.forceSinglePass=true;
 const mesh=new T.Mesh(g,material);
 mesh.name='Passing front';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=5;
 scene.add(mesh);
 const columns=new Int32Array(capacity*2),n=new T.Vector3(),dir=[0,0,0];
 let area=null,active=0;
 function update(pos,env,time,density,reduced,hidden){
  const kind=shapes.indexOf(env.particle);
  mesh.visible=!hidden&&kind>=0&&env.intensity>.035&&pos.length()<sea+88;
  if(!mesh.visible)return;
  const frame=frames[kind];
  if(frame!==area){active=0;area=frame;uniforms.breeze.value.copy(frame.x)}
  const budget=Math.max(1,Math.floor(capacity*env.intensity*density));
  // Long wisps cover much more of the display than falling drops.
  const count=Math.ceil(budget*(kind===4?.37:kind===2?.52:1));
  g.instanceCount=count;
  g.setDrawRange(ranges[kind][0],ranges[kind][1]);
  uniforms.kind.value=kind;
  uniforms.eye.value.copy(pos);
  uniforms.clock.value=time*(reduced?.28:1);
  uniforms.wind.value=env.wind;
  uniforms.day.value=env.daylight;
  uniforms.reach.value=size[kind];
  uniforms.opacity.value=weight[kind]*(reduced?.62:1);
  uniforms.value.value=Math.min(1,(env.intensity-.035)*2);
  uniforms.fall.value=env.fall;
  const d=sea/pos.length(),x=pos.dot(frame.x)*d,z=pos.dot(frame.z)*d;
  let changed=false;
  for(let i=0;i<count;i++){
   const a=seeds.getX(i),b=seeds.getY(i);
   const col=Math.round(x/span-a),row=Math.round(z/span-b);
   if(i<active&&columns[i*2]===col&&columns[i*2+1]===row)continue;
   columns[i*2]=col;columns[i*2+1]=row;
   const u=(col+a)*span/sea,v=(row+b)*span/sea;
   n.copy(frame.normal).multiplyScalar(Math.sqrt(Math.max(0,1-u*u-v*v))).addScaledVector(frame.x,u).addScaledVector(frame.z,v).normalize();
   n.toArray(dir);
   const floor=Math.max(sea,ground.radiusAt(dir));
   home.setXYZ(i,n.x*floor,n.y*floor,n.z*floor);changed=true;
  }
  if(changed)home.needsUpdate=true;
  active=count;
 }
 return {mesh,update};
}
