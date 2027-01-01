// The ram's instrument. Shared settings are owned by heights.mjs.
// Peg position is a rehearsal until the player actually strikes the gong.
import {LOCAL_SAMPLE,CHALLENGE_SAMPLE,RETURN_SAMPLES} from './heights-layout.mjs';
import {paperOnDrum} from './heights.mjs';
const clamp=(v,n)=>Math.min(n,Math.max(0,v));
const siteMode={'mountain-bypass':'linkage','mountain-tension':'windlass','mountain-phase':'reeds','mountain-response':'ram'};
export const chimeMode=site=>siteMode[site];
const pinX=f=>-.435+.18*f;
const carriage=f=>(f-1)*.32;
const height=f=>.079+(f-1)*.392;
const linkAngle=f=>(f-.5)*1.5;
export function mountChime(root,site,enamel,cedar){
 const part=name=>root.getObjectByName(name);
 const kind=siteMode[site];
 part(site.slice(9)+'-cedar').material=cedar;
 const r={root,kind,chime:true,plate:part(({linkage:'lever',windlass:'wheel-frame',reeds:'comparison-bench',ram:'resonator-base'})[kind])};
 if(kind==='linkage')r.link=part('bypass-link');
 if(kind==='windlass')Object.assign(r,{hub:part('tension-wheel'),weight:part('suspended-weight'),rope:part('suspension'),bar:part('tension-pointer')});
 if(kind==='reeds')r.pipes=part('phase-track');
 if(kind==='ram'){
  r.gong=part('resonator');r.gong.material=enamel;r.hammer=part('heights-response-heights-brass');r.pin=part('contact-b');
 }
 return r;
}
export function repairNeeded(h){
 return !h.bypass?'Route the arm past the crack.':h.tension!==1?'Lift the weight into the green jaws.':h.phase!==1?'Join the pipes at the bench.':'';
}
export function prepareChime(m,h,session,t,simTime){
 m.mode=siteMode[m.site];m.chime=true;m.actions=[];
 const d=m.dials[0];
 if(m.mode==='linkage'){
  d.items.reverse();d.names.reverse();d.value=+h.bypass;
  m.title='The broken fork';m.hint=h.bypass?'The right fork is humming.':'Which side can still carry a knock?';
  m.status=h.bypass?'Follow the hum to the tension wheel.':'Swing the arm past the crack.';
 }else if(m.mode==='windlass'){
  d.value=h.tension;m.title='The hanging striker';
  m.hint='Can you rest the weight between the green jaws?';
  m.status=['Turn the wheel to lift the weight.',h.bypass?'In contact · Follow the pipes.':'In contact · Repair the fork.','Too high · Let out a little rope.'][d.value];
 }else if(m.mode==='reeds'){
  d.value=h.phase;m.title='The missing voice';m.hint='The reef comb fits these pipes.';
  m.status=d.value===1?'Four open pipes · Try the ram gong.':'Slide the comb to join the pipes.';
 }else{
  m.title='The answering ram';
  m.block=repairNeeded(h);
  m.baseline=h.baseline;
  if(h.due){
   if(h.due!==session.wait)session.outAt=t-(3-h.due+simTime)*1000;
   session.peg=h.sent;session.wait=h.due;session.replyAt=0;
  }else if(session.wait&&h.reply>=0){
   session.replyAt=t;session.wait=0;session.peg=h.reply;
  }
  m.pending=paperOnDrum(h);
  if(m.pending){
   m.block='';
   session.peg=h.reply;
  }
  m.peg=session.peg;
  m.waiting=!!h.due;
  m.reply=h.reply;
  m.replyAt=session.replyAt;
  m.outAt=session.outAt||0;
  m.busy=m.waiting||!!session.replyAt&&t-session.replyAt<2560;
  m.hint=m.block|| (m.busy?(m.waiting?'Four knocks travel into the mountain.':'Listen to the horns.') :
   !h.baseline?'What will the mountain send back?':h.challenge?(h.reply===1?'The last knock came back late.':'The original call comes back unchanged.'):'Was that just an echo?');
  m.status=m.block?'The gong is silent.':m.busy?(m.waiting?'Wait for the answer…':'The mountain answers…'):
   h.reported?'Both strips are in your journal.':h.challenge?'Both strips filed · Show Rook.':!h.baseline?'Strike the ram.':m.peg?'Strike again. Listen for the last knock.':'Move the red peg to delay the second knock.';
  if(m.pending&&!m.busy){
   m.tear=h.reply?'tear-second':'tear-first';
   m.hint=h.reply?'The last knock came back late.':'Four marks on the paper.';
   m.status='Pull the strip down against the cutter.';
  }
 }
}
function strike(m,t){
 if(!m?.busy)return 0;
 const hits=m.waiting?(m.peg?CHALLENGE_SAMPLE:LOCAL_SAMPLE):RETURN_SAMPLES[m.reply];
 const beat=(t-(m.waiting?m.outAt:m.replyAt))/250;
 if(!hits)return 0;
 let pulse=0;
 for(const n of hits)if(beat>=n&&beat<n+.93)pulse=1-(beat-n)/.93;
 return pulse;
}
// Roll the paper in time with the audible reply. Its four marks come
// from the same source as the sound pulses, dashboard and journal.
const column=beat=>(beat-4.5)*.126;
function writeTrace(d,h,g,m,t,quiet){
 const pending=paperOnDrum(h),printing=m?.busy&&!m.waiting;
 const beat=printing?(t-m.replyAt)/250:10;
 const slide=g?.pull||0,show=pending||printing;
 const hits=RETURN_SAMPLES[h.reply];
 d.roll.position.set(0,.610,.495);
 d.roll.rotation.x=quiet?0:clamp(beat/10,1)*2.65+slide;
 d.pen.position.set(column(printing&&!quiet?clamp(beat,9):0),.756,.588);
 d.paper.visible=show;
 if(!show||!hits)return;
 d.paper.position.set(0,.462-slide*.085,.597+slide*.07);
 d.paper.rotation.x=-slide*.31;
 d.paper.rotation.z=slide*.063;
 d.paper.scale.y=quiet?1:.51+.49*clamp(beat/10,1);
 for(let j=0;j<4;j++){
  const mark=d.ink[j];
  mark.visible=beat>=hits[j];mark.position.x=column(hits[j]);
 }
 d.red.visible=!!h.reply&&beat>=hits[1];d.red.position.x=column(hits[1]);
}
export function setChime(r,h,g,m,t,quiet){
 const f=g?.f, y=1.43;
 if(r.link){
  r.link.position.set(0,y-.43,.118);r.link.rotation.z=-linkAngle(f??+h.bypass);
 }else if(r.hub){
  const n=f??h.tension;
  r.hub.position.set(-.306,y+.075,.079);r.hub.rotation.z=(1-n)*1.36;
  r.weight.position.set(.584,y+height(n),.035);
  r.bar.position.copy(r.weight.position);
  r.rope.position.set(.584,y+height(n)+.14,-.01);
  r.rope.scale.y=.60-height(n);
 }else if(r.pipes){
  const n=f??h.phase;
  r.pipes.position.set(carriage(n),y-.087*Math.min(1,Math.abs(n-1)*4)+.091,-.01);
 }else{
  if(r.recorder)writeTrace(r.recorder,h,g,m,t,quiet);

  const pulse=quiet?0:strike(m,t);
  r.pin.position.set(pinX(f??m?.peg??Math.max(0,h.sent)),y-.506,.265);
  r.hammer.position.set(.724,y-.297,.228);
  r.hammer.rotation.z=.094+(m?.waiting?pulse*.847:g?.swing??0);
  r.gong.position.z=-pulse*.066;
  r.gong.rotation.x=pulse*.052;
 }
}
export function moveChime(g,p,m){
 const {x,y,ppm}=m.mount;
 const dx=(p.x-g.sx)/ppm,dy=(p.y-g.sy)/ppm;
 if(m.mode==='linkage')g.f=clamp(g.origin+dx/1.29,1);
 else if(m.mode==='windlass'){
  if(g.k==='weight')g.f=clamp(g.origin-dy/.392,2);
  else {
   const cx=x-.318*ppm,cy=y-.078*ppm;
   const a=Math.atan2(p.x-cx,cy-p.y)-Math.atan2(g.sx-cx,cy-g.sy);
   g.f=clamp(g.origin+Math.atan2(Math.sin(a),Math.cos(a))/1.36,2);
  }
 }else if(m.mode==='reeds')g.f=clamp(g.origin+dx/.365,2);
 else if(g.k===m.tear)g.pull=clamp((p.y-g.sy)/Math.max(24,Math.min(60,.31*ppm)),1);
 else if(g.k==='mallet')g.swing=clamp(-dx*1.4,.9);
 else if(g.k==='peg')g.f=clamp(g.origin+dx/.224,1);
}
export function paintChime(c,m,t,g,{hit,fade,sparkle,line,type}){
 if(!m.mount)return;
 const {x,y,ppm}=m.mount;
 const unit=z=>ppm*2.44/(2.44-z);
 const target=(k,u,v,z,w,h,label)=>{
  const a=unit(z);
  hit(k,x+u*a,y-v*a,Math.max(44,w*a),Math.max(44,h*a),label);
 };
 function spark(u,v,z,intensity,color='#ffcc59'){
  const p=unit(z),X=x+u*p,Y=y-v*p;
  fade(X,Y,p*.21*intensity,color+'b0');
  sparkle(X,Y,p*.059*intensity,color);
  if(!t)return;
  for(let j=0;j<6;j++){
   const a=j*2.4,l=(j*.618+t*.0011)%1,r=p*l*.34*intensity;
   c.globalAlpha=(1-l)*.88;
   line([[X+r*Math.cos(a),Y+r*Math.sin(a)],[X+r*1.14*Math.cos(a),Y+r*1.14*Math.sin(a)]],color,1.8);
  }c.globalAlpha=1;
 }
 const f=g?.f??m.dials[0]?.value;
 if(m.mode==='linkage'){
  for(let j=0;j<2;j++)target('step/0/'+j,j?.61:-.61,.23,.16,.49,.56,j?'Use the sound fork':'Return to cracked fork');
  target('dial/0',0,-.43,.116,.45,.46,'Swing the linkage');
  // Watch the travelling spark die at the fracture or reach the bell.
  const a=linkAngle(f),ok=f>.91;
  const u=t?t*.00072%1:.79;
  if(u<.48)spark(Math.sin(a)*1.86*u,-.43+Math.cos(a)*1.86*u,.216,.75);
  else if(ok||f<.09){
   const dir=ok?1:-1;
   const q=(u-.48)/.52;
   if(ok||q<.31)spark(dir*Math.min(.61,.61*(1-q)*2),.23+Math.min(.61,q*1.22),.13,.93,ok?'#8fffe6':'#ff9054');
  }
 }else if(m.mode==='windlass'){
  target('dial/0',-.306,.075,.103,1.075,1.08,'Wind the wheel');
  target('weight',.584,height(f),.107,.47,.444,'Lift or lower the weight');
  if(Math.abs(f-1)<.115)for(const side of [-1,1])spark(.584+side*.234,.079,.095,.56,'#8dfff5');
 }else if(m.mode==='reeds'){
  target('comb',carriage(f),-.38,.227,1.39,.51,'Move the sliding comb');
  if(Math.abs(f-1)<.125){
   const j=t?Math.floor(t*.003)%4:0;
   for(let i=0;i<4;i++)spark([-.57,-.21,.185,.57][i],[.3,.088,.239,.024][i],.017,i===j?.88:.38,'#80ffea');
  }
 }else{
  if(m.tear){
   target(m.tear,0,-1.073,.629,1.34,.355,'Tear off the '+(m.reply?'red-notched':'first')+' strip');
  }else if(!m.block&&!m.busy){
   target('strike',0,.255,.10,1.25,1.24,'Strike the ram gong');
   target('mallet',.737,.24,.235,.26,.93,'Swing the mallet');
   if(m.baseline)target('peg',-.345,-.506,.302,.596,.346,'Move the second peg');
  }
  // A usable sheet also exists if neither highland model can load.
  if(!m.mount.recorder&&m.pending&&c.fillRect){
   const a=unit(.629),top=y+a*(.964+(g?.pull||0)*.122);
   c.fillStyle='#ffebba';c.fillRect(x-a*.66,top,a*1.32,a*.266);
   const hits=RETURN_SAMPLES[m.reply];
   for(const n of hits){
    if(t&&m.busy&&t-m.replyAt<n*250)continue;
    const X=x+column(n)*a;
    line([[X,top+a*.035],[X,top+a*.195]],'#34202b',.028*a);
    if(n===3)line([[X-a*.024,top+a*.228],[X+a*.024,top+a*.228]],'#b42c1c',.046*a);
   }
  }
  if(m.tear&&!g){
   const a=unit(.629),Y=y+1.29*a+(t?Math.sin(t*.005)*.018*a:0);
   line([[x-.04*a,Y],[x,Y+.035*a],[x+.04*a,Y]],'#ffdf90',3);
  }
  if(!m.pending&&m.baseline&&!m.busy&&!m.block&&!m.peg)spark(pinX(1),-.506,.32,.70);
  if(m.busy||m.reply>=0){
   const out=m.waiting,pulse=strike(m,t);
   const hits=out?(m.peg?CHALLENGE_SAMPLE:LOCAL_SAMPLE):RETURN_SAMPLES[m.reply];
   const beat=(t-(out?m.outAt:m.replyAt))/250;
   if(out)spark(0,.255,.12,.66+pulse);
   else if(m.busy)for(const s of [-1,1])spark(s*.877,.465,.256,.49+1.18*pulse,'#72ffe6');
   // Flecks stay in the air until the fourth knock. A late answer hangs
   // beyond the rightmost peg even with volume off and motion reduced.
   if(hits)for(let i=0;i<4;i++){
    const n=hits[i],u=i===1?pinX(out?m.peg:m.reply):i===0?-.795:i===2?.105:.645;
    if(m.busy&&t&&beat<n)continue;
    const a=unit(.293),X=x+a*(u+(n===9?.18:0)),Y=y+a*(out?.506:.296);
    if(n===9)line([[X-a*.18,Y],[X,Y]],'#72ffe6',2);
    sparkle(X,Y,a*(pulse&&beat-n<1?.068:.044),out?'#ffe598':'#72ffe6');
   }
  }
 }
}
