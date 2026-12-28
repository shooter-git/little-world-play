import {MOUNTAIN_TRAIL,HIGH_MOUNTAIN,landscapePoint} from '../world/terrain/living-landscape.mjs';
import {resolveWaypoint} from './waypoints.mjs';
import {WORLD_RADIUS,BIOMES,sampleSurface,biomeAt,tangentBasis,normalize,add,scale,sub,dot,length} from '../world/world-data.mjs';
export function mapOffset(normal,point,range=85){
 const basis=tangentBasis(normal),n=normalize(point),cos=Math.max(-1,Math.min(1,dot(normal,n))),angle=Math.acos(cos),tangent=sub(n,scale(normal,cos)),span=length(tangent);
 if(angle<1e-7)return {x:0,y:0};if(span<1e-7)return {x:0,y:-Math.PI*WORLD_RADIUS/range};
 const scaleToMap=angle*WORLD_RADIUS/(range*span);return {x:dot(tangent,basis.right)*scaleToMap,y:-dot(tangent,basis.forward)*scaleToMap};
}
const colors=['#426956','#9b9e5e','#b7a277','#a9b197','#668d84','#746559','#c7d6d4'];

// The survey covers a wider area than the glass. Move the finished plate
// under the needle while a new one is drying (including the walk between tiles).
const survey=85,glass=52,S=240,C=S/2;
const ridge=MOUNTAIN_TRAIL.map(([x,y])=>landscapePoint(HIGH_MOUNTAIN,x,y));
const washes=[0x89ae68,0xb8bf6c,0xe1a569,0xeacf8f,0x8db997,0xbd825e,0xdce6d9];
const roadKinds=new Set(['landmark','shrine','npc','resource']);
function hillshade(a,i,x,y,h,b,heights){
 const west=x?heights[i-1]:h,north=y?heights[i-48]:h;
 const delta=h-(north+west)*.5,band=h>9||h<-8?6:2;
 const contour=Math.floor(h/band)!==Math.floor((h-delta)/band);
 const edge=(west<0)!==(h<0)||(north<0)!==(h<0);
 const pigment=edge?0xffedbc:h<0?h<-25?0x1e5368:h<-10?0x207585:h<-3?0x249b99:0x62c8ac:washes[b];
 const value=edge?1:1+Math.max(-.27,Math.min(.24,delta*.19))-(contour?.15:0);
 a[i*4]=(pigment>>16)*value;a[i*4+1]=(pigment>>8&255)*value;a[i*4+2]=(pigment&255)*value;a[i*4+3]=255;
}
// Project physical landmarks onto the tangent plane used by the height survey.
// Beyond the near hemisphere, projection would repeat far-side villages.
function engrave(g,world,n,basis,row){
 const k=C*WORLD_RADIUS/survey;
 function project(p){
  const front=dot(p,n);
  if(front<.8)return null;
  return [C+dot(p,basis.right)*k/front,C-dot(p,basis.forward)*k/front];
 }
 if(row<=40){
  if(row===2)g.clearRect(0,0,S,S);
  const trees=world.scenery||[],from=Math.floor((row-2)*trees.length/40),to=Math.floor(row*trees.length/40);
  for(let i=from;i<to;i++){
   const tree=trees[i],p=tree.normal;
   if(tree.kind==='rock'||dot(p,n)<.927)continue;
   const [x,y]=project(p),r=Math.min(10,tree.height*1.16);
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);
   g.fillStyle='#23493ec9';g.fill();
   g.beginPath();g.arc(x-r*.12,y-r*.24,r*.88,0,Math.PI*2);
   g.fillStyle=tree.kind==='pine'?'#548578':tree.kind==='palm'?'#7a9e4f':'#518046';g.fill();
   g.beginPath();g.arc(x-r*.29,y-r*.44,r*.47,0,Math.PI*2);
   g.fillStyle='#f6e47d50';g.fill();
  }
  return;
 }
 if(row!==42)return;
 g.lineCap='round';g.lineJoin='round';
 g.beginPath();
 for(const b of BIOMES){
  const from=project(b.normal);
  if(!from)continue;
  for(const p of world.pois){
   if(p.region!==b.id||!roadKinds.has(p.kind))continue;
   const to=project(p.normal);
   if(to){g.moveTo(...from);g.lineTo(...to);}
  }
 }
 let start=true;
 for(const p of ridge){
  const v=project(p);
  if(!v){start=true;continue;}
  if(start)g.moveTo(...v);else g.lineTo(...v);
  start=false;
 }
 g.strokeStyle='#734d33a1';g.lineWidth=6;g.stroke();
 g.strokeStyle='#ffe4a1';g.lineWidth=3.25;g.stroke();
 for(const p of world.pois){
  if(p.kind!=='building')continue;
  const v=project(p.normal);if(!v)continue;
  const [x,y]=v;
  g.fillStyle='#64332b';g.fillRect(x-5,y-4,10,9);
  g.fillStyle='#e18c4b';g.fillRect(x-4,y-3,8,4);
  g.fillStyle='#ffefae';g.fillRect(x-2,y-3,2,2);
 }
}
export function createMiniMap(canvas,{schedule=callback=>setTimeout(callback,0)}={}){
 const ctx=canvas.getContext('2d'),terrain=document.createElement('canvas');terrain.width=terrain.height=48;
 const paint=terrain.getContext('2d'),heights=new Float32Array(2304),data=paint.createImageData(48,48);
 const sheet=document.createElement('canvas');sheet.width=sheet.height=S;
 const plate=sheet.getContext('2d'),ink=document.createElement('canvas');ink.width=ink.height=48;
 const wash=ink.getContext('2d'),relief=wash.createImageData(48,48);
 const marks=document.createElement('canvas');marks.width=marks.height=S;
 const detail=marks.getContext('2d');
 let last=null,pending=false,sites=null,world=null,rim=null;
 function rebuild(n,basis,range){
  pending=true;let row=0;
  function slice(){const end=Math.min(48,row+2);
   for(let y=row;y<end;y++)for(let x=0;x<48;x++){
    const point=normalize(add(scale(n,WORLD_RADIUS),add(scale(basis.right,(x/47*2-1)*range),scale(basis.forward,(1-y/47*2)*range))));
    const h=sampleSurface(point),b=BIOMES.indexOf(biomeAt(point)),ix=y*48+x;
    heights[ix]=h;hillshade(relief.data,ix,x,y,h,b,heights);
    const hex=h<0?(h<-3?'#255568':'#427d87'):colors[b],v=parseInt(hex.slice(1),16),i=ix*4,shade=h<0?1:Math.max(.78,Math.min(1.12,1+h*.004));
    data.data[i]=(v>>16)*shade;data.data[i+1]=(v>>8&255)*shade;data.data[i+2]=(v&255)*shade;data.data[i+3]=255;
   }
   row=end;engrave(detail,world,n,basis,row);
   if(row<48){schedule(slice);return;}
   paint.putImageData(data,0,0);
   wash.putImageData(relief,0,0);plate.drawImage(ink,0,0,S,S);
   // The local pigment still shows through as a region-specific undertone.
   plate.globalAlpha=.13;plate.drawImage(terrain,0,0,S,S);plate.globalAlpha=1;
   plate.drawImage(marks,0,0);
   last={n,basis};pending=false;
  }
  schedule(slice);
 }
 function disc(x,y,r,color,outline){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=3;ctx.stroke();}
 }
 return {update(sim,player,targetId,identities=[]){
  if(!rim&&canvas.id==='mini-map'){
   rim=new Image();rim.src=new URL('../../assets/folio/bezel.webp',import.meta.url).href;
  }
  if(world!==sim.world){world=sim.world;sites=world.pois.filter(p=>p.kind==='shrine'||p.kind==='npc'||p.kind==='landmark');}
  const n=player.normal,basis=tangentBasis(n),d=last?dot(n,last.n):0;
  if(!pending&&(!last||d<.999922))rebuild([...n],basis,survey);
  const size=canvas.width,centre=size/2,R=78;
  ctx.clearRect(0,0,size,size);ctx.save();ctx.translate(centre,centre);ctx.scale(size/192,size/192);
  ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.clip();
  ctx.fillStyle='#235354';ctx.fillRect(-R,-R,2*R,2*R);
  if(last&&d>.992){
   const extent=R*survey/glass;
   ctx.save();
   ctx.rotate(Math.atan2(-dot(last.basis.right,basis.forward),dot(last.basis.right,basis.right)));
   ctx.translate(-dot(n,last.basis.right)*WORLD_RADIUS*R/glass/d,dot(n,last.basis.forward)*WORLD_RADIUS*R/glass/d);
   ctx.drawImage(sheet,-extent,-extent,2*extent,2*extent);ctx.restore();
  }
  for(const poi of sites){
   if(!sim.discovered.includes(poi.id)||poi.id===targetId||dot(poi.normal,n)<.978)continue;
   const v=mapOffset(n,poi.position,glass);if(Math.hypot(v.x,v.y)>.88)continue;
   disc(v.x*R,v.y*R,6,poi.kind==='shrine'?'#b3ede0':'#fff6da','#213e39');
  }
  const target=resolveWaypoint(sim.world,sim,targetId,identities);
  const occupied=[];
  if(target){
   const v=mapOffset(n,target.position,glass),dist=Math.hypot(v.x,v.y)*R;
   if(dist<2)disc(0,0,24,'#fff0a1','#12423f');
   else{
    occupied.push({x:v.x*R*Math.min(61,Math.max(26,dist))/dist,y:v.y*R*Math.min(61,Math.max(26,dist))/dist});
    ctx.save();ctx.rotate(Math.atan2(v.y,v.x));
    // A bearing tab surrounds the needle at close range. Never bury a
    // destination under the traveller or paint a false location on a trail.
    if(dist<33){
     ctx.beginPath();ctx.arc(0,0,26,-.59,.59);ctx.lineCap='round';
     ctx.strokeStyle='#45271e';ctx.lineWidth=14;ctx.stroke();
     ctx.strokeStyle=target.color||'#ffbb48';ctx.lineWidth=8;ctx.stroke();
    }else{
     const x=Math.min(61,dist);
     for(let i=25;i<x-13;i+=12)disc(i,0,3,'#fff4ba','#67412b');
     ctx.beginPath();ctx.moveTo(x+12,0);ctx.lineTo(x,10);ctx.lineTo(x-12,0);ctx.lineTo(x,-10);ctx.closePath();
     ctx.lineWidth=4;ctx.strokeStyle='#46291e';ctx.stroke();ctx.fillStyle=target.color||'#ffbe49';ctx.fill();
     disc(x,0,4,'#fff8d2');
    }
    ctx.restore();
   }
  }
  for(const peer of Object.values(sim.players)){
   if(peer.id===player.id)continue;
   const v=mapOffset(n,peer.position,glass);if(Math.hypot(v.x,v.y)>.9)continue;
   const identity=identities.find(p=>p.id===peer.id);
   const x=v.x*R,y=v.y*R,pin=placePin(x,y,occupied);
   occupied.push(pin);
   ctx.save();ctx.translate(pin.x,pin.y);
   const color=identity?.color||'#99dcff';
   if(Math.hypot(x-pin.x,y-pin.y)>16){
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x-pin.x,y-pin.y);
    ctx.lineWidth=4;ctx.strokeStyle='#122735';ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();
   }
   disc(0,0,14,'#102936','#081d29');disc(0,0,12,'#102936',color);
   ctx.fillStyle=color;ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(identity?.symbol||'●',0,1,18);ctx.restore();
  }
  ctx.rotate(Math.atan2(dot(player.heading,basis.right),dot(player.heading,basis.forward)));
  ctx.fillStyle=identities.find(p=>p.id===player.id)?.color||'#fff7db';ctx.strokeStyle='#0b262c';ctx.lineWidth=4;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(13,13);ctx.lineTo(0,7);ctx.lineTo(-13,13);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffffffa8';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.fill();
  ctx.restore();
  if(rim?.naturalWidth)ctx.drawImage(rim,-96,-96,192,192);
  else disc(0,-76,4,'#ffc974');
  ctx.restore();
 }};
}

// Keep clustered party badges clear of both the needle and the destination.
// Try the true bearing first, then the nearest free sector on either side.
export function placePin(x,y,occupied){
 const angle=Math.atan2(y,x),r=Math.min(60,Math.max(40,Math.hypot(x,y)));
 for(let i=0;i<24;i++){
  const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
  const u=Math.cos(a)*r,v=Math.sin(a)*r;
  if(occupied.every(p=>(p.x-u)**2+(p.y-v)**2>=32**2))return {x:u,y:v};
 }
 return {x:Math.cos(angle)*r,y:Math.sin(angle)*r};
}
