import {AVEN_RADIUS as R} from '../planet-physics.mjs';
// Shared physical geography. All distances are metres on Little World's sphere.
import {coastPoint} from '../coast-data.mjs';
import {MOUNTAIN_ANCHOR} from '../../story/chapter-two/heights/heights-layout.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function landscapeBasis(n){const forward=norm(add([0,0,-1],mul(n,n[2])));return {forward,right:norm(cross(forward,n))};}
const bases=new WeakMap();function basisFor(n){let b=bases.get(n);if(!b){b=landscapeBasis(n);bases.set(n,b);}return b;}
export function landscapePoint(n,x,z){const b=basisFor(n);return norm(add(mul(n,R),add(mul(b.right,x),mul(b.forward,z))));}
export function landscapeLocal(n,anchor){const b=basisFor(anchor),d=mul(add(n,mul(anchor,-1)),R);return {x:dot(d,b.right),z:dot(d,b.forward),distance:Math.hypot(...d)};}
export const DEEP_REEF=coastPoint(.6,-100),HIGH_MOUNTAIN=MOUNTAIN_ANCHOR;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// A continuous route through the massif, rather than a vertical peak around a platform.
export const MOUNTAIN_TRAIL=[[16,12,14],[29,5,19],[37,-12,29],[24,-22,35],[6,-30,42],[-12,-43,49],[-3,-58,58],[16,-66,68],[28,-55,75]];
export function landscapeSurface(n,base){
 if(dot(n,DEEP_REEF)>1-.5*(62/R)**2){const d=landscapeLocal(n,DEEP_REEF);
  const bowl=smooth((62-d.distance)/34),h=-43+Math.sin(d.x*.12)*1.3+Math.cos(d.z*.15)*.8;base=Math.min(base,base*(1-bowl)+h*bowl);
  // The cavern has a level tangent floor, with a broad ramp through each open end.
  const edge=Math.max(Math.abs(d.x)-15,Math.abs(d.z)-21),a=smooth((11-edge)/11),flat=(R-43)/dot(n,DEEP_REEF)-R;base=base*(1-a)+flat*a;
 }
 if(dot(n,HIGH_MOUNTAIN)>1-.5*(119/R)**2){const m=landscapeLocal(n,HIGH_MOUNTAIN);m.x/=dot(n,HIGH_MOUNTAIN);m.z/=dot(n,HIGH_MOUNTAIN);
  const bell=(x,z,r,h)=>h*Math.exp(-((m.x-x)**2+(m.z-z)**2)/(r*r));
  let target=Math.max(base,8+bell(27,-56,34,66)+bell(-24,-57,25,24),8+bell(-28,-78,24,59));
  // Grade the switchbacks into the hillside; wide enough to walk and turn on mobile.
  let best=Infinity,route=base,weight=0,sum=0;for(let i=1;i<MOUNTAIN_TRAIL.length;i++){const a=MOUNTAIN_TRAIL[i-1],b=MOUNTAIN_TRAIL[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((m.x-a[0])*dx+(m.z-a[1])*dz)/(dx*dx+dz*dz))),dist=Math.hypot(m.x-a[0]-dx*t,m.z-a[1]-dz*t);const w=smooth((8-dist)/8)**3;weight+=w;sum+=w*(a[2]+(b[2]-a[2])*t);if(dist<best){best=dist;route=a[2]+(b[2]-a[2])*t;}}
  if(weight>0)route=sum/weight;
  const grade=smooth((8-best)/4);target=target*(1-grade)+route*grade;
  // Keep the established resonator gallery and its approach at their original elevation.
  const gallery=Math.max(Math.abs(m.x)-11,Math.abs(m.z+1)-17),preserve=smooth(gallery/14)
   *smooth((Math.hypot(m.x+34.58,m.z+35.4)-4)/13)
   *smooth((Math.hypot(m.x+40.57,m.z+59.05)-5)/14);
  base=base+(target-base)*preserve*smooth((119-m.distance)/20);
 }
 return base;
}
// Vault and walls use these same dimensions in Blender and in the authority.
export const CAVERN={halfWidth:15,halfLength:21,floor:-43,wall:4.5,roofThickness:3};
export function cavernVaultHeight(x,z){return 10+7*Math.cos(Math.min(1,Math.abs(x)/15)*Math.PI/2)+.35*Math.cos(z*.3);}
export function cavernRoof(n){const q=landscapeLocal(n,DEEP_REEF),correction=dot(n,DEEP_REEF);let bottom=-28;for(let i=0;i<5;i++){const k=(R+bottom)/R,x=q.x*k,z=q.z*k;if(Math.abs(x)>17.4||Math.abs(z)>21)return null;bottom=(R-43+cavernVaultHeight(x,z))/correction-R;}return {bottom,top:bottom+3/correction};}
export function cavernBlocked(n,altitude){const q=landscapeLocal(n,DEEP_REEF),k=(R+altitude)/R,x=q.x*k,z=q.z*k,y=(R+altitude)*dot(n,DEEP_REEF)-R;return Math.abs(x)>15&&Math.abs(x)<19.5&&Math.abs(z)<21&&y>-47&&y< -43+cavernVaultHeight(x,z)+3;}
export const LANDSCAPE_SITES=[
 ['kelp-observation','The kelp passage','plants',DEEP_REEF,-19,35,'kelp','Fronds bend with the water. Swim through the spaces between their holdfasts; the smaller fish shelter on the quiet side.'],
 ['anemone-observation','Tide anemones','plants',DEEP_REEF,23,21,'anemone','The tentacles draw in when you approach and open again when you give them room. A small garden with its own sense of distance.'],
 ['ray-observation','Sandwing feeding ground','wildlife',DEEP_REEF,-38,7,'ray','Sandwings skim the sand, lifting their broad fins to turn. They give a moving swimmer room and return to the feeding ground.'],
 ['lanternfish-observation','The lanternfish vault','wildlife',DEEP_REEF,0,0,'lanternfish','With the lantern lowered, scattered lights become a shoal. Their luminous bellies gather close; a bright lamp sends them towards the edges of the vault.'],
 ['jelly-observation','Moonbell chimney','wildlife',DEEP_REEF,0,-30,'jelly','Moonbells pulse beyond the far mouth of the cavern. A narrow stream of rising water carries you gently upwards; swim down or sideways to leave it.'],
 ['lamp-rest-observation','A lamp rest in the dark','places',DEEP_REEF,-10,-12,'lamp-rest','A worn lamp hook, a repaired strap and three shallow strokes on the stone. The same little repair appears in Rowan’s coast sketch. Someone stayed here long enough to watch.'],
 ['mountain-garden-observation','The sheltered alpine garden','plants',HIGH_MOUNTAIN,29,5,'alpine','Small flowers grow behind the stones. On the exposed side the grass bends flat; in the hollow the stems barely move.'],
 ['mountain-echo-observation','The answering ledge','places',HIGH_MOUNTAIN,6,-30,'echo','One soft call returns from across the cleft, followed by a quieter reply. The mountain has more than one wall to answer from.'],
 ['mountain-birds-observation','Cloudpetrel saddle','wildlife',HIGH_MOUNTAIN,-12,-43,'petrel','Cloudpetrels rise along the warm face of the mountain and glide back to the sheltered saddle. Stand quietly and watch them return.'],
 ['mountain-rest-observation','The traveller’s shelter','places',HIGH_MOUNTAIN,-3,-58,'shelter','A low windbreak, a lamp peg and a patched blue length of cloth. The repair knot matches the one at the coast. From here the old instruments lie far below.'],
 ['mountain-summit-observation','The long view','places',HIGH_MOUNTAIN,28,-55,'summit','Sea, ridge and stone lie in one view. Rowan’s route makes more sense from up here: the journey followed places where someone could pause and look.']
].map(([id,name,category,anchor,x,z,model,description])=>({id,name,category,anchor,x,z,model,description,region:anchor===HIGH_MOUNTAIN?'ember':'tideglass',normal:landscapePoint(anchor,x,z)}));
export function landscapeResponse(model,{lanternOn=false,speed=0,distance=99,time=0}={}){return {schoolRadius:model==='lanternfish'?(lanternOn?10:4)+Math.min(4,speed):4,openness:model==='anemone'?smooth((distance-2)/3):1,wing:Math.sin(time*1.7),quiet:speed<.5&&!lanternOn};}

export function livingLift(n,altitude){const q=landscapeLocal(n,landscapePoint(DEEP_REEF,0,-30)),r=Math.hypot(q.x,q.z);return altitude< -3&&altitude> -44?1.4*smooth((5-r)/2)*smooth((-3-altitude)/6):0;}
