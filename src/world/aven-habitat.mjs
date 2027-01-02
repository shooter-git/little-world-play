import {BIOMES,WORLD_RADIUS,PASSES,positionAt,biomeAt,offsetNormal,tangentBasis,sampleSurface,dot,cross,sub,scale,normalize} from './world-data.mjs';
import {shoulderPoint} from './aven-passes.mjs';
import {landscapeLocal,HIGH_MOUNTAIN} from './terrain/living-landscape.mjs';
const distance2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const distance=(a,b)=>Math.sqrt(distance2(a,b));
function random(seed){let n=seed>>>0;return ()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
export function scatterHabitat(world,emit=()=>{}){
 world.scenery=[];
 const legacyPois=world.pois.filter(p=>!['coastal','heights','landscape','departure'].includes(p.kind)),coastPois=world.pois.filter(p=>['coastal','heights'].includes(p.kind));
 const rng=random(world.seed);
 const add=(kind,n,s,yaw)=>{if(kind!=='flower'&&onApproach(n))return;if(landscapeLocal(n,HIGH_MOUNTAIN).distance<112)return;if(coastPois.some(p=>distance(n,p.normal)*WORLD_RADIUS<7))return;const pos=positionAt(n),region=biomeAt(n).id;if(['tree','pine','palm','rock'].includes(kind))world.scenery.push({normal:n,position:pos,radius:({tree:.45,pine:.35,palm:.24,rock:1.5}[kind])*s,height:(kind==='rock'?1.5:kind==='palm'?6:8)*s,kind,yaw});emit(kind,n,s,yaw,pos,region);};
 // Keep the takeoff and approach lanes free of scattered trunks.
 const lanes=PASSES.winds.map(({normal})=>{
  const start=BIOMES.find(b=>distance2(b.normal,normal)<(96/WORLD_RADIUS)**2);
  if(!start)return null;
  const keeper=world.pois.find(p=>p.id===start.id+'-npc')?.normal||start.normal;
  return {width:start.id==='northlight'?11:6,a:start.normal,side:normalize(cross(start.normal,normal)),arrival:normalize(cross(keeper,normal)),f:tangentBasis(start.normal,normal).forward};
 }).filter(Boolean);
 function onApproach(n){
  const p=n;
  return lanes.some(l=>distance2(p,l.a)<(130/WORLD_RADIUS)**2&&Math.min(Math.abs(dot(p,l.side)),Math.abs(dot(p,l.arrival)))*WORLD_RADIUS<l.width&&dot(p,l.f)>0);
 }
 // Each habitat has coherent groves, open observation grounds and a clear village approach.
 for(const b of BIOMES){for(let cluster=0;cluster<24;cluster++){const a=rng()*Math.PI*2,dist=28+rng()*125,center=offsetNormal(b.normal,Math.cos(a)*dist,Math.sin(a)*dist);if(biomeAt(center).id!==b.id)continue;
   const species=b.id==='northlight'?'pine':b.id==='shell'||b.id==='tideglass'?'palm':b.id==='ember'?'rock':b.id==='sunstone'?'rock':b.id==='clover'?'tree':'tree';
   const amount=b.id==='fernwood'?14:b.id==='clover'?6:b.id==='northlight'?8:4;
   for(let j=0;j<amount;j++){const n=offsetNormal(center,(rng()-.5)*24,(rng()-.5)*24),h=sampleSurface(n);if(h<1.4||biomeAt(n).id!==b.id)continue;if(legacyPois.some(p=>distance(n,p.normal)*WORLD_RADIUS<(p.kind==='landmark'?15:8)))continue;
    // Preserve a seven metre corridor between each guide and their landmark.
    const villageDist=distance(n,b.normal)*WORLD_RADIUS;if(villageDist<42){const delta=scale(sub(n,b.normal),WORLD_RADIUS),basis=tangentBasis(b.normal);if(Math.abs(dot(delta,basis.right))<5)continue;}
    add(species,n,species==='rock'?.6+rng()*1.5:.72+rng()*.6,rng()*Math.PI*2);
    if(j%3===0&&b.id!=='northlight'&&b.id!=='ember'&&b.id!=='sunstone')add('flower',offsetNormal(n,2,1),.7+rng()*.6,rng()*6.28);
   }
  }
  for(let j=0;j<46;j++){const n=offsetNormal(b.normal,(rng()-.5)*190,(rng()-.5)*190);if(sampleSurface(n)<.8||biomeAt(n).id!==b.id||legacyPois.some(p=>distance(n,p.normal)*WORLD_RADIUS<6))continue;add(j%4===0?'rock':b.id==='northlight'||b.id==='ember'||b.id==='sunstone'?'rock':'flower',n,j%4===0?.25+rng()*.45:.6+rng()*.5,rng()*6.28);}
 }
 // Separate seed keeps existing local scatter and collision in sync.
 const grove=random(world.seed^0x54e32);
 for(const hill of PASSES.hills){
  for(let j=0;j<15;j++){
   const x=j<6?28:j<11?57:hill.lake?-70:72;
   const n=shoulderPoint(hill,WORLD_RADIUS,x+grove()*13-6,Math.sin(j*2.4)*38+grove()*9);
   if(sampleSurface(n)<1.5||world.pois.some(p=>distance2(n,p.normal)<(18/WORLD_RADIUS)**2))continue;
   const region=biomeAt(n).id;
   const kind=j%4===2||region==='ember'||region==='sunstone'?'rock':region==='northlight'?'pine':region==='shell'?'palm':'tree';
   add(kind,n,.76+grove()*.62,grove()*Math.PI*2);
   // Cluster companions around the older trees and stone outcrops.
   if(j%3!==0)continue;
   for(let k=0;k<5;k++){
    const q=shoulderPoint(hill,WORLD_RADIUS,x+grove()*19-9,Math.sin(j*2.4)*38+grove()*20-6);
    if(sampleSurface(q)<1.8||world.pois.some(p=>distance2(q,p.normal)<(18/WORLD_RADIUS)**2))continue;
    add(kind,q,kind==='rock'?.62+grove()*1.75:.57+grove()*.81,grove()*Math.PI*2);
   }
  }
 }
}
