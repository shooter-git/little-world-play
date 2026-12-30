// Presentation only. Server state, collision and shared progress remain authoritative.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function tangent(v,n){
 const d=dot(v,n);
 return unit(v.map((x,i)=>x-d*n[i]));
}
// Turn along the short arc, including the exact half-turn where a linear
// blend would make the facing vector disappear for a frame.
function steer(from,to,t,up){
 const a=up?tangent(from,up):from,b=up?tangent(to,up):to;
 const axis=cross(a,b),cos=dot(a,b),sin=Math.hypot(...axis);
 if(sin<1e-6&&cos>0)return a;
 if(sin<1e-6&&!up)up=unit(cross(a,Math.abs(a[1])<.9?[0,1,0]:[1,0,0]));
 const side=cross(sin<1e-6?up:unit(axis),a),angle=Math.atan2(sin,cos)*t;
 return unit(a.map((x,i)=>x*Math.cos(angle)+side[i]*Math.sin(angle)));
}
// Monotone Hermite segments match velocity on arrival and departure. Limit
// both slopes at abrupt stops and sharp corners to avoid overshooting walls.
function path(a,b,t,seconds){
 return a.position.map((x,i)=>{
  const d=b.position[i]-x;
  if(Math.abs(d)<1e-8)return x;
  const slope=v=>Math.max(0,Math.min(1.5,v[i]*seconds/d));
  const u=1-t;
  return x+d*t*(t*(3-2*t)+u*(u*slope(a.velocity)-t*slope(b.velocity)));
 });
}
function snapshot(p){
 return {...p,...(p.parts?.length?{parts:p.parts.map(v=>({...v,position:v.position.slice(),velocity:v.velocity.slice()}))}:{}),...(p.sail?{sail:{...p.sail}}:{}),position:p.position.slice(),velocity:p.velocity.slice(),heading:p.heading.slice(),normal:p.normal?.slice()};
}
export function createRemoteMotion({flight=false}={}){
 let samples=[],clock=null,epoch='',interval=.2,jitter=0,latency=.3;
 return {
  update(player,stamp,dt){
   if(!stamp||!Number.isFinite(stamp.time))return player;
   if(stamp.epoch===epoch&&samples.length&&stamp.time<samples.at(-1).time)player=samples.at(-1).player;
   const last=samples.at(-1),x=player.position,y=last?.player.position,jump=last&&Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])>(flight?90:25);
   if(epoch!==stamp.epoch||jump||(flight&&last&&(last.player.world!==player.world||last.player.mode!==player.mode))||clock===null||stamp.time-clock>1){samples.length=0;clock=stamp.time-.3;epoch=stamp.epoch;interval=.2;jitter=0;latency=.3;}
   if(!samples.length||stamp.time>samples.at(-1).time){if(samples.length){
     const gap=stamp.time-last.time;
     jitter+=.18*(Math.abs(gap-interval)-jitter);interval+=.12*(gap-interval);
     latency=Math.max(.12,Math.min(.40,interval*1.5+jitter*.9));
    }
    samples.push({time:stamp.time,player:snapshot(player)});if(samples.length>16)samples.shift();}
   // Bound coasting through stalled connections and gently rebuild the buffer.
   const lag=samples.at(-1).time-clock,rate=lag<Math.max(.055,latency-.20)?.85:lag>latency+.08?1.08:1;
   // Never coast past an airborne board sample. Otherwise a missing packet
   // can make the next frame drop through part of the descent in one tick.
   const newest=samples.at(-1),coast=!flight&&newest.player.sail?.hop>0?0:.15;
   clock=Math.min(newest.time+coast,clock+Math.max(0,Math.min(.1,dt))*rate);
   while(samples.length>2&&samples[1].time<clock-latency)samples.shift();
   const first=samples[0],latest=samples.at(-1);
   if(clock<=first.time)return first.player;
   for(let i=1;i<samples.length;i++)if(samples[i].time>=clock){
    const a=samples[i-1],b=samples[i],t=(clock-a.time)/(b.time-a.time),position=path(a.player,b.player,t,b.time-a.time),normal=unit(position);
    const heading=steer(a.player.heading,b.player.heading,t,flight?null:normal);
    const shown={...a.player,position,normal,heading,velocity:mix(a.player.velocity,b.player.velocity,t)};
    const x=a.player.parts?.[0],y=b.player.parts?.[0];
    if(flight&&x&&x.id===y?.id){
     const segment={...x,position:path(x,y,t,b.time-a.time),velocity:mix(x.velocity,y.velocity,t)};
     if(x.age!=null&&y.age!=null)segment.age=x.age+t*(y.age-x.age);
     if(x.fill!=null&&y.fill!=null)segment.fill=x.fill+t*(y.fill-x.fill);
     shown.parts=[segment];
    }
    // A hop is shorter than four server packets. Interpolate the rail and
    // body together. Never round a paused snapshot into a second landing.
    if(!flight&&a.player.sail?.active&&b.player.sail?.active){
     const u=a.player.sail,v=b.player.sail,s=shown.sail={...u};
     s.hop=u.hop+(v.hop-u.hop)*t;s.lift=u.lift+(v.lift-u.lift)*t;
     s.bank=u.bank+(v.bank-u.bank)*t;s.speed=u.speed+(v.speed-u.speed)*t;
    }
    return shown;
   }
   // A late packet can coast briefly, but a lost connection cannot move an avatar forever.
   const ahead=Math.min(.15,Math.max(0,clock-latest.time)),weight=ahead>.149999?0:1-ahead/.15;
   const position=latest.player.position.map((v,i)=>v+latest.player.velocity[i]*ahead*(1+weight)*.5);
   return {...latest.player,position,normal:unit(position),velocity:latest.player.velocity.map(v=>v*weight)};
  },
 };
}
