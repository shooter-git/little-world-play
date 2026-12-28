// Shellsong • scene 05. All coordinates are metres in the crate's local frame.
import * as T from '../../../../vendor/three.module.min.js';
import {tangentBasis} from '../../../world/world-data.mjs';
import {brace} from '../../../movement/salt-knee.mjs';
import {SALTBOX} from './saltbox-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
const V=T.Vector3,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
function hinge(parent,part,y,z){
 const joint=new T.Group();
 joint.position.set(0,y,z);parent.add(joint);joint.add(part);
 part.position.set(0,-y,-z);
 return joint;
}
function crate(source,site,ground,mat){
 const {obj,poi}=site,g=new T.Group(),up=new V(...poi.normal);
 const f=new V(...tangentBasis(poi.normal).forward).applyAxisAngle(up,poi.yaw||0);
 g.name=poi.id;
 g.matrix.makeBasis(new V().crossVectors(up,f),up,f).setPosition(new V(...ground.sample(poi.normal).position));
 g.matrixAutoUpdate=false;
 function part(name){
  const m=source.getObjectByName('salt-'+name).clone();
  m.material=mat;m.receiveShadow=true;g.add(m);return m;
 }
 const hull=part('hull'),coarse=part('coarse'),lid=part('lid'),roof=part('roof'),pull=part('pull'),crust=part('crust'),oil=part('oil'),glass=part('glass');
 const door=hinge(g,lid,.737,-.411),bail=hinge(lid,pull,.775,.46);
 door.add(roof);roof.position.copy(lid.position);const bedding=part('bedding');hull.add(bedding);
 const salt=hinge(hull,crust,.49,.49),lens=hinge(hull,glass,.657,0);
 const bottles=hinge(hull,oil,.56,0);
 let last=-1,lift=0,angle=0,take=0,clear=0;
 function draw(phase,distance,reel,dt,quiet){
  obj.visible=false;
  g.visible=!!reel||distance<94*94;
  if(!g.visible){last=-1;return}
  const near=!!reel||distance<(hull.visible?21:18)**2;
  hull.visible=lid.visible=near;coarse.visible=roof.visible=!near;
  hull.castShadow=lid.castShadow=distance<14*14;
  const still=quiet||last<0||phase<last;
  last=phase;
  // Wait for the shared phase before breaking the crust or moving the cargo.
  if(!phase){
   const target=quiet?0:reel?.tug||0;
   lift=still?target:lift+Math.max(-dt*7,Math.min(dt*7,target-lift));
  }
  else lift=still?1:Math.min(1,lift+dt*5.7);
  clear=!phase?0:still?1:Math.min(1,clear+(lift>=.99?dt*3.6:0));
  angle=!phase?0:still?1:Math.min(1,angle+(clear>=.99?dt*1.9:0));
  take=phase<2?0:still?1:Math.min(1,take+dt*1.65);
  const open=smooth(angle);
  door.rotation.x=-1.77*open;
  bail.rotation.x=-.695*lift*(1-open)+.56*open;
  salt.scale.setScalar(1-smooth(clamp(lift*1.08)));
  crust.visible=lift<.92;
  const carried=smooth(take),rise=smooth(clamp((angle-.36)/.64))*.062;
  lens.position.y=.657+rise+carried*.29;
  lens.rotation.x=rise*4.3;
  lens.scale.setScalar(1-carried);
  bottles.position.y=.56+carried*.19;
  bottles.scale.setScalar(1-carried);
  glass.visible=oil.visible=angle>0&&take<1;
  bedding.visible=angle>0;
  if(reel){
   reel.ready=phase===0||phase===1&&angle===1;
   reel.open=open;reel.pull=lift;reel.clear=smooth(clear);
  }
 }
 return {g,up,draw,poi,site,pull,glass};
}
export function mountSalt(source,sites,ground,kit,glow){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.055});
 const art=new T.Group();art.name='Shellsong';
 let performer;
 const shadowGeometry=new T.PlaneGeometry(1,1);
 const shade=new T.MeshBasicMaterial({map:glow??null,transparent:true,color:0x341931,depthWrite:false,opacity:.78,polygonOffset:true,polygonOffsetFactor:-1});
 function contact(g,x,z,w,d){
  const m=new T.Mesh(shadowGeometry,shade);
  m.position.set(x,.011,z);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);g.add(m);
  return m;
 }
 const sand=new T.Group();
 if(glow){
  contact(sand,.54,1.01,1.73,1.52);
  contact(sand,.705,.7,.71,.87);
  contact(sand,.311,1.06,.67,.94);
 }
 const boxes=sites.map(site=>crate(source,site,ground,mat));
 for(const b of boxes){
  art.add(b.g);
  if(glow)b.shade=contact(b.g,0,0,2.59,1.96);
 }
 const point=new V(),aim=new V();
 return {art,open(id,controls,phase){return open(boxes.find(b=>b.poi.id===id).poi,controls,phase)},
  draw(sim,pos,options,camera,dt,coat){
   if(!options.reel?.salt&&sand.parent){performer?.hide();sand.removeFromParent()}
   for(const box of boxes){
    const {g,up,poi,site}=box;
    const reel=options.reel?.salt&&options.reel.id===poi.id?options.reel:null;
    const phase=sim.workProgress[poi.id].phase;
    box.draw(phase,pos.distanceToSquared(site.position),reel,dt,options.reducedMotion);
    if(box.shade)box.shade.visible=g.visible&&pos.distanceToSquared(site.position)<17**2;
    if(!reel)continue;
    if(sand.parent!==g)g.add(sand);
    // Keep the brass loop clear of the title and the phone's home indicator.
    if(kit){
     performer??=brace(kit);
     performer.pose(g,box.pull,reel.pull,reel.clear,reel.time,options.reducedMotion,coat);
    }
    const k=reel.open,z=Math.max(2.28,2.16/camera.aspect)/Math.tan(camera.fov*Math.PI/360)*.66;
    camera.up.copy(up);
    aim.set(.204,.626+k*.12,.565-.26*k);
    point.set(-.87+.27*k,.32+.83*k,.78+.15*k).normalize().multiplyScalar(z).add(aim);
    camera.position.copy(point.applyMatrix4(g.matrix));
    camera.lookAt(aim.applyMatrix4(g.matrix));camera.updateMatrixWorld();
    g.updateMatrixWorld(true);
    if(phase)point.set(-.156,.657,0).applyMatrix4(box.glass.matrixWorld);
    else point.set(0,.399,.506).applyMatrix4(box.pull.matrixWorld);
    reel.project(point.project(camera));
   }
  },
  dispose(){
   performer?.dispose();art.removeFromParent();mat.dispose();shadowGeometry.dispose();shade.dispose();
   source.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});
  }
 };
}
export async function loadSalt(loader,sites,ground,kit,glow){
 return mountSalt(await loadSculpture(loader,SALTBOX,'saltbox.task'),sites,ground,kit,glow);
}
// A short grit transient, then the hollow resonance of the oak lid.
export function latchSound(rate){
 const data=new Float32Array(Math.ceil(rate*.33));
 let seed=113,b=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,u=t-.165;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  b+=.56*(seed/2147483648-1-b);
  data[i]=(b*.55+.15*Math.sin(t*8460))*Math.exp(-28*t)+(u>0?(.32*Math.sin(u*674)+b*.21)*Math.exp(-27*u):0);
 }
 return data;
}
function open(poi,{epoch,send,leave,knock},phase){
 const d=document.createElement('dialog');
 d.id='reef-winch';d.className='saltbox';d.setAttribute('aria-label',poi.name);
 d.innerHTML='<div class="winch-top"><div><small>Shellsong Lighthouse</small><h2></h2></div><button data-close aria-label="Step away">×</button></div><button data-ring></button><p role="status"></p>';
 d.querySelector('h2').textContent=poi.name;
 const ring=d.querySelector('[data-ring]'),label=d.querySelector('p');
 ring.style.cssText='position:absolute;transform:translate(-50%,-50%);border:2px solid #fff0b6;border-radius:50%;padding:0;width:clamp(64px,12vmin,94px);aspect-ratio:1;background:none;box-shadow:0 0 10px #ffc96688,inset 0 0 8px #fff1ad88;cursor:grab';
 label.style.cssText='min-height:0;margin:0 auto 1vh;color:#fff6db;font:600 clamp(15px,3.7vmin,20px)/1.4 system-ui;text-align:center;text-shadow:0 1px 5px #00151b,0 2px 6px #00151b';
 let closed=false,drag,pending=0,retry=false,exit=0;
 function cancel(){drag=null;reel.tug=0}
 function close(){
  if(closed)return;
  closed=true;cancel();d.close();d.remove();document.body.classList.remove('at-winch');leave();
 }
 function message(){
  const text=phase===2?'Lens and oil stowed.':retry?'Try again when you’re close to the crate.':pending?'Checking the cargo…':
   phase===1?reel.ready?'Take the lens and lamp oil.':'The clasp gives way.':drag?'Pull up to free the clasp.':'Tap the ring or pull it up.';
  if(label.textContent!==text)label.textContent=text;
  const hide=!reel.ready||!!pending;if(ring.hidden!==hide)ring.hidden=hide;
  const name=phase?'Take the lens and lamp oil':'Lift the brass ring';
  if(ring.getAttribute('aria-label')!==name)ring.setAttribute('aria-label',name);
 }
 function act(){
  if(closed||!reel.ready||pending||phase===2)return;
  const tug=reel.tug;cancel();reel.tug=tug;retry=false;pending=3;message();send(phase?'recover':'unlatch');
 }
 const reel={id:poi.id,epoch,salt:true,time:0,open:0,tug:0,close,ready:false,
  project(p){
   const x=((1+p.x)*50).toFixed(2),y=((1-p.y)*50).toFixed(2);
   if(x!==this.x||y!==this.y){
    this.x=x;this.y=y;ring.style.left=x+'%';ring.style.top=y+'%';
   }
   message();
  },
  tick(dt,next,valid){
   if(closed)return;
   reel.time+=dt;
   if(!valid||next==null||next<phase)return close();
   if(next!==phase){
    if(next===1)knock?.(latchSound,1,'salt-clasp');
    cancel();phase=next;reel.ready=false;pending=0;retry=false;
   }
   if(pending&&(pending=Math.max(0,pending-dt))===0){cancel();retry=true}
   if(phase===2&&(exit+=dt)>.96)close();
  }
 };
 ring.onpointerdown=e=>{
  if(e.button||drag||!reel.ready||pending)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,span:Math.min(102,innerHeight*.13)};
  ring.setPointerCapture(e.pointerId);e.preventDefault();
 };
 ring.onpointermove=e=>{
  if(drag&&drag.id===e.pointerId)reel.tug=clamp((drag.y-e.clientY)/drag.span);
 };
 ring.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  ring.onpointermove(e);
  const lifted=reel.tug>.65||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10;
  if(lifted)act();else cancel();
 };
 ring.onlostpointercapture=ring.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
 ring.onclick=e=>{if(!e.detail)act()};
 d.onkeydown=e=>{
  if(e.code==='KeyE'||(e.code==='Enter'||e.code==='Space')&&(e.target===ring||e.target===d)){
   e.preventDefault();if(!e.repeat)act();
  }
  e.stopPropagation();
 };
 d.querySelector('[data-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 document.body.classList.add('at-winch');document.body.append(d);d.showModal();d.focus({preventScroll:true});
 return reel;
}
