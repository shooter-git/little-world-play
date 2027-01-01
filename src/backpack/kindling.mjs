import {campHorizon} from './campsite-ui.mjs';
import {keepsake} from '../journal/keepsake.mjs';
import {campNearby} from './campsite.mjs';
// NEON 04. Foldaway canvas, stone circle and Rowan's pocket keepsake.
import * as T from '../../vendor/three.module.min.js';
import {WIND_LANDING} from '../movement/sailboard.mjs';
import {offsetNormal,tangentBasis} from '../world/world-data.mjs';
import {KINDLING} from './kindling-art.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
// Dry woody scales on a woven mat. A muted first touch and a lighter tick.
export function setDown(rate){
 const out=new Float32Array(Math.ceil(rate*.135));
 let seed=19,grain=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  grain+=.21*(seed/2147483648-1-grain);
  const body=.27*Math.sin(t*1060)*Math.exp(-65*t);
  const tail=t>.037?.49*Math.exp(-116*(t-.037)):0;
  out[i]=(body+grain*(.93*Math.exp(-67*t)+tail))*Math.min(1,t*1200);
 }
 return out;
}
export const CLEARING=offsetNormal(WIND_LANDING,-11,-13);
const vec=a=>new T.Vector3().fromArray(a);
function mount(normal,ground){
 const up=vec(normal),z=vec(tangentBasis(normal).forward);
 const g=new T.Group();
 g.matrix.makeBasis(new T.Vector3().crossVectors(up,z),up,z).setPosition(vec(ground.sample(normal).position));
 g.matrixAutoUpdate=false;
 return g;
}
// Project a small grid onto the same triangles the explorer stands on.
// Cache it at pitch time. Rigid lantern and cone each sit on one level patch.
export function conform(group,ground,extent){
 const a=new T.Vector3(),b=new T.Vector3().setFromMatrixPosition(group.matrix),n=8;
 const values=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  a.set((i*2/n-1)*extent,0,(j*2/n-1)*extent).applyMatrix4(group.matrix);
  const d=a.length();values.push((ground.radiusAt(a.normalize().toArray())-d)*d/b.length());
 }
 function height(x,z){
  const u=(x/extent+1)*n/2,v=(z/extent+1)*n/2;
  const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v)),at=j*(n+1)+i;
  const line=k=>T.MathUtils.lerp(values[k],values[k+1],u-i);
  return T.MathUtils.lerp(line(at),line(at+n+1),v-j);
 }
 const lamp=height(-.51,.47),pine=height(.343,.831);
 const fit=(mesh,part)=>{
  const geom=mesh.geometry=mesh.geometry.clone(),p=geom.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   let h=height(x,z);
   if(part==='cone')h=pine;
   if(part==='brass'||part==='light')h=lamp;
   if(part.startsWith('shell'))h*=1-T.MathUtils.smoothstep(y,.4,1.9);
   p.setY(i,y+h);
  }
  geom.computeBoundingSphere();geom.computeBoundingBox();
  return mesh;
 };
 fit.height=height;return fit;
}
// The rear hoop springs first. Both ends pull on one continuous panel,
// so the binding, stitched details and guy lines follow the same motion.
function foldCanvas(shell,rest,fit){
 const g=shell.geometry,p=g.attributes.position;
 const rear=new Float32Array(p.count*3),front=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i);
  if(Math.abs(x)>1.755||y<=.085)continue; // pegs, tie-offs and sewn hem
  const end=T.MathUtils.smoothstep(z,-1.2,1.2);
  const h=T.MathUtils.smoothstep(y,.085,1.98);
  const belly=Math.sin(Math.PI*h);
  const pleat=Math.sin(14*x+1.3*z)*.038*belly;
  const slack=fit.height(x,z)+.069+.127*y+pleat-p.getY(i);
  const flare=.103*belly*Math.tanh(6*x);
  rear[3*i]=flare*(1-end);front[3*i]=flare*end;
  rear[3*i+1]=slack*(1-end);front[3*i+1]=slack*end;
 }
 g.morphTargetsRelative=true;
 g.morphAttributes.position=[new T.BufferAttribute(rear,3),new T.BufferAttribute(front,3)];
 shell.updateMorphTargets();
 g.computeBoundingSphere();g.computeBoundingBox();
}
function tension(t){
 // Catch, flex past vertical and follow through with a single small rebound.
 const u=Math.max(0,t-.315);
 return 1-T.MathUtils.smoothstep(t,0,.353)
  -.057*Math.sin(u*22)*Math.exp(-u*8)*(1-T.MathUtils.smoothstep(t,.48,.57));
}
export async function loadKindling(loader,ground,cover,kit){
 return kindling(await loadSculpture(loader,KINDLING,'kindling.task'),ground,cover,kit,loader);
}
export function kindling(model,ground,cover,kit,loader){
 let display,pending=false,dead=false,retryAt=0;
 async function requestCollection(clock){
  pending=true;
  try{
   const {loadCollection}=await import('./camp-collection.mjs');
   if(dead)return;
   const result=await loadCollection(loader,ground);
   if(dead)result.dispose();else display=result;
  }catch{retryAt=clock+12}finally{pending=false}
 }
 let player,started,contact=false;
 // Existing and rejoined tents are already standing.
 let first=true;
 let current;
 const art=new T.Group(),ring=mount(CLEARING,ground),camps=new Map(),mats=new Set();
 art.name='Kindling';ring.name='Clover stones';art.add(ring);
 for(const p of model.children)mats.add(p.material);
 const plain=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.91});
 const glass=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 const eye={value:new T.Vector3()},focus={value:new T.Vector3()},cut={value:0};
 const lit=plain.clone(),phase={value:0},warm={value:1},shade={value:0};
 lit.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{eye,focus,cut,flicker:warm,blades:phase,sweep:shade});
  s.vertexShader='varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panel=position;');
  s.fragmentShader='varying vec3 panel; uniform vec3 eye, focus; uniform float cut, flicker, blades, sweep;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   if(cut>.0){
    vec3 ray=normalize(eye-focus);
    vec3 gap=panel-focus;
    float depth=dot(gap,ray);
    gap-=depth*ray;
    gap.y*=.62;
    if(depth>.04&&length(gap)<cut*(.77+depth*.09))discard;
   }
   vec3 delta=panel-vec3(-.51,.31,.47);
   float spill=flicker/(.29+dot(delta,delta)*2.9);
   totalEmissiveRadiance+=vec3(1.05,.37,.074)*spill*(.14+diffuseColor.rgb);
   vec2 cloth=panel.zy-vec2(.2,2.84);
   float a=atan(cloth.y,cloth.x)+blades;
   float shadow=smoothstep(.78,.99,cos(4.*a))*smoothstep(.38,1.12,panel.y);
   diffuseColor.rgb*=1.-vec3(.56,.52,.31)*shadow*sweep;
  `);
 };
 for(const m of [plain,glass,lit])mats.add(m);
 function make(group,fit,name,mat){
  const o=fit(model.getObjectByName('kindling-'+name).clone(),name);
  o.material=mat;o.receiveShadow=mat!==glass;group.add(o);
  return o;
 }
 const stones=make(ring,conform(ring,ground,4.4),'ring',plain);
 const centre=new T.Vector3().setFromMatrixPosition(ring.matrix),local=new T.Vector3();
 function pitch(normal,clock){
  const g=mount(normal,ground),fit=conform(g,ground,2.2);
  const shell=make(g,fit,'shell',lit),far=make(g,fit,'shell-hill',plain);
  if(clock>=0)foldCanvas(shell,model.getObjectByName('kindling-shell').geometry.attributes.position,fit);
  const contents=['rug','brass','light','cone'].map(k=>make(g,fit,k,k==='light'?glass:lit));
  // Folded on the runner while visiting camp. Keep it out of the boot
  // solver and outside the existing draw list for normal traversal.
  const blanket=make(g,fit,'blanket',lit);
  blanket.visible=false;
  const bagFloor=.047+fit.height(-.166,-.508);
  const bagSlope=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(
   (fit.height(-.346,-.508)-fit.height(.014,-.508))/.36,1,
   (fit.height(-.166,-.608)-fit.height(-.166,-.408))/.2).normalize());
  bagSlope.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.15));
  const at=new T.Vector3().setFromMatrixPosition(g.matrix);
  shell.castShadow=true;art.add(g);
  const uniforms={cut:{value:0},eye:{value:new T.Vector3()},focus:{value:new T.Vector3()},sweep:{value:0}};
  const canvas=lit.clone();
  const imprint={value:new T.Vector3(.343,.831,1)};
  const mat=contents[0].material=lit.clone();
  mat.onBeforeCompile=s=>{
   lit.onBeforeCompile(s);
   s.uniforms.printAt=imprint;
   s.fragmentShader='uniform vec3 printAt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 f=panel.xz;
    float spot=(1.-smoothstep(.039,.184,length(f-printAt.xy)))*abs(printAt.z);
    float knees=1.-smoothstep(.01,.164,length(vec2(abs(f.x-.297)-.178,f.y-.45)));
    float lamp=1.-smoothstep(.11,.284,length(f-vec2(-.51,.47)));
    vec2 bed=abs(f-vec2(-.864,-.514))-vec2(.314,.529);
    float wool=1.-smoothstep(.01,.133,length(max(bed,0.)));
    float bag=1.-smoothstep(.082,.26,length((f-vec2(-.166,-.508))*vec2(.91,1.37)));
    float rest=max(knees,max(bag,wool))*step(0.,printAt.z);
    diffuseColor.rgb*=1.-.58*max(max(spot,lamp),rest);
   `);
  };
  canvas.onBeforeCompile=s=>{
   lit.onBeforeCompile(s);Object.assign(s.uniforms,uniforms);
   s.vertexShader=s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\n panel=transformed;');
  };
  shell.material=canvas;
  // Both knees and boot toes follow the plane of the runner.
  const dx=(fit.height(.46,.23)-fit.height(.134,.23))/.326;
  const dz=(fit.height(.297,.414)-fit.height(.297,-.057))/.471;
  const slope=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize());
  return {g,at,blanket,bagFloor,bagSlope,imprint,pitched:clock,slope,floor:.047+fit.height(.297,.265),pine:.047+fit.height(.343,.831),uniforms,shell,far,contents,normal:vec(normal),inverse:g.matrix.clone().invert()};
 }
 // Feed the boot solver and contact shadow the actual upper triangles.
 // Neither the navigation radius nor the saved position is changed.
 const probe=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3(),tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const ringInverse=ring.matrix.clone().invert();
 function top(mesh){
  const g=mesh.geometry,p=g.attributes.position,indices=g.index.array;
  let height=0;
  ray.origin.copy(probe);ray.origin.y+=1;ray.direction.set(0,-1,0);
  for(let i=0;i<indices.length;i+=3){
   for(let j=0;j<3;j++)tri[j].fromBufferAttribute(p,indices[i+j]);
   if(ray.intersectTriangle(tri[0],tri[1],tri[2],false,hit))height=Math.max(height,hit.y-probe.y);
  }
  return height;
 }
 function lift(point){
  let h=0;
  if(ring.visible){
   const r=probe.fromArray(point).distanceToSquared(centre);
   if(r>6&&r<18){probe.applyMatrix4(ringInverse);h=top(stones)}
  }
  for(const c of camps.values()){
   if(probe.fromArray(point).distanceToSquared(c.at)>5)continue;
   probe.applyMatrix4(c.inverse);
   if(Math.abs(probe.x)<1.4&&Math.abs(probe.z)<1.5)h=Math.max(h,top(c.contents[0]));
  }
  return h;
 }
 function remove(g){if(player?.actor.root.parent===g)player.rest();art.remove(g);for(const o of g.children)o.geometry.dispose()}
 function set(sim,pos,camera,clock,quiet,mapBlend,day,tent,knock,coat,unfold){
  current=sim;
  const room=camps.get(tent);
  if(!room||started===undefined)contact=false;
  if(room){
   if(kit){
    player??=keepsake(kit);
    started??=clock;
    const elapsed=clock-started;
    if(!contact&&(quiet||elapsed>=1.88)){
     contact=true;
     if(!quiet)knock?.(setDown,1,'cone-felt');
    }
    player.pose(room,elapsed,quiet,coat);
   }
   const narrow=camera.aspect<.87;
   camera.up.set(0,1,0).transformDirection(room.g.matrix);
   const range=Math.max(2.23,.82/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
   camera.position.set(-.05,room.floor+.52+range*.14,.55+range).applyMatrix4(room.g.matrix);
   camera.lookAt(local.set(.012,room.floor+(narrow?.54:.55),.55).applyMatrix4(room.g.matrix));
   camera.updateMatrixWorld();
  }else if(started!==undefined){player.rest();started=undefined}
  art.visible=mapBlend<.2;
  const shown=ring.visible;
  ring.visible=sim.quests.clover===4&&centre.distanceToSquared(pos)<85**2;
  phase.value=quiet?.19:clock*.196;
  warm.value=(.34-.18*day)*(quiet?1:1+.031*Math.sin(clock*7.1)+.024*Math.sin(clock*13));
  let changed=false;
  for(const [id,c]of camps){
   const n=sim.players[id]?.camp;
   if(!n||!c.normal.equals(local.fromArray(n))){display?.clear(c);c.shell.material.dispose();c.contents[0].material.dispose();remove(c.g);camps.delete(id);changed=true}
  }
  const echoes=sim.secrets?.echoes,mask=display?.prepare(echoes,clock,quiet,day);
  for(const id in sim.players){
   const p=sim.players[id];if(!p.camp)continue;
   let c=camps.get(id);
   if(!c){c=pitch(p.camp,first&&unfold!==id?-1:clock);camps.set(id,c);changed=true}
   const d=c.at.distanceToSquared(camera.position);
   c.g.visible=c.at.distanceToSquared(pos)<100**2;
   local.copy(pos).applyMatrix4(c.inverse);
   // Cut away canvas only when it would hide the local explorer.
   const u=c.uniforms;
   u.sweep.value=c.at.distanceToSquared(centre)<48**2?Math.min(1,day*2):0;
   u.eye.value.copy(camera.position).applyMatrix4(c.inverse);
   u.focus.value.copy(local);u.focus.value.y=.94;
   u.cut.value=room?0:(1-T.MathUtils.smoothstep(Math.max(Math.abs(local.x),Math.abs(local.z)),1.7,2.55))*(1-T.MathUtils.smoothstep(local.y,2,3));

   let open=true;
   if(c.pitched>=0){
    const elapsed=clock-c.pitched;
    const settled=quiet||room||mapBlend>.1||d>=19**2||elapsed>=.69;
    const weights=c.shell.morphTargetInfluences;
    weights[0]=settled?0:tension(elapsed);
    weights[1]=settled?0:tension(elapsed-.12);
    if(settled)c.pitched=-1;
    open=weights[1]<.32;
   }
   if(loader&&!display&&!pending&&echoes?.length&&clock>=retryAt&&art.visible&&c.g.visible)requestCollection(clock);
   if(display){
    if(shown!==ring.visible)display.clear(c);
    display.show(c,mask,lift,d,open);
   }
   const shift=c.contents[3].position;
   c.imprint.value.set(.343+shift.x,.831+shift.z,room===c?1-T.MathUtils.smoothstep(shift.y,0,.2):-1);
   c.blanket.visible=room===c&&!!player;
   c.shell.visible=d<19**2;
   c.far.visible=d>=19**2;
   for(const o of c.contents)o.visible=d<19**2&&(o===c.contents[0]||open);
  }
  first=false;
  if(changed)cover?.setPads(Array.from(camps.values(),c=>c.at));
  return changed||shown!==ring.visible;
 }
 function dispose(){
  dead=true;player?.dispose();art.removeFromParent();remove(ring);for(const c of camps.values()){display?.clear(c);c.shell.material.dispose();c.contents[0].material.dispose();remove(c.g)}camps.clear();
  display?.dispose();
  for(const p of model.children)p.geometry.dispose();
  for(const m of mats)m.dispose();
 }
 function open(epoch,id,owner,send,leave,watch){
  const d=document.createElement('dialog'),header=document.createElement('header'),dock=document.createElement('div');
  d.id='reef-winch';d.className='camp-fire';d.setAttribute('aria-label','At the campsite');
  header.textContent='Rowan’s pinecone';
  const caption=document.createElement('small');
  caption.textContent='The first thing I found in the pack.';
  header.append(caption);d.append(header,dock);
  let closed=false;
  function close(){
   if(closed)return;
   closed=true;player?.rest();started=undefined;d.close();d.remove();document.body.classList.remove('at-winch');leave();
  }
  // Announce the scene first. Pressing Enter to enter camp must not pick dusk.
  header.tabIndex=-1;header.autofocus=true;
  dock.className='camp-dock';
  dock.innerHTML=campHorizon(owner);
  const tools=document.createElement('div');tools.className='camp-tools';
  dock.append(tools);
  function action(label,kind){
   const button=document.createElement('button');button.textContent=label;button.type='button';
   button.dataset.campAction=kind;tools.append(button);
  }
  if(watch)action('Watch stars','watch');
  if(id===owner)action('Pack up','pack');
  action('Leave','leave');
  dock.onclick=e=>{
   const b=e.target.closest('button');
   if(closed||!b||dock.hidden)return;
   const kind=b.dataset.rest||b.dataset.campAction;
   close();
   if(kind==='watch')watch();
   else if(kind!=='leave')send('camp:'+kind+':'+owner);
  };
  // Escape belongs to the native dialog, not the expedition menu.
  d.addEventListener('keydown',e=>e.stopPropagation());
  d.oncancel=e=>{e.preventDefault();close()};
  document.body.append(d);document.body.classList.add('at-winch');d.showModal();
  return {id:'kindling',epoch,tent:owner,close,tick(dt,phase,valid){
   if(!valid||!camps.has(owner)||!campNearby(current,id,owner))close();
  }};
 }
 return {art,set,dispose,open,lift,ready:id=>camps.has(id)};
}
