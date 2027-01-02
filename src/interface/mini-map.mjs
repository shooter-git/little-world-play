import {MOUNTAIN_TRAIL,HIGH_MOUNTAIN,landscapePoint} from '../world/terrain/living-landscape.mjs';
import {resolveWaypoint} from './waypoints.mjs';
import {WORLD_RADIUS,BIOMES,sampleSurface,biomeAt,tangentBasis,normalize,scale,sub,dot,length} from '../world/world-data.mjs';
export function mapOffset(normal,point,range=85){
 const basis=tangentBasis(normal),n=normalize(point),cos=Math.max(-1,Math.min(1,dot(normal,n))),angle=Math.acos(cos),tangent=sub(n,scale(normal,cos)),span=length(tangent);
 if(angle<1e-7)return {x:0,y:0};if(span<1e-7)return {x:0,y:-Math.PI*WORLD_RADIUS/range};
 const scaleToMap=angle*WORLD_RADIUS/(range*span);return {x:dot(tangent,basis.right)*scaleToMap,y:-dot(tangent,basis.forward)*scaleToMap};
}
const colors=[0x426956,0x9b9e5e,0xb7a277,0xa9b197,0x668d84,0x746559,0xc7d6d4];

// The survey covers a wider area than the glass. Move the finished plate
// under the needle while a new one is drying (including the walk between tiles).
const survey=85,glass=52,S=240,C=S/2;
const ridge=MOUNTAIN_TRAIL.map(([x,y])=>landscapePoint(HIGH_MOUNTAIN,x,y));
const washes=[0x9fbe6d,0xc5c372,0xe8a765,0xf1ce82,0x83be91,0xc58458,0xe0eadf];
const roadKinds=new Set(['landmark','shrine','npc','resource']);
function hillshade(a,i,x,y,h,b,heights){
 const west=x?heights[i-1]:h,north=y?heights[i-48]:h;
 const slope=(2*h-north-west)*.12;
 const pigment=h<0?h<-25?0x124563:h<-10?0x146d89:h<-3?0x169aab:0x55d6b5:washes[b];
 const value=1+Math.max(-.29,Math.min(.24,slope));
 a[i*4]=(pigment>>16)*value;a[i*4+1]=(pigment>>8&255)*value;a[i*4+2]=(pigment&255)*value;a[i*4+3]=255;
}

// Intersect each triangle with a height plane. The shared diagonal keeps
// coves and saddles connected as the survey centre moves.
function trace(g,heights,row){
 const step=S/47;
 function edge(x,y,u,v,a,b,c,k){
  if((a<k)===(b<k)&&(a<k)===(c<k))return;
  if((a<k)!==(b<k))g.moveTo(x+(u-x)*(k-a)/(b-a),y);
  else g.moveTo(u+(x-u)*(k-b)/(c-b),y+(v-y)*(k-b)/(c-b));
  if((a<k)!==(c<k))g.lineTo(x,y+(v-y)*(k-a)/(c-a));
  else g.lineTo(u+(x-u)*(k-b)/(c-b),y+(v-y)*(k-b)/(c-b));
 }
 for(const h of [-40,-25,-12,-4,0,6,14,24,36,48,60,72]){
  let drawn=false;
  for(let y=Math.max(1,row-1);y<=row&&y<48;y++)for(let x=1;x<48;x++){
   const i=y*48+x,a=heights[i-49],b=heights[i-48],c=heights[i-1],d=heights[i];
   if(a<h&&b<h&&c<h&&d<h||a>=h&&b>=h&&c>=h&&d>=h)continue;
   if(!drawn){g.beginPath();drawn=true}
   const u=x*step,v=y*step;
   edge(u-step,v-step,u,v,a,b,c,h);
   edge(u,v,u-step,v-step,d,c,b,h);
  }
  if(!drawn)continue;
  if(h===0){g.lineWidth=7;g.strokeStyle='#13596f99';g.stroke()}
  g.lineWidth=h===0?3.6:1.7;
  g.strokeStyle=h===0?'#fff3bf':h<0?'#a1ffdc94':'#69492980';
  g.stroke();
 }
}
// Project physical landmarks onto the tangent plane used by the height survey.
// Beyond the near hemisphere, projection would repeat far-side villages.
function engrave(g,world,n,basis,row,tiles){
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
   const [x,y]=project(p),r=Math.min(14,tree.height*1.56);
   if(x< -r||x>S+r||y< -r||y>S+r)continue;
   const tile=tree.kind==='pine'?1:tree.kind==='palm'?2:0;
   if(tiles){
    g.drawImage(tiles,48*(tile%2),tile===2?48:0,48,48,x-r,y-r,2*r,2*r);
   }else{
    g.beginPath();g.arc(x,y,r*.58,0,Math.PI*2);g.fillStyle='#306449';g.fill();
   }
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
  if(tiles){g.drawImage(tiles,48,48,48,48,x-13,y-13,26,26);continue}
  g.fillStyle='#64332b';g.fillRect(x-5,y-4,10,9);
  g.fillStyle='#e18c4b';g.fillRect(x-4,y-3,8,4);
  g.fillStyle='#ffefae';g.fillRect(x-2,y-3,2,2);
 }
}
export function sampleRows(n,basis,start,end,samples,biomes){
 const point=[0,0,0];
 for(let y=start;y<end;y++)for(let x=0;x<48;x++){
  const east=(x/47*2-1)*survey,north=(1-y/47*2)*survey;
  for(let i=0;i<3;i++)point[i]=n[i]*WORLD_RADIUS+(basis.right[i]*east+basis.forward[i]*north);
  const inv=1/Math.hypot(...point);
  for(let i=0;i<3;i++)point[i]*=inv;
  const h=sampleSurface(point),index=y*48+x;
  samples[index]=h;biomes[index]=BIOMES.indexOf(biomeAt(point));
 }
}

