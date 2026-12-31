// Shared by the client and authoritative simulation. The painted meshes are
// closed, intersecting shells. Count oriented crossings so a buried seam can
// never become a floor and a player can travel underneath an arch.
import {placements} from './bedrock-data.mjs';
import {WORLD_RADIUS as R} from '../world-data.mjs';

const parts=new Map(), regions=[], size=20;
// Web clients already have the indexed terrain kit. Hosts load the same
// coordinates without a renderer. Round to the shared bake grid on both paths.
const hulls=typeof document==='undefined'?(await import('./bedrock-hulls.mjs')).hulls:null;
export function installBedrock(kit){
 if(hulls||parts.size)return;
 for(const group of Object.values(placements)){
  const key=group[0][0];
  if(parts.has(key))continue;
  const geo=kit.getObjectByName(key).geometry,p=geo.attributes.position;
  const vertices=new Float32Array(3*p.count),unit=key==='chalk'?16384:1024;
  for(let i=0;i<p.count;i++){
   vertices[i*3]=Math.round(p.getX(i)*unit)/unit;
   vertices[i*3+1]=Math.round(p.getY(i)*unit)/unit;
   vertices[i*3+2]=Math.round(p.getZ(i)*unit)/unit;
  }
  parts.set(key,{vertices,indices:geo.index.array});
 }
}
function unpack(name){
 if(parts.has(name))return parts.get(name);
 const [unit,count,length,raw]=hulls[name],bytes=atob(raw);
 let at=0;
 function read(){
  let n=0,shift=0,b;
  do{b=bytes.charCodeAt(at++);n|=(b&127)<<shift;shift+=7;}while(b&128);
  return (n>>>1)^-(n&1);
 }
 const vertices=new Float32Array(3*count),indices=new Uint16Array(length);
 for(let k=0;k<3;k++){
  let v=0;
  for(let i=k;i<vertices.length;i+=3)vertices[i]=(v+=read())/unit;
 }
 let last=0;
 for(let i=0;i<length;i++)indices[i]=last+=read();
 const shape={vertices,indices};parts.set(name,shape);return shape;
}
const unit=(m,j)=>{
 const r=Math.hypot(m[j],m[j+1],m[j+2]);
 return [m[j]/r,m[j+1]/r,m[j+2]/r,r];
};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function frames(){
 for(const group of Object.values(placements)){
  const region=[];
  for(const [name,m] of group){
   const u=unit(m,12),x=unit(m,0),z=unit(m,8),height=unit(m,4)[3];
   const reach=Math.hypot(1.3*x[3],.8*z[3])/(u[3]-24);
   region.push({name,u,x,z,height,reach,limit:1/Math.sqrt(1+reach*reach)});
  }
  regions.push(region);
 }
}
const bucket=x=>Math.min(size-1,Math.max(0,Math.floor((x+1)*size*.5)));
// Project only once, on the first visit. Perspective-correct inverse depths
// give the exact intersection with a radial ray on a spherical planet.
function prepare(f){
 const {vertices:v,indices}=unpack(f.name),p=new Float64Array(v.length);
 const cells=Array.from({length:size*size},()=>[]);
 const {x,z,u,height,reach}=f;
 for(let i=0;i<v.length;i+=3){
  const inv=1/(u[3]+v[i+1]*height);
  p[i]=v[i]*x[3]*inv/reach;p[i+1]=inv;p[i+2]=v[i+2]*z[3]*inv/reach;
 }
 for(let i=0;i<indices.length;i+=3){
  const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
  const left=bucket(Math.min(p[a],p[b],p[c])),right=bucket(Math.max(p[a],p[b],p[c]));
  const top=bucket(Math.min(p[a+2],p[b+2],p[c+2])),bottom=bucket(Math.max(p[a+2],p[b+2],p[c+2]));
  for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++)cells[j*size+k].push(i);
 }
 f.grid={cells,p,indices};
}
const depths=[],sides=[],sources=[],faces=[];
function collect(n){
 if(!hulls&&!parts.size)return 0;
 if(!regions.length)frames();
 let count=0;
 for(const region of regions){
  if(dot(n,region[0].u)<.65)continue;
  for(const f of region){
   const axis=dot(n,f.u);
   if(axis<f.limit)continue;
   if(!f.grid)prepare(f);
   const {cells,p,indices}=f.grid,x=dot(n,f.x)/(axis*f.reach),z=dot(n,f.z)/(axis*f.reach);
   for(const i of cells[bucket(z)*size+bucket(x)]){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    const dx=x-p[a],dz=z-p[a+2],bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2];
    const det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-14)continue;
    const s=(dx*cz-dz*cx)/det,t=(bx*dz-bz*dx)/det;
    if(s< -1e-9||t< -1e-9||s+t>1.000000001)continue;
    const y=1/(axis*(p[a+1]+s*(p[b+1]-p[a+1])+t*(p[c+1]-p[a+1])))-R;
    const side=det<0?1:-1;
    let k=count;
    while(k&&depths[k-1]<y)k--;
    if(k&&Math.abs(depths[k-1]-y)<1e-7&&sides[k-1]===side||
       k<count&&Math.abs(depths[k]-y)<1e-7&&sides[k]===side)continue;
    for(let j=count;j>k;j--){
     depths[j]=depths[j-1];sides[j]=sides[j-1];faces[j]=faces[j-1];sources[j]=sources[j-1];
    }
    depths[k]=y;sides[k]=side;sources[k]=f;faces[k]=i;count++;
   }
  }
 }
 return count;
}
function slope(f,index){
 const {vertices:v,indices}=unpack(f.name),{x,u,z,height}=f;
 const a=indices[index]*3,b=indices[index+1]*3,c=indices[index+2]*3;
 const dx=(v[b]-v[a])*x[3],dy=(v[b+1]-v[a+1])*height,dz=(v[b+2]-v[a+2])*z[3];
 const ex=(v[c]-v[a])*x[3],ey=(v[c+1]-v[a+1])*height,ez=(v[c+2]-v[a+2])*z[3];
 const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,len=Math.hypot(nx,ny,nz);
 return [0,1,2].map(k=>(x[k]*nx+u[k]*ny+z[k]*nz)/len);
}
// The highest floor reachable with one step, and the lowest lip above it.
// Results are caller-owned. Use a tiny contact tolerance at triangulated seams.
export function bedrock(n,feet,out={},step=.04,body=1.88,withNormal=false){
 const count=collect(n);
 out.floor=-Infinity;out.ceiling=Infinity;out.blocked=false;out.top=-Infinity;
 let winding=0;
 for(let i=0;i<count;i++){
  const y=depths[i];
  if(sides[i]>0){
   if(winding++>0)continue;
   if(out.top===-Infinity)out.top=y;
   if(y<=feet+step){
    out.floor=y;
    if(withNormal)out.normal=slope(sources[i],faces[i]);
    break;
   }
  }else if(winding>0&&--winding===0){
   out.ceiling=y;
   if(y<feet+body-.0001)out.blocked=true;
  }
 }
 if(winding&&out.floor===-Infinity)out.blocked=true;
 return out;
}
const scratch={};
export function stoneFloor(n,height=Infinity,step=.04){
 return bedrock(n,height,scratch,step).floor;
}
export function rockBlocks(n,height,body=1.88,step=.04){
 return bedrock(n,height,scratch,step,body).blocked;
}

// Sweep the leading edge too. A side already in contact must be able to
// move away. Keep the centre test independent for very narrow seams.
const probe=[0,0,0];
export function stoneWall(from,to,feet,radius=.4,body=1.88,step=.38){
 if(rockBlocks(to,feet,body,step)&&!rockBlocks(from,feet,body,step))return true;
 const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],dist=Math.hypot(dx,dy,dz);
 if(dist<1e-9)return false;
 const k=radius/((R+feet)*dist);
 const x=to[0]+dx*k,y=to[1]+dy*k,z=to[2]+dz*k,inv=1/Math.hypot(x,y,z);
 probe[0]=x*inv;probe[1]=y*inv;probe[2]=z*inv;
 return rockBlocks(probe,feet,body,step);
}
