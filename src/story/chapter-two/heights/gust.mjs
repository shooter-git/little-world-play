import {Vector3} from '../../../../vendor/three.module.min.js';
import {starboard} from '../../chapter-three/departure.mjs';
import {ridgeReading} from './ridge-feedback.mjs';
const V=new Vector3();
const clamp=v=>Math.max(0,Math.min(4,v));
const names={collector:'Balance the brass bird',yaw:'Trim the red weight',reserve:'Pull down the reserve handle',damping:'Lower the green brake',jet:'Slide the left nozzle',otherJet:'Slide the right nozzle',latch:'Fold and lock the jets'};
const solutions={collector:2,reserve:3,damping:3,jet:2,otherJet:2,latch:3};
function goal(a,k){return k==='yaw'?a.target:solutions[k]}
function good(a,k){
 const n=a.b[k];
 return k==='reserve'||k==='damping'?n>=2:k==='latch'?n>=3:n===goal(a,k);
}
export function prepareGust(m,sim,id,released=false){
 const d=sim.departure,r=ridgeReading(sim,id);
 const b=r.pack?{...d.bench,jet:2-Math.abs(2-d.bench.jet),otherJet:starboard(d.bench)}:d.bench;
 const complete=d.flags.includes('pack-rig');
 const controls=r.pack?['jet','otherJet','latch']:['collector','reserve','yaw','damping'];
 const a=m.gust={...r,b,complete,controls,released};
 a.key=[r.drive,r.source,r.job,r.side,r.busy,r.running,r.next,complete,released,...controls.map(k=>b[k])].join('/');
 m.dials=[];m.actions=[];
 const across=r.next||r.busy||complete;
 a.walk=across;
 m.mode=across?'perch':r.pack?'pack':'wind';
 m.title=complete?'Ready for the ridge':r.busy?'A shared test':r.pack?'Twin thrust':r.next?r.done?'One bearing held':'The two winds':r.side==='lee'?'In the lee':'Into the wind';
 if(across){
  if(complete&&!released){
   m.actions=['release-jet'];m.hint='Release the red catch to open both arms.';
   m.status='Load held   ·   Fold locked';m.title='The catch held';
   return;
  }
  m.actions=['exit'];
  m.hint=complete?'Take Wayfarer over the ridge. Listen once on each side.':r.hint;
  m.status=complete?'Arms open   ·   Both winds recorded':r.busy?'Waiting for the test stand':r.done?'Settings saved on the rig':'The middle has no clear wind.';
  m.exitName=complete?'Back to the trail':r.busy?'Step away':'Walk to the mark';
  return;
 }
 if(r.source){
  m.title='A heart for the Trailjet';
  m.hint=r.source==='sunspindle'?'Lift the crystal from your Sunspindle.':'Rook left a spare crystal in the case.';
  m.status='Drag the crystal to the empty socket';
  a.focus='crystal';return;
 }
 const fault=a.fault=controls.find(k=>!good(a,k));
 const up=b.yaw<a.target;
 const guide={
  collector:'Slide the brass bird to the middle of its perch.',
  yaw:(up?'Lift':'Lower')+' the red weight to the '+(r.side==='lee'?'single bar.':'three bars.'),
  reserve:'Pull down the handle below the fan to store power.',
  damping:'Lower the green brake to calm the swing.',
  jet:'Slide the left tank right, towards the fan.',
  otherJet:'Slide the right tank left, towards the fan.',
  latch:'Slide the red catch down until the two arms fold.'
 };
 const clues={
  collector:'The brass bird is pulling the nose to one side.',
  yaw:r.side==='lee'?'One bar on the post. Which notch matches it?':r.got.includes('lee')?'Three bars here. The trim from the lee won’t hold.':'Three bars on the post. Which notch matches them?',
  reserve:'The handle below the fan is still slack.',
  damping:'A gust passes. The nose keeps swinging.',
  jet:b.jet===b.otherJet?'The needle is steady. Both slides still sit wide.':'The left slide is wide. Follow the brass arrow.',
  otherJet:'The right slide is wide. Watch its trail.',
  latch:'The needle holds steady. Pull the red catch down.'
 };
 a.direct=!r.running?(r.pack&&a.drive?'Spin the crystal to test the harness.':'Spin the gold fan to test the '+(r.pack?'harness.':'suspended nose.')):guide[fault]||r.hint;
 m.hint=!r.running?a.direct:clues[fault]||r.hint;
 if(r.running&&r.pack&&fault==='jet'&&b.jet>b.otherJet)m.hint='The right slide sits farther out. Bring both in.';
 a.focus=!r.running?'rotor':fault;
 const side=r.side==='lee'?'One bar':'Three bars';

 const live=r.pack&&r.running&&fault&&fault!=='latch'?
  b.jet===b.otherJet?'Rails still wide':b.jet<b.otherJet?'Pulling left':'Pulling right':r.pack?'Harness':side;
 m.status=live+'   ·   '+(!r.running?'At rest':fault?(r.pack?'Under load':'In the wind'):r.pack||d.machine.sway<.1?Math.floor(r.progress*.03)+' of 3 seconds':'Settling');
}
export function moveGust(a,g){
 const key=g.k;
 if(a.source){
  if(key==='crystal'&&a.points){
   const q=a.points.rotor;
   g.seated=Math.hypot(g.x-q.x,g.y-q.y)<Math.max(31,a.scale*.151);
  }
  return;
 }
 if(key==='rotor'||key==='pan')return;
 const dx=g.x-g.sx,dy=g.y-g.sy;
 if(key==='jet'||key==='otherJet'){
  const delta=dx*(key==='jet'?1:-1)/Math.max(12,a.scale*.087);
  g.step=Math.max(0,Math.min(2,g.origin+delta));return;
 }
 const step=Math.max(15,a.scale*(key==='collector'?.24:key==='reserve'?.097:key==='latch'?.052:.17));
 const value=(key==='collector'?dx:key==='yaw'?-dy:dy)/step;
 g.step=clamp(g.origin+value);
}
export function gustAction(a,key,g){
 if(a.walk||key==='pan')return;
 if(a.source){
  if((key==='crystal'&&g?.moved&&g.seated)||(key==='socket'&&a.lifted&&!g?.moved))return 'fit-drive';
  return;
 }
 if(key==='rotor')return a.running?'stop':'work:'+a.job;
 const k=key;
 if(!a.controls.includes(k))return;
 const n=a.b[k];
 if(k==='latch'&&(!good(a,'jet')||!good(a,'otherJet')))return;
 // The notches are continuous during a drag and lock only on release.
 let next=g?.moved?Math.round(g.step):goal(a,k);
 if(!g?.moved){
  // Taps choose a physical stop. The right stop depends on the end of the deck.
  if(k==='jet'||k==='otherJet')next=n===2?0:n+1;
  else if(k==='yaw')next=n===1?3:1;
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
 // Keep the adjacent nose trim lever out of the left slide's silhouette.
 // fitGust restores the world view on the next frame outside the close-up.
 if(pack){r.nose.visible=false;r.airframe.visible=false}
 const deck=pack?r.pack:r.nose,eye=pack?2.46:4.75;
 const scale=a.scale=Math.min(box.width/(pack?1.63:2.77),box.height/(a.source?1.91:pack?1.63:3.42),pack?510:254);
 const mid=a.source?.035:pack?.15:.445;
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
 a.lean=r.angles;
 a.points=pack?{
  rotor:point(r.release),latch:point(r.bolt),crystal:point(r.sunKey),
  portSlide:point(r.portSlide,0,0,.18),starboardSlide:point(r.starboardSlide,0,0,.18),
  jet:point(r.pods[0],-.227,-.416,-.067),otherJet:point(r.pods[1],.227,-.416,-.067),
  left:point(r.pods[0],-.227,-.81,-.067),right:point(r.pods[1],.227,-.81,-.067),

  track:point(r.saddle,0,.08,.205)
 }:{
  rotor:point(r.windmill),collector:point(r.swift,0,0,.08),
  reserve:point(r.drawbar,0,-.081,.08),yaw:point(r.rudder,0,0,.17),damping:point(r.brake,0,0,.17),
  track:point(deck,0,.916,.48),low:point(deck,-.81,.04,.391),high:point(deck,-.81,.38,.391),red:point(deck,-.81,-.13+a.target*.17,.391),
  green:point(deck,.81,.04,.391),base:point(deck,0,-.687,.28)
 };
 if(a.source&&!a.walk){
  const key=r.sunKey,drag=g?.k==='crystal'&&g.moved;
  if(drag||a.lifted){
   // Project onto a plane clear of the latch. The rig is still at rest.
   const depth=.391,ratio=(eye-depth)/eye;
   key.position.z=depth;
   if(drag){
    key.position.x=(g.x-box.width/2)*ratio/scale;
    key.position.y=mid-(g.y-box.height/2)*ratio/scale;
   }else key.position.y+=.073;
   if(!r.reduced)key.scale.setScalar(1.12);
  }
 }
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
 if(a.source&&!a.walk){
  const q=p.crystal,d=p.rotor,drag=g?.k==='crystal'&&g.moved;
  const size=Math.max(50,s*.24),raised=drag||a.lifted;
  ring(d.x,d.y,size*.53,drag&&g.seated?foam:raised?sun:'#ffeccb');
  if(!raised)ring(q.x,q.y,size*.55*pulse,foam);
  if(a.assist&&!drag)for(let j=1;j<6;j++){
   const v=(j+(t%900)/900)/7;
   circ(q.x,q.y+(d.y-q.y)*v,2.8,foam,ink,1);
  }
  hit('crystal',q.x,q.y,size,size,a.lifted?'Return the crystal':a.source==='spare'?'Lift Rook’s spare crystal':'Lift the Sunspindle crystal');
  hit('socket',d.x,d.y,size,size,'Set the crystal in the harness');
  return;
 }
 // Watch ribbons bend with the actual setting, even before committing a drag.
 if(a.pack){
  for(const [i,q] of [p.left,p.right].entries()){
   const lean=Math.tan(a.lean[i]);
   const L=s*.217;
   if(!a.running||a.complete)continue;
   fade(q.x,q.y,s*.108,'#6beaff73');
   for(let j=-1;j<2;j++){
    const dx=s*.024*j;
    c.beginPath();c.moveTo(q.x+dx,q.y);
    const flicker=t?Math.sin(t*.012+j+i)*1.7:0;
    c.quadraticCurveTo(q.x+dx+flicker+lean*L*.5,q.y+L*.5,q.x+lean*L+dx*.46,q.y+L*.94+j*flicker);
    c.strokeStyle=j?'#52ffe5ac':'#fff6bb';c.lineWidth=j?2:3;c.stroke();
    // Shed hot flecks in the direction of each live plume.
    if(t){
     const phase=(t*.0023+i*.35+(j+1)*.33)%1;
     circ(q.x+lean*L*phase+dx*(1.7+phase),q.y+phase*L*1.22,(1-phase)*s*.009+.45,j?sun:foam);
    }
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
 if(a.pack&&a.running){
  for(const [i,key] of ['jet','otherJet'].entries()){
   const q=i?p.right:p.left;
   if(g?.moved&&g.k===key?g.step<1.99:!good(a,key))continue;
   const x=q.x+(i?1:-1)*.065*s,y=q.y+.115*s;
   stroke([[x-4,y],[x-1,y+3],[x+5,y-4]],foam,1.8);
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
  const end=k==='jet'||k==='otherJet'
   ?{x:p[k].x+(k==='jet'?1:-1)*(2-a.b[k])*.084*s,y:p[k].y}
   :({collector:p.track,reserve:p.base,damping:p.green,yaw:p.red,latch:p.track})[k];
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
  const q=p[key],part=key;
  const hot=part===k&&(!a.running||a.assist),col=hot?sun:foam;
  if(hot||g?.k===key)ring(q.x,q.y,d*.47*pulse,col);
  const y=a.pack&&part==='rotor'?Math.min(q.y,split-d*.5):a.pack&&part==='latch'?Math.max(q.y,split+d*.5):q.y;
  const nozzle=key==='jet'||key==='otherJet';
  const side=key==='jet'?-1:1;
  // Reserve a clear centre column even while the tanks are folded.
  const x=nozzle?side*Math.max(side*q.x,side*p.rotor.x+d+1,side*p.latch.x+d+1):q.x;
  hit(key,x,y,key==='reserve'?d*1.38:d,nozzle?Math.max(d,s*.66):d,part==='rotor'?(a.running?'Pause':'Spin')+(a.pack&&a.drive?' the crystal':' the fan'):names[part]+(nozzle?' · '+['outer','middle','inner'][a.b[key]]:''));
  if(nozzle){
   // Keep the two slide targets clear of the spinning fan on narrow phones.
   const head=key==='jet'?p.portSlide:p.starboardSlide;
   const gripX=p.rotor.x+(key==='jet'?-1:1)*Math.max(Math.abs(head.x-p.rotor.x),d*.5+24);
   hit(key+'Grip',gripX,head.y,44,44,names[key]+' by its brass grip');
  }
 }
 if(a.running&&!a.fault){
  const R=Math.max(24,s*(a.pack?.115:.243));
  for(let j=0;j<3;j++){
   const x=p.rotor.x+(j-1)*14,y=p.rotor.y-R-9;
   circ(x,y,5,a.progress>=(j+1)*33?foam:ink,sun,1.6);
  }
 }
}
