import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {FLECHE,DIAL} from './fleche-art.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));

// The centre of the stone rings once. Inharmonic partials keep the
// fundamental audible on a small speaker even when the bass rolls off.
export function resonance(rate){
 const out=new Float32Array(Math.ceil(2.46*rate));
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  out[i]=(.39*Math.sin(535*t)*Math.exp(-1.85*t)+.19*Math.sin(1074*t)*Math.exp(-1.46*t)
   +.11*Math.sin(1598*t)*Math.exp(-2.4*t)+.095*Math.sin(3803*t)*Math.exp(-6*t)
   +.06*Math.sin(9901*t)*Math.exp(-44*t))*(1-Math.exp(-120*t))*clamp((2.46-t)*6);
 }
 return out;
}
export function slide({epoch,send,awake,quiet,leave,knock}){
 let wait=0,goal=0,rang=false;
 const w={epoch,id:'northlight-landmark',fleche:true,phase:'free',travel:0,age:0,
  pull(x){
   if(w.phase!=='free'||awake()||!Number.isFinite(x))return;
   w.travel=goal=clamp(x);w.sync?.();
  },
  release(tap=false){
   if(awake()||!['free','retry'].includes(w.phase))return;
   if(tap||w.travel>=.76){goal=1;w.phase='seat'}
   else goal=0;
   w.sync?.();
  },
  close(){if(w.phase!=='closed'){w.phase='closed';w.detach?.();leave()}},
  tick(dt,_,valid){
   if(w.phase==='closed')return;
   if(!valid)return w.close();
   const step=Math.max(0,Math.min(.1,dt));
   if(awake()||w.phase==='lit'){
    if(w.phase!=='lit'){
     w.phase='lit';w.travel=1;
    }
    w.age+=step;
    if(!rang&&(quiet()||w.age>=1.64)){rang=true;knock?.(resonance,1,'fleche-ring')}
   }else{
    if(w.travel!==goal)w.travel=quiet()?goal:w.travel+Math.sign(goal-w.travel)*Math.min(Math.abs(goal-w.travel),step*2.55);
    if(w.phase==='seat'&&w.travel===1){wait=0;w.phase='wait';send()}
    if(w.phase==='wait'&&(wait+=step)>5)w.phase='retry';
   }
   w.sync?.();
  }};
 return w;
}
function open(opts){
 const w=slide(opts),d=document.createElement('dialog');
 d.id='reef-winch';d.className='wick opal fleche';d.setAttribute('aria-label','Northlight Orrery');
 d.innerHTML='<div class="winch-top"><div><small>Northlight</small><h2>Orrery</h2></div><button data-close aria-label="Step away">×</button></div><button data-ice data-pointer-release aria-label="Slide the star ice up the rail"></button><button data-wick class="ashore" hidden></button><p role="status"></p>';
 const [close,b,next]=d.querySelectorAll('button'),hint=d.querySelector('p');
 b.style.cssText='position:absolute;transform:translate(-50%,-50%);left:50%;border:0;padding:0;box-shadow:none;background:transparent;cursor:grab;touch-action:none';
 let held=null,y,start,x,moved,last;
 b.onpointerdown=e=>{
  if(held!==null||e.button!==0||w.phase!=='free')return;
  held=e.pointerId;x=e.clientX;y=e.clientY;start=w.travel;moved=false;b.setPointerCapture(held);
 };
 b.onpointermove=e=>{
  if(e.pointerId!==held)return;
  const dy=y-e.clientY;
  if(!moved&&Math.hypot(e.clientX-x,dy)<8)return;
  moved=true;w.pull(start+dy/w.pixels);
 };
 b.onpointerup=e=>{
  if(e.pointerId!==held)return;
  b.onpointermove(e);held=null;w.release(!moved);
 };
 function cancel(){
  if(held===null)return;
  held=null;w.pull(0);
 }
 b.onlostpointercapture=b.onpointercancel=cancel;
 b.onclick=e=>{if(!e.detail)w.release(true)};
 d.oncancel=e=>{e.preventDefault();w.close()};
 close.onclick=()=>w.close();
 next.onclick=()=>{if(w.phase==='retry')w.release(true);else w.close()};
 d.onkeydown=e=>{
  e.stopPropagation();
  if(e.code==='KeyE'||e.code==='ArrowUp'||(e.code==='Space'||e.code==='Enter')&&e.target===d){
   e.preventDefault();if(e.repeat)return;
   if(w.phase==='lit')w.close();else w.release(true);
  }
 };
 w.sync=()=>{
  const lit=w.phase==='lit',retry=w.phase==='retry',done=lit&&(opts.quiet()||w.age>=2.68);
  const far=lit&&!done&&w.age>=1.64;
  const key=w.phase+done+far;
  if(key===last)return;
  if(lit)d.dataset.lit='';
  last=key;
  b.hidden=w.phase!=='free';next.hidden=!done&&!retry;
  next.textContent=retry?'Try again':'Step away';
  hint.textContent=done?'The waystone is awake.':far?'A low note carries across the snow.':lit?'The rings begin to turn.':retry?'No reply from the orrery.':w.phase==='free'?'Slide the ice up or tap it.':'Seating the ice…';
  if(document.activeElement?.hidden)d.focus({preventScroll:true});
 };
 w.detach=()=>{window.removeEventListener('blur',cancel);d.close();d.remove();document.body.classList.remove('at-winch')};
 window.addEventListener('blur',cancel);
 w.button=b;
 document.body.classList.add('at-winch');document.body.append(d);w.sync();d.showModal();d.focus({preventScroll:true});
 return w;
}

