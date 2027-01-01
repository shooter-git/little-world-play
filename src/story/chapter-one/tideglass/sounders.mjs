// The Crown is a mechanical comparator. Only the projected light, the echoes
// and the inscriptions are drawn over the real instrument.
import {LOCAL_SAMPLE,CHALLENGE_SAMPLE,RETURN_SAMPLES} from '../../chapter-two/heights/heights-layout.mjs';
import {angleDistance} from '../../chapter-two/heights/heights.mjs';
import {observation} from '../../chapter-two/observatory/observatory.mjs';
const D=Math.PI/180,keys=['reef','ridge','response'];
const gold='#ffdb82',ice='#85fff2',snow='#fff7d8',night='#061730',coral='#ff976c';
export function crownStage(o,goal){
 if(o.confirmed)return 'saved';
 if(!o.plates.includes('reef'))return 'wave';
 if(o.filter!==1)return 'quiet';
 if(!o.plates.includes('ridge'))return 'ridge';
 if(angleDistance(o.angle,goal)>6)return 'point';
 if(!o.plates.includes('response'))return 'strike';
 return 'listen';
}
export function layout(w,h){
 const r=Math.min(w/2.43,h/2.94,308);
 return {x:w/2,y:h/2-r*.087,r};
}
export function sessionCrown(world){
 const goal=observation(world,'aster',900,'northlight-secret').bearing;
 return {goal,stage:'',at:0,voice:null,echo:false,wrong:0};
}
const stages={
 wave:['The sleeping Crown','Two keys. Two marks along the rim.','Drag a key to its mark, or tap both in turn.'],
 quiet:['Still the water','Guide each pearl along its current into brass.','Drag a pearl, or tap it and its ring.'],
 ridge:['A break in the clouds','Fit the key that lifts the horizon.','The water falls quiet. One key remains.'],
 point:['The far shore','Swing the fork toward the light above the ridge.','Both tips turn blue when they catch the light.'],
 strike:['A familiar sound','Two traces from the mountain. One brass reader.','The pins remember where each knock fell.'],
 loaded:['The paper catches','The brass bell is free to move.','Tap or flick the hanging bell.'],
 tray:['A line through the snow','A brass-rimmed recording slips out of the drum.','Lift it from the tray. Both keys come free.'],
 send:['The last knock','Watch the four knocks leave the bell.','The mountain sends its call.'],
 echo:['The last knock','Listen for the last knock coming back.','Three lights have found their reflections…'],
 listen:['The last knock','Which reflection came back late?','Touch a light in the lake. Ring the bell to play it again.'],
 saved:['Another dawn','Recording saved. Take it to Eira at Northlight.','Record 07 · 19 Rainmoot, midnight']
};
// Slow decode, interrupted audio, a suspended tab or a muted browser
// must never hold the player at a silent bell.
function soundTime(l,now){
 const elapsed=now-l.at,heard=l.voice?.elapsed();
 // Never rewind a constellation when decoding finishes after the first knock.
 const tick=Number.isFinite(heard)&&elapsed-heard<750?heard:elapsed;
 return l.clock=Math.max(l.clock||0,tick);
}
export function prepareCrown(m,o,l,now,hear){
 const stage=crownStage(o,l.goal);
 if(stage!==l.stage){
  l.voice?.stop();l.stage=stage;l.at=now;
  l.selected='';l.loaded=false;l.tray=false;l.seated=0;l.last=-1;
  l.feedAt=null;l.bounce=-Infinity;l.clock=0;l.echo=false;l.wrong=0;l.refused=0;
  l.voice=stage==='listen'?hear?.('mountain-send-b'):stage==='quiet'?hear?.('reef-response'):null;
 }
 // A dropped network acknowledgement must never leave the mechanism locked.
 if(l.feedAt!=null&&now-l.feedAt>=2400){
  l.feedAt=null;
  if(stage==='quiet')l.seated&=~(1<<l.last);
  refuse(l,now,stage==='quiet'?'One pearl drifted loose. Set it again.':l.tray?'Lift the recording again.':'The bell is ready. Strike it again.');
 }
 l.hear=hear;
 let elapsed=soundTime(l,now);
 if(stage==='listen'&&!l.echo&&elapsed>=2620){
  l.voice?.stop();l.echo=true;l.at=now;l.clock=0;elapsed=0;l.voice=hear?.('mountain-reply-b');
 }
 const view=l.tray?'tray':l.loaded?'loaded':stage==='listen'?(!l.echo?'send':elapsed<2480?'echo':'listen'):stage;
 const [title,hint,base]=stages[view];
 let status=base;
 if(stage==='quiet'){
  const count=LOCAL_SAMPLE.reduce((n,_,i)=>n+((l.seated>>i)&1),0);
  if(count)status=count+' of 4 still. '+(count===4?'The pool is listening.':'Follow the remaining ripples.');
 }
 if(l.selected)status=stage==='quiet'?'Touch the ring on the same current.':
  stage==='strike'?'Line up the ink with the pins. Tap the rollers.':'Tap the matching socket below.';
 if(stage==='saved'&&o.reported)status='The chart and recording are in the pack.';
 if(stage==='strike'&&l.feedAt!=null)status='The teeth catch. Listen…';
 Object.assign(m,{mode:'crown',region:'Northlight  ·  Signal Crown',title,hint:stage==='saved'&&o.reported?'Eira traced the bearing onto linen.':hint,status:l.refused>now?l.reason:l.wrong>now?l.miss.startsWith('call')?'That was the call. Look below it for the late answer.':'That reflection is right under its star. Look for one that drifted.':status,stage,view,receiver:l,o,angle:o.angle,shift:o.filter,actions:stage==='saved'?['exit']:[]});
}
export function pointArm(m,p){
 const {x,y,r}=m.dial;
 if(Math.hypot(p.x-x,p.y-y)<r*.17)return m.o.angle;
 return (Math.atan2(p.x-x,y-p.y)/D+360)%360;
}
// Work in dial coordinates. The same sockets are used in the 3D mount,
// its fallback, the touch surface and the keyboard control list.
const plate=['plate=reef','plate=ridge'];
const lane=i=>(LOCAL_SAMPLE[i]-4)*.15;
const spring=i=>[.35,-.48,.45,-.34][i];
// The two paper returns share the same baseline. The player can compare
// their ink to the pitch of the four pins on the reader without audio.
const records=[RETURN_SAMPLES[1],RETURN_SAMPLES[0]];
const paperY=i=>i===0?-.13:.32;
const mouth=-.565;
function select(l,k,cue){
 l.selected=l.selected===k?'':k;l.refused=0;
 cue('heights-mechanism');
}
function match(m,i,g){
 const {r}=m.dial;
 return Math.abs(g.u-lane(i))<=Math.min(.23,Math.max(.14,22/r))&&Math.abs(g.v)<=Math.max(.145,18/r);
}
const socket=i=>(i-1)*.632;
function refuse(l,now,reason){
 l.reason=reason;l.refused=now+1900;
}
export function crownMotion(m,g,p){
 if(g.stage!==m.stage)return;
 if(/^(carry|pearl|paper)\//.test(g.k)){
  const {x,y,r}=m.dial;
  g.u=(p.x-x)/r;g.v=(p.y-y)/r;
  return;
 }

 if(m.stage==='point'&&g.k!=='none'&&g.moved)g.angle=pointArm(m,p);
}
export function strikeCrown(m,k,fire,cue,now,g){
 const l=m.receiver;
 if(!l||g&&g.stage!==m.stage)return;
 if(g?.moved)l.selected='';
 if(m.stage==='wave'||m.stage==='ridge'){
  const drag=!!g?.moved;
  if(k.startsWith('carry/')&&m.o.plates.includes(keys[Number(k.slice(6))]))return;
  if(k.startsWith('carry/')&&!drag){
   select(l,k,cue);return;
  }
  const held=drag?k:l.selected;
  if(!held?.startsWith('carry/')){
   if(plate.includes(k))refuse(l,now,'Pick up one of the keys inside the Crown.');
   return;
  }
  const i=Number(held.slice(6));
  if(!plate[i]||m.o.plates.includes(keys[i]))return;
  if(drag?!(Math.abs(g.u-socket(i))<.31&&Math.abs(g.v-1.295)<.35):k!==plate[i]){
   refuse(l,now,'The key slipped free. Match its shape to the mark below.');
   return;
  }
  if((i===0?'wave':'ridge')!==m.stage){
   l.selected='';refuse(l,now,'The peaks stay cold. Water is stirring in the basin.');return;
  }
  l.selected='';fire(plate[i]);return;
 }
 if(m.stage==='quiet'){
  if(k.startsWith('pearl/')&&l.seated&(1<<Number(k.slice(6))))return;
  if(k.startsWith('pearl/')&&!g?.moved){
   select(l,k,cue);return;
  }
  const held=g?.moved?k:l.selected;
  if(!held?.startsWith('pearl/')){
   if(k.startsWith('ring/'))refuse(l,now,'Catch a pearl first.');
   return;
  }
  const i=Number(held.slice(6));
  if(!Number.isInteger(i)||i<0||i>=4)return;
  if(g?.moved?!match(m,i,g):k!=='ring/'+i){
   refuse(l,now,'The current carried it back. Follow its thread.');
   cue('heights-mechanism');return;
  }
  l.selected='';l.refused=0;l.last=i;l.plunk=now;
  l.seated|=1<<i;
  cue('observatory-fit');
  // Keep the shared checkpoint atomic, including when an older client
  // seats the comparison first. A missed input never undoes another pearl.
  if(l.seated===15){l.feedAt=now;fire('filter=1')}
  return;
 }
 if(m.stage==='strike'){
  if(l.feedAt!=null)return;
  if(l.loaded){
   if(k==='bell'){l.feedAt=now;fire('plate=response')}
   return;
  }
  if(k.startsWith('paper/')&&!g?.moved){
   select(l,k,cue);return;
  }
  const held=g?.moved?k:l.selected;
  if(!held?.startsWith('paper/')){
   if(k==='roller')refuse(l,now,'Pick a recording to thread through the rollers.');
   return;
  }
  const i=Number(held.slice(6)),paper=records[i];
  if(!paper)return;
  if(g?.moved?!(Math.abs(g.u)<.67&&Math.abs(g.v-mouth)<.25):k!=='roller'){
   refuse(l,now,'Slide the paper up to the brass roller.');return;
  }
  if(!paper.every((n,j)=>n===RETURN_SAMPLES[1][j])){
   l.selected='';l.bounce=now;
   l.voice?.stop();l.voice=l.hear?.('mountain-reply-a');
   refuse(l,now,'Four knocks. The water stays still. The strip slides back.');
   l.refused=now+3100;return;
  }
  l.selected='';l.refused=0;l.loaded=true;
  l.voice?.stop();l.voice=null;cue('heights-mechanism');return;
 }
 switch(m.stage){
 case 'point':{
  const a=g?.angle??(k==='left'?m.angle-15:k==='right'?m.angle+15:k==='beacon'?l.goal:null);
  if(a==null)return;
  // A drag changes the local fork immediately. Only commit one turn on release.
  const value=angleDistance(a,l.goal)<=6?l.goal:(Math.round(a)+360)%360;
  fire('aim='+value);break;
 }

 case 'listen':
  // A fingertip finds the signal. Only collecting the printed record
  // commits the existing shared milestone, even if another player joins.
  if(l.tray){
   if(k==='take'&&l.feedAt==null){l.feedAt=now;fire('answer='+RETURN_SAMPLES[1].at(-1))}
   return;
  }
  if(k==='replay'){l.stage='';return}
  if(m.view!=='listen')return;
  if(k.startsWith('call')||k.startsWith('still')){
   l.miss=k;l.wrong=now+3000;cue('observatory-fit');
  }
  if(k==='reply'){
   l.tray=true;l.printAt=now;l.wrong=0;l.voice?.stop();l.voice=null;
   cue('observatory-record');
  }
  break;
 }
}
// The bell hangs in front of the controls. Project its waist through the
// instrument camera, using the enamel surface as the focal plane.
const projection=3.05/(3.05+1.349-1.69);
export const bellCentre=[.604*projection,(2.445-1.205)*projection];
export function bellStroke(notes,elapsed){
 let angle=0;
 for(let i=0;i<notes.length;i++){
  const age=elapsed-250*notes[i];
  if(age>=0&&age<480)angle+=(i%2?-1:1)*.31*Math.sin(age*.036)*Math.exp(-age*.009);
 }
 return Math.max(-.21,Math.min(.21,angle));
}
export function displayCrown(m,w,h,g,now,quiet,cue){
 m.dial=layout(w,h);
 const l=m.receiver;
 m.age=quiet?1e4:now-l.at;
 m.worldTime=now;
 m.quiet=quiet;
 m.shift=g?.shift??m.o.filter;
 m.angle=g?.angle??m.o.angle;
 const sounding=m.view==='send'||m.view==='echo',elapsed=sounding?soundTime(l,now):0;
 m.tick=sounding?Math.floor(elapsed/250):-1;
 // Only the outbound notes strike here. The distant answer belongs to the lake.
 m.bellSwing=quiet?0:m.view==='send'?bellStroke(CHALLENGE_SAMPLE,elapsed):
  g&&(g.k==='bell'||g.k==='replay')?Math.min(.21,Math.max(-.21,(g.x-g.sx)/m.dial.r)):
  m.view==='strike'&&now-l.bounce<2480?bellStroke(RETURN_SAMPLES[0],now-l.bounce):0;
 if(m.stage==='point'&&g?.moved){
  const aligned=angleDistance(m.angle,l.goal)<=6;
  if(aligned&&!g.rang)cue('observatory-record');
  g.rang=aligned;
 }
}
const heights=[.32,.477,.286,.344];
const u=n=>(n-4.5)*.107;
const callKey=i=>i===3?'call':'call'+i;
// Native targets remain at least 44px. On small screens their rectangles
// overlap, so choose by distance to the actual pair of lights instead of DOM order.
export function crownPick(m,p,key){
 if(m.stage==='quiet'){
  // Overlapping 44px hit zones on short landscape screens use the
  // closest visible centre rather than the last button in DOM order.
  const {x,y,r}=m.dial;
  let best=Math.max(29,.18*r),choice='pan';
  for(let i=0;i<4;i++)if(!(m.receiver.seated&(1<<i))){
   for(const kind of ['pearl','ring']){
    const d=Math.hypot(p.x-x-r*lane(i),p.y-y-(kind==='pearl'?spring(i)*r:0));
    if(d<best){choice=kind+'/'+i;best=d}
   }
  }
  return choice;
 }
 if(m.stage==='strike'&&!m.receiver?.loaded){
  const {x,y,r}=m.dial;
  if(Math.abs(p.x-x)>.66*r)return 'pan';
  const v=(p.y-y)/r;
  if(v<mouth-.24||v>paperY(1)+.22)return 'pan';
  return v<(mouth+paperY(0))/2?'roller':v<(paperY(0)+paperY(1))/2?'paper/0':'paper/1';
 }
 if(m.view!=='listen'||key==='replay')return key;
 if(Math.abs(p.y-m.dial.y)<m.dial.r*.085)return 'pan';
 const {x,y,r}=m.dial,below=p.y>=y,notes=below?RETURN_SAMPLES[1]:CHALLENGE_SAMPLE;
 let best=Math.max(27,r*.2),result='pan';
 for(let i=0;i<4;i++){
  const d=Math.hypot(p.x-x-u(notes[i])*r,Math.abs(p.y-y)-r*heights[i]);
  if(d<best){
   best=d;result=below?(i===3?'reply':'still'+i):callKey(i);
  }
 }
 return result;
}
export function paintCrown(c,m,w,h,t,g,{hit,fade,circ,line,type,sparkle,image}){
 const {x,y,r}=m.dial,{stage,view,receiver:l}=m;
 const live=m.hardware;
 const lake=image('sounding/reflection');
 const finish=image('sounding/moonpool');
 const tile=(i,u,v,b,d=b)=>{
  if(!finish)return false;
  c.drawImage(finish,i===1?208:0,i<2?0:i===2?164:312,i<2?160:384,i<2?160:144,x+(u-b/2)*r,y+(v-d/2)*r,b*r,d*r);
  return true;
 };
 const a=m.angle*D,goal=l.goal*D;
 const pulse=t?.5+.5*Math.sin(t*.005):.8;
 const point=(u,v)=>[x+r*u,y+r*v],polar=(a,d)=>point(Math.sin(a)*d,-Math.cos(a)*d);
 const path=(points,col,b)=>line(points.map(v=>point(...v)),col,b*r);
 const ink=(u,v,b,col,edge,n=.009)=>circ(...point(u,v),r*b,col,edge,r*n);
 const glow=(u,v,b,col)=>fade(...point(u,v),b*r,col);
 const pick=(key,u,v,b,d,label)=>hit(key,...point(u,v),Math.max(44,b*r),Math.max(44,d*r),label);
 const firefly=(X,Y,b,col)=>{fade(X,Y,b*3,col+'83');sparkle(X,Y,b,col)};
 if(!live){
  const texture=image('sounding/sounders');
  circ(x,y,r*1.03,night,gold,4);
  if(texture){c.save();circ(x,y,r);c.clip();c.drawImage(texture,x-r,y-r,r*2,r*2);c.restore()}
 }
 // Brass conductors in the lettering light one after another.
 const approach=g?.moved&&g.k.startsWith('carry/')&&Math.abs(g.v-1.295)<.35;
 for(let i=0;i<3;i++){
  const hanging=live&&i===2;
  const u=hanging?bellCentre[0]:socket(i),v=hanging?bellCentre[1]:m.o.plates.includes(keys[i])&&!(stage==='saved'&&i<2)?1.199:1.295;
  const done=m.o.plates.includes(keys[i])&&!(i<2&&stage==='saved');
  const on=i===2?(view==='listen'||l.loaded):!done&&approach&&Math.abs(g.u-u)<.31;
  const col=on?snow:done?ice:'#caaf89';
  if(!live)ink(u,v,.18,night,gold);
  if(on){
   glow(u,v,.31,hanging?'#ffdf5433':'#ffd04799');
   if(!hanging)ink(u,v,.162+.021*pulse,null,gold);
   firefly(...point(u,v-(hanging?.24:.18)),r*.024,gold);
  }
  const fitted=i<2&&done&&image(i?'items/mountain-key':'items/wave-key');
  if(fitted){
   const size=.30*r;
   // The collar hides the shaft once the key is turned.
   c.drawImage(fitted,0,0,256,164,x+u*r-size/2,y+v*r-size*.32,size,size*.64);
  }else if(i===0){
   for(const z of [-.022,.029])path([[-.091,0],[-.05,-.024],[0,.003],[.045,.022],[.09,-.006]].map(([a,b])=>[a+u,b+v+z]),col,.017);
  }else if(i===1){
   path([[-.095,v+.052],[-.044,v-.02],[-.014,v+.01],[.033,v-.067],[.101,v+.05]],col,.018);
   path([[.006,v-.022],[.049,v-.008],[.06,v-.029]],col,.012);
  }else if(!live){
   path([[-.073,.031],[-.05,0],[-.045,-.043],[0,-.061],[.045,-.043],[.05,0],[.073,.031],[-.073,.031]].map(([a,b])=>[a+u,b+v]),col,.016);
   ink(u,v+.059,.018,col);ink(u,v-.079,.014,col);
  }
  if(i===2&&l.loaded)pick('bell',u,v,.52,.43,'Strike the brass bell');
  if((i<2&&!done&&['wave','ridge'].includes(stage))||(on&&stage==='listen')){
   if(view!=='send'&&view!=='echo')pick(stage==='listen'?'replay':'plate='+keys[i],u,v,.52,.43,['Wave socket','Mountain socket','Play call and answer'][i]);
  }
 }
 c.save();circ(x,y,r*.985);c.clip();
 // The mountain plate slides up behind a glass aperture. Its pass sits on
 // the horizontal centreline where the caller meets its reflection.
 if(lake&&!['wave','quiet','ridge'].includes(stage)){
  const f=stage==='point'?Math.min(1,m.age/640):1;
  c.save();circ(x,y,r*.642);c.clip();
  c.globalAlpha=f;
  c.drawImage(lake,x-r*.68,y-r*(.758-.27*(1-f)**2),1.36*r,1.36*r);
  c.restore();ink(0,0,.642,null,'#d7b2659c',.006);
 }
 // The quiet sea catches reflections from the engraved whales.
 for(let i=0;i<42;i++){
  const dist=.53+.34*((i*23)%43)/43,theta=i*2.34+t*.000032;
  const [X,Y]=polar(theta,dist);
  circ(X,Y,(.003+.002*Math.cos(t*.003+i))*r,i%2?gold:ice);
 }
 if(stage==='wave'||stage==='quiet'){
  const comb=stage==='quiet';
  for(let i=0;i<4;i++){
   const q=(i*.128+t*.00013)%.512;
   ink(0,0,q+.055,null,'#92fff9'+Math.floor(125*(1-q/.512)).toString(16).padStart(2,'0'),.009);
  }
  if(comb){
   // Four independent streams, their spacing taken from the reef record.
   for(let i=0;i<4;i++){
    const a=lane(i),b=spring(i),fixed=l.seated&(1<<i);
    const held=g?.k==='pearl/'+i&&g.moved;
    const chosen=l.selected==='pearl/'+i||held;
    const py=fixed?0:held?Math.max(-.62,Math.min(.62,g.v)):b;
    if(!fixed){
     path([[a,b],[a,0]],'#042437',.064);
     path([[a,b],[a,0]],chosen?gold:'#3a919a',.012);
     for(let j=0;j<5;j++){
      const q=(j/5+t*.00048)%1;
      ink(a,b*(1-q),.008+.006*Math.sin(q*3.14),snow);
     }
    }
    if(chosen)glow(a,0,.25,'#ffd57d99');
    if(!tile(0,a,0,.275))ink(a,0,.105,night,gold,.022);
    if(!fixed){
     pick('ring/'+i,a,0,.28,.27,'Ring '+(i+1));
     pick('pearl/'+i,a,b,.29,.30,'Pearl '+(i+1)+(chosen?', held':''));
    }
    if(chosen)ink(a,py,.132,null,gold);
    const age=m.worldTime-l.plunk;
    if(!m.quiet&&fixed&&l.last===i&&age<680)ink(a,0,.1+age*.0004,null,ice,.018*(1-age/680));
    glow(a,py,.21,fixed?'#9cffeeb5':'#4bb4ffa0');
    if(!tile(1,a,py,fixed?.151:.196))ink(a,py,.083,ice,snow);
   }
  }else{
   glow(0,0,.24,'#8affff72');
  }
 }else if(stage==='strike'){
  const px=n=>(n-4.5)*.093;
  glow(0,0,.86,'#05182bff');
  if(!tile(3,0,mouth,1.28,.45))ink(0,mouth,.12,night,gold);
  for(const n of RETURN_SAMPLES[1]){
   path([[px(n),mouth-.044],[px(n),mouth+.042]],gold,.024);
   ink(px(n),mouth+.046,.022,snow);
  }
  const notch=(y,scale=1)=>{
   const x=px(3),h=.045*scale;
   path([[x-h,y],[x,y+h],[x+h,y]],'#fff4d0',.045);
   path([[x-h,y],[x,y+h],[x+h,y]],'#ad2420',.026);
  };
  notch(mouth+.104);
  if(!l.loaded)pick('roller',0,mouth,1.23,.34,'Roller with a V notch and pins at '+RETURN_SAMPLES[1].join(', '));
  const moving=g?.moved&&g.k.startsWith('paper/')?Number(g.k.slice(6)):-1;
  for(const i of l.loaded?[0]:moving===0?[1,0]:[0,1]){
   const active=moving===i||l.selected==='paper/'+i;
   const b=paperY(i);
   const bounce=i===1&&!m.quiet&&m.worldTime-l.bounce<390?.05*Math.sin((m.worldTime-l.bounce)*.032):0;
   const d=l.loaded?mouth+.195:moving===i?Math.max(mouth,Math.min(.54,g.v)):b+bounce;
   if(active)glow(0,d,.87,'#edb94ca0');
   if(!tile(2,0,d,1.21,.355))path([[-.55,d],[.55,d]],snow,.30);
   for(const n of records[i]){
    path([[px(n),d-.075],[px(n),d+.075]],'#662e23',.032);
    ink(px(n),d,.024,night);
   }
   if(i===0)notch(d-.135);
   if(i===1&&m.worldTime-l.bounce<2300){
    const n=RETURN_SAMPLES[0].find(n=>Math.abs((m.worldTime-l.bounce)/250-n)<.7);
    if(n!=null){glow(px(n),d,.13,'#ffe692cc');ink(px(n),d,.043,night,gold)}
   }
   if(active){
    for(const n of records[i])path([[px(n),d-.10],[px(n),mouth+.07]],ice+'a3',.007);
   }
   if(!l.loaded)pick('paper/'+i,0,b,1.14,.32,(i?'Plain':'Red V notch')+' · marks at '+records[i].join(', '));
  }
 }else if(['point','ridge'].includes(stage)){
  const [X,Y]=polar(goal,.52),d=angleDistance(m.angle,l.goal),lock=d<=6&&stage!=='ridge';
  for(let i=0;i<30;i++){
   const ang=goal+(i-15)*.064;
   line([polar(ang,.55),polar(ang,.585)],gold+'77',1);
  }
  firefly(X,Y,r*(.052+.018*pulse),lock?ice:gold);
  if(stage!=='ridge'){
   const head=polar(a,.52);
   if(!live)line([polar(a,-.26),polar(a,.38)],night,r*.049);
   line([polar(a,-.26),polar(a,.38)],gold,r*.016);
   for(const side of [-1,1]){
    const tip=polar(a+side*.112,.52);
    line([polar(a,.38),tip],lock?ice:gold,r*.016);
    circ(...tip,.023*r,lock?ice:snow);
   }
   ink(0,0,.082,night,gold);ink(0,0,.045,lock?ice:gold);
   if(lock){glow(0,0,.42,'#8affff6e');ink(0,0,.52,null,ice)}
   else{
    circ(...head,r*.133,null,gold+'ac',1.5);
    const dir=(l.goal-m.angle+540)%360-180;
    for(let j=0;j<8;j++)circ(...polar(a+D*dir*(j+pulse)/8,.52),r*.008,ice);
   }
   if(stage==='point'){
    pick('left',-.45,0,.9,1.75,'Turn the fork left');
    pick('right',.45,0,.9,1.75,'Turn the fork right');
    hit('beacon',X,Y,Math.max(44,r*.32),Math.max(44,r*.32),'Swing to the light');
   }
  }
 }else if(view==='tray'){
  const record=image('items/crown-recording');
  const f=m.quiet?1:Math.min(1,Math.max(0,(m.worldTime-l.printAt)/540));
  const y0=.21-.21*(1-(1-f)**3);
  glow(0,y0,.74,'#ffc35ba6');
  for(let i=-3;i<=3;i++)firefly(...polar(i*.348,.69),r*.027,gold);
  if(record)c.drawImage(record,x-r*.61,y+(y0-.61)*r,r*1.22,r*1.22);
  else {path([[-.5,y0],[.5,y0]],snow,.4);for(const n of RETURN_SAMPLES[1])ink(u(n),y0,.03,night)}
  pick('take',0,y0,1.2,.58,'Lift the Signal Crown recording');
 }else if(stage==='listen'){
  // Sound becomes a constellation. Each knock has its own height above
  // the pass. Only the fourth reflection drifts out of the vertical.
  const last=CHALLENGE_SAMPLE[3];
  for(const j of [0,1]){
   const notes=j?RETURN_SAMPLES[1]:CHALLENGE_SAMPLE;
   if(j&&view==='send')continue;
   const now=j===Number(l.echo),col=j?ice:gold;
   for(let i=0;i<4;i++){
    const n=notes[i],v=heights[i]*(j?1:-1),b=u(n);
    if(now&&view!=='listen'&&m.tick<n)break;
    const beat=now&&m.tick===n;
    if(i){
     const other=u(notes[i-1]),prior=heights[i-1]*(j?1:-1);
     path([[other,prior],[b,v]],col+'aa',.009);
     if(!m.quiet)ink(other+(b-other)*pulse,prior+(v-prior)*pulse,.01,snow);
    }
    if(j){
     const home=u(CHALLENGE_SAMPLE[i]);
     for(let k=-4;k<=4;k++)ink(home,v*k/5,.0055,i===3?gold+'9b':ice+'53');
    }
    if(j&&view==='listen'){
     glow(b,v,.128,'#55fff166');ink(b,v,.072+pulse*.016,null,ice+'88',.006);
     if(i===3)ink(u(last),v,.033,null,gold+'89',.006);
    }
    if(j)for(let q=0;q<3;q++){
     const w=.04+q*.014;
     path([[b-w,v+.047+q*.024],[b+w,v+.047+q*.024]],ice+'72',.008);
    }
    if(beat)ink(b,v,.121,null,col);
    firefly(...point(b,v),r*(beat?.061:.039),col);
    ink(b,v,.015,snow);
   }
   if(view==='listen'&&!j)for(let i=0;i<4;i++){
    const X=u(notes[i]),Y=-heights[i];
    pick(callKey(i),X,Y,.29,.32,'Sky light '+(i+1));
    if(l.wrong>performance.now()&&l.miss===callKey(i))ink(X,Y,.125,null,coral);
   }
  }
  if(view==='listen'){
   for(let i=0;i<3;i++){
    const a=u(RETURN_SAMPLES[1][i]),b=heights[i];
    pick('still'+i,a,b,.29,.32,'Reflection '+(i+1));
    if(l.wrong>performance.now()&&l.miss==='still'+i){
     ink(a,b,.093,null,gold);ink(a,-b,.093,null,gold);
     path([[a,-b+.06],[a,b-.06]],gold+'cc',.009);
    }
   }
   pick('reply',u(RETURN_SAMPLES[1][3]),heights[3],.33,.32,'Reflection 4');
  }
 }else if(stage==='saved'){
  const f=Math.min(1,m.age/970);
  glow(0,0,.23,'#ffde7172');firefly(x,y,r*(.04+.011*pulse),snow);
  const arc=[];
  for(let i=0;i<7;i++){
   const a=(i-3)*.425,X=.522*Math.sin(a),Y=-.522*Math.cos(a),z=Math.min(1,Math.max(.01,f*7-i));
   if(z<1)break;
   arc.push(point(X,Y));
   firefly(...point(X,Y),r*(.022+.006*Math.sin(i+t*.002)),gold);
   for(let n=0;n<4;n++){
    const b=X+.018*Math.sin(t*.002+n+i),w=.025-n*.003;
    path([[b-w,-Y+.018*n],[b+w,-Y+.018*n]],ice+'ac',.009);
   }
  }
  if(arc.length>1)line(arc,gold+'8c',.006*r);
 }
 c.restore();
 if(stage==='wave'||stage==='ridge'){
  const size=Math.max(46,.59*r);
  for(let i=0;i<2;i++){
   if(m.o.plates.includes(keys[i]))continue;
   const k='carry/'+i,held=g?.k===k&&g.moved;
   const u=stage==='ridge'?0:(i?1:-1)*Math.max(.39,25/r);
   const X=x+r*u,Y=y+r*.02;
   const px=held?g.x:X,py=held?g.y:Y+(m.quiet?0:1.6*Math.sin(t*.003+i));
   const icon=image(i?'items/mountain-key':'items/wave-key');
   if(icon){
    if(l.selected===k||held)circ(px,py,size*.57,null,gold,2);
    fade(px,py,size*.70,'#093240cd');
    c.drawImage(icon,px-size/2,py-size/2,size,size);
    hit(k,X,Y,size,size,i?'Mountain key from your pack':'Wave key from your pack');
   }else{
    // Keep both selectable keys available while the illustrations load.
    circ(px,py,size*.33,night,gold,2);
    type(i?'Peak':'Wave',px,py,13,snow,size);
    hit(k,X,Y,size,size,i?'Mountain key':'Wave key');
   }
  }
 }
}
