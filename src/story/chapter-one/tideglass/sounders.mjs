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
 wave:['The sleeping Crown','Fit the key that calls the sea.','Drag a key to its mark below, or tap it.'],
 quiet:['Still the water','Slide the blue pearls into the four gold rings.','Let the reef cancel its own sound.'],
 ridge:['A break in the clouds','Fit the key that lifts the horizon.','The water falls quiet. One key remains.'],
 point:['The far shore','Swing the fork toward the light above the ridge.','Both tips turn blue when they catch the light.'],
 strike:['A familiar sound','Strike the bell to play your mountain recording.','The fork catches a second voice.'],
 send:['The last knock','Watch the four knocks leave the bell.','The mountain sends its call.'],
 echo:['The last knock','Listen for the last knock coming back.','Three lights have found their reflections…'],
 listen:['The last knock','Which reflection came back late?','Touch a light in the lake. Ring the bell to play it again.'],
 saved:['Another dawn','The direction is saved. Take it to Eira at Northlight.','Record 07 · 19 Rainmoot, midnight']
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
  l.voice?.stop();l.stage=stage;l.at=now;l.clock=0;l.echo=false;l.wrong=0;l.refused=0;
  l.voice=stage==='listen'?hear?.('mountain-send-b'):stage==='quiet'?hear?.('reef-response'):null;
 }
 let elapsed=soundTime(l,now);
 if(stage==='listen'&&!l.echo&&elapsed>=2620){
  l.voice?.stop();l.echo=true;l.at=now;l.clock=0;elapsed=0;l.voice=hear?.('mountain-reply-b');
 }
 const view=stage==='listen'?(!l.echo?'send':elapsed<2480?'echo':'listen'):stage;
 const [title,hint,status]=stages[view];
 Object.assign(m,{mode:'crown',region:'Northlight  ·  Signal Crown',title,hint,status:l.refused>now?l.reason:l.wrong>now?l.miss.startsWith('call')?'That was the call. Look below it for the late answer.':'That reflection is right under its star. Look for one that drifted.':status,stage,view,receiver:l,o,angle:o.angle,shift:o.filter,actions:stage==='saved'?['exit']:[]});
}
export function pointArm(m,p){
 const {x,y,r}=m.dial;
 if(Math.hypot(p.x-x,p.y-y)<r*.17)return m.o.angle;
 return (Math.atan2(p.x-x,y-p.y)/D+360)%360;
}
// Work in dial coordinates. The same sockets are used in the 3D mount,
// its fallback, the touch surface and the keyboard control list.
const plate=['plate=reef','plate=ridge'];
const socket=i=>(i-1)*.632;
function refuse(l,now,reason){
 l.reason=reason;l.refused=now+1900;
}
export function crownMotion(m,g,p){
 if(g.stage!==m.stage)return;
 if(g.k.startsWith('carry/')){
  const {x,y,r}=m.dial;
  g.u=(p.x-x)/r;g.v=(p.y-y)/r;
  return;
 }
 if(m.stage==='quiet'&&g.k==='slide')g.shift=Math.min(2,Math.max(0,m.o.filter+(p.x-g.sx)/(m.dial.r*.165)));
 if(m.stage==='point'&&g.k!=='none')g.angle=pointArm(m,p);
}
export function strikeCrown(m,k,fire,cue,now,g){
 const l=m.receiver;
 if(!l||g&&g.stage!==m.stage)return;
 if(k.startsWith('carry/')){
  const i=Number(k.slice(6));
  if(!plate[i]||m.o.plates.includes(keys[i]))return;
  if((i===0?'wave':'ridge')!==m.stage){
   refuse(l,now,'The peaks stay cold. Water is stirring in the basin.');
   return;
  }
  if(g?.moved&&!(Math.hypot(g.u-socket(i),g.v-1.295)<=Math.max(.35,24/m.dial.r))){
   refuse(l,now,'The key slipped free. Match its shape to the mark below.');
   return;
  }
  k=plate[i];
 }
 if(k==='wake')k='plate=reef';
 switch(m.stage){
 case 'wave':if(k==='plate=reef')fire(k);break;
 case 'quiet':
  if(k!=='slide')return;
  if(!g?.moved||Math.abs(g.shift-1)<=.6)fire('filter=1');
  else if(g?.moved)cue('heights-mechanism');
  break;
 case 'ridge':if(k==='plate=ridge')fire(k);break;
 case 'point':{
  const a=g?.angle??(k==='left'?m.angle-15:k==='right'?m.angle+15:k==='beacon'?l.goal:null);
  if(a==null)return;
  // A drag changes the local fork immediately. Only commit one turn on release.
  const value=angleDistance(a,l.goal)<=6?l.goal:(Math.round(a)+360)%360;
  fire('aim='+value);break;
 }
 case 'strike':if(k==='plate=response')fire(k);break;
 case 'listen':
  if(k==='replay'){l.stage='';return}
  if(m.view!=='listen')return;
  if(k.startsWith('call')||k.startsWith('still')){l.miss=k;l.wrong=now+3000;cue('heights-mechanism')}
  if(k==='reply')fire('answer='+RETURN_SAMPLES[1].at(-1));
  break;
 }
}
export function displayCrown(m,w,h,g,now,quiet,cue){
 m.dial=layout(w,h);
 const l=m.receiver;
 m.age=quiet?1e4:now-l.at;
 m.quiet=quiet;
 m.shift=g?.shift??m.o.filter;
 m.angle=g?.angle??m.o.angle;
 const tick=m.view==='send'||m.view==='echo'?Math.floor((soundTime(l,now))/250):-1;
 m.tick=tick;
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
 const active={wave:0,quiet:0,ridge:1,point:1,strike:2,listen:2}[stage];
 for(let i=0;i<3;i++){
  const u=socket(i),v=m.o.plates.includes(keys[i])?1.199:1.295;
  const on=i===active,done=m.o.plates.includes(keys[i]),col=on?snow:done?ice:'#caaf89';
  if(!live)ink(u,v,.18,night,gold);
  if(on){
   glow(u,v,.31,'#ffd04799');
   ink(u,v,.162+.021*pulse,null,gold);
   firefly(...point(u,v-.18),r*.024,gold);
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
  }else{
   path([[-.073,.031],[-.05,0],[-.045,-.043],[0,-.061],[.045,-.043],[.05,0],[.073,.031],[-.073,.031]].map(([a,b])=>[a+u,b+v]),col,.016);
   ink(u,v+.059,.018,col);ink(u,v-.079,.014,col);
  }
  if(on&&['wave','ridge','strike','listen'].includes(stage)){
   if(view!=='send'&&view!=='echo')pick(stage==='listen'?'replay':'plate='+keys[i],u,v,.52,.43,['Fit the wave key','Fit the mountain key','Play call and answer'][i]);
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
   const d=(m.shift-1)*.168;
   path([[-.61,0],[.61,0]],night,.113);
   path([[d-.485,0],[d+.485,0]],'#916034',.075);
   for(const n of LOCAL_SAMPLE){
    const u=(n-4)*.105;
    ink(u,0,.067,night,gold,.016);
    glow(u+d,0,.08,'#79ffeecc');ink(u+d,0,.041,ice,snow);
   }
   const dir=m.o.filter===2?-1:1;
   for(const j of [0,1]){
    const u=d+dir*(.131*j+.05*pulse);
    path([[u-dir*.051,.157],[u,.20],[u-dir*.051,.243]],snow,.017);
   }
   pick('slide',0,0,1.46,.55,'Slide the pearls into the rings');
  }else{
   glow(0,0,.24,'#8affff72');
  }
 }else if(['point','ridge','strike'].includes(stage)){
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
    fade(px,py,size*.70,'#093240cd');
    c.drawImage(icon,px-size/2,py-size/2,size,size);
    hit(k,X,Y,size,size,i?'Mountain key from your pack':'Wave key from your pack');
   }else if(!i){
    // The marked sockets also work independently of the artwork.
    ink(0,0,.048,snow);pick('wake',0,0,.5,.5,'Wake the Crown');
   }
  }
 }
}
