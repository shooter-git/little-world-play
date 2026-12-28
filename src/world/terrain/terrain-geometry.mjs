import * as T from '../../../vendor/three.module.min.js';
import {WORLD_RADIUS,sampleSurface} from '../world-data.mjs';
import {PARENTS,CELLS} from './terrain-refinement.mjs';

// Refine the mountain while retaining the existing planet grid elsewhere.
// The expensive error search is baked offline; startup only applies its edge splits.
export function createTerrainGeometry(){
 const geo=new T.SphereGeometry(WORLD_RADIUS,512,256),base=geo.attributes.position.count,width=geo.parameters.widthSegments,count=base+PARENTS.length/2;
 const positions=new Float32Array(count*3),uvs=new Float32Array(count*2);positions.set(geo.attributes.position.array);uvs.set(geo.attributes.uv.array);
 for(let i=0;i<count;i++){
  let x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2];
  if(i>=base){const a=PARENTS[(i-base)*2],b=PARENTS[(i-base)*2+1];x=(positions[a*3]+positions[b*3])/2;y=(positions[a*3+1]+positions[b*3+1])/2;z=(positions[a*3+2]+positions[b*3+2])/2;uvs[i*2]=(uvs[a*2]+uvs[b*2])/2;uvs[i*2+1]=(uvs[a*2+1]+uvs[b*2+1])/2;}
  const length=Math.hypot(x,y,z),n=[x/length,y/length,z/length],r=WORLD_RADIUS+sampleSurface(n);positions[i*3]=n[0]*r;positions[i*3+1]=n[1]*r;positions[i*3+2]=n[2]*r;
 }
 const cells=new Map();for(let i=0;i<CELLS.length;){const cell=CELLS[i++],count=CELLS[i++],faces=[];for(let j=0;j<count;j++)faces.push([CELLS[i++],CELLS[i++],CELLS[i++]]);cells.set(cell,faces);}
 const indices=[],emitted=new Set(),original=geo.index.array;
 for(let i=0;i<original.length;i+=3){const a=original[i],b=original[i+1],c=original[i+2],w=width+1;
  const cell=Math.floor(Math.min(a,b,c)/w)*width+Math.min(a%w,b%w,c%w);
  if(!cells.has(cell))indices.push(a,b,c);else if(!emitted.has(cell)){for(const face of cells.get(cell))indices.push(...face);emitted.add(cell);}
 }
 geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('uv',new T.BufferAttribute(uvs,2));geo.deleteAttribute('normal');geo.setIndex(indices);geo.userData.contactCells=cells;
 return geo;
}
