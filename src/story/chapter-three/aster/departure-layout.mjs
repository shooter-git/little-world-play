import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
const add=(a,b)=>a.map((n,i)=>n+b[i]),mul=(a,s)=>a.map(n=>n*s),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ll=(a,b)=>[Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];
function offset(n,x,z){const f=unit(add([0,0,-1],mul(n,n[2]))),r=unit(cross(f,n));return unit(add(mul(n,R),add(mul(r,x),mul(f,z))));}
export const DEPARTURE_SITES=[
 {id:'departure-yard',name:'The old service yard',model:'journey-yard',normal:offset(ll(-.65,-3),42,-95),region:'ember',half:[12,10]},
 {id:'departure-tidal',name:'The flooded works',model:'tidal-works',normal:offset(ll(0,-2),42,-95),region:'tideglass',half:[9,14]},
 {id:'departure-ridge',name:'The high test station',model:'ridge-station',normal:offset(offset(ll(-.65,-3),58,44),-24.34173924,-79.34827232),region:'ember',half:[8,6]}
];
let bases;
export function departureSurface(n,base,sampleOriginal){
 bases??=DEPARTURE_SITES.map(p=>({...p,height:sampleOriginal(p.normal)}));
 for(const p of bases){if(dot(n,p.normal)<.98)continue;const d=mul(add(n,mul(p.normal,-1)),R),f=unit(add([0,0,-1],mul(p.normal,p.normal[2]))),r=unit(cross(f,p.normal)),edge=Math.max(Math.abs(dot(d,r))-p.half[0],Math.abs(dot(d,f))-p.half[1]);if(edge>=7)continue;let blend=Math.max(0,Math.min(1,1-edge/7));blend=blend*blend*(3-2*blend);base=base*(1-blend)+((R+p.height)/dot(n,p.normal)-R)*blend;}
 return base;
}
