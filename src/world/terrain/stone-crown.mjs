// Rasterise each actual stone or paving crown once, including its bevel and moss.
// A boot samples this 5 cm grid, never the 2,406 scenery instances.
export function crown(geo,half=12){
 const size=2*half+1;
 const p=geo.attributes.position,indices=geo.index.array,grid=new Float32Array(size*size);
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  const x=p.getX(a),z=p.getZ(a),bx=p.getX(b)-x,bz=p.getZ(b)-z,cx=p.getX(c)-x,cz=p.getZ(c)-z;
  const det=bx*cz-cx*bz;
  if(Math.abs(det)<1e-8)continue;
  for(let v=Math.ceil(half+20*(z+Math.min(0,bz,cz)));v<=half+20*(z+Math.max(0,bz,cz));v++){
   for(let u=Math.ceil(half+20*(x+Math.min(0,bx,cx)));u<=half+20*(x+Math.max(0,bx,cx));u++){
    if(v<0||u<0||u>=size||v>=size)continue;
    const dx=(u-half)/20-x,dz=(v-half)/20-z;
    const h=(dx*cz-dz*cx)/det,k=(dz*bx-dx*bz)/det;
    if(h<0||k<0||h+k>1)continue;
    const n=v*size+u;
    grid[n]=Math.max(grid[n],p.getY(a)*(1-h-k)+p.getY(b)*h+p.getY(c)*k);
   }
  }
 }
 return grid;
}
