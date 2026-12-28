import * as T from '../../../../vendor/three.module.min.js';
import {unpackPigment} from '../../../characters/atelier-cloth.mjs';
import {id,map,wash} from './cascade-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {assemble,loadFittings} from './sluice.mjs';
import {sampleEnvironment} from '../../../world/environment.mjs';

// Each race is fitted to the same tangent surface as the mason's stones.
// The curtain is two overlapping sheets that withdraw behind the jambs.
function streams(ground,pigment){
 const points=[],uv=[],idx=[],race=[];
 function band(k,n,m,fn){
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,[x,y,z]=fn(u,v),a=points.length/3;
   points.push(x,y+ground(x,z),z);uv.push(u,v);race.push(k);
   if(i*j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
  }
 }
 function veil(s,n,m){
  band(s,n,m,(u,v)=>[s*(.99*u+.07*u*v-.015+.05*Math.sin(u*4)*v),4.22-.34*u*u-4.32*v+.33*u*u*v,6.95-.69*Math.min(1,Math.sqrt(8*v))-.46*v*v+.05*Math.cos(16*u)]);
 }
 for(const s of [-1,1]){
  veil(s,8,13);
  band(s*2,3,18,(u,v)=>[s*(4.4+1.21*u),.119,6.38-11.47*v]);
  band(s*3,3,8,(u,v)=>[s*5.49*v,.115,4.96+u*1.42]);
 }
 // A shallow spring rises at the head of the trail. The middle of
 // each flag stays dry. The two bank edges dip below the fitted ground.
 band(4,8,40,(u,v)=>{
  const z=-16.4+21.42*v,edge=u*2-1;
  const pool=T.MathUtils.smoothstep(z,-16.4,-13.8)*(1-T.MathUtils.smoothstep(z,-11,-8.5));
  const width=(.99+2.63*pool+.24*Math.cos(z*1.42))*Math.sqrt(Math.min(1,8*v));
  return [.42*Math.sin(z*.94)+edge*width,.036-.104*edge**8,z];
 });
 // The far curtain shares the flow and current puzzle state. Skip the races,
 // retain both leaves so that the gate still opens on a companion's signal.
 const closeCount=idx.length;
 for(const s of [-1,1])veil(s,2,4);
 const ge=new T.BufferGeometry();
 for(const [k,n,a]of [['position',3,points],['uv',2,uv],['race',1,race]])ge.setAttribute(k,new T.Float32BufferAttribute(a,n));
 ge.setIndex(idx);ge.setDrawRange(0,closeCount);ge.computeBoundingSphere();
 const uniforms={paint:{value:pigment},clock:{value:0},light:{value:1},opening:{value:0},rift:{value:0},side:{value:0},drain:{value:0},clearance:{value:1}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute float race;
 uniform float clock,opening,side,drain,rift;
 varying vec2 st;
 varying float kind,flow;
 void main(){
  vec3 p=position;kind=abs(race);st=uv;
  flow=step(.1,side*sign(race));
  if(kind<1.5){
   // A brief, narrow slit beyond the spray hints at the stonework.
   // It never opens the passage or modifies the puzzle state.
   p.x+=sign(race)*rift*(1.-uv.x)*smoothstep(.16,.74,uv.y);
   p.x+=sign(race)*opening*(.95-.8*uv.x);
   p.z+=.04*sin(clock*5.+uv.x*20.-uv.y*10.)*uv.y;
  }else if(kind<2.5){
   p.y+=race< -1.5?.08-.178*drain:flow*.08*smoothstep(.1,.4,uv.y)+.014*sin(clock*4.-uv.y*35.);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`uniform sampler2D paint;uniform float clock,light,opening,clearance;
 varying vec2 st;varying float kind,flow;
 void main(){
  float fall=1.-step(1.5,kind);
  float t=clock*(1.+flow+.9*fall);
  vec2 q=st*vec2(17.,kind>2.5?29.:48.);
  float ribbon=q.x*1.28+.28*sin(q.y*.23-t)+.61*cos(7.4*q.x+sin(q.y*.21-t));
  float f=sin(ribbon)+.51*cos(q.x*5.62+q.y*.04-t*.3);
  float run=sin(q.y*.61-t*3.+f)+sin(q.x*2.84-q.y*.66+t*3.);
  float ridge=smoothstep(1.15,1.93,run)*.53;
  float edge=smoothstep(.83,1.,abs(st.x*2.-1.)+.04*f);
  float foam=kind>2.5?(1.-opening)*(1.-smoothstep(.06,.27,st.y+.091*run))*.65:edge*.39;
  if(fall>.5)foam=smoothstep(.86,.99,st.y+.038*run)*.54+.14*edge;
  float brush=texture2D(paint,vec2(st.x+.019*f,st.y-clock*.57)).r;
  float streak=fall*(.55*smoothstep(-.17,1.63,f+.18*run)+.45*brush);
  vec3 base=mix(vec3(.014,.18,.21),vec3(.077,.44,.64),fall);
  float pool=step(2.5,kind)-step(3.5,kind);
  if(pool>.5&&st.y<.206*opening)discard;
  vec3 c=mix(base,vec3(.62,.86,.94),clamp(streak*.71+foam+ridge*(.39+.51*flow-.24*fall),0.,1.));
  // Let a close camera pass through the falling sheet without blinding
  // the player. Keep the mill races and the view from the trail opaque.
  float veil=mix(1.,clearance*smoothstep(.35,2.25,1./gl_FragCoord.w),fall);
  if(kind>3.5){
   vec2 p=vec2((st.x-.5)*7.,st.y*21.);
   float shore=smoothstep(.64,.97,abs(st.x*2.-1.));
   float ripple=smoothstep(.73,.96,sin(p.y*8.-clock*2.7+sin(p.x*5.+clock)+.3*run));
   float spark=smoothstep(.58,1.,sin(p.x*7.-p.y*2.2+clock*.7));
   c=mix(vec3(.016,.23,.22),vec3(.105,.52,.56),.48+.17*run+.15*brush);
   c+=vec3(.48,.59,.54)*ripple*(spark+.24*shore);
   veil=(1.-shore)*smoothstep(.0,.065,st.y)*(.83+.14*ripple);
  }
  gl_FragColor=vec4(c*light,veil*clamp(.62+.22*fall+.14*streak+foam+.059*run,.44,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(ge,material);mesh.name='whisperfall-water-door';
 mesh.userData.setDistant=away=>ge.setDrawRange(away?closeCount:0,away?idx.length-closeCount:closeCount);
 return mesh;
}

// Collect only tread triangles, once on arrival. Foot and shadow probes
// use the fitted surfaces without raycasting the gorge or moving the player.
export function treadLift(mesh,inverse){
 const spans=mesh.userData.treads||[],g=mesh.geometry;
 const p=g.attributes.position,idx=g.index.array;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const stone=spans.map(([start,end])=>{
  const bounds=new T.Box3(),faces=[];
  for(let i=start;i<end;i++)bounds.expandByPoint(a.fromBufferAttribute(p,i));
  for(let i=0;i<idx.length;i+=3){
   if(idx[i]<start||idx[i]>=end)continue;
   a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]).sub(a);
   c.fromBufferAttribute(p,idx[i+2]).sub(a);
   const det=b.x*c.z-b.z*c.x;
   if(Math.abs(det)<.000001)continue;
   faces.push({x:a.x,y:a.y,z:a.z,ux:c.z/det,uz:-c.x/det,vx:-b.z/det,vz:b.x/det,uy:b.y,vy:c.y});
  }
  return {bounds,faces};
 });
 return point=>{
  a.fromArray(point).applyMatrix4(inverse);
  if(a.z>5||a.z< -15||Math.abs(a.x)>5.2||Math.abs(a.y)>1.2)return 0;
  let best=0;
  for(const {bounds:{min,max},faces} of stone){
   if(a.x<min.x||a.x>max.x||a.z<min.z||a.z>max.z)continue;
   for(const f of faces){
    const dx=a.x-f.x,dz=a.z-f.z,u=f.ux*dx+f.uz*dz,v=f.vx*dx+f.vz*dz;
    if(u>=0&&v>=0&&u+v<=1)best=Math.max(best,f.y+u*f.uy+v*f.vy-a.y);
   }
  }
  return best;
 };
}

export async function buildMill(loader,group,resources,ground,normal){
 const textures=new T.TextureLoader();
 const jobs=await Promise.allSettled([loadSculpture(loader,id,'whisperfall-fit-v1.task'),textures.loadAsync('./assets/'+map),textures.loadAsync('./assets/whisperfall-route-rubbing.webp'),fetch('./assets/stream/'+wash+'.task').then(r=>r.arrayBuffer()).then(bytes=>unpackPigment(bytes,128)),loadFittings(loader,resources)]);
 const [asset,sheet,rubbing,pigment,parts]=jobs.map(j=>j.value);
 for(const item of [sheet,rubbing])if(item){resources.add(item);item.colorSpace=T.SRGBColorSpace;item.flipY=false;}
 const stone=new T.MeshStandardMaterial({map:sheet,alphaTest:.41,vertexColors:true,roughness:.88,side:T.DoubleSide});
 // Wave only the upper edge of the three meadow paintings. Keep the
 // ground, wheels and both lower vertices of every tuft fixed.
 const breeze=new T.Vector2();
 stone.customProgramCacheKey=()=>'whisperfall-meadow-2';
 stone.onBeforeCompile=s=>{
  s.uniforms.millBreeze={value:breeze};
  s.vertexShader='uniform vec2 millBreeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(uv.x>.754 && uv.y<.246){
    float lift=1.-smoothstep(.01,.236,uv.y);
    float gust=sin(position.x*.61+position.z*.52-millBreeze.x*1.67);
    transformed.xy+=lift*millBreeze.y*gust*vec2(.071,.051);
   }
   if(uv.x>.335 && uv.x<.496 && uv.y>.501 && fract(uv.y*6.)<.5){
    float wave=sin(dot(position.xz,vec2(.61,.52))-millBreeze.x*2.);
    transformed.xz+=wave*millBreeze.y*vec2(.125,.041);
   }
  `);
 };
 resources.add(stone);
 const wheels=[],detail=[];
 let far;
 for(const mesh of [...(asset?.children||[])]){
  resources.add(mesh.geometry);mesh.material.dispose();mesh.material=stone;
  group.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
  if(mesh.name==='headland')far=mesh;else detail.push(mesh);
  if(mesh.name.endsWith('-wheel'))wheels.push([mesh,mesh.name.split('-')[0]]);
 }
 if(pigment){resources.add(pigment);pigment.wrapS=pigment.wrapT=T.MirroredRepeatWrapping;}
 for(const j of jobs)if(j.status==='rejected')throw j.reason;
 rubbing.flipY=true;
 const panel=new T.Mesh(new T.PlaneGeometry(2.45,1.63),new T.MeshBasicMaterial({map:rubbing,toneMapped:false}));
 panel.rotation.y=Math.PI;panel.position.set(0,1.25+ground(0,14.79),14.79);panel.name='route';
 const fittings=assemble(parts,group,detail,ground,resources);
 group.userData.fittings=fittings;
 const water=streams(ground,pigment),u=water.material.uniforms;
 for(const m of [panel,water]){resources.add(m.geometry);resources.add(m.material);group.add(m);if(m!==water)detail.push(m);}
 // When the explorer is in the falling water, preserve a view through
 // the sheet from either side. This never opens the physical gate.
 const local=new T.Vector3(),inverse=group.matrix.clone().invert();
 let first=true;
 return {lift:treadLift(group.getObjectByName('rain-mill'),inverse),update(c,time,reduced,distance,lamp,dt,pos){
  if(far){
   far.visible=distance>(far.visible?34:37);
   for(const m of detail)m.visible=!far.visible;
   water.userData.setDistant(far.visible);
  }
  const {daylight:day,wind}=sampleEnvironment('fernwood',time,normal);
  breeze.set(reduced?0:time,reduced?0:wind);
  const f=first||reduced?1:1-Math.exp(-12*dt);
  if(pos){
   local.copy(pos).applyMatrix4(inverse);
   u.clearance.value=.09+.91*T.MathUtils.smoothstep(Math.max(Math.abs(local.x)-.8,Math.abs(local.z-6.11)),.48,1.75);
  }
  u.clock.value=reduced?0:time;
  const glint=Math.cos(time*.94);
  u.rift.value=c.sketch&&!c.opened?(reduced?.087:.197*T.MathUtils.smoothstep(glint,.84,.989)):0;
  u.light.value=.1+.95*day;
  u.opening.value+=(Number(!!c.opened)-u.opening.value)*f;
  u.side.value=c.inlet===1?1:c.inlet===2?0:-1;
  u.drain.value+=((c.inlet===1||c.outlet?1:0)-u.drain.value)*f;
  if(far?.visible){fittings.update(c,1,false);first=true;return;}
  for(const [wheel,key] of wheels)wheel.rotation.z+=((c[key]||0)*Math.PI/3-wheel.rotation.z)*f;
  fittings.update(c,f,lamp);
  panel.material.color.setScalar(lamp?.97:.24+day*.41);
  first=false;
 }};
}
