import {MOUNTAIN_TRAIL,HIGH_MOUNTAIN,landscapePoint} from './living-landscape.mjs';
import * as THREE from '../../../vendor/three.module.min.js';
import {BIOMES,WORLD_RADIUS} from '../world-data.mjs';

// Paint a union of worn trails into the terrain material. Intersections cannot
// stack transparent ribbons or float above the ground.
// Bake local occlusion into the unused blue channel of the existing map.
// A smooth maximum avoids black rings where several roots overlap.
export function shadeRoots(data,width,height,roots){
 for(const {normal:[x,y,z],radius} of roots){
  const cx=Math.atan2(z,-x)*width/(2*Math.PI)-.5;
  const cy=Math.acos(Math.max(-1,Math.min(1,y)))*height/Math.PI-.5;
  const ry=radius*height/(WORLD_RADIUS*Math.PI),rx=ry/Math.max(.04,Math.hypot(x,z));
  for(let j=Math.max(0,Math.ceil(cy-ry));j<=Math.min(height-1,cy+ry);j++){
   const dy=(j-cy)/ry;
   for(let i=Math.ceil(cx-rx);i<=cx+rx;i++){
    const dx=(i-cx)/rx,w=1.-dx*dx-dy*dy;
    if(w<=0)continue;
    const ix=(j*width+(i+width)%width)*4+2;
    data[ix]=Math.max(data[ix],Math.round(255*w*w));
   }
  }
 }
}
export function createTrailMask(world,roots=[]){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#f00';
 const point=new THREE.Vector3();
 for(const b of BIOMES){const start=new THREE.Vector3().fromArray(b.normal);
  for(const p of world.pois.filter(p=>p.region===b.id&&['landmark','shrine','npc','resource'].includes(p.kind))){
   const end=new THREE.Vector3().fromArray(p.normal),steps=Math.max(2,Math.ceil(start.angleTo(end)*WORLD_RADIUS*3));
   for(let i=0;i<=steps;i++){
    point.copy(start).lerp(end,i/steps).normalize();
    const u=((Math.atan2(point.z,-point.x)/(2*Math.PI))%1+1)%1,v=Math.acos(Math.max(-1,Math.min(1,point.y)))/Math.PI;
    const width=.72+.1*Math.sin(i*.31),rx=width/WORLD_RADIUS/(2*Math.PI)*canvas.width/Math.max(.04,Math.hypot(point.x,point.z)),ry=width/WORLD_RADIUS/Math.PI*canvas.height;
    for(const wrap of [-1,0,1]){ctx.beginPath();ctx.ellipse((u+wrap)*canvas.width,v*canvas.height,rx,ry,0,0,Math.PI*2);ctx.fill();}
   }
  }
 }
 // The high-country route is painted into the same terrain, never a hovering strip.
 for(let j=1;j<MOUNTAIN_TRAIL.length;j++){const a=MOUNTAIN_TRAIL[j-1],b=MOUNTAIN_TRAIL[j];for(let i=0;i<=120;i++){const t=i/120,n=landscapePoint(HIGH_MOUNTAIN,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),u=((Math.atan2(n[2],-n[0])/(2*Math.PI))%1+1)%1,v=Math.acos(n[1])/Math.PI,rx=1.05/WORLD_RADIUS/(2*Math.PI)*canvas.width/Math.max(.04,Math.hypot(n[0],n[2])),ry=1.05/WORLD_RADIUS/Math.PI*canvas.height;for(const wrap of [-1,0,1]){ctx.beginPath();ctx.ellipse((u+wrap)*canvas.width,v*canvas.height,rx,ry,0,0,Math.PI*2);ctx.fill();}}}
 // Ambient grounding shares the route sampler and works with shadow maps off.
 // Project each footprint through the same spherical UVs as the terrain.
 ctx.globalCompositeOperation='lighter';
 const foot=([x,y,z],radius,shade)=>{
  const u=((Math.atan2(z,-x)/(2*Math.PI))%1+1)%1,v=Math.acos(Math.max(-1,Math.min(1,y)))/Math.PI;
  const ry=radius/WORLD_RADIUS/Math.PI*canvas.height,rx=ry/Math.max(.04,Math.hypot(x,z));
  for(const wrap of [-1,0,1]){
   const cx=(u+wrap)*canvas.width;
   if(cx+rx<0||cx-rx>canvas.width)continue;
   ctx.setTransform(rx,0,0,ry,cx,v*canvas.height);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(0,255,0,'+shade+')');g.addColorStop(.54,'rgba(0,255,0,'+shade*.56+')');g.addColorStop(1,'rgba(0,255,0,0)');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);
  }
 };
 for(const p of world.pois){
  if(p.waterFeature)continue;
  const r={building:6.2,landmark:6.9,npc:1.45,shrine:2.3,resource:1.9,cache:1.6}[p.kind];
  if(r)foot(p.normal,r,.91);
 }
 for(const p of world.scenery||[])foot(p.normal,p.kind==='rock'?p.radius*1.75:p.height*.57,p.kind==='rock'?.94:.69);
 ctx.resetTransform();
 if(roots.length){
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  shadeRoots(pixels.data,canvas.width,canvas.height,roots);
  ctx.putImageData(pixels,0,0);
 }
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=THREE.RepeatWrapping;texture.anisotropy=4;return texture;
}
