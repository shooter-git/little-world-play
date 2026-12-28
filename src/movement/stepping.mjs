// Scene 06. Animate the actual Sunskate kit in the bench's local frame.
// The stationary deck and the sailing deck have the same topology. In
// craft.py the flying rig follows hull(), while the working fin follows dry.
import {Vector3,BufferGeometry,Mesh} from '../../vendor/three.module.min.js';
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
const V=Vector3;
function slice(mesh,start){
 const g=new BufferGeometry(),source=mesh.geometry;
 g.setIndex(source.index);
 for(const [key,a] of Object.entries(source.attributes))g.setAttribute(key,a);
 g.setDrawRange(start,g.index.count-start);
 const m=new Mesh(g,mesh.material);
 m.castShadow=m.receiveShadow=true;
 return m;
}
export function fitting(bench,kit){
 const hull=bench.getObjectByName('workbench-board-hull');
 const canvas=bench.getObjectByName('workbench-board-canvas');
 const tube=bench.getObjectByName('workbench-board-mast');
 const fin=slice(hull,hull.userData.dry);
 const spar=slice(kit.getObjectByName('sunskate'),hull.geometry.index.count);
 const silk=kit.getObjectByName('board-sail').clone();
 const aim=new V(),eye=new V(),tip=new V(),pivot=new V(-.315,.16,.357);
 bench.add(fin,spar,silk);
 // The player slides the blade in from the side under the gunwale,
 // then stands the spar up and lets the canvas fill.
 return {
  draw(w,camera,quiet){
   const k=w.fin,h=w.mast;
   bench.visible=hull.visible=true;
   hull.geometry.setDrawRange(0,hull.userData.dry);
   fin.position.set(.54*(1-smooth(k*1.24)),-.052*(1-smooth((k-.72)*3.6)),.035*(1-k));
   fin.rotation.z=(1-smooth(k*1.4))*(-.27);
   canvas.visible=tube.visible=h<.18;
   tube.position.y=canvas.position.y=.095*(w.grip||0);
   spar.visible=h>=.18;
   silk.visible=h>.53;
   const hoist=smooth((h-.18)/.63),open=smooth((h-.53)/.47);
   // The boom, battens and hem are part of the cedar mesh. Keep
   // them registered to the canvas, including during the first billow.
   spar.scale.set(1,.42+.58*hoist,.17+.83*open);
   spar.rotation.x=-(1-hoist)*1.23;
   spar.position.copy(pivot).multiply(spar.scale).applyQuaternion(spar.quaternion).negate().add(pivot);
   spar.position.y+=.515;
   silk.scale.copy(spar.scale);
   silk.quaternion.copy(spar.quaternion);
   silk.position.copy(spar.position);
   silk.morphTargetInfluences[0]=quiet?0:Math.sin(w.time*3.4)*.48*open;
   silk.morphTargetInfluences[1]=open*.78;
   const a=smooth((k-.72)/.28)*w.pan,b=smooth(h*1.55);
   aim.set(.31-.23*a-.32*b,.39+.39*a+1.19*b,-.855+.665*a-.17*b);
   const dist=Math.max(1.74+.43*a+2.84*b,(1.28+.45*a+.83*b)/camera.aspect)/Math.tan(camera.fov*Math.PI/360)*.56;
   if(camera.aspect>1.34)aim.z+=b*1.62;
   eye.set(1,.016+.86*a-.7*b,-.34-.08*a+.72*b).normalize().multiplyScalar(dist).add(aim);
   camera.up.set(0,1,0).transformDirection(bench.matrix);
   camera.position.copy(eye.applyMatrix4(bench.matrix));
   camera.lookAt(aim.applyMatrix4(bench.matrix));camera.updateMatrixWorld();
   if(w.phase===0)tip.set(.028,.285,-.918).applyQuaternion(fin.quaternion).add(fin.position);
   else tip.set(.252,.785,-.33);
   w.paint(tip.applyMatrix4(bench.matrix).project(camera));
  },
  dispose(){
   canvas.position.y=tube.position.y=0;bench.remove(fin,spar,silk);
   fin.geometry.dispose();spar.geometry.dispose();
  }
 };
}
function click(rate){
 const a=new Float32Array(Math.ceil(.25*rate));
 for(let i=0;i<a.length;i++){
  const t=i/rate,u=t-.052;
  a[i]=(.32*Math.sin(1190*t)+.23*Math.sin(2893*t))*Math.exp(-51*t)
   +(u>0?(.25*Math.sin(7404*u)+.19*Math.sin(11319*u))*Math.exp(-26*u):0);
 }
 return a;
}
export function stepMast({epoch,stage,send,knock,leave,quiet=false}){
 const d=document.createElement('dialog');
 d.id='reef-winch';d.className='saltbox wick stepping';d.setAttribute('aria-label','Nori’s sailboard');
 d.innerHTML='<div class="winch-top"><div><small>Shell Cove · Nori’s bench</small><h2></h2></div><button data-close aria-label="Step away">×</button></div><button data-wick data-spar hidden></button><p role="status"></p>';
 const label=d.querySelector('p'),part=d.querySelector('[data-spar]'),title=d.querySelector('h2');
 let closed=false,drag,pending=0,retry=false,elapsed=0,tug=0,view;
 const phase=()=>Math.min(2,stage());
 function release(){drag=null;tug=0}
 function close(){
  if(closed)return;
  closed=true;release();view?.dispose();d.close();d.remove();document.body.classList.remove('at-winch');leave();
 }
 function act(){
  if(!w.ready||pending||closed||phase()!==w.phase)return;
  if(w.phase===2){close();return}
  drag=null;retry=false;pending=3;
  send(w.phase?'mast':'fin');
 }
 const w={id:'shell-board-workbench',bench:true,epoch,quiet,phase:phase(),time:0,ready:false,fin:phase()?1:0,pan:phase()?1:0,mast:0,close,
  draw(bench,kit,camera,quiet){
   w.quiet=quiet;view??=fitting(bench,kit);view.draw(w,camera,quiet);
  },
  tick(dt,_,valid){
   if(closed)return;
   const next=phase();
   if(!valid||next<w.phase)return close();
   w.time+=dt;
   if(next!==w.phase){
    release();retry=false;pending=elapsed=0;w.ready=false;
    w.phase=next;knock?.(click,next===1?1.15:.78,'bench-click');
   }
   if(pending&&(pending=Math.max(0,pending-dt))===0){release();retry=true}
   elapsed+=dt;
   const t=w.quiet?10:elapsed;
   if(next===0)w.fin=tug*.8;
   if(next===1){
    w.fin=Math.max(w.fin,smooth(t/.48));w.pan=Math.max(w.pan,smooth((t-.44)/.54));w.mast=tug*.16;
    w.grip=tug;
   }
   if(next===2){
    w.grip=0;w.fin=w.pan=1;w.mast=Math.max(w.mast,smooth(t/1.32));
   }
   w.ready=next===0||next===1&&w.pan===1||next===2&&w.mast===1;
  },
  paint(point){
   const i=w.phase,done=i===2,show=w.ready&&!pending;
   const text=retry?'Move closer to the bench and try again.':pending?'Fitting the board…':done&&!show?'The wind takes the sail.':done?
    'Follow the pier into the bay.':!w.ready?'The fin clicks home.':
    i?'Lift the wrapped grip or tap it to raise the sail.':'Slide the fin up under the board or tap it.';
   const name=done?'Leave the bench':i?'Raise the sail':'Fit the fin';
   if(label.textContent!==text)label.textContent=text;
   const heading=done&&show?'Ready to sail':w.fin<1?'Fit the fin':'Raise the sail';
   if(title.textContent!==heading)title.textContent=heading;
   if(part.hidden===show)part.hidden=!show;
   if(!show)return;
   if(part.getAttribute('aria-label')!==name){
    part.setAttribute('aria-label',name);
    part.classList.toggle('ashore',done);
    if(done)part.textContent=name;
   }
   if(done){
    const offset=innerWidth>innerHeight*1.34?'24%':'50%';
    if(part.style.left!==offset){
     part.style.setProperty('left',offset,'important');
     part.style.bottom='calc(max(18px,env(safe-area-inset-bottom)) + 2vh + 48px)';
    }
   }else{
    const x=((1+point.x)*50).toFixed(2)+'%',y=((1-point.y)*50).toFixed(2)+'%';
    if(x!==w.x||y!==w.y){w.x=x;w.y=y;part.style.left=x;part.style.top=y}
   }
  }
 };
 part.onpointerdown=e=>{
  if(e.button||drag||!w.ready||pending||w.phase===2)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,span:Math.min(94,innerHeight*.14)};
  part.setPointerCapture(e.pointerId);e.preventDefault();
 };
 part.onpointermove=e=>{
  if(drag?.id===e.pointerId)tug=Math.max(0,Math.min(1,(drag.y-e.clientY)/drag.span));
 };
 part.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  part.onpointermove(e);
  if(tug>.55||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<13)act();
  else release();
 };
 part.onlostpointercapture=part.onpointercancel=e=>{if(drag?.id===e.pointerId)release()};
 part.onclick=e=>{if(!e.detail||w.phase===2)act()};
 d.onkeydown=e=>{
  if(e.code==='KeyE'||(e.code==='Space'||e.code==='Enter')&&e.target!==d.querySelector('[data-close]')){
   e.preventDefault();if(!e.repeat)act();
  }
  e.stopPropagation();
 };
 d.querySelector('[data-close]').onclick=close;
 d.oncancel=e=>{e.preventDefault();close()};
 document.body.classList.add('at-winch');document.body.append(d);d.showModal();d.focus({preventScroll:true});
 return w;
}

// Offer the borrowed board only at the sheltered launch. Keep genuine
// interactions, including remount, and leave free swims elsewhere alone.
export function shoreline(sim,id,context){
 if(context||sim.chapterOne?.sailStage!==2)return context;
 const p=sim.players[id];
 if(!p||p.mode!=='swim'||p.diving||p.sail?.active||p.sail?.parked)return context;
 const first=sim.world.pois.find(o=>o.id==='shell-channel-1');
 if(!first||Math.hypot(p.position[0]-first.position[0],p.position[1]-first.position[1],p.position[2]-first.position[2])>21)return context;
 return {id:'tool:sailboard',kind:'board',label:'Launch Nori’s sailboard',description:'Steer toward a loose marker and use the hand control beside it.'};
}
