// Safa's blink comparator. Local wheel angle and viewed dates are rehearsal.
// Registration and the atlas are authoritative in observatory.mjs.
import {FRAME_IDS,INDEX_ANGLE} from '../chapter-two/observatory/observatory.mjs';
const rad=Math.PI/180;
const wrap=a=>(a%360+360)%360;
const delta=a=>wrap(a+180)-180;
const rotations={lantern:-22,wing:153,gate:232};
const tilt=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const names={lantern:'The Lantern',wing:'The Wing',gate:'The Gate'};
export function skyLayout(raw,frame,wide){
 // Same tangent projection and uniform plate scale on BOTH nights.
 const points=wide?[...raw.stars,...raw.marks.flat()]:raw.stars;
 const centre=i=>(Math.min(...points.map(p=>p[i]))+Math.max(...points.map(p=>p[i])))/2;
 const x=centre(0),y=centre(1),scale=.69/Math.max(...points.map(([u,v])=>Math.hypot(u-x,v-y)));
 const map=([u,v])=>tilt((u-x)*scale,(y-v)*scale,rotations[frame]*rad);
 return {stars:raw.stars.map(map),paths:raw.marks.map(pair=>pair.map(map))};
}
export function glassState(){
 return {fitting:{seat:0,turn:0,seated:false,pending:0},angle:0,seen:{},key:'',miss:-1,until:0,press:0,optic:null};
}
export function prepareGlass(m,o,local,screen,now){
 const keys=[...m.sources.keys()],selected=k=>m.sources.get(k)?.getAttribute('aria-pressed')==='true';
 const active=FRAME_IDS.find(k=>selected('obsFrame:'+k))||'lantern';
 const chart=screen?.sights;
 const view=!o.mount?'mount':!o.reference?'ridge':keys.some(k=>k.startsWith('register='))?'rings':'blink';
 const key=view+active;
 const plate=+selected('obsPlate:1');
 const complete=o.compared.includes(active),next=FRAME_IDS.find(f=>!o.compared.includes(f));
 if(key!==local.key||chart!==local.chart){
  if(local.key!==key){
   local.unfold=local.key==='rings'+active&&view==='blink'?now:0;
   local.near=local.unfold?local.layout.stars:null;
   local.angle=view==='ridge'?300:view==='blink'?INDEX_ANGLE[active]:0;
   local.miss=-1;local.until=0;local.key=key;local.press=0;local.pin=null;local.focus=false;
  }
  local.chart=chart;
  local.layout=chart?skyLayout(chart.raw,active,view==='blink'):null;
 }
 if(view==='blink'&&!m.optical)local.seen[active]=(local.seen[active]||0)|(1<<plate);
 const seen=local.seen[active]===3,charting=view==='rings';
 const compare=keys.filter(k=>k.startsWith('compare='));
 const ref=keys.filter(k=>k.startsWith('reference='));
 const wing=active==='wing'&&seen&&!complete,focus=active==='gate'&&local.focus&&!complete;
 const goal=focus?INDEX_ANGLE[active]:view==='ridge'?0:INDEX_ANGLE[active];
 Object.assign(m,{mode:'chart',glass:local,view,active,goal,plate,complete,seen,compare,next,
  register:charting?keys.find(k=>k.startsWith('register=')):ref[1],
  region:'Starglass Terrace',title:!o.reference?'The mountain sight':names[active],
  high:chart?.contrast,wing,focus,required:focus||charting||view==='ridge'});
 if(view==='mount'){
  const fit=local.fitting;
  m.title='The brass cradle';
  m.hint=fit.pending?'Locking the sight…':fit.seated?'Turn the red pin to the right.':'Slide your sight up into the cradle.';
  m.status=fit.pending?'':fit.seated?'A quarter turn, clockwise.':'Match the two red marks.';
  m.actions=fit.pending?[]:[fit.seated?'mount':'seat'];
 }else if(view==='ridge'){
  m.hint='Turn the rim to point the needle at the summit.';
  m.status='Drag the rim or tap either side to turn.';
 }else if(charting){
  m.hint='Turn the brass rim until every star sits in a ring.';
  m.status=now<local.until?'Keep turning until the rings catch.':'Drag around the glass or tap either side.';
 }else{
  m.hint=complete?next?(o.compared.length===1?'One light broke away. Does it move against another shape?':'Twice now. Try the last shape to rule out a flaw in the glass.'):'“Three shapes. One destination.”  — Rowan':
   !seen?'Press '+(plate?'18':'19')+' to see the other night.':'Which light moved? Touch it on the glass.';
  m.status=complete?next?'Observation saved  ·  '+o.compared.length+' of 3':'All three agree. Take the plates to Eira at Northlight.':
   now<local.until?local.miss<0?'Try the other night first.':'That star stayed still. Flip the dates to check.':'Rainmoot  '+(18+plate)+'  ·  '+(plate?'Second':'First')+' night';
  if(wing){
   m.hint=local.pin?'Touch the matching light on the other night.':'Join the two positions of the traveller.';
   if(now>=local.until)m.status=local.pin?'Or drag between both marks.':'Drag between the two lights or touch each one.';
  }
  if(focus){
   m.hint='Turn the rim until the two images become one.';
   m.status='Bring the distant light into focus.';
   m.register=local.focus;
  }
  if(complete){
   m.actions=next?['obsFrame:'+next]:keys.includes('obsLens:archive')?['obsLens:archive','exit']:['exit'];
   if(!next&&keys.includes('obsLens:archive'))m.status='Three sightings saved. Take them to Eira at Northlight.';
  }
 }
 if(m.optical){
  m.title='Through the sight';m.actions=['chart'];
  m.hint=m.screen?.nextElementSibling?.textContent?.replace(' · Ocean world within view.', ' — an ocean world.')||'Optical view';m.status=next?'Safa’s telescope':'Take the three observations to Eira at Northlight.';
 }
}
// Project from the front face of the sleeve, in the same local metres
// used by the field camera. The loose sight is nearer the viewer.
export function fittingScale(w,h){return Math.min(w/1.06,h/1.39,670)}
export function travel(ppm,seat){
 const left=1-seat;
 return ppm*.451*left*2.86/(2.86-.175*left);
}
export function fittingMotion(g,p,target){
 const {x,y,ppm}=target;
 if(g.k==='seat'){
  const d=travel(ppm,0);
  if(Math.abs(p.x-g.sx)>.55*d)return 0;
  const offset=Math.max(0,Math.min(d,d+p.y-g.sy));
  return 1-offset*2.86/(ppm*.451*2.86+offset*.175);
 }
 if(Math.hypot(p.x-x,p.y-y)<.077*ppm)g.rejected=true;
 if(g.rejected)return 0;
 const swept=Math.atan2(p.y-y,p.x-x)-Math.atan2(g.sy-y,g.sx-x);
 return Math.max(0,Math.min(1,Math.atan2(Math.sin(swept),Math.cos(swept))*2/Math.PI));
}
export function fitStep(fit,now,quiet){
 if(!fit.motion)return;
 const {key,from,start}=fit.motion;
 const a=quiet?1:Math.min(1,Math.max(0,(now-start)/(key==='seat'?280:320)));
 fit[key]=from+(1-from)*a*a*(3-2*a);
 if(a<1)return;
 fit.motion=null;
 if(key==='seat'){fit.seated=true;return 'seat'}
 fit.pending=now;
 return 'mount';
}
function drawFitting(m,w,h,t,g,{hit,circ,line}){
 const fit=m.glass.fitting,u=fittingScale(w,h),x=w*.5,y=h*.5-.105*u;
 const z=y+travel(u,fit.seat),a=fit.turn*Math.PI/2,R=.189*u;
 const px=x+R*Math.sin(a),py=z-R*Math.cos(a);
 // While streaming (or in a WebGL recovery) the same two targets work.
 if(!m.mount?.cradle){
  circ(x,y,.249*u,'#081630','#eca954',5);
  for(let i=0;i<3;i++){
   const b=i*2*Math.PI/3;
   circ(x+R*Math.sin(b),y-R*Math.cos(b),.033*u,i?'#132540':'#ed5a44','#fdd786',2);
  }
  circ(x,z,.176*u,'#133845','#ffce76',6);
  circ(x,z,.112*u,'#286675','#fee8af',2);
  for(const v of [-1,1])line([[x+v*.095*u,z],[x,z],[x,z+v*.095*u]],'#ffe2ad',1.6);
  circ(px,py,.031*u,'#ef4526','#ffdf9d',2);
 }
 if(fit.pending||fit.motion)return;
 const tint='#ffeab7',ink='#061a2b';
 if(!fit.seated){
  if(!g)for(const [c,n] of [[ink,6],[tint,2]]){
   const Y=y+.07*u+Math.sin(t*.005)*3;
   line([[x,Y+24],[x,Y]],c,n);
   line([[x-8,Y+9],[x,Y],[x+8,Y+9]],c,n);
  }
  hit('seat',x,z,Math.max(54,.49*u),Math.max(54,.49*u),'Slide the survey sight up to the red notch');
 }else{
  if(!g){
   const path=[];
   for(let i=0;i<=22;i++){
    const b=.23+.05*i;
    path.push([x+.31*u*Math.sin(b),y-.31*u*Math.cos(b)]);
   }
   const [X,Y]=path.at(-1);
   for(const [c,n] of [[ink,6],[tint,2.5]]){
    line(path,c,n);line([[X-10,Y-5],[X,Y],[X+5,Y-10]],c,n);
   }
  }
  hit('mount',px,py,Math.max(54,.21*u),Math.max(54,.21*u),'Twist the red pin clockwise to lock the sight');
 }
}
export function moveRim(g,p,m){
 const {x,y}=m.mount;
 const bearing=Math.atan2(p.y-y,p.x-x)/rad;
 if(Math.hypot(p.x-x,p.y-y)<14)return;
 g.angle=wrap(g.start+delta(bearing-g.pivot));
 m.glass.angle=g.angle;
}
export function indexRim(m,angle,fire,now){
 const a=wrap(angle),aligned=Math.abs(delta(a-m.goal))<=13;
 m.glass.angle=aligned?m.goal:a;
 m.glass.until=aligned?0:now+1400;
 if(aligned)fire(m.register);
 return aligned;
}
export function pressGlass(m,k,fire,now){
 const l=m.glass;
 if(k==='obsLens:archive'){fire(k);return}
 if(m.required&&(k==='rim'||k==='reverse')){
  const step=k==='reverse'?-1:1;
  indexRim(m,Math.round(l.angle/30)*30+30*step,fire,now);return;
 }
 if(k.startsWith('obsPlate:')){
  l.press=now;l.miss=-1;l.pin=null;l.until=0;fire(k);return;
 }
 if(m.wing&&k==='trail'){
  if(l.pin==='current')fire(l.moving);
  else l.pin='trail';
  l.until=0;return;
 }
 if(k.startsWith('compare=')||k.startsWith('fixed/')){
  if(!m.complete&&m.seen&&k===l.moving){
   l.until=0;
   if(m.wing){
    if(l.pin==='trail')fire(k);
    else l.pin='current';
   }else if(m.active==='gate'){
    l.focus=k;l.angle=wrap(m.goal-60);
   }else fire(k);
   return;
  }
  if(!m.complete&&m.seen&&k.startsWith('compare='))fire(k);
  l.until=now+2350;l.miss=m.seen?k:-1;
 }
}
export function linkGlass(g,p,m,fire){
 const l=m.glass;
 const to=g.k==='trail'?l.current:g.k===l.moving?l.other:null;
 if(!m.wing||!to)return false;
 if(Math.hypot(p.x-to[0],p.y-to[1])<29)fire(l.moving);
 else l.pin=g.k==='trail'?'trail':'current';
 return true;
}
export function paintGlass(c,m,w,h,t,g,{hit,fade,circ,line,type,sparkle,image,lens}){
 const l=m.glass,hardware=m.mount?.fallback?null:m.mount,ppm=hardware?.ppm||Math.min(w/2.16,h/2.36,375);
 const x=w*.5,y=h*.5-.083*ppm,r=.848*ppm;
 if(m.view==='mount'){drawFitting(m,w,h,t,g,{hit,circ,line});return}
 if(!hardware){
  const art=image('sounding/swifts');
  circ(x,y,r+4,'#08122c','#b97d43',5);
  if(art){c.save();circ(x,y,r);c.clip();c.drawImage(art,x-r,y-r,2*r,2*r);c.restore()}
 }
 const gold='#ffdc89',ivory='#fff6d6',ice='#79ffee';
 if(m.optical){lens(m.screen,x,y,r*1.47,r*1.47);return}
 if(m.high)circ(x,y,r*.765,'#000814');
 c.save();circ(x,y,r*.758);c.clip();
 for(let i=0;i<122;i++){
  const a=i*2.4,d=Math.sqrt((i+.5)/122)*r*.756;
  circ(x+d*Math.sin(a),y+d*Math.cos(a),i%9===1?1.12:.58,'#d5eeff83');
 }
 c.restore();
 const a=l.angle*rad;
 if(m.required){
  const turning=tilt(0,-.994*r,a),X=x+turning[0],Y=y+turning[1];
  fade(X,Y,24,'#ffb54991');circ(X,Y,6,gold,'#682311',2);
  hit('reverse',x-.57*r,y,1.14*r,2.25*r,'Turn the rim counterclockwise');
  hit('rim',x+.57*r,y,1.14*r,2.25*r,'Turn the rim clockwise');
  for(const sign of [-1,1]){
   const u=x+sign*1.085*r;
   line([[u-3*sign,y-6],[u+3*sign,y],[u-3*sign,y+6]],ivory,2.5);
  }
 }
 if(m.view==='ridge'){
  const pts=[[-.64,.17],[-.38,-.14],[-.27,-.09],[0,-.51],[.16,-.23],[.27,-.32],[.62,.17]];
  const poly=pts.map(([u,v])=>[x+u*r,y+v*r]);
  line(poly,gold,2.2);
  line([poly[2],[x-r*.38,y+r*.12]],gold,1.1);
  line([poly[4],[x+r*.24,y+r*.05]],gold,1.1);
  sparkle(x,y-.51*r,9,ivory);
  const u=x+r*.68*Math.sin(a),v=y-r*.68*Math.cos(a);
  line([[x,y],[u,v]],'#162944',8);line([[x,y],[u,v]],ice,3);
  circ(x,y,7,gold,'#702738',2);
  type('▲',x,y+.42*r,16,gold);
  return;
 }
 if(m.focus){
  // Two half images of the same object slide into phase as the rim turns.
  const error=delta(l.angle-m.goal);
  const shift=Math.sin(error*rad*.5)*r*.74;
  for(const sign of [-1,1]){
   const X=x+sign*shift;
   fade(X,y,r*.4,sign<0?'#5295ffc8':'#ffbd6998');
   circ(X,y,r*.18,sign<0?'#57dff080':'#ffb86c88',sign<0?ice:gold,1.6);
   sparkle(X,y,r*.068,ivory);
   c.beginPath();c.arc(X,y,r*.25,sign>0?-.8:Math.PI-.8,sign>0?.8:Math.PI+.8);
   c.strokeStyle=sign<0?ice:gold;c.lineWidth=2.5;c.stroke();
  }
  return;
 }
 const {stars,paths}=l.layout,align=m.view==='rings',offset=(l.angle-m.goal)*rad;
 const screen=([u,v])=>[x+u*r,y+v*r];
 // Relate the close chart to the wide field by pulling the same five stars
 // back to their measured positions. The dated plates themselves blink instantly.
 const pull=t&&l.unfold?Math.min(1,Math.max(0,(t-l.unfold)/440)):1;
 const f=pull*pull*(3-2*pull);
 const points=stars.map(([u,v],i)=>{
  if(f===1)return screen([u,v]);
  const [p,q]=l.near[i];
  return screen([p+(u-p)*f,q+(v-q)*f]);
 });
 const rings=stars.map(([u,v])=>screen(tilt(u,v,offset)));
 const same=([u,v],[p,q])=>Math.hypot(u-p,v-q)<.002;
 const trace=paths.map(pair=>pair[m.plate]);
 line(points,'#a4e6ff83',1.4);
 if(align){
  c.setLineDash([5,5]);line(rings,gold,1.7);c.setLineDash([]);
  for(const [X,Y] of rings)circ(X,Y,Math.min(r*.097,15),null,gold,2);
 }
 const twinkle=1+Math.sin(t*.003)*.075;
 for(const [i,[X,Y]] of points.entries()){
  if(!align&&f===1&&trace.some(p=>same(stars[i],p)))continue;
  sparkle(X,Y,align?8:5,ivory);
  if(!align&&!m.complete&&f===1){
   const k='fixed/'+i;
   if(l.miss===k&&l.until>performance.now())circ(X,Y,12,null,ice,2);
   hit(k,X,Y,26,26,'Reference star '+(i+1));
  }
 }
 if(align)return;
 if(f<1){
  for(const [X,Y] of points){
   fade(X,Y,27,ice+(Math.round(240*(1-f))).toString(16).padStart(2,'0'));
   circ(X,Y,4+f*14,null,'rgba(151,255,234,'+(1-f)+')',1.7);
  }
 }
 for(const [i,p] of trace.entries()){
  const [X,Y]=screen(p),k=m.compare[i],moved=!same(paths[i][0],paths[i][1]);
  if(f<1)continue;
  if(moved)l.moving=k;
  if(m.wing&&moved){
   const other=screen(paths[i][1-m.plate]),current=[X,Y];
   l.other=other;l.current=current;
   const from=g?.k==='trail'?other:g?.k===k?current:null;
   if(from&&g.moved){
    line([from,[g.x,g.y]],gold,2);
    fade(g.x,g.y,19,'#ffb348aa');
    sparkle(g.x,g.y,5,gold);
   }
   if(l.pin)circ(...(l.pin==='trail'?other:current),15,null,gold,2);
   sparkle(...other,7,ice);circ(...other,10,null,ice,1);
   hit('trail',...other,44,44,'Other night’s light');
  }
  if(m.complete&&moved){
   const [A,B]=paths[i].map(screen);
   line([A,B],gold,1.7);
   for(const [j,pos] of [A,B].entries())circ(...pos,10,null,j===m.plate?gold:ice,1.7);
  }
  if(!m.complete&&l.miss===k&&l.until>performance.now())circ(X,Y,16,null,ice,2);
  sparkle(X,Y,8*twinkle,ivory);
  if(m.complete&&moved&&!m.next&&m.sources.has('obsLens:archive'))hit('obsLens:archive',X,Y,48,48,'Look closer at the moving light');
  if(!m.complete)hit(k,X,Y,44,44,'Examine the bright light at '+Math.round((Math.atan2(p[0],-p[1])/rad+360)%360)+' degrees');
 }
 for(const i of [0,1]){
  const X=x+(i-.5)*1.04*ppm,Y=y+1.05*ppm,on=m.plate===i;
  if(!hardware)circ(X,Y,22,'#123340',gold,2);
  if(on){fade(X,Y,ppm*(.23+.12*(l.press&&t?Math.max(0,1-(t-l.press)/360):0)),'#66f7f984');line([[X-16,Y+12],[X+16,Y+12]],ice,2.5)}
  type(''+(18+i),X,Y-2,Math.min(18,ppm*.128),on?ice:ivory);
  hit('obsPlate:'+i,X,Y,Math.max(48,.55*ppm),44,'Rainmoot '+(18+i)+(on?', showing':''));
 }
}
