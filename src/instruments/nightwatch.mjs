// NEON 10. Eye relief and the framing slip are local. Only the existing
// ordered sky actions can write a trace or add a page to the expedition.
import {CONSTELLATIONS,STAR_NAMES,projectStar} from '../story/chapter-one/astronomy.mjs';
import {bodyVisibility,celestialDirection} from '../world/celestial-model.mjs';
import {centreScope} from '../story/chapter-one/scope-controls.mjs';
import {campNearby} from '../backpack/campsite.mjs';

export function watchState(){
 return {wide:false,found:false,view:'',last:0,ink:0};
}
export function prepareWatch(m,watch,s,id,night,t){
 const p=s.players[id],records=s.secrets.constellations;
 const c=CONSTELLATIONS.find(g=>m.sources.get('skyPattern:'+g.id)?.getAttribute('aria-pressed')==='true')||CONSTELLATIONS[0];
 const trace=s.secrets.traces[id],done=records.includes(c.id);
 const step=done?5:trace?.id===c.id?trace.step:0;
 const whole=c.stars.every(star=>bodyVisibility(star.id,s.time,p.position).centreVisible);
 const atCamp=Object.keys(s.players).some(owner=>campNearby(s,id,owner));
 if(watch.view!==c.id){
  watch.wide=false;watch.view=c.id;watch.last=step;watch.ink=0;
 }
 if(step===5&&watch.last===4)watch.ink=t;
 if(step!==watch.last)watch.changed=t;
 watch.last=step;
 const slip=night&&whole&&step===2&&c.id==='lantern'&&!watch.found;
 const wide=watch.wide&&night;
 const active=m.stars.find(n=>n.dataset.star===c.id+':'+step);
 const out=!active||Math.hypot(parseFloat(active.style.left)-50,parseFloat(active.style.top)-50)>48;
 const ready=night&&whole&&p.scoping;
 const next=CONSTELLATIONS.find(g=>!records.includes(g.id));
 const w=m.watch={c,step,wide,slip,done,records,night,whole,ready,atCamp,ink:watch.ink,changed:watch.changed};
 if(wide){
  // Same observer, one wider sight line. Never draw through the planet.
  const centre=centreScope(CONSTELLATIONS[1],p.position).centre;
  w.groups=CONSTELLATIONS.map(group=>({
   group,known:records.includes(group.id),active:group===c,
   positions:group.stars.map(star=>bodyVisibility(star.id,s.time,p.position).centreVisible?
    projectStar(celestialDirection(star.id,s.time,p.position),centre,.53):null)
  }));
 }
 m.title=wide?'The open sky':c.name;
 m.region=night?(atCamp?'Night watch   ·   At camp':'Night watch   ·   Safa’s glass'):'Daylight';
 m.hint=!night?'The stars fade in daylight. Wait until night at your tent.':
  !whole?'Part of the pattern is below the horizon. Try the Sunstone terrace.':
  !p.scoping?'Raise the glass to start tracing.':
  slip?(wide?'Find the white star beyond the blue shoulder. Touch it to aim.':'The white crown slipped past the rim. Lower the glass to find it.'):
  wide?(done?(next?'Follow another shape or return to your sketch.':'The Lantern, the Wing, the Gate. Three shapes to carry into daylight.'):'Touch the bright point to bring it into focus.'):
  done?(next?'A silver thread, now in charcoal. Look for '+next.name.toLowerCase()+'.':'All three shapes are in your journal. Lower the glass to see them together.'):
  out?'Drag the sky to find the next star or centre the lens.':
  step?'Touch the '+STAR_NAMES[step].toLowerCase()+' to carry the thread.':'Touch the amber seed to begin the line.';
 m.status=!night||done?records.length+' of 3 patterns in the journal':!whole?'Some stars are out of sight':step+' of 5  ·  '+STAR_NAMES[step];
 m.actions=[!night?'exit':!whole?'track:sunstone':!p.scoping?'tool:telescope':wide?'raiseGlass':out&&!done&&!slip?'scopeCentre:':'lowerGlass',
  'scopeMode:bodies'];
 if(wide&&done&&!next)m.actions=['notes','raiseGlass'];

}
export function watchAction(k,watch,fire){
 if(k==='lowerGlass'){watch.wide=true;return true}
 if(k==='raiseGlass'){
  watch.wide=false;if(watch.view==='lantern'&&watch.last===2)watch.found=true;fire('scopeCentre:');return true;
 }
 if(k==='notes'){fire('tool:journal');return true}
 if(k.startsWith('skyPattern:')||k.startsWith('scopeMode:'))watch.wide=false;
 return false;
}
export function paintWatch(ctx,m,W,H,t,{hit,circ,line,fade,sparkle,image,draw,lens}){
 const mid=W/2,cy=H/2,r=Math.min(W*.49,H*.49,356),w=m.watch;
 const frame=image('ocular');
 function star(x,y,col,next,scale){
  const pulse=next?1+.11*Math.sin(t*.004):1;
  if(next){
   fade(x,y,scale*6,col+'99');
   circ(x,y,scale*1.84*pulse,null,'#fff5c997',1.2);
  }
  sparkle(x,y,scale*pulse,col);circ(x,y,scale*.24,'#fffdf4');
 }
 function thread(points,count,progress=1){
  ctx.save();ctx.shadowBlur=7;ctx.shadowColor='#b6ebff';
  for(let i=1;i<count;i++){
   const a=points[i-1],b=points[i];if(!a||!b)continue;
   const f=i===count-1?progress:1;
   line([a,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]],'#d4f6ff',1.6);
  }
  ctx.restore();
 }
 if(w?.wide){
  const span=Math.min(W*1.62,H*1.17,1030);
  for(const g of w.groups){
   const points=g.positions.map(p=>p&&[mid+(p.x-50)*span/100,cy+(p.y-50)*span/100]);
   thread(points,g.known?5:g.active?w.step:0);
   for(let i=0;i<points.length;i++){
    if(!points[i])continue;
    const [x,y]=points[i],next=g.active&&w.step===i;
    star(x,y,g.group.stars[i].color,next,next?9:g.active||g.known?5:2.8);
    if(next)hit('raiseGlass',x,y,52,52,'Aim at '+STAR_NAMES[i]);
   }
   if(!g.active&&points[2])hit('skyPattern:'+g.group.id,...points[2],60,48,'View '+g.group.name);
  }
  return;
 }
 ctx.save();ctx.shadowBlur=r*.11;ctx.shadowColor='#020912';circ(mid,cy,r*.97,'#0b1122');ctx.restore();
 if(m.screen)lens(m.screen,mid,cy,1.62*r,1.62*r);
 else if(w){
  ctx.save();
  circ(mid,cy,r*.81,'#071734');ctx.clip();
  const cloud=image('river-of-stars');
  if(cloud){
   ctx.globalAlpha=w.night ? .63 : .21;
   draw(cloud,mid,cy,5*r,1.67*r);ctx.globalAlpha=1;
  }
  const grad=ctx.createRadialGradient(mid,cy,r*.07,mid,cy,r*.82);
  grad.addColorStop(0,w.night?'#0c224666':'#dfab73');grad.addColorStop(.7,w.night?'#07103995':'#5986a1');grad.addColorStop(1,'#011027ef');
  circ(mid,cy,r,grad);
  if(w.night){
   const points=[],buttons=[],delta=w.slip?Math.min(1,t?Math.max(0,(t-w.changed)/480):1):0;
   const dx=delta*delta*(3-2*delta)*.44*r;
   const progress=t&&w.changed?Math.min(1,Math.max(0,(t-w.changed)/340)):1;
   for(const b of m.stars){
    const i=b.dataset.star?Number(b.dataset.star.split(':')[1]):5;
    points[i]=[mid+(parseFloat(b.style.left)-50)*r*.0159+dx,cy+(parseFloat(b.style.top)-50)*r*.0159];buttons[i]=b;
   }
   thread(points,w.step,progress);
   // Give the indicated star priority where touch targets overlap.
   let current;
   points.forEach(([x,y],i)=>{
    const b=buttons[i],next=i===w.step&&w.ready&&!w.slip;
    if(Math.hypot(x-mid,y-cy)>r*.79)return;
    star(x,y,b.style.getPropertyValue('--star-color')||'#ffecab',next,next?10:i<w.step?7:5);
    if((w.ready&&!w.slip&&!w.done&&i>=w.step)||i===5){
     const size=next?48:44;
     const target=[i===5?'planet:':'star:'+b.dataset.star,x,y,size,size,b.title||'Aster'];
     if(next)current=target;else hit(...target);
    }
   });
   if(current)hit(...current);
   if(w.slip)fade(mid+r*.79,cy,r*.24,'#ebfaffc9');
  }
  ctx.restore();
 }
 if(frame)draw(frame,mid,cy,2*r,2*r);else circ(mid,cy,r*.9,null,'#dda347',r*.18);
 if(w?.done&&w.ink&&t&&t-w.ink<2250){
  const age=t-w.ink,f=Math.min(1,age/340,(2250-age)/360),size=r*.93;
  ctx.save();ctx.translate(mid,cy+(1-f)*r*.38);ctx.rotate(-.08);
  ctx.globalAlpha=f;
  draw(image('nightleaf'),0,0,size*1.45,size);
  ctx.beginPath();ctx.rect(-size/2,-size/2,size,size*Math.min(1,age/1010));ctx.clip();
  draw(image('charcoal-'+w.c.id),0,0,size,size);
  ctx.restore();
 }
}

