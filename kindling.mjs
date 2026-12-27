import {campNearby} from './campsite.mjs';
// NEON 04. Foldaway canvas, stone circle and Rowan's pocket keepsake.
import * as T from './vendor/three.module.min.js';
import {WIND_LANDING} from './sailboard.mjs';
import {offsetNormal,tangentBasis} from './world-data.mjs';
import {KINDLING} from './kindling-art.mjs';
import {loadSculpture} from './packed-sculpture.mjs';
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
 return (mesh,part)=>{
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
}
export async function loadKindling(loader,ground,cover){
 return kindling(await loadSculpture(loader,KINDLING,'kindling.task'),ground,cover);
}
export function kindling(model,ground,cover){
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
 function pitch(normal){
  const g=mount(normal,ground),fit=conform(g,ground,2.2);
  const shell=make(g,fit,'shell',lit),far=make(g,fit,'shell-hill',plain);
  const contents=['rug','brass','light','cone'].map(k=>make(g,fit,k,k==='light'?glass:lit));
  const at=new T.Vector3().setFromMatrixPosition(g.matrix);
  shell.castShadow=true;art.add(g);
  const uniforms={cut:{value:0},eye:{value:new T.Vector3()},focus:{value:new T.Vector3()},sweep:{value:0}};
  const canvas=lit.clone();
  canvas.onBeforeCompile=s=>{lit.onBeforeCompile(s);Object.assign(s.uniforms,uniforms)};
  shell.material=canvas;
  return {g,at,uniforms,shell,far,contents,normal:vec(normal),inverse:g.matrix.clone().invert()};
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
 function remove(g){art.remove(g);for(const o of g.children)o.geometry.dispose()}
 function set(sim,pos,camera,clock,quiet,mapBlend,day,tent){
  current=sim;
  const room=camps.get(tent);
  if(room){
   const narrow=camera.aspect<.87;
   camera.up.set(0,1,0).transformDirection(room.g.matrix);
   const range=Math.max(1.31,.81/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
   camera.position.set(-.045,.24+range*.2,.69+range).applyMatrix4(room.g.matrix);
   camera.lookAt(local.set(-.075,narrow?.218:.274,.69).applyMatrix4(room.g.matrix));
   camera.updateMatrixWorld();
  }
  art.visible=mapBlend<.2;
  const shown=ring.visible;
  ring.visible=sim.quests.clover===4&&centre.distanceToSquared(pos)<85**2;
  phase.value=quiet?.19:clock*.196;
  warm.value=(.34-.18*day)*(quiet?1:1+.031*Math.sin(clock*7.1)+.024*Math.sin(clock*13));
  let changed=false;
  for(const [id,c]of camps){
   const n=sim.players[id]?.camp;
   if(!n||!c.normal.equals(local.fromArray(n))){c.shell.material.dispose();remove(c.g);camps.delete(id);changed=true}
  }
  for(const id in sim.players){
   const p=sim.players[id];if(!p.camp)continue;
   let c=camps.get(id);
   if(!c){c=pitch(p.camp);camps.set(id,c);changed=true}
   const d=c.at.distanceToSquared(camera.position);
   c.g.visible=c.at.distanceToSquared(pos)<100**2;
   local.copy(pos).applyMatrix4(c.inverse);
   // Cut away canvas only when it would hide the local explorer.
   const u=c.uniforms;
   u.sweep.value=c.at.distanceToSquared(centre)<48**2?Math.min(1,day*2):0;
   u.eye.value.copy(camera.position).applyMatrix4(c.inverse);
   u.focus.value.copy(local);u.focus.value.y=.94;
   u.cut.value=room?0:(1-T.MathUtils.smoothstep(Math.max(Math.abs(local.x),Math.abs(local.z)),1.7,2.55))*(1-T.MathUtils.smoothstep(local.y,2,3));

   c.shell.visible=d<19**2;
   c.far.visible=d>=19**2;
   for(const o of c.contents)o.visible=d<19**2;
  }
  if(changed)cover?.setPads(Array.from(camps.values(),c=>c.at));
  return changed||shown!==ring.visible;
 }
 function dispose(){
  art.removeFromParent();remove(ring);for(const c of camps.values()){c.shell.material.dispose();remove(c.g)}camps.clear();
  for(const p of model.children)p.geometry.dispose();
  for(const m of mats)m.dispose();
 }
 function open(epoch,id,owner,send,leave){
  const d=document.createElement('dialog'),header=document.createElement('header'),dock=document.createElement('div');
  d.id='reef-winch';d.className='camp-fire';d.setAttribute('aria-label','At the campsite');
  header.textContent='Rowan’s pinecone';
  const caption=document.createElement('small');
  caption.textContent='The first thing I found in the pack.';
  header.append(caption);d.append(header,dock);
  let closed=false;
  function close(){
   if(closed)return;
   closed=true;d.close();d.remove();document.body.classList.remove('at-winch');leave();
  }
  function action(label,kind){
   const b=document.createElement('button');b.textContent=label;b.type='button';
   b.onclick=()=>{if(closed)return;close();if(kind)send('camp:'+kind+':'+owner)};
   dock.append(b);
  }
  action('Dusk','dusk');action('Night','night');action('Dawn','morning');
  if(id===owner)action('Pack up','pack');
  action('Leave');
  const help=document.createElement('span');
  help.textContent='Wait until';
  dock.prepend(help);
  d.oncancel=e=>{e.preventDefault();close()};
  document.body.append(d);document.body.classList.add('at-winch');d.showModal();
  return {id:'kindling',epoch,tent:owner,close,tick(dt,phase,valid){
   if(!valid||!camps.has(owner)||!campNearby(current,id,owner))close();
  }};
 }
 return {art,set,dispose,open,lift,ready:id=>camps.has(id)};
}
