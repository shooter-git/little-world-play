import {AVEN_RADIUS as R} from './planet-physics.mjs';
// Authored shoreline features in existing world units. Independent of rendering.
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);},ll=(a,b)=>[Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];
const shell=ll(-.55,-.7),reef=ll(0,-2),side=norm([shell[1]*reef[2]-shell[2]*reef[1],shell[2]*reef[0]-shell[0]*reef[2],shell[0]*reef[1]-shell[1]*reef[0]]);
// Distance along the original painted channel. Keep the marina, shallow
// net beds and buoy spacing at their surveyed distances from either shore.
// Stretch the open passage around the island chain. The same function
// locates the physical basins, markers, current sensors and dive sites.
const span=Math.acos(shell.reduce((v,x,i)=>v+x*reef[i],0)),sn=Math.sin(span),cs=Math.cos(span);
const bearing=reef.map((x,i)=>(x-cs*shell[i])/sn);
export function coastPoint(t,lateral=0){
 const x=1-t+t*cs,y=t*sn,angle=Math.atan2(y,x);
 const a=(240*angle+(R-240)*span*Math.max(0,Math.min(1,(t-.32)/.31)))/R;
 const u=R*Math.cos(a),v=R*Math.sin(a),w=lateral/Math.hypot(x,y);
 return norm(shell.map((q,i)=>q*u+bearing[i]*v+side[i]*w));
}
const bowl=(t,side,radius,height)=>({normal:coastPoint(t,side),radius,height});
export const COAST={cove:coastPoint(.22),launch:coastPoint(.17),bench:coastPoint(.12),markers:[coastPoint(.235,-6),coastPoint(.32,5)],arch:coastPoint(.48),beach:coastPoint(.48,37),reef:coastPoint(.76,-19),landing:coastPoint(.82),centre:coastPoint(.5)};
const channel=[bowl(.22,0,38,-3.8),bowl(.35,0,38,-4.8),bowl(.49,0,39,-5.5),bowl(.63,0,35,-6),bowl(.76,0,32,-5)];
// Ensure the widened passage stays navigable even at its outer bends.
for(let i=1;i<14;i++)channel.push(bowl(.32+.31*i/14,0,30,-5.5));
const islands=[bowl(.35,40,18,5),bowl(.48,37,23,4),bowl(.61,-41,18,5.5),bowl(.68,38,19,3.4)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function coastalSurface(n,height){
 if(dot(n,COAST.centre)<.68)return height;
 // Leave the settlement cores and their existing buildings/work sites intact.
 const shellDistance=Math.sqrt(Math.max(0,2-2*dot(n,shell)))*R,reefDistance=Math.sqrt(Math.max(0,2-2*dot(n,reef)))*R;
 const protect=smooth((Math.min(shellDistance,reefDistance)-46)/22);if(!protect)return height;
 let h=height;
 for(const b of channel){const d=Math.sqrt(Math.max(0,2-2*dot(n,b.normal)))*R;if(d>b.radius*1.65)continue;const blend=1-smooth((d-b.radius*.66)/b.radius);h=Math.min(h,h+(b.height-h)*blend);}
 for(const b of islands){const d=Math.sqrt(Math.max(0,2-2*dot(n,b.normal)))*R;if(d>b.radius*1.4)continue;const t=Math.max(0,1-d/(b.radius*1.4));h=Math.max(h,-5+(b.height+5)*smooth(t));}
 return height+(h-height)*protect;
}