export function createMiniMap(canvas,{schedule=callback=>setTimeout(callback,0),background=true}={}){
 const ctx=canvas.getContext('2d'),terrain=document.createElement('canvas');terrain.width=terrain.height=48;
 const paint=terrain.getContext('2d'),heights=new Float32Array(2304),data=paint.createImageData(48,48);
 const sheet=document.createElement('canvas');sheet.width=sheet.height=S;
 const plate=sheet.getContext('2d',{willReadFrequently:true}),ink=document.createElement('canvas');ink.width=ink.height=48;
 const wash=ink.getContext('2d'),relief=wash.createImageData(48,48);
 const marks=document.createElement('canvas');marks.width=marks.height=S;
 // CPU-backed survey layers avoid deferred clears retaining symbols on empty plates.
 const detail=marks.getContext('2d',{willReadFrequently:true});
 const contours=document.createElement('canvas');contours.width=contours.height=S;
 const lines=contours.getContext('2d',{willReadFrequently:true});
 lines.lineCap='round';
 let last=null,pending=false,sites=null,world=null,rim=null,art=null;
 if(canvas.id==='mini-map'){
  rim=new Image();rim.src=new URL('../../assets/folio/bezel.webp',import.meta.url).href;
  art=new Image();art.src=new URL('../../assets/folio/copse.webp',import.meta.url).href;
 }
 // One in-flight grid at a time. A CSP, unavailable worker or offline
 // module failure falls back to the same 24 small batches for this session.
 let worker,timeout,samples,biomes;
 function rebuild(n,basis){
  pending=true;let row=0;
  const source=world;
  let tiles;
  function fallback(){
   clearTimeout(timeout);
   if(worker){worker.onmessage=worker.onerror=worker.onmessageerror=null;worker.terminate();worker=null}
   background=false;
   schedule(slice);
  }
  lines.clearRect(0,0,S,S);
  function slice(){
   if(world!==source){pending=false;return}
   if(!row)tiles=art?.naturalWidth?art:null;
   const end=Math.min(48,row+(worker?12:2));
   if(!worker){
    samples??=new Float64Array(2304);biomes??=new Uint8Array(2304);
    sampleRows(n,basis,row,end,samples,biomes);
   }
   for(let y=row;y<end;y++)for(let x=0;x<48;x++){
    const ix=y*48+x,h=samples[ix],b=biomes[ix];
    heights[ix]=h;hillshade(relief.data,ix,x,y,h,b,heights);
    const v=h<0?(h<-3?0x255568:0x427d87):colors[b],i=ix*4,shade=h<0?1:Math.max(.78,Math.min(1.12,1+h*.004));
    data.data[i]=(v>>16)*shade;data.data[i+1]=(v>>8&255)*shade;data.data[i+2]=(v&255)*shade;data.data[i+3]=255;
   }
   while(row<end){
    row+=2;
    trace(lines,heights,row-1);
    engrave(detail,world,n,basis,row,tiles);
   }
   if(row<48){schedule(slice);return;}
   paint.putImageData(data,0,0);
   wash.putImageData(relief,0,0);
   // Sample centres 0 and 47 correspond to the outer edges of the field.
   plate.drawImage(ink,.5,.5,47,47,0,0,S,S);
   // The local pigment still shows through as a region-specific undertone.
   plate.globalAlpha=.13;plate.drawImage(terrain,.5,.5,47,47,0,0,S,S);plate.globalAlpha=1;
   plate.drawImage(contours,0,0);plate.drawImage(marks,0,0);
   last={n,basis,tiles};pending=false;
  }
  if(background&&typeof Worker==='function'){
   try{
    worker??=new Worker(new URL('./relief-worker.mjs',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
     clearTimeout(timeout);
     worker.onmessage=worker.onerror=worker.onmessageerror=null;
     samples=data.samples;biomes=data.biomes;
     schedule(slice);
    };
    worker.onerror=worker.onmessageerror=e=>{e.preventDefault();fallback()};
    timeout=setTimeout(fallback,2500);
    // Transfer the previous buffers back for reuse after the plate commits.
    worker.postMessage({n,basis,samples,biomes},samples?[samples.buffer,biomes.buffer]:[]);
    samples=biomes=null;
   }catch{fallback()}
  }else schedule(slice);
 }
 function disc(x,y,r,color,outline){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=3;ctx.stroke();}
 }
 return {update(sim,player,targetId,identities=[]){
  if(world!==sim.world){last=null;world=sim.world;sites=world.pois.filter(p=>p.kind==='shrine'||p.kind==='npc'||p.kind==='landmark');}
  const n=player.normal,basis=tangentBasis(n),d=last?dot(n,last.n):0;
  if(!pending&&(!last||d<.999922||(!last.tiles&&art?.naturalWidth)))rebuild([...n],basis);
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
  const target=resolveWaypoint(world,sim,targetId,identities);
  const occupied=[];
  let bearing=0,dist=0;
  if(target){
   const v=mapOffset(n,target.position,glass);
   bearing=Math.atan2(v.y,v.x);dist=Math.hypot(v.x,v.y)*R;
   const radius=dist<36?27:Math.min(59,dist);
   if(dist>=2)occupied.push({x:radius*Math.cos(bearing),y:radius*Math.sin(bearing)});
  }
  const pins=[];
  // Draw the short leader lines first, behind the bearing and the names.
  for(const peer of Object.values(sim.players)){
   if(peer.id===player.id||peer.id===target?.playerId)continue;
   const v=mapOffset(n,peer.position,glass);if(Math.hypot(v.x,v.y)>.9)continue;
   const x=v.x*R,y=v.y*R,pin=placePin(x,y,occupied);
   occupied.push(pin);
   const identity=identities.find(p=>p.id===peer.id);
   const color=identity?.color||'#99dcff';
   pins.push({pin,color,symbol:identity?.symbol||'●'});
   const length=Math.hypot(x-pin.x,y-pin.y);
   if(length>16){
    // Stop short of the needle even when several explorers share a position.
    const t=Math.min(1,(Math.hypot(pin.x,pin.y)-22)/length);
    ctx.beginPath();ctx.moveTo(pin.x,pin.y);ctx.lineTo(pin.x+(x-pin.x)*t,pin.y+(y-pin.y)*t);
    ctx.lineWidth=4;ctx.strokeStyle='#122735';ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();
   }
  }
  for(const poi of sites){
   if(poi.id===targetId||dot(poi.normal,n)<Math.cos(glass/WORLD_RADIUS)||!sim.discovered.includes(poi.id))continue;
   const v=mapOffset(n,poi.position,glass),x=v.x*R,y=v.y*R,r=Math.hypot(x,y);
   if(r>68||r<25||occupied.some(p=>(p.x-x)**2+(p.y-y)**2<22**2))continue;
   disc(x,y,6,poi.kind==='shrine'?'#b3ede0':'#fff6da','#213e39');
  }
  function badge(x,y,color,symbol){
   disc(x,y,14,'#102936','#081d29');disc(x,y,12,'#102936',color);
   ctx.fillStyle=color;ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(symbol,x,y+1,18);
  }
  for(const {pin,color,symbol} of pins)badge(pin.x,pin.y,color,symbol);
  if(target){
   const color=target.color||'#ffbf4a';
   if(dist<2)disc(0,0,23,color,'#12423f');
   else{
    ctx.save();ctx.rotate(bearing);
    if(dist<36){
     // A close destination becomes a curved bearing pointer, never a false dot.
     ctx.beginPath();ctx.moveTo(20,-14);ctx.quadraticCurveTo(24,0,20,14);
     ctx.lineTo(36,0);ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=4;
     ctx.fillStyle=color;ctx.strokeStyle='#45271e';ctx.fill();ctx.stroke();
    }else{
     const x=Math.min(59,dist);
     for(let i=26;i<x-16;i+=12)disc(i,0,3,'#fff4ba','#67412b');
     if(target.playerId){
      // A gilt lozenge links the selected friend's badge to the waypoint key.
      ctx.beginPath();ctx.moveTo(x+18,0);ctx.lineTo(x,18);ctx.lineTo(x-18,0);ctx.lineTo(x,-18);ctx.closePath();
      ctx.fillStyle='#ffcb54';ctx.strokeStyle='#45271e';ctx.lineWidth=2;ctx.stroke();ctx.fill();
      ctx.rotate(-bearing);
      badge(x*Math.cos(bearing),x*Math.sin(bearing),color,target.symbol||'●');
     }else{
      ctx.beginPath();ctx.moveTo(x+13,0);ctx.lineTo(x,11);ctx.lineTo(x-12,0);ctx.lineTo(x,-11);ctx.closePath();
      ctx.lineWidth=4;ctx.strokeStyle='#46291e';ctx.stroke();ctx.fillStyle=color;ctx.fill();
      disc(x,0,4,'#fff8d2');
     }
    }
    ctx.restore();
   }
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
