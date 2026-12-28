import {Vector3} from '../../../../vendor/three.module.min.js';
import {ridgeReading} from './ridge-feedback.mjs';
const V=new Vector3();
const clamp=v=>Math.max(0,Math.min(4,v));
const names={collector:'Balance the brass bird',yaw:'Trim the red weight',reserve:'Pull down the reserve handle',damping:'Lower the green brake',jet:'Align the nozzles',latch:'Fold and lock the jets'};
const solutions={collector:2,reserve:3,damping:3,jet:2,latch:3};
function goal(a,k){return k==='yaw'?a.target:solutions[k]}
function good(a,k){
 const n=a.b[k];
 return k==='reserve'||k==='damping'?n>=2:k==='latch'?n>=3:n===goal(a,k);
}
export function prepareGust(m,sim,id,released=false){
 const d=sim.departure,b=d.bench,r=ridgeReading(sim,id);
 const complete=d.flags.includes('pack-rig');
 const controls=r.pack?['jet','latch']:['collector','reserve','yaw','damping'];
 const a=m.gust={...r,b,complete,controls,released};
 a.key=[r.job,r.side,r.busy,r.running,r.next,complete,released,...controls.map(k=>b[k])].join('/');
 m.dials=[];m.actions=[];
 const across=r.next||r.busy||complete;
 a.walk=across;
 m.mode=across?'perch':r.pack?'pack':'wind';
 m.title=complete?'Ready for the ridge':r.busy?'A shared test':r.pack?'The folding wings':r.next?r.done?'One bearing held':'The two winds':r.side==='lee'?'In the lee':'Into the wind';
 if(across){
  if(complete&&!released){
   m.actions=['release-jet'];m.hint='Tap the red catch to open the Trailjet arms.';
   m.status='Load held   ·   The catch is still shut';m.title='A smaller pair of wings';
   return;
  }
  m.actions=['exit'];
  m.hint=complete?'Take Wayfarer over the ridge. Listen once on each side.':r.hint;
  m.status=complete?'Arms open   ·   Both winds recorded':r.busy?'Waiting for the test stand':r.done?'Settings saved on the rig':'The middle has no clear wind.';
  m.exitName=complete?'Back to the trail':r.busy?'Step away':'Walk to the mark';
  return;
 }
 const fault=a.fault=controls.find(k=>!good(a,k));
 const up=b.yaw<a.target;
 const guide={
  collector:'Slide the brass bird to the middle of its perch.',
  yaw:(up?'Lift':'Lower')+' the red weight to the '+(r.side==='lee'?'single bar.':'three bars.'),
  reserve:'Pull down the handle below the fan to store power.',
  damping:'Lower the green brake to calm the swing.',
  jet:'Drag the tilted nozzle tips until both trails fall straight.',
  latch:'Slide the red catch down until the two arms fold.'
 };
 const clues={
  collector:'The brass bird is pulling the nose to one side.',
  yaw:r.side==='lee'?'One bar on the post. Which notch matches it?':r.got.includes('lee')?'Three bars here. The trim from the lee won’t hold.':'Three bars on the post. Which notch matches them?',
  reserve:'The handle below the fan is still slack.',
  damping:'A gust passes. The nose keeps swinging.',
  jet:'Look at the two trails. Can you make them fall straight?',
  latch:'The wings are level. Will they fit through the frame?'
 };
 a.direct=!r.running?'Spin the gold fan to test the '+(r.pack?'harness.':'suspended nose.'):guide[fault]||r.hint;
 m.hint=!r.running?a.direct:clues[fault]||r.hint;
 a.focus=!r.running?'rotor':fault;
 const side=r.side==='lee'?'One bar':'Three bars';

 const live=r.pack?'Harness':side;
 m.status=live+'   ·   '+(!r.running?'At rest':fault?(r.pack?'Under load':'In the wind'):r.pack||d.machine.sway<.1?Math.floor(r.progress*.03)+' of 3 seconds':'Settling');
}
export function moveGust(a,g){
 const key=g.k==='otherJet'?'jet':g.k;
 if(key==='rotor'||key==='pan')return;
 const dx=g.x-g.sx,dy=g.y-g.sy;
 const step=Math.max(15,a.scale*(key==='jet'?.095:key==='collector'?.24:key==='reserve'?.097:key==='latch'?.052:.17));
 const value=(key==='collector'||key==='jet'?dx:key==='yaw'?-dy:dy)/step;
 g.step=clamp(g.origin+value);
}
export function gustAction(a,key,g){
 if(a.walk||key==='pan')return;
 if(key==='rotor')return a.running?'stop':'work:'+a.job;
 const k=key==='otherJet'?'jet':key;
 if(!a.controls.includes(k))return;
 const n=a.b[k];
 // The notches are continuous during a drag and lock only on release.
 let next=g?.moved?Math.round(g.step):goal(a,k);
 if(!g?.moved){
  // Taps choose a physical stop. The right stop depends on the end of the deck.
  if(k==='yaw')next=n===1?3:1;
  else if(good(a,k))next=0;
 }
 if(next===n||!Number.isInteger(next))return;
 return 'set:'+k+'='+next;
}
function project(o,x,y,z,lens,box,W,H){
 V.set(x,y,z).applyMatrix4(o.matrixWorld).project(lens);
 return {x:(1+V.x)*W*.5-box.left,y:(1-V.y)*H*.5-box.top};
}
export function gustView(r,lens,m,g,box,W,H){
 const a=m.gust,pack=a.pack;
 if(!r?.root.visible||!r.airframe||pack&&!r.harness)return;
 const deck=pack?r.pack:r.nose,eye=pack?2.46:4.75;
 const scale=a.scale=Math.min(box.width/(pack?1.43:2.77),box.height/(pack?1.4:3.42),pack?510:254);
 const mid=pack?.136:.445;
 // Frame the fixed suspension point instead of tracking each swing with the eye.
 r.root.updateWorldMatrix(true,true);
 if(pack)r.harness.updateWorldMatrix(true,true);
 if(pack){
  lens.position.set(0,mid,eye).applyMatrix4(deck.matrixWorld);
  lens.quaternion.setFromRotationMatrix(deck.matrixWorld);
 }else{
  lens.position.set(0,3,eye).applyMatrix4(deck.matrixWorld);
  lens.quaternion.setFromRotationMatrix(deck.matrixWorld);
  const tilt=r.airframe.userData.testTilt||0;
  lens.rotateZ(-tilt);
  lens.translateY(mid-3);
 }
 const fov=2*Math.atan(H/(2*scale*eye))*180/Math.PI;
 const ox=(W-box.width)*.5-box.left,oy=(H-box.height)*.5-box.top;
 if(lens.fov!==fov||lens.view?.offsetX!==ox||lens.view?.offsetY!==oy||lens.view.fullWidth!==W||lens.view.fullHeight!==H){
  lens.fov=fov;lens.near=eye-1.07;lens.far=eye+10;
  lens.setViewOffset(W,H,ox,oy,W,H);
 }
 lens.updateMatrixWorld();
 const point=(obj,x=0,y=0,z=0)=>project(obj,x,y,z,lens,box,W,H);
 a.lean=r.lean||0;
 a.points=pack?{
  rotor:point(r.release),latch:point(r.bolt),
  jet:point(r.pods[0],-.227,-.674,-.067),otherJet:point(r.pods[1],.227,-.674,-.067),
  left:point(r.pods[0],-.227,-.81,-.067),right:point(r.pods[1],.227,-.81,-.067),
  track:point(r.saddle,0,.101,.172)
 }:{
  rotor:point(r.windmill),collector:point(r.swift,0,0,.08),
  reserve:point(r.drawbar,0,-.081,.08),yaw:point(r.rudder,0,0,.17),damping:point(r.brake,0,0,.17),
  track:point(deck,0,.916,.48),low:point(deck,-.81,.04,.391),high:point(deck,-.81,.38,.391),red:point(deck,-.81,-.13+a.target*.17,.391),
  green:point(deck,.81,.04,.391),base:point(deck,0,-.687,.28)
 };
 return lens;
}
export function paintGust(c,m,w,h,t,g,{hit,circ,line,type,fade}){
 const a=m.gust,p=a.points,s=a.scale,ink='#092234',foam='#8dffdf',sun='#ffdb83';
 if(!p){type('Use ? for manual controls',w/2,h*.8,14,sun);return}
 const pulse=1+.06*Math.sin(t*.006);
 const stroke=(pts,col,n=2)=>{line(pts,ink,n+2.5);line(pts,col,n)};
 function ring(x,y,r,col){
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(x,y,r,i*1.571-.44,i*1.571+.44);
   c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.strokeStyle=col;c.lineWidth=2;c.stroke();
  }
 }
 // Watch ribbons bend with the actual setting, even before committing a drag.
 if(a.pack){
  for(const [i,q] of [p.left,p.right].entries()){
   const lean=Math.tan(a.lean);
   const L=s*.217;
   if(!a.running||a.complete)continue;
   fade(q.x,q.y,s*.108,'#6beaff73');
   for(let j=-1;j<2;j++){
    const dx=s*.024*j;
    c.beginPath();c.moveTo(q.x+dx,q.y);
    const flicker=t?Math.sin(t*.012+j+i)*1.7:0;
    c.quadraticCurveTo(q.x+dx+flicker+lean*L*.5,q.y+L*.5,q.x+lean*L+dx*.46,q.y+L*.94+j*flicker);
    c.strokeStyle=j?'#52ffe5ac':'#fff6bb';c.lineWidth=j?2:3;c.stroke();
   }
  }
 }else if(t&&a.running){
  for(let i=0;i<9;i++){
   const x=w*(1-((i*.37+t/(1570+103*i))%1)),y=h*(.12+.7*(i*.177%1));
   if(Math.abs(x-w*.5)<s*.79)continue;
   line([[x,y],[x+.072*s,y-1],[x+.16*s,y-3]],'#c3ffff72',1.6);
  }
 }
 if(a.walk){
  if(a.complete&&!a.released){
   ring(p.latch.x,p.latch.y,27*pulse,sun);
   hit('unlock-jet',p.latch.x,p.latch.y,62,62,'Release the red catch');
  }
  return;
 }
 const k=a.focus;
 if(a.running&&a.pack&&!good(a,'jet')){
  for(const q of [p.left,p.right]){
   const X=q.x-Math.sin(a.lean)*s*.804;
   for(let i=0;i<4;i++)circ(X,q.y+s*(.023+i*.05),2.1,foam,ink,1);
  }
 }
 if(!a.pack){
  for(const [n,q] of [[1,p.low],[3,p.high]]){
   const lit=good(a,'yaw')&&a.target===n;
   for(let i=0;i<n;i++){
    const y=q.y+(i-(n-1)*.5)*5;
    stroke([[q.x-s*.156,y],[q.x-s*.239,y]],lit?foam:sun);
   }
  }
  if(!good(a,'collector'))ring(p.track.x,p.track.y,9,foam);
 }
 if(a.focus&&a.assist&&a.focus!=='rotor'){
  const end=({collector:p.track,reserve:p.base,damping:p.green,yaw:p.red,latch:p.track})[k];
  if(end){
   const q=p[k],ang=Math.atan2(end.y-q.y,end.x-q.x);
   if(Math.hypot(end.x-q.x,end.y-q.y)>18){
    stroke([[q.x,q.y],[end.x,end.y]],sun);
    const tip=d=>[end.x-10*Math.cos(ang+d),end.y-10*Math.sin(ang+d)];
    stroke([tip(-.63),[end.x,end.y],tip(.63)],sun);
   }
  }
 }
 const d=Math.max(44,Math.min(83,s*(a.pack?.204:.374)));
 const split=a.pack?(p.latch.y+p.rotor.y)/2:0;
 for(const key of a.pack?['rotor','jet','otherJet','latch']:['rotor','collector','yaw','damping','reserve']){
  const q=p[key],part=key==='otherJet'?'jet':key;
  const hot=part===k&&(!a.running||a.assist),col=hot?sun:foam;
  if(hot||g?.k===key)ring(q.x,q.y,d*.47*pulse,col);
  const y=a.pack&&part==='rotor'?Math.min(q.y,split-d*.5):a.pack&&part==='latch'?Math.max(q.y,split+d*.5):q.y;
  hit(key,q.x,y,key==='reserve'?d*1.38:d,d,part==='rotor'?(a.running?'Pause':'Spin')+' the fan':names[part]+(part==='jet'?(key==='jet'?' on the left':' on the right'):''));
 }
 if(a.running&&!a.fault){
  const R=Math.max(24,s*(a.pack?.115:.243));
  for(let j=0;j<3;j++){
   const x=p.rotor.x+(j-1)*14,y=p.rotor.y-R-9;
   circ(x,y,5,a.progress>=(j+1)*33?foam:ink,sun,1.6);
  }
 }
}
