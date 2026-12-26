import {resolveWaypoint} from './waypoints.mjs';
import {WORLD_RADIUS,BIOMES,sampleSurface,biomeAt,tangentBasis,normalize,add,scale,sub,dot,length} from './world-data.mjs';
export function mapOffset(normal,point,range=85){
 const basis=tangentBasis(normal),n=normalize(point),cos=Math.max(-1,Math.min(1,dot(normal,n))),angle=Math.acos(cos),tangent=sub(n,scale(normal,cos)),span=length(tangent);
 if(angle<1e-7)return {x:0,y:0};if(span<1e-7)return {x:0,y:-Math.PI*WORLD_RADIUS/range};
 const scaleToMap=angle*WORLD_RADIUS/(range*span);return {x:dot(tangent,basis.right)*scaleToMap,y:-dot(tangent,basis.forward)*scaleToMap};
}
const colors=['#426956','#9b9e5e','#b7a277','#a9b197','#668d84','#746559','#c7d6d4'];

// Mark the instrument rim once. Drawing the cached dial leaves the batched
// terrain sampling budget unchanged, even during a continuous camera turn.
function dial(size){
 const plate=document.createElement('canvas');plate.width=plate.height=size;
 const c=plate.getContext('2d'),centre=size/2,radius=size*.45;
 c.translate(centre,centre);
 c.strokeStyle='#ffe6a5c9';c.lineWidth=1.7;
 c.beginPath();c.arc(0,0,radius-1,0,Math.PI*2);c.stroke();
 for(let i=0;i<36;i++){
  c.beginPath();c.moveTo(0,-radius);c.lineTo(0,-radius+(i%9===0?13:i%3===0?8:4));c.stroke();
  c.rotate(Math.PI/18);
 }
 c.fillStyle='#fff3bf';c.beginPath();c.moveTo(-5,-radius);c.lineTo(0,15-radius);c.lineTo(5,-radius);c.closePath();c.fill();
 return plate;
}
export function createMiniMap(canvas,{schedule=callback=>setTimeout(callback,0)}={}){
 const ctx=canvas.getContext('2d'),terrain=document.createElement('canvas');terrain.width=terrain.height=48;const paint=terrain.getContext('2d');let last=null,pending=false;
 const rim=canvas.id==='mini-map'?dial(canvas.width):null;
 let sites=null,world=null;
 function rebuild(n,basis,range){
  pending=true;const data=paint.createImageData(48,48);let row=0;
  function slice(){const end=Math.min(48,row+2);
   for(let y=row;y<end;y++)for(let x=0;x<48;x++){
    const point=normalize(add(scale(n,WORLD_RADIUS),add(scale(basis.right,(x/47*2-1)*range),scale(basis.forward,(1-y/47*2)*range)))),h=sampleSurface(point),b=BIOMES.indexOf(biomeAt(point)),hex=h<0?(h<-3?'#255568':'#427d87'):colors[b],v=parseInt(hex.slice(1),16),i=(y*48+x)*4,shade=h<0?1:Math.max(.78,Math.min(1.12,1+h*.004));data.data[i]=(v>>16)*shade;data.data[i+1]=(v>>8&255)*shade;data.data[i+2]=(v&255)*shade;data.data[i+3]=255;
   }row=end;if(row<48){schedule(slice);return;}
   paint.putImageData(data,0,0);last=[...n];pending=false;
  }
  schedule(slice);
 }
 return {update(sim,player,targetId,identities=[]){
  const n=player.normal,basis=tangentBasis(n),range=85;
  // Generate terrain between frames; markers and heading remain responsive.
  if(!pending&&(!last||length(sub(n,last))*WORLD_RADIUS>3))rebuild([...n],basis,range);
  const size=canvas.width,centre=size/2,radius=size*.45;ctx.clearRect(0,0,size,size);ctx.save();ctx.beginPath();ctx.arc(centre,centre,radius,0,Math.PI*2);ctx.clip();
  if(!last){ctx.fillStyle='#28595c';ctx.fillRect?.(0,0,size,size);}
  ctx.drawImage(terrain,size*.05,size*.05,size*.9,size*.9);
  if(rim)ctx.drawImage(rim,0,0);
  if(world!==sim.world){world=sim.world;sites=world.pois.filter(p=>p.kind==='shrine'||p.kind==='npc'||p.kind==='landmark');}
  for(const poi of sites){if(!sim.discovered.includes(poi.id))continue;const v=mapOffset(n,poi.position);if(Math.hypot(v.x,v.y)>.9)continue;ctx.fillStyle=poi.kind==='shrine'?'#b3ede0':'#e8dfba';ctx.beginPath();ctx.arc(centre+v.x*radius,centre+v.y*radius,3,0,Math.PI*2);ctx.fill();}
  const target=resolveWaypoint(sim.world,sim,targetId,identities);if(target){const v=mapOffset(n,target.position),limit=Math.max(1,Math.hypot(v.x,v.y)/.82);const dx=v.x/limit*radius,dy=v.y/limit*radius;
  const dist=Math.hypot(dx,dy);
  ctx.fillStyle='#ffeea8';
  for(let at=21;at<dist-12;at+=10){ctx.beginPath();ctx.arc(centre+dx*at/dist,centre+dy*at/dist,2.5,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='#ffecbd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(centre+v.x/limit*radius,centre+v.y/limit*radius,10,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=target.color||'#ffe09a';ctx.beginPath();ctx.arc(centre+v.x/limit*radius,centre+v.y/limit*radius,6,0,Math.PI*2);ctx.fill();}
  for(const peer of Object.values(sim.players)){if(peer.id===player.id)continue;const v=mapOffset(n,peer.position);if(Math.hypot(v.x,v.y)>.92)continue;const identity=identities.find(p=>p.id===peer.id);ctx.fillStyle=identity?.color||'#99dcff';ctx.font='bold 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(identity?.symbol||'●',centre+v.x*radius,centre+v.y*radius);}
  const angle=Math.atan2(dot(player.heading,basis.right),dot(player.heading,basis.forward));ctx.translate(centre,centre);ctx.rotate(angle);ctx.fillStyle=identities.find(p=>p.id===player.id)?.color||'#fff7db';ctx.strokeStyle='#132d34';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(11,11);ctx.lineTo(0,6);ctx.lineTo(-11,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 }};
}
