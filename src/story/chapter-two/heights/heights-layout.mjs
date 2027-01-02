import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
// Bounded geography shared by the client and the trusted simulation.
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ll=(a,b)=>[Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];
function offset(n,x,z){const f=norm(add([0,0,-1],mul(n,n[2]))),r=norm(cross(f,n));return norm(add(mul(n,R),add(mul(r,x),mul(f,z))));}
export const RIDGE_ANCHOR=offset(ll(0,.93),130,90),MOUNTAIN_ANCHOR=offset(ll(-.65,-3),58,44);
export const HEIGHTS_SITES=[
 ['ridge-approach','Copperwind sheltered saddle','clover',RIDGE_ANCHOR,'saddle',-29,8],
 ['ridge-screen','Survey wind screen','clover',RIDGE_ANCHOR,'screen',-12,0],
 ['ridge-survey','High survey terrace','clover',RIDGE_ANCHOR,'survey',0,0],
 ['ridge-bridge','Survey return bridge','clover',RIDGE_ANCHOR,'bridge',10,2],
 ['ridge-reference','Notched coastal beacon','clover',RIDGE_ANCHOR,'beacon',16,-17],
 ['ridge-nest','Cliff swallow hollow','clover',RIDGE_ANCHOR,'nest',-8,-18],
 ['mountain-entry','Resonator service entrance','ember',MOUNTAIN_ANCHOR,'entry',0,9],
 ['mountain-bypass','Isolator bypass linkage','ember',MOUNTAIN_ANCHOR,'bypass',-4,0],
 ['mountain-tension','Resonator tension wheel','ember',MOUNTAIN_ANCHOR,'tension',4,0],
 ['mountain-phase','Phase comparison bench','ember',MOUNTAIN_ANCHOR,'phase',0,-5],
 ['mountain-response','Resonator contact plates','ember',MOUNTAIN_ANCHOR,'response',0,-10]
];
export function ridgeCoordinates(n){const f=norm(add([0,0,-1],mul(RIDGE_ANCHOR,RIDGE_ANCHOR[2]))),r=norm(cross(f,RIDGE_ANCHOR)),d=mul(add(n,mul(RIDGE_ANCHOR,-1)),R);return {x:dot(d,r),z:dot(d,f),distance:Math.hypot(...d)};}
export function heightsSurface(n,base,mountainHeight=10){const md=mul(add(n,mul(MOUNTAIN_ANCHOR,-1)),R);if(Math.hypot(...md)<43){const f=norm(add([0,0,-1],mul(MOUNTAIN_ANCHOR,MOUNTAIN_ANCHOR[2]))),r=norm(cross(f,MOUNTAIN_ANCHOR)),x=dot(md,r),z=dot(md,f),edge=Math.max(Math.abs(x)-9,Math.abs(z+1)-14),a=Math.max(0,Math.min(1,1-edge/12)),blend=a*a*(3-2*a);base=base*(1-blend)+((R+mountainHeight)/dot(n,MOUNTAIN_ANCHOR)-R)*blend;}const {x,z,distance}=ridgeCoordinates(n);if(distance>=44)return base;const edge=Math.max(0,Math.min(1,(44-distance)/23)),smooth=edge*edge*(3-2*edge);const cut=Math.max(0,Math.min(1,(1.8-Math.abs(x-10))*3))*Math.max(0,Math.min(1,(2-Math.abs(z+2))*2));return base+27*smooth-3*cut;}
export const SURVEY_SIGHT={id:'survey-sight',category:'attachment',name:'Survey sight',description:'Calibrated at Copperwind. The red pin on its brass collar fits a matching notch on a three-lug mount.'};
export const LOCAL_SAMPLE=[0,2,5,8],CHALLENGE_SAMPLE=[0,3,5,8];
export const RETURN_SAMPLES=[[0,2,5,8],[0,3,5,9]];

// Version 1 awarded the portable head when looking through the glass.
// Existing expeditions keep that award, even with just one recorded view.
export const carriesSight=h=>!!h?.sight&&(h.version===1||h.detached===true);
