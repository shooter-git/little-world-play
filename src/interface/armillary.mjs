// Aven's travel globe has its own camera. Never steer the walking camera,
// move the traveller or advance a second simulation while the chart is open.
import * as T from '../../vendor/three.module.min.js';
import {BIOMES,WORLD_RADIUS as R,sampleSurface} from '../world/world-data.mjs';
import {HOME_WORLD} from '../world/world-identity.mjs';
import {stoneFloor} from '../world/terrain/bedrock.mjs';
import {fitMapDistance,clampMapDistance} from '../controls/camera-controls.mjs';
import {RELIEF} from '../art/relief-art.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const shells='./assets/stream/';
export function surfaceRadius(n){
 return R+Math.max(0,sampleSurface(n),stoneFloor(n));
}
export function layoutPins(rows,width,height,top,bottom){
 const taken=[];
 const pad=7;
 const fits=(l,t,w,h)=>l>=pad&&t>=top&&l+w<=width-pad&&t+h<=bottom&&
  taken.every(p=>l+w+5<p.x||t+h+5<p.y||l>p.x+p.w+5||t>p.y+p.h+5);
 rows.sort((a,b)=>b.rank-a.rank);
 for(const row of rows){
  const {x,y,w,h}=row;
  const first=clamp(x-w/2,pad,width-pad-w);
  let cost=Infinity;
  row.visible=false;
  // The highest priority pin is the explorer. Prefer a short vertical
  // leader for regional names, then either side of the anchor.
  for(const dy of row.rank>1?[-h/2,-h-7,7,-h-53,53]:[-h-12,12,-h/2,-h-66,66,-h-118,118]){
   const t=clamp(y+dy,top,bottom-h);
   for(const dx of [0,-w*.62,w*.62,-w-7,w+7,-32,32]){
    const l=clamp(first+dx,pad,width-pad-w);
    const d=(x-l-w/2)**2+(y-t-h/2)**2+(row.rank<=1&&dy===-h/2?1800:0);
    if(d<cost&&d<145**2&&fits(l,t,w,h)){
     cost=d;row.left=l;row.top=t;row.visible=true;
    }
   }
   if(row.rank>1&&cost<1)break;
  }
  if(row.visible)taken.push({x:row.left,y:row.top,w,h});
 }
 return rows;
}
export function sightline(n,camera){
 // Tangency on a finite sphere, with a small allowance for raised symbols.
 return n.dot(camera.position)>R-3;
}
function reliefMaterial(map){
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 atlasNormal,atlasEye;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   atlasNormal=normalMatrix*normal;
   atlasEye=-mvPosition.xyz;`);
  s.fragmentShader='varying vec3 atlasNormal,atlasEye;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 relief=normalize(atlasNormal);
   float day=dot(relief,normalize(vec3(-.55,.78,.64)));
   float limb=pow(1.-clamp(dot(normalize(atlasEye),relief),0.,1.),3.);
   outgoingLight*=mix(vec3(.35,.52,.68),vec3(1.28,1.18,1.02),smoothstep(-.9,.92,day));
   outgoingLight=mix(outgoingLight,vec3(.28,.84,.92),limb*.76);
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=> 'aven-atlas-1';
 return mat;
}
function sky(){
 const uniforms={size:{value:new T.Vector2()},radius:{value:0}};
 const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
 vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,.999,1.);}',
 fragmentShader:`varying vec2 coord;
 uniform vec2 size;uniform float radius;
 float stars(vec2 p){
   vec2 i=floor(p);
   vec3 v=fract(i.xyx*vec3(.1031,.103,.0973));
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
 void main(){
  vec2 p=coord*size*.5;
  float d=length(p),a=atan(p.y,p.x)/6.2831853;
  vec3 c=mix(vec3(.002,.007,.018),vec3(.009,.048,.069),.58+.42*coord.y);
  c+=vec3(.015,.15,.17)*exp(-abs(d-radius)*.036);
  vec2 cell=p/17.;
  float s=stars(cell);
  float r=length(fract(cell)-vec2(.16+.68*fract(s*31.),.15+.7*fract(s*13.)))*17.;
  if(s>.7)c+=vec3(1.,.84,.57)*(1.-smoothstep(0.,1.26,r))*pow(s,14.);
  float tick=abs(fract(a*120.+.5)-.5);
  float rim=abs(d-radius-23.);
  float line=1.-smoothstep(.1,1.15,rim);
  float notch=(1.-smoothstep(.0,.13,tick))*(1.-smoothstep(0.,4.+5.*step(.91,cos(a*125.6637)),rim));
  float halo=1.-smoothstep(.0,1.,abs(d-radius-36.));
  c+=vec3(.86,.54,.21)*(.19*line+.49*notch+.065*halo);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),mat);
 bg.frustumCulled=false;bg.renderOrder=-10;
 return bg;
}
function element(parent,tag,cl,text){
 const n=document.createElement(tag);n.className=cl;if(text)n.textContent=text;parent.append(n);return n;
}
export async function createArmillary({loader,world,canvas,onTravel,onPlayerWaypoint}){
 const [body,paint]=await Promise.allSettled([
  loadSculpture(loader,RELIEF.body,'aven-relief.task'),
  new T.TextureLoader().loadAsync(shells+RELIEF.wash+'.webp')
 ]);
 if(body.status!=='fulfilled'||paint.status!=='fulfilled'){
  if(paint.status==='fulfilled')paint.value.dispose();
  if(body.status==='fulfilled')body.value.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  throw Error('Incomplete relief chart');
 }
 const map=paint.value;
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,1,12000),bg=sky();
 const ball=body.value.getObjectByName('aven-relief');
 ball.material.dispose();ball.material=reliefMaterial(map);
 scene.add(bg,ball);
 const overlay=element(document.body,'div','aven-chart');
 overlay.hidden=true;
 const head=element(overlay,'header','atlas-head');
 element(head,'small','','WORLD ATLAS');
 element(head,'strong','',HOME_WORLD.name);
 element(head,'em','','Drag to turn');
 const trail=element(overlay,'div','atlas-trace');
 const marks=Array.from({length:56},()=>element(trail,'i',''));
 const arc=new T.Quaternion(),rot=new T.Quaternion();
 // A bearing, not a promised walking path. Stop at the far limb.
 function trace(from,to,w,h){
  let used=0,x=-20,y=-20;
  if(from&&to){
   arc.setFromUnitVectors(from,to);
   const steps=Math.min(160,Math.ceil(arc.angleTo(identity)*Math.max(w,h)/8));
   for(let j=1;j<steps&&used<marks.length;j++){
    v.copy(from).applyQuaternion(rot.identity().slerp(arc,j/steps));
    if(!sightline(v,camera))continue;
    v.multiplyScalar(R+2).project(camera);
    const px=(1+v.x)*w/2,py=(1-v.y)*h/2;
    if(px<0||py<0||px>w||py>h||(px-x)**2+(py-y)**2<110)continue;
    const dot=marks[used++];dot.hidden=false;
    dot.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px)';
    x=px;y=py;
   }
  }
  for(;used<marks.length;used++)marks[used].hidden=true;
 }
 const identity=new T.Quaternion();
 const pins=[],party=new Map(),queue=[],v=new T.Vector3(),aim=new T.Vector3(),zero=new T.Vector3();
 function pin(key,klass,button=false){
  const group=element(overlay,'div','atlas-anchor');
  const arm=element(group,'i','atlas-arm');
  const face=element(group,button?'button':'div','atlas-'+klass);
  if(button)face.type='button';
  face.dataset.pin=key;
  return {group,face,arm,axis:new T.Vector3(),key,w:0,h:0};
 }
 for(const b of BIOMES){
  const id=b.id+'-shrine',p=pin(b.id,'region',true);
  p.axis.fromArray(world.pois.find(o=>o.id===id)?.normal||b.normal).normalize();
  p.radius=surfaceRadius(p.axis.toArray());
  p.face.dataset.waystone=id;p.face.addEventListener('click',()=>onTravel(id));
  const art=element(p.face,'img','');art.alt='';art.src='./assets/folio/'+b.id+'.webp';
  const copy=element(p.face,'span','');
  element(copy,'strong','',b.name);
  p.action=element(copy,'small','');
  p.name=b.name;p.id=id;p.rank=1;pins.push(p);
 }
 const target=pin('destination','destination');
 target.rank=3;
 const guide=element(overlay,'div','atlas-guide');
 const item=element(guide,'span','');
 const reset=element(guide,'button','atlas-locate','Locate');
 reset.type='button';reset.setAttribute('aria-label','Centre on waypoint');
 guide.hidden=true;let turn=null,orbit=null;
 reset.addEventListener('click',()=>{
  if(!turn)return;
  const n=target.axis;
  const delta=Math.atan2(n.x,n.z)-turn.mapYaw;
  orbit={yaw:turn.mapYaw,pitch:turn.mapPitch,zoom:turn.mapDistance,
   dx:Math.atan2(Math.sin(delta),Math.cos(delta)),dy:clamp(Math.asin(n.y),-1.45,1.45)-turn.mapPitch,
   dz:fitMapDistance(canvas.clientWidth,canvas.clientHeight)-turn.mapDistance,t:0};
 });
 const tools=document.getElementById('map-tools');
 let active=false,prevW=0,prevH=0,oldFit=0,lastTag='',prevYaw,prevLat,prevEye,bufferW,bufferH;
 const lastRoute=new T.Vector3(),empty=[];
 let lastPlayer,lastLocal;
 // Idle maps can keep the last composited frame. Companion movement only
 // updates the overlay, without submitting the entire planet to the GPU.
 function changed(players,members,sim){
  let count=0;
  for(const id in players){
   const p=party.get(id),who=members.find(i=>i.id===id);
   if(!p||!p.position.equals(v.fromArray(players[id].normal))||p.label!==who?.label||
      p.color!==who?.color||p.symbol!==who?.symbol||p.present!==!!who)return true;
   count++;
  }
  return count!==party.size||pins.some(p=>p.open!==sim.unlocked.includes(p.id));
 }
 const draw=(renderer,options,players,localId,sim,dt)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  turn=options;
  const resized=w!==prevW||h!==prevH;
  const fit=fitMapDistance(w,h);
  if(resized&&active&&oldFit)options.mapDistance=clampMapDistance(options.mapDistance*fit/oldFit);
  if(!active){
   active=true;overlay.hidden=false;document.body.classList.add('reading-aven');
  }
  if(orbit){
   const a=orbit;
   if(resized||prevYaw!==options.mapYaw||prevLat!==options.mapPitch||prevEye!==options.mapDistance)orbit=null;
   else{
    a.t=options.reducedMotion?1:Math.min(1,a.t+dt/.44);
    const t=a.t*a.t*(3-2*a.t);
    options.mapYaw=a.yaw+a.dx*t;options.mapPitch=a.pitch+a.dy*t;options.mapDistance=a.zoom+a.dz*t;
    if(a.t===1)orbit=null;
   }
  }
  const yaw=options.mapYaw||0,lat=clamp(options.mapPitch||0,-1.45,1.45);
  const distance=clampMapDistance(options.mapDistance);
  const factor=Math.min(1,(h-130)/Math.max(1,Math.min(h,w))/.79);
  // A 75 m summit must never cross the eye, even on a fully zoomed dial.
  const eye=Math.max(R+102,distance/Math.max(.52,factor));
  const redraw=resized||prevYaw!==yaw||prevLat!==lat||prevEye!==distance||bufferW!==canvas.width||bufferH!==canvas.height;
  if(redraw){
   prevYaw=yaw;prevLat=lat;prevEye=distance;bufferW=canvas.width;bufferH=canvas.height;
   aim.set(Math.sin(yaw)*Math.cos(lat),Math.sin(lat),Math.cos(yaw)*Math.cos(lat));
   camera.position.copy(aim).multiplyScalar(eye);camera.lookAt(zero);
   if(resized){camera.aspect=w/h;camera.updateProjectionMatrix();bg.material.uniforms.size.value.set(w,h);}
   camera.updateMatrixWorld();
   const radius=h*.5/Math.tan(55*Math.PI/360)*R/Math.sqrt(eye*eye-R*R);
   bg.material.uniforms.radius.value=radius;
   renderer.render(scene,camera);
  }
  const route=typeof options.routeTarget==='string'?world.pois.find(o=>o.id===options.routeTarget):options.routeTarget;
  const tag=route?.name||'';
  const members=options.identities||empty,point=route?.normal||route?.position;
  if(!redraw&&tag===lastTag&&lastPlayer===route?.playerId&&lastLocal===localId&&
    lastRoute.equals(point?v.fromArray(point):zero)&&!changed(players,members,sim))return;
  if(lastLocal!==localId){for(const p of party.values())p.group.remove();party.clear();}
  lastLocal=localId;lastPlayer=route?.playerId;lastRoute.copy(point?v.fromArray(point):zero);
  prevW=w;prevH=h;oldFit=fit;
  queue.length=0;
  function add(p){
   if(!sightline(p.axis,camera)){p.group.hidden=true;return;}
   v.copy(p.axis).multiplyScalar(p.radius).project(camera);
   if(v.z>1||v.z< -1||Math.abs(v.x)>1.01||Math.abs(v.y)>1.01){p.group.hidden=true;return;}
   p.x=(v.x+1)*w*.5;p.y=(1-v.y)*h*.5;
   if(p.group.hidden){p.group.hidden=false;p.w=0;}
   if(resized)p.w=0;
   queue.push(p);
  }
  for(const p of pins){
   const open=sim.unlocked.includes(p.id);
   if(p.open!==open){
    p.open=open;p.w=0;p.face.disabled=!open;
    p.action.textContent=open?'Travel ↗':'Waystone asleep';
    p.face.setAttribute('aria-label',p.name+' · '+p.action.textContent);
   }
   add(p);
  }
  for(const [id,p] of party)if(!players[id]){p.group.remove();party.delete(id);}
  for(const [id,player]of Object.entries(players)){
   const mine=id===localId,who=members.find(i=>i.id===id);
   let p=party.get(id);
   if(!p){
    p=pin(id,'player',!mine);party.set(id,p);
    p.rank=mine?5:4;p.face.dataset.player=id;
    if(!mine)p.face.addEventListener('click',()=>onPlayerWaypoint(id));
   }
   p.position??=new T.Vector3();p.position.fromArray(player.normal);
   p.label=who?.label;p.color=who?.color;p.symbol=who?.symbol;p.present=!!who;
   p.axis.fromArray(player.normal).normalize();p.radius=surfaceRadius(p.axis.toArray())+1;
   const symbol=who?.symbol||'◆',label=mine?'You are here':'Set waypoint to '+(who?.label||'explorer');
   if(!mine)p.face.disabled=!who;
   if(p.face.textContent!==symbol)p.face.textContent=symbol;
   p.face.style.setProperty('--pin-ink',who?.color||'#ffe09d');
   p.face.setAttribute('aria-label',label);p.face.title=label;
   add(p);
  }
  if(tag!==lastTag){lastTag=tag;item.textContent=tag;}
  guide.hidden=!tag||!point;
  if(route?.normal||route?.position){
   target.axis.fromArray(route.normal||route.position).normalize();
   target.radius=surfaceRadius(target.axis.toArray())+1;
   if(!route.playerId&&target.axis.distanceToSquared(party.get(localId)?.axis||aim)>.00004)add(target);
   else target.group.hidden=true;
  }else{target.group.hidden=true;guide.hidden=true;}
  const mine=party.get(localId);
  trace(mine?.axis,point&&mine?.axis.angleTo(target.axis)>.14?target.axis:null,w,h);
  const bar=tools.getBoundingClientRect();
  guide.style.bottom=(h-bar.top+9)+'px';
  const top=Math.max(49,head.getBoundingClientRect().bottom+5);
  const bottom=(guide.hidden?bar.top:guide.getBoundingClientRect().top)-6;
  for(const p of queue)if(!p.w){p.w=p.face.offsetWidth;p.h=p.face.offsetHeight;}
  for(const p of layoutPins(queue,w,h,top,bottom)){
   if(!p.visible){p.group.hidden=true;continue;}
   const dx=p.left+p.w/2-p.x,dy=p.top+p.h/2-p.y;
   p.group.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px)';
   p.face.style.transform='translate('+Math.round(p.left-p.x)+'px,'+Math.round(p.top-p.y)+'px)';
   p.arm.hidden=p===target&&Math.hypot(dx,dy)<8;
   p.arm.style.width=Math.hypot(dx,dy)+'px';
   p.arm.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
  }
 };
 function hide(){
  if(!active)return;
  overlay.hidden=true;document.body.classList.remove('reading-aven');turn=orbit=null;active=false;prevYaw=undefined;
 }
 return {draw,hide,dispose(){
  hide();overlay.remove();map.dispose();
  for(const o of [ball,bg]){o.geometry.dispose();o.material.dispose();}
 }};
}
