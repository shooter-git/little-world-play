import {bedrock,stoneFloor} from './bedrock.mjs';
import * as T from '../../../vendor/three.module.min.js';
import {WORLD_RADIUS,sampleSurface,positionAt,tangentBasis} from '../world-data.mjs';
// Query only the triangles around a direction in the rendered sphere grid.
// Scenery must meet this mesh, rather than the continuous height formula between vertices.
export function createTerrainContact(geometry,grid=geometry.parameters){
 const {widthSegments:width,heightSegments:height,authored,baseRadius}=grid,p=geometry.attributes.position;
 // Blender omits the two unused pole vertices. The exported faces keep
 // the original order, so read the untouched full index, never a culled tile.
 const source=authored?geometry.index.array:null;
 if(source&&source.length!==width*(height-1)*6)throw Error('Unexpected planet grid');
 const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),up=new T.Vector3(),origin=new T.Vector3(),face=new T.Vector3();
 const radius=geometry.boundingSphere.radius+geometry.boundingSphere.center.length()+1;let queries=0,misses=0;
 const neighbors=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
 const unrefined=[[0,0,0],[0,0,0]];
 function sample(normal,radial=false,visit=null){
  queries++;up.fromArray(normal).normalize();ray.origin.copy(up).multiplyScalar(radius);ray.direction.copy(up).negate();
  const col=Math.min(width-1,Math.floor(((Math.atan2(up.z,-up.x)+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*width)),row=Math.min(height-1,Math.floor(Math.acos(Math.max(-1,Math.min(1,up.y)))/Math.PI*height));
  // Curved latitude edges can put a ray just over a neighbouring grid boundary.
  for(const [dx,dy]of neighbors){
   const y=row+dy;if(y<0||y>=height)continue;const x=(col+dx+width)%width,t=y*(width+1)+x,l=t+width+1;
   const faces=geometry.userData.contactCells?.get(y*width+x);
   if(!faces){
    const first=unrefined[0],second=unrefined[1];
    if(source){
     const start=(y===0?x:(2*y-1)*width+x*(y===height-1?1:2))*3;
     const end=y===0||y===height-1?start:start+3;
     for(let i=0;i<3;i++){first[i]=source[start+i];second[i]=source[end+i];}
    }else{
     first[0]=l;first[1]=t;first[2]=l+1;second[0]=t;second[1]=t+1;second[2]=l+1;
    }
   }
   for(const indices of faces||unrefined){
    a.fromBufferAttribute(p,indices[0]);b.fromBufferAttribute(p,indices[1]);c.fromBufferAttribute(p,indices[2]);
    if(ray.intersectTriangle(a,b,c,false,hit)){if(visit)visit(a,b,c,indices);if(radial)return hit.length();T.Triangle.getNormal(a,b,c,face);if(face.dot(up)<0)face.negate();return {position:hit.toArray(),normal:face.toArray()};}
   }
  }
  misses++;
  if(source)return radial?baseRadius:{position:up.multiplyScalar(baseRadius).toArray(),normal:[...normal]};
  if(radial)return WORLD_RADIUS+sampleSurface(normal);
  return {position:positionAt(normal),normal:[...normal]};
 }
 function matrix(normal,yaw,scale,bounds=null,align=false,embed=.04){
  const contact=sample(normal),n=new T.Vector3().fromArray(normal),vertical=new T.Vector3().fromArray(align?contact.normal:normal),forward=new T.Vector3().fromArray(tangentBasis(normal).forward);
  forward.addScaledVector(vertical,-forward.dot(vertical)).normalize().applyAxisAngle(vertical,yaw);
  const right=new T.Vector3().crossVectors(vertical,forward).normalize(),result=new T.Matrix4().makeBasis(right,vertical,forward).scale(new T.Vector3().setScalar(scale));
  origin.fromArray(contact.position).addScaledVector(vertical,-((bounds?.min.y||0)+embed)*scale);result.setPosition(origin);
  if(bounds){
   const point=new T.Vector3(),direction=new T.Vector3();
   // Seat the whole base, including both stones in a loose-gravel instance.
   for(let pass=0;pass<2;pass++){let lower=0;
    for(const x of [bounds.min.x,(bounds.min.x+bounds.max.x)/2,bounds.max.x])for(const z of [bounds.min.z,(bounds.min.z+bounds.max.z)/2,bounds.max.z]){
     point.set(x,bounds.min.y,z).applyMatrix4(result);direction.copy(point).normalize();const ground=sample(direction.toArray());
     lower=Math.max(lower,(point.length()-Math.hypot(...ground.position)+embed*scale)/Math.max(.2,vertical.dot(direction)));
    }
    if(lower<.001)break;origin.setFromMatrixPosition(result).addScaledVector(vertical,-lower);result.setPosition(origin);
   }
  }
  return result;
 }
 // Keep the visible deck separate from the ravine mesh. The server still
 // decides if someone is walking across it or standing underneath.
 let crossing;
 function setCrossing(site){
  if(crossing?.site===site)return;
  if(!site){crossing=null;return}
  const {right,forward}=tangentBasis(site.normal);
  crossing={site,right,forward,plane:Math.hypot(...site.position)+.12};
 }
 function deck(n,feet){
  const {site,right,forward,plane}=crossing;
  const facing=n[0]*site.normal[0]+n[1]*site.normal[1]+n[2]*site.normal[2];
  if(facing<.9994)return 0;
  const radius=plane/facing;
  if(feet<radius-.46)return 0;
  const x=radius*(n[0]*right[0]+n[1]*right[1]+n[2]*right[2]);
  const z=-radius*(n[0]*forward[0]+n[1]*forward[1]+n[2]*forward[2]);
  return Math.abs(x)<1.36&&z>=-2.91&&z<=6.94?radius:0;
 }
 // Match standing feet to the displayed triangles without changing movement or saves.
 function characterRadius(normal,physicsNormal,physicsRadius){
  if(crossing){
   const radius=deck(normal,physicsRadius-1);
   if(radius)return radius+1;
  }
  const feet=physicsRadius-WORLD_RADIUS-1,base=sampleSurface(physicsNormal);
  const cap=stoneFloor(normal,feet,.65);
  if(cap>base&&Math.abs(cap-feet)<.65)return WORLD_RADIUS+cap+1;
  if(feet>base+.35&&stoneFloor(physicsNormal,feet)>base)return physicsRadius;
  return physicsRadius+sample(normal,true)-WORLD_RADIUS-base;
 }
 const contact={};
 function footing(normal,radius){
  if(crossing){
   const h=deck(normal,radius);
   if(h)return {position:normal.map(v=>v*h),normal:crossing.site.normal};
  }
  const hit=sample(normal);
  const surface=bedrock(normal,radius-WORLD_RADIUS,contact,.42,0,true);
  const r=surface.floor+WORLD_RADIUS;
  if(r>Math.hypot(...hit.position)){
   hit.position=normal.map(x=>x*r);
   hit.normal=surface.normal;
  }
  return hit;
 }
 // Borrow the rendered triangle for local overlays. Scratch vectors expire on return.
 function visitFace(normal,visit){sample(normal,true,visit);}
 return {sample,footing,setCrossing,visitFace,radiusAt:normal=>sample(normal,true),matrix,characterRadius,stats:()=>({queries,misses})};
}

// The head and boot rigs operate in world space. The surface mesh and its
// radial directions are local to each planet. Keep the simulation untouched.
export function excursionGround(geometry,body){
 const local=body.id==='aster'?createTerrainContact(geometry,{
  authored:true,widthSegments:256,heightSegments:128,baseRadius:body.radius
 }):createTerrainContact(geometry);
 const centre=new T.Vector3().fromArray(body.centre),point=new T.Vector3();
 const sea=body.radius-.2;
 return {centre,stats:local.stats,sample(axis,radius=Infinity){
  const hit=body.id==='aster'?local.sample(axis):local.footing(axis,radius);
  point.fromArray(hit.position);
  if(point.lengthSq()<sea*sea){
   point.fromArray(axis).multiplyScalar(sea);
   for(let j=0;j<3;j++)hit.normal[j]=axis[j];
  }
  point.add(centre).toArray(hit.position);
  return hit;
 }};
}