export async function mount(site,stone,loader,keep,dead,glow){
 const kit=await loadSculpture(loader,FLECHE,'fleche.task');
 for(const part of kit.children){part.material.dispose();if(dead())part.geometry.dispose();else keep(part.geometry)}
 if(dead())return;
 const gold=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.16}));
 const enamel=kit.getObjectByName('enamel'),shoe=kit.getObjectByName('shoe'),ice=kit.getObjectByName('ice');
 for(const part of kit.children){part.material=gold;part.userData.noSight=true;part.castShadow=false}
 ice.material=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 const paint=keep(new T.MeshBasicMaterial({color:0x103861,side:T.DoubleSide}));
 enamel.material=paint;
 new T.TextureLoader().load('./assets/stream/'+DIAL+'.webp',tex=>{
  if(dead()){tex.dispose();return}
  keep(tex);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;
  paint.map=tex;paint.color.setScalar(1);paint.needsUpdate=true;
 });
 // Mount in an open bay between two of the eight columns.
 const bay=new T.Group();
 bay.rotation.y=Math.PI/8;site.obj.add(bay);
 kit.position.set(0,.864,1.375);
 kit.userData.noSight=true;bay.add(kit);bay.updateMatrix();
 const origin=new T.Vector3().setFromMatrixPosition(site.obj.matrix),axis=new T.Vector3().setFromMatrixColumn(site.obj.matrix,0).normalize(),up=new T.Vector3().setFromMatrixColumn(site.obj.matrix,1).normalize(),north=new T.Vector3().setFromMatrixColumn(site.obj.matrix,2).normalize();
 const posts=Array.from({length:8},(_,i)=>[3.35*Math.sin(i*Math.PI/4),3.35*Math.cos(i*Math.PI/4)]);
 let bias=0;
 function aisle(target,eye,enabled,dt){
  if(!enabled||target.distanceToSquared(origin)>49){bias=0;return false}
  const v=offset.subVectors(target,origin),x=v.dot(axis),z=v.dot(north);
  v.subVectors(eye,target);
  const u=v.dot(axis),f=v.dot(north),r=Math.hypot(u,f),base=Math.atan2(u,f);
  let best=0,cost=Infinity;
  if(r>2.5&&Math.hypot(x,z)<4.5&&x*u+z*f>-r*.4){
   // Keep the boom on the same side of a post while the player moves.
   const range=32;
   for(let i=-range;i<=range;i++){
    const a=i*.051,s=Math.sin(base+a),c=Math.cos(base+a);
    let loss=a*a+.72*(a-bias)**2;
    for(let j=0;j<8;j++){
     const dx=posts[j][0]-x,dz=posts[j][1]-z,t=dx*s+dz*c;
     if(t<0||t>r)continue;
     loss+=8*Math.max(0,.63-Math.abs(dx*c-dz*s))**2;
    }
    if(loss<cost){cost=loss;best=a}
   }
  }
  bias+=(best-bias)*(1-Math.exp(-dt*9));
  if(Math.abs(bias)<.001)return false;
  eye.addScaledVector(axis,r*Math.sin(base+bias)-u).addScaledVector(north,r*Math.cos(base+bias)-f);
  return true;
 }
 const offset=new T.Vector3();
 const target=new T.Vector3();
 function view(c,matrix,x,y,z,u,v,f){
  c.position.set(x,y,z).applyMatrix4(matrix);c.up.set(0,1,0).transformDirection(matrix);
  c.lookAt(target.set(u,v,f).applyMatrix4(matrix));c.updateMatrixWorld(true);
 }
 function flare(parent,color,x,y,z){
  const mat=keep(new T.SpriteMaterial({map:glow,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  const o=new T.Sprite(mat);o.position.set(x,y,z);o.visible=false;parent.add(o);return o;
 }
 const seat=flare(kit,0x79dfff,0,.19,.139),sun=flare(site.obj,0xffbc56,0,2.18,.42);
 const flash=flare(stone.obj,0x92eeff,0,1.85,.66);
 const wave=keep(new T.RingGeometry(.955,1,64));
 const glowFloor=new T.Mesh(keep(new T.PlaneGeometry(7.9,7.9)),keep(new T.MeshBasicMaterial({
  color:0xffae3d,map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending
 })));
 glowFloor.position.y=.126;glowFloor.rotation.x=-Math.PI/2;glowFloor.userData.noSight=true;site.obj.add(glowFloor);
 const sparks=new Float32Array(40*3);
 for(let i=0;i<40;i++){
  const a=i*2.39996323,r=.81+1.68*((i*31)%41)/41;
  sparks.set([Math.cos(a)*r,.02+(i*13%41)*.061,Math.sin(a)*r],3*i);
 }
 const scatter=keep(new T.BufferGeometry());scatter.setAttribute('position',new T.BufferAttribute(sparks,3));
 const motes=new T.Points(scatter,keep(new T.PointsMaterial({color:0xffdc83,map:glow,transparent:true,size:.24,depthWrite:false,blending:T.AdditiveBlending})));
 site.obj.add(motes);
 const amber=keep(new T.MeshBasicMaterial({color:0xffb641,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
 const cyan=keep(amber.clone());cyan.color.set(0x4dccff);
 const circles=[amber,cyan].map(mat=>{
  const o=new T.Mesh(wave,mat);o.rotation.x=-Math.PI/2;o.visible=false;o.userData.noSight=true;
  o.position.y=.133;site.obj.add(o);return o;
 });
 // Same plane and tread radii as the sculpt. Offset only the planted foot and contact shadow.
 function height(p){
  const dx=p[0]-origin.x,dy=p[1]-origin.y,dz=p[2]-origin.z;
  const r2=dx*dx+dy*dy+dz*dz;
  if(r2>17.223)return 0;
  const h=dx*up.x+dy*up.y+dz*up.z;
  return Math.min(.24,Math.max(0,(r2<3.93**2?.109:r2<4.06**2?.081:.015)-h));
 }
 const matrix=site.obj.matrix.clone().multiply(bay.matrix);
 return {open,aisle,height,draw(reel,c,quiet,sim,pos,map){
  const w=reel?.fleche?reel:null,lit=w?.phase==='lit',time=w?.age||0;
  kit.visible=!!w||pos.distanceToSquared(site.position)<14**2&&map<.25;
  motes.visible=glowFloor.visible=flash.visible=sun.visible=seat.visible=circles[0].visible=circles[1].visible=false;
  if(!kit.visible)return;
  const restored=sim.quests?.northlight>=3;
  const f=w?w.travel:restored?1:0;
  shoe.visible=ice.visible=!!w||restored;
  shoe.position.y=ice.position.y=-.219+f*.409;
  if(!w)return;
  const half=Math.max(.756,.524/c.aspect),distance=.095+half/Math.tan(c.fov*Math.PI/360);
  view(c,matrix,0,.864,1.375+distance,0,.864,1.375);
  if(w.phase==='free'){
   const b=w.button,span=.5*innerHeight/half;
   w.pixels=span*.409;
   const size=Math.max(52,span*.204);
   const top=innerHeight*.5-span*ice.position.y;
   if(top!==w.top){w.top=top;b.style.top=top+'px'}
   if(size!==w.size){w.size=size;b.style.width=b.style.height=size+'px'}
  }
  if(!lit||quiet)return;
  if(time<.55){
   seat.visible=true;seat.scale.setScalar(.4+time*.85);seat.material.opacity=.92*(1-ease(time/.55));
  }else if(time<1.64){
   const k=(time-.55)/1.09;
   const r=Math.max(5.15,3.6/c.aspect);
   const pulse=Math.sin(k*Math.PI);
   glowFloor.visible=motes.visible=true;
   glowFloor.material.opacity=.42*pulse;
   motes.position.y=.37+1.5*k;motes.material.opacity=.94*pulse;
   motes.rotation.y=k*.52;
   view(c,matrix,r*Math.sin(-.102+.204*ease(k)),2.94+.68*ease(k),r*Math.cos(-.102+.204*ease(k)),0,1.05,0);
   sun.visible=true;sun.scale.setScalar(1.33+1.4*k);sun.material.opacity=.56*Math.sin(Math.PI*k);
   for(let i=0;i<2;i++){
    const q=clamp(k*1.4-i*.32),o=circles[i];
    o.visible=q>0&&q<1;o.scale.setScalar(.42+q*3.4);o.material.opacity=Math.sin(q*Math.PI)*.8;
   }
  }else{
   const k=clamp((time-1.64)/1.4),z=Math.max(5.65,2.9/c.aspect);
   view(c,stone.obj.matrix,z*.28,2.21,z,0,1.73,0);
   flash.visible=k<1;flash.scale.setScalar(2.3+2.2*k);flash.material.opacity=.48*Math.sin(k*Math.PI);
  }
 }};
}
