// The ram's instrument. Shared settings are owned by heights.mjs.
// Peg position is a rehearsal until the player actually strikes the gong.
import {LOCAL_SAMPLE,CHALLENGE_SAMPLE,RETURN_SAMPLES} from './heights-layout.mjs';
import {paperOnDrum} from './heights.mjs';
const clamp=(v,n)=>Math.min(n,Math.max(0,v));
const siteMode={'mountain-bypass':'linkage','mountain-tension':'windlass','mountain-phase':'reeds','mountain-response':'ram'};
export const chimeMode=site=>siteMode[site];
const pinX=f=>-.435+.18*f;
// Cam guide. Draw out from the flush sockets, lower off the bronze seats
// and slide clear of the longest pipe. Same track in reverse when the handle comes home.
const release=f=>clamp((Math.abs(f-1)-.19)*7,1);
const travel=f=>clamp(Math.abs(f-1)*3,1);
const carriage=f=>Math.sign(f-1)*.180*clamp((Math.abs(f-1)-1/3)*1.5,1);
const reach=f=>-.01+.247*travel(f);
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
// Short mechanical transients use the effects bus. The soundbox damps
// the broken side, while the intact tine rings in three inharmonic modes.
export function forkKnock(rate,live=false){
 const a=new Float32Array(Math.ceil(rate*(live?1.12:.26)));
 let seed=82;
 for(let j=0;j<a.length;j++){
  const t=j/rate,w=t*2*Math.PI;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const impact=.19*(seed/2147483648-1)*Math.exp(-t*158);
  const box=.43*Math.sin(w*(142+45*Math.exp(-t*53)))*Math.exp(-t*32)+.22*Math.sin(w*294)*Math.exp(-t*49);
  const ring=live?(.29*Math.sin(w*520)+.17*Math.sin(w*526)+.12*Math.sin(w*1317)*Math.exp(-t*4))*Math.exp(-t*5.5):0;
  a[j]=(.76*box+ring+impact)*(1-Math.exp(-t*2100))*Math.min(1,(a.length-j)/64);
 }
 return a;
}
// One short rush of air through four coupled tubes. Mechanical effect,
// built once per AudioContext by the effects bus.
export function flueBreath(rate){
 const out=new Float32Array(Math.ceil(.87*rate));
 let seed=142,wind=0;
 for(let j=0;j<out.length;j++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const t=j/rate,q=2*Math.PI*t;
  wind+=Math.min(1,4600/rate)*(seed/2147483648-1-wind);
  const click=(.37*Math.sin(155*q)+.21*wind)*Math.exp(-t*91);
  const air=.21*wind+.13*Math.sin(q*238)+.087*Math.sin(q*356.4)+.066*Math.sin(q*474.6)+.038*Math.sin(q*717);
  out[j]=(click+air*(1-Math.exp(-t*26))*Math.exp(-t*3.95))*Math.min(1,(out.length-j)/500);
 }
 return out;
}
export function ratchetSound(rate){
 const a=new Float32Array(Math.ceil(rate*.62));
 for(const [j,at]of [.026,.241,.337,.411].entries()){
  const start=Math.round(at*rate);
  for(let i=start;i<a.length;i++){
   const t=(i-start)/rate,w=t*2*Math.PI;
   a[i]+=(1-Math.exp(-t*3600))*(.24*Math.sin(w*(1653-93*j))*Math.exp(-t*81)+.14*Math.sin(w*2837)*Math.exp(-t*111)+
    (j===3?.42:.19)*Math.sin(w*(j===3?202:427))*Math.exp(-t*(j===3?32:57)));
  }
 }
 return a;
}
// The freewheel travels three pitches under gravity, then the catch seats.
// The host already holds the final setting. No second action is scheduled.
export function winchAt(m,t,quiet){
 if(!m?.slip||quiet||!t)return;
 const ms=t-m.slip;
 if(ms<0||ms>=620)return;
 if(ms<120)return m.start+(2-m.start)*(1-(1-ms/120)**3);
 if(ms<=410)return 2-((ms-120)/290)**2;
 return 1-.067*Math.sin((ms-410)*Math.PI/105)*(1-(ms-410)/210)**2;
}
export function testFork(session,h,t,cue){
 if(h.due||paperOnDrum(h)||!repairNeeded(h)||session.tap&&t-session.tap<275)return;
 session.tap=t;session.live=h.bypass;
 cue(h.bypass?'fork-ring':'fork-dry',rate=>forkKnock(rate,h.bypass));
}
export function repairNeeded(h){
 return !h.bypass?'Route the arm past the crack.':h.tension!==1?'Lift the weight into the green jaws.':h.phase!==1?'Join the pipes at the bench.':'';
}
// Visual settling only. No timer dispatches a second expedition command.
export function glideAt(m,t,quiet){
 const step=m?.settle;
 if(!step||quiet||!t||step.to!==m.dials[0]?.value)return;
 const u=(t-step.at)/step.ms;
 if(u<0||u>=1)return;
 return step.from+(step.to-step.from)*u*u*(3-2*u);
}
export function prepareChime(m,h,session,t,simTime){
 m.mode=siteMode[m.site];m.chime=true;m.actions=[];
 const d=m.dials[0];
 if(session.settle&&session.settle.until>t)m.settle=session.settle;
 if(m.mode==='linkage'){
  d.items.reverse();d.names.reverse();d.value=+h.bypass;
  m.title='The broken fork';m.hint=h.bypass?'The right fork is humming.':'Which side can still carry a knock?';
  m.status=h.bypass?'Follow the hum to the tension wheel.':'Swing the arm past the crack.';
 }else if(m.mode==='windlass'){
  if(session.slip&&t-session.slip<1650&&h.tension===1){
   m.slip=session.slip;m.start=session.start;
  }
  d.value=h.tension;m.title='The hanging striker';
  m.hint='Can you rest the weight between the green jaws?';
  m.status=m.slip?(t-m.slip<415?'The ratchet slips…':'The catch holds the weight.'):['Turn the wheel to lift the weight.',h.bypass?'In contact · Follow the pipes.':'In contact · Repair the fork.','Too high · Let out a little rope.'][d.value];
 }else if(m.mode==='reeds'){
  d.value=h.phase;m.title='The missing voice';m.hint='Four pipes. One breath.';
  m.status=d.value===1?'The pipes sing. Try the ram gong.':'Slide the leather grip to line up the pipes.';
 }else{
  m.title='The answering ram';
  m.block=h.due?'':repairNeeded(h);
  if(session.tap&&t-session.tap<1950&&m.block&&session.live===h.bypass){
   m.tap=session.tap;m.live=session.live;
  }
  m.baseline=h.baseline;
  if(h.due){
   session.tap=0;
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
  m.hint=m.block?'Tap the ram. How far does the sound travel?': (m.busy?(m.waiting?'Four knocks travel into the mountain.':'Listen to the horns.') :
   !h.baseline?'What will the mountain send back?':h.challenge?(h.reply===1?'The last knock came back late.':'The original call comes back unchanged.'):'Was that just an echo?');
  if(m.tap)m.hint=m.live?'A clear ring, but no answer.':'A dull knock. The cracked fork cuts it short.';
  m.status=m.block?(m.tap?m.block:'Strike the ram to test the fork.'):m.busy?(m.waiting?'Wait for the answer…':'The mountain answers…'):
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
 const f=g?.f??glideAt(m,t,quiet), y=1.43;
 if(r.link){
  const n=f??+h.bypass;
  r.link.position.set(0,y-.43,.118+.036*Math.min(1,n*15,(1-n)*15));
  r.link.rotation.z=-linkAngle(n);
 }else if(r.hub){
  const n=f??winchAt(m,t,quiet)??h.tension;
  r.hub.position.set(-.306,y+.075,.079);r.hub.rotation.z=(1-n)*(6*Math.PI/14);
  if(r.pawl){
   // Three teeth per jaw interval. Lift the catch on each long face.
   const phase=((2-n)*3+3)%1;
   r.pawl.position.set(-.992,1.302,.057);
   // The pivot also advances the contact point along the flank.
   // The steeper shoulder falls faster than the leading edge rises.
   const climb=clamp(phase/.55,1),drop=clamp((.96-phase)/.292,1);
   r.pawl.rotation.z=.298*Math.min(climb*(1.31-.31*climb),drop*(.84+.16*drop));
  }
  r.weight.position.set(.584,y+height(n),.035);
  r.bar.position.copy(r.weight.position);
  r.rope.position.set(.584,y+height(n)+.14,-.01);
  r.rope.scale.y=.60-height(n);
 }else if(r.pipes){
  const n=f??h.phase;
  if(r.bellows){
   const age=quiet||!m?.breath||g||n!==1?0:clamp((t-m.breath)/840,1);
   r.bellows.value=.097*Math.sin(Math.PI*age)**2;
  }
  r.pipes.position.set(carriage(n),y-.087*release(n)+.091,reach(n));
 }else{
  if(r.recorder)writeTrace(r.recorder,h,g,m,t,quiet);

  const tap=!quiet&&m?.tap&&!g&&!m.busy?clamp(1-(t-m.tap)/236,1):0;
  const pulse=quiet?0:tap?tap*(m.live?.87:.33):strike(m,t);
  r.pin.position.set(pinX(f??m?.peg??Math.max(0,h.sent)),y-.506,.265);
  r.hammer.position.set(.724,y-.297,.228);
  // The pivot leans out on its return stroke to miss the raised horns.
  // A free drag stops just short of contact until the striker is released.
  const swing=tap|| (m?.waiting?pulse:clamp((g?.swing??0)/.847,.913));
  r.hammer.rotation.set(.155-.0655*clamp((swing-.764)/.236,1)+.03*(pulse-swing),0,.094+swing*.847,'ZXY');
  r.gong.position.z=-pulse*.019;
  r.gong.rotation.x=pulse*.015;
 }
}
export function moveChime(g,p,m){
 const {x,y,ppm}=m.mount;
 const dx=(p.x-g.sx)/ppm,dy=(p.y-g.sy)/ppm;
 if(m.mode==='linkage')g.f=clamp(g.origin+dx/(g.k==='grip'?.67:1.29),1);
 else if(m.mode==='windlass'){
  const start=g.grab??g.origin;
  if(g.k==='weight')g.f=clamp(start-dy/.392,2);
  else {
   const cx=x-.318*ppm,cy=y-.078*ppm;
   const a=Math.atan2(p.x-cx,cy-p.y)-Math.atan2(g.sx-cx,cy-g.sy);
   g.f=clamp(start+Math.atan2(Math.sin(a),Math.cos(a))/(6*Math.PI/14),2);
  }
 }else if(m.mode==='reeds')g.f=clamp(g.origin+dx/.365,2);
 else if(g.k===m.tear)g.pull=clamp((p.y-g.sy)/Math.max(24,Math.min(60,.31*ppm)),1);
 else if(g.k==='mallet')g.swing=clamp(-dx*1.4,.9);
 else if(g.k==='peg')g.f=clamp(g.origin+dx/.224,1);
}
// Bell centres relative to the operating pivot. Both mesh levels share these mouths.
const mouths=[[-.815,1.372,-.24],[-.289,1.21,-.12],[.274,1.045,.16],[.82,.88,.55]];
export function paintChime(c,m,t,g,{hit,fade,sparkle,line,type}){
 if(!m.mount)return;
 const {x,y,ppm}=m.mount;
 const unit=z=>ppm*2.44/(2.44-z);
 const target=(k,u,v,z,w,h,label)=>{
  const a=unit(z);
  hit(k,x+u*a,y-v*a,Math.max(44,w*a),Math.max(44,h*a),label);
 };
 function spark(u,v,z,intensity,color='#ffcc59'){
  const p=unit(z),point=m.mount.mark?.(u,v,z),X=point?.x??x+u*p,Y=point?.y??y-v*p;
  fade(X,Y,p*.21*intensity,color+'b0');
  sparkle(X,Y,p*.059*intensity,color);
  if(!t)return;
  for(let j=0;j<6;j++){
   const a=j*2.4,l=(j*.618+t*.0011)%1,r=p*l*.34*intensity;
   c.globalAlpha=(1-l)*.88;
   line([[X+r*Math.cos(a),Y+r*Math.sin(a)],[X+r*1.14*Math.cos(a),Y+r*1.14*Math.sin(a)]],color,1.8);
  }c.globalAlpha=1;
 }
 const f=g?.f??glideAt(m,t,false)??winchAt(m,t,false)??m.dials[0]?.value;
 if(m.mode==='linkage'){
  for(let j=0;j<2;j++)target('step/0/'+j,j?.61:-.61,.23,.16,.49,.56,j?'Use the sound fork':'Return to cracked fork');
  target('dial/0',0,-.43,.187,.45,.46,'Swing the linkage');
  const a=linkAngle(f);
  target('grip',.447*Math.sin(a),-.43+.447*Math.cos(a),.258,.32,.356,'Drag the wrapped grip');
  // Watch the travelling spark die at the fracture or reach the bell.
  const ok=f>.98;
  const u=t?t*.00072%1:(ok?.78:.669);
  if(u<.48)spark(Math.sin(a)*1.86*u,-.43+Math.cos(a)*1.86*u,.216,.75);
  else if(ok||f<.02){
   const dir=ok?1:-1;
   const q=(u-.48)/.52;
   if(ok||q<.38)spark(dir*.61*(1-clamp((q-.6)*2.5,1)),.23+Math.min(.65,q*.994),.13,.81,ok?'#8fffe6':'#ff9054');
  }
 }else if(m.mode==='windlass'){
  target('dial/0',-.306,.075,.103,1.075,1.08,'Wind the wheel');
  target('weight',.584,height(f),.107,.47,.444,'Lift or lower the weight');
  if(m.slip&&t&&!g){
   const elapsed=t-m.slip;
   if(elapsed>=120&&elapsed<410)spark(-.845,-.01,.095,.66,'#f6b14a');
  }
  if(Math.abs(f-1)<.115)for(const side of [-1,1])spark(.584+side*.234,.079,.095,.56,'#8dfff5');
 }else if(m.mode==='reeds'){
  target('comb',carriage(f),-.377-.087*release(f),reach(f)+.378,1.35,.49,'Slide the reef comb by its leather grip');
  // A single breath leaves the four mouths together. No cycling lights
  // suggesting a sequence to solve. Unconfirmed previews stay silent.
  if(!g&&t&&m.breath&&Math.abs(f-1)<.008){
   const age=(t-m.breath)/840;
   if(age>0&&age<1){
    const power=Math.sin(age*Math.PI)*(1-age);
    for(let j=0;j<4;j++){
     const u=mouths[j][0],v=mouths[j][1];
     const a=unit(.17);
     fade(x+u*a,y-v*a,.149*a*power,'#fff3bf9a');
     for(let k=0;k<3;k++){
      const l=(age+k*.24)%1;
      fade(x+(u+mouths[j][2]*l*.27+.046*Math.sin(j+k*3+l*4))*a,y-(v+.035+l*.27)*a,.054*a*power*(1-l),'#cef8f78e');
     }
    }
   }
  }
 }else{
  if(m.tear){
   target(m.tear,0,-1.073,.629,1.34,.355,'Tear off the '+(m.reply?'red-notched':'first')+' strip');
  }else if(!m.busy){
   target('strike',0,.255,.10,1.25,1.24,'Strike the ram gong');
   target('mallet',.737,.24,.235,.26,.93,'Swing the mallet');
   if(m.baseline&&!m.block)target('peg',-.345,-.506,.302,.596,.346,'Move the second peg');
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
  if(m.tap&&!m.busy){
   const u=t?clamp((t-m.tap)/(m.live?990:465),1):.39;
   if(u<1){
    // A broken arc vanishes at the crack. A sustained ring reaches both horns.
    const color=m.live?'#82ffe8':'#ff9450';
    const a=unit(.16),radius=a*(m.live?.17+.74*u:.14+.22*u);
    c.globalAlpha=1-u;
    for(const side of [-1,1]){
     const points=[];
     for(let i=-6;i<=6;i++){
      const angle=i*(m.live?.22:.108);
      points.push([x+side*radius*Math.cos(angle),y-.255*a+radius*Math.sin(angle)]);
     }
     line(points,color,m.live?2.4:3.3);
    }
    c.globalAlpha=1;
    spark(0,.255,.16,(1-u)*.64,color);
   }
  }else if(m.busy||m.reply>=0){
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
    const a=unit(.293),point=out&&m.mount.mark?.(u,-.506,.333);
    const X=point?.x??x+a*(u+(n===9?.18:0)),Y=point?.y??y+a*(out?.506:.296);
    if(n===9)line([[X-a*.18,Y],[X,Y]],'#72ffe6',2);
    sparkle(X,Y,a*(pulse&&beat-n<1?.068:.044),out?'#ffe598':'#72ffe6');
   }
  }
 }
}
