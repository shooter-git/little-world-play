// Scene 03. The tipping shelf and pawl share the fixed mill drive's coordinates.
import {Vector3,InstancedMesh,Matrix4} from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {HOPPER} from './hopper-art.mjs';

import {millDoor} from './mill-door.mjs';
import {CHAPTER_ONE_STORY} from '../chapter-one.mjs';
const junLine=CHAPTER_ONE_STORY.clover[1].split(' Wing’s balanced.')[0];
const noises=['mill-grain','mill-latch','mill-hum'];
const clamp=v=>Math.min(1,Math.max(0,v));
function ease(v){const t=clamp(v);return t*t*(3-2*t)}
const hinge=new Vector3(0,1.844,-.974);
const axis=new Vector3(1,0,0);
const id='clover-landmark',drop=1.08,take=1.24,beats=[0,drop,take];

// Dry impacts, sifting kernels and a short wind-driven timber resonance.
export function millSound(rate,part){
 const n=part==='mill-grain'?0:part==='mill-latch'?1:2;
 const a=new Float32Array(Math.round(rate*[1.06,.42,5.6][n]));
 let seed=1501,low=0,last=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,r=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
  low+=Math.min(1,2800/rate)*(r-low);
  let v;
  if(n===0)v=(.22*(r-last)+.38*low)*(.63+.37*Math.sin(t*89))*Math.sin(Math.PI*i/a.length);
  if(n===1){
   const hit=x=>x<0?0:(Math.sin(x*855)+.34*Math.sin(x*2071)+1.1*low)*Math.exp(-24*x);
   v=.52*hit(t)+.23*hit(t-.087);
  }
  if(n===2){
   const throb=.5+.5*Math.sin(t*13-t*.7*Math.sin(t*3));
   v=(.17*Math.sin(t*491-32*(1-Math.exp(-t*2)))+.24*low+.082*Math.sin(1030*t))*(.53+.47*throb)*ease(t*2)*ease((5.6-t)*.84);
  }
  last=r;
  a[i]=Math.max(-.91,Math.min(.91,v))*Math.min(1,i/(rate*.002),(a.length-1-i)/(rate*.012));
 }
 return a;
}
function open({epoch,send,leave,awake,knock},remember){
 const d=document.createElement('dialog');
 d.id='reef-winch';d.className='sap hopper';d.setAttribute('aria-label','Copperwind Mill');
 d.innerHTML='<div class="winch-top"><div><small>Clover Fields</small><h2>Copperwind Mill</h2></div><button data-close aria-label="Step away">×</button></div><div class="sap-root"><p role="status"></p><button data-seed></button></div>';
 const label=d.querySelector('p'),go=d.querySelector('[data-seed]');
 let heard=0,closed=false,drag=null,pending=false,wait=0,elapsed=-1,retry=false,sound=0,soundTime=0;
 function cancel(){drag=null}
 function close(){
  if(closed)return;
  closed=true;cancel();d.close();d.remove();document.body.classList.remove('at-winch');leave();
 }
 function message(){
  const speaking=remember&&elapsed>=3.9;
  const text=speaking?junLine:elapsed>=0?(elapsed<drop?'Grain runs into the mill.':elapsed<take+.7?'The catch drops.': remember?'The sails are turning.':'The sails are turning. Find Jun.') :
   pending?'Waiting for the mill…':retry?'The scoop is still full. Try again.':'Lift the blue handle to pour the grain.';
  const next=elapsed>=(remember?3.9:3.85)?'Back to the path':elapsed>=0?'Waking Copperwind…':'Tip the grain';
  const place=d.querySelector('small');
  if(speaking&&place.textContent!=='Next · Find Jun in the orchard')place.textContent='Next · Find Jun in the orchard';
  if(label.textContent!==text)label.textContent=text;
  if(go.textContent!==next)go.textContent=next;
  go.disabled=pending||elapsed>=0&&elapsed<(remember?3.9:3.85);
 }
 function finish(){
  if(closed||go.disabled)return;
  if(elapsed>=0)return close();
  if(awake())return;
  pending=true;retry=false;wait=0;message();send();
 }
 const reel={id,epoch,hopper:true,path:[{},{}],tilt:0,quiet:false,close,
  get time(){return elapsed},
  tick(dt,_,valid){
   if(closed||!valid)return close();
   dt=Math.min(.08,dt);
   if(awake()){
    if(elapsed<0){elapsed=0;cancel();pending=false}
    elapsed=reel.quiet?5:Math.min(8,elapsed+dt);
    if(remember&&elapsed>=3.9&&heard<1.32&&(heard+=dt)>=1.32)remember(epoch);
    // Reduced motion skips the camera move, but the sounds still play in order.
    soundTime=Math.min(6,soundTime+dt);
    while(sound<3&&soundTime>=beats[sound]){
     const name=noises[sound++];
     knock?.(rate=>millSound(rate,name),1,name);
    }
   }else if(elapsed>=0)return close();
   else if(pending&&(wait+=dt)>6){pending=false;retry=true}
   if(!drag&&elapsed<0)reel.tilt+=((pending?.89:0)-reel.tilt)*(1-Math.exp(-14*dt));
   message();
  }
 };
 d.onpointerdown=e=>{
  if(closed||e.button!==0||go.disabled||elapsed>=0||drag||e.target!==d)return;
  const [a,b]=reel.path;
  if(!Number.isFinite(a.x)||Math.abs(e.clientX-a.x)>a.radius||Math.abs(e.clientY-a.y)>Math.max(34,a.radius*.49))return;
  drag={id:e.pointerId,y:e.clientY,d:Math.max(28,a.y-b.y)};
  d.setPointerCapture(e.pointerId);e.preventDefault();
 };
 d.onpointermove=e=>{if(drag&&e.pointerId===drag.id)reel.tilt=clamp((drag.y-e.clientY)/drag.d)};
 d.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  d.onpointermove(e);cancel();if(reel.tilt>.74)finish();
 };
 d.onlostpointercapture=d.onpointercancel=e=>{if(drag&&drag.id===e.pointerId)cancel()};
 d.onkeydown=e=>{
  if(e.code==='KeyE'||(e.code==='Space'||e.code==='Enter')&&(e.target===d||e.target===go)){
   e.preventDefault();if(!e.repeat)finish();
  }
  e.stopPropagation();
 };
 d.oncancel=e=>{e.preventDefault();close()};
 d.querySelector('[data-close]').onclick=close;go.onclick=finish;
 message();document.body.append(d);document.body.classList.add('at-winch');d.showModal();go.focus({preventScroll:true});
 return reel;
}
export async function loadHopper(root,loader,kit){
 return mountHopper(root,await loadSculpture(loader,HOPPER,'hopper.task'),kit);
}
export function mountHopper(root,art,kit){
 const frame=art.getObjectByName('hopper-frame'),scoop=art.getObjectByName('hopper-scoop'),load=art.getObjectByName('hopper-load');
 const pawl=art.getObjectByName('hopper-pawl'),single=art.getObjectByName('hopper-kernel');
 const tower=root.getObjectByName('cuprum-tower');
 for(const mesh of art.children){mesh.material.dispose();mesh.material=tower.material;mesh.receiveShadow=true}
 const grains=new InstancedMesh(single.geometry,tower.material,128);grains.frustumCulled=false;grains.name='mill-shower';
 art.remove(single);art.name='hopper';art.add(grains);scoop.add(load);scoop.position.copy(hinge);
 pawl.position.set(.711,2.56,-1.291);
 const eye=new Vector3(),target=new Vector3(),local=new Vector3(),v=new Vector3(),matrix=new Matrix4();
 let door,heardEpoch;
 const remember=epoch=>{heardEpoch=epoch};
 let was,age=0,lift=0,startLift=0;
 function set(dt,stage,dist2,reel,quiet){
  const working=reel?.hopper,alive=stage>=3;
  if(door&&(!working||reel.time<3.9))door.group.visible=false;
  if(was!==alive){
   age=was===false&&alive&&dist2<400?0:6;
   was=alive;startLift=lift;
  }
  if(alive)age=quiet?6:Math.min(6,age+dt);
  art.visible=!!working||dist2<(art.visible?12*12:10*10)&&tower.visible;
  if(!art.visible)return;
  if(!alive)lift=working?reel.tilt*.94:0;
  else lift=(startLift+(1.15-startLift)*ease(age/.22))*(1-ease((age-.8)/.49));
  scoop.rotation.x=-lift;
  const amount=alive?1-ease((age-.07)/.71):1;
  load.visible=stage===2||alive&&amount>.001;
  load.scale.set(1,amount,amount);load.position.y=.028*(1-amount);
  const t=age-drop;
  pawl.rotation.z=!alive?-.48:-.48+.56*ease((t+.15)/.15)-.95*ease((t-.015)/.19);
  grains.visible=alive&&age<1.5;
  if(grains.visible){
   let n=0;
   for(let i=0;i<grains.instanceMatrix.count;i++){
    const f=(age-.07-.68*((i*37)%127)/127)/.74;
    if(f<0||f>1)continue;
    const j=i%19/19;
    const x=((i%4)-1.5)*.091+(j-.5)*(.185*(1-ease(f*2))+.036*ease((f-.55)*3));
    // Slide down the enamel chute. Pass through the slats into the bowl.
    const u=Math.min(1,f/.51),fall=(f-.51)/.49;
    const y=f<.51?1.886-.115*u-.301*u*u:1.47-.22*fall-.43*fall*fall;
    const z=-.958-.546*u-(f>.51?.09*fall:0);
    matrix.makeRotationX(12*f+i).scale(v.set(.63,1,.63)).setPosition(x,y+.018*Math.sin(i+f*25),z);
    grains.setMatrixAt(n++,matrix);
   }
   grains.count=n;grains.instanceMatrix.needsUpdate=true;
  }
 }
 function camera(reel,cam,quiet,player){
  reel.quiet=quiet;
  const t=quiet?(reel.time<0?-1:5):reel.time;
  if(kit&&t>=3.9){
   door??=millDoor(kit,root);
   door.pose(t-3.9,quiet,player);door.camera(cam);return;
  }
  const m=root.matrix,aspect=cam.aspect,f=Math.tan(cam.fov*Math.PI/360);
  const zoom=Math.max(1.06,.84/aspect)/f;
  const look=ease(t/.67)*(1-ease((t-1.1)/.92));
  // Follow the grain under the scoop to the sifter. Pull back
  // through the centre of the doorway before looking up at the sails.
  eye.set(.16*zoom,Math.min(2.54,2.06+.32*zoom),-1.16+zoom);
  target.set(0,2.007,-1.16);
  const distance=Math.max(6.45,4.87/aspect)/f;
  eye.lerp(v.set(.22,1.24,-1.37+Math.max(1.21,.79/aspect)),look);
  target.lerp(v.set(0,1.19,-1.38),look);
  const pull=ease((t-1.25)/1.28);
  eye.x*=1-.7*pull;
  eye.lerp(v.set(0,1.83,3.49),pull);
  eye.lerp(v.set(.21*distance,2.14,distance),ease((t-2.2)/1.64));
  target.lerp(v.set(0,4.43,.17),ease((t-2.24)/1.52));
  cam.position.copy(eye.applyMatrix4(m));cam.up.set(0,1,0).transformDirection(m);
  cam.lookAt(target.applyMatrix4(m));cam.updateMatrixWorld();
  for(let i=0;i<2;i++){
   const point=reel.path[i];
   function project(x){
    local.set(x,.075,.709).applyAxisAngle(axis,i?-.94:0).add(hinge).applyMatrix4(m).project(cam);
   }
   project(0);point.x=(1+local.x)*innerWidth/2;point.y=(1-local.y)*innerHeight/2;
   project(.32);point.radius=Math.max(42,Math.abs(point.x-(1+local.x)*innerWidth/2));
  }
 }
 return {art,get door(){return door},heard:epoch=>heardEpoch!==undefined&&heardEpoch===epoch,
  open:options=>open(options,kit&&remember),set,camera,install(){root.add(art)},dispose(){
  door?.dispose();art.removeFromParent();grains.dispose();
  for(const mesh of [frame,scoop,pawl,load,single])mesh.geometry.dispose();
 }};
}
