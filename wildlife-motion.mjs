// Small, deterministic shoals; cosmetic state only, never written to the expedition.
const axes=['x','y','z'],velocities=['vx','vy','vz'],keys=[...axes,...velocities];
const STEP=1/30,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createShoal({count,seed=17,centre=[0,5,0],extent=[10,3,13],speed=1,spacing=1.1,social=true}){
 let rng=seed>>>0;const random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const fish=[];
 for(let id=0;id<count;id++){
  let x,y,z,attempts=0;
  do{let u,v,w;do{u=random()*2-1;v=random()*2-1;w=random()*2-1;}while(u*u+v*v+w*w>1);x=centre[0]+u*extent[0]*.65;y=centre[1]+v*extent[1]*.65;z=centre[2]+w*extent[2]*.65;attempts++;}while(attempts<200&&fish.some(f=>Math.hypot(x-f.x,y-f.y,z-f.z)<spacing*1.2));
  const angle=(random()-.5)*1.2,pace=speed*(.8+random()*.35),phase=random()*Math.PI*2;
  fish.push({id,x,y,z,vx:Math.cos(angle)*pace,vy:0,vz:Math.sin(angle)*pace,pace,phase});
 }

 const previous=fish.map(f=>({...f})),display=fish.map(f=>({...f})),forces=fish.map(()=>[0,0,0]);let last=null,accumulator=0,elapsed=0,steps=0;
 function step(player){elapsed+=STEP;steps++;
  for(let i=0;i<count;i++){
   const f=fish[i],force=forces[i];let ax=0,ay=0,az=0,cx=0,cy=0,cz=0,vx=0,vy=0,vz=0,neighbors=0;
   for(let j=0;j<count;j++){if(i===j)continue;const q=fish[j],dx=f.x-q.x,dy=f.y-q.y,dz=f.z-q.z,d2=dx*dx+dy*dy+dz*dz;if(d2<spacing*spacing*16){neighbors++;cx+=q.x;cy+=q.y;cz+=q.z;vx+=q.vx;vy+=q.vy;vz+=q.vz;}if(d2<spacing*spacing*2.25){const strength=(1-Math.sqrt(d2)/(spacing*1.5))*2.2/(Math.sqrt(d2)||.01);ax+=dx*strength;ay+=dy*strength;az+=dz*strength;}}
   if(social&&neighbors){ax+=(cx/neighbors-f.x)*.035+(vx/neighbors-f.vx)*.4;ay+=(cy/neighbors-f.y)*.035+(vy/neighbors-f.vy)*.4;az+=(cz/neighbors-f.z)*.035+(vz/neighbors-f.vz)*.4;}
   // Each fish wanders independently through a volume, rather than on a shared orbit.
   ax+=Math.cos(elapsed*.19+f.phase)*.2;az+=Math.sin(elapsed*.14+f.phase*1.7)*.2;ay+=Math.sin(elapsed*.23+f.phase)*.055;
   for(let k=0;k<3;k++){const offset=f[axes[k]]-centre[k],edge=extent[k]*.63;const pull=-Math.sign(offset)*Math.max(0,Math.abs(offset)-edge)*.8;if(k===0)ax+=pull;else if(k===1)ay+=pull*1.7;else az+=pull;}
   if(player){const dx=f.x-player.x,dy=f.y-player.y,dz=f.z-player.z,dist=Math.hypot(dx,dy,dz),range=2.7+(player.lanternOn?2.2:0)+Math.min(1.5,player.speed*.3);if(dist<range){const strength=(1-dist/range)**2*4/(dist||1);ax+=(dist?dx:Math.cos(f.phase))*strength;ay+=(dist?dy:.15)*strength;az+=(dist?dz:Math.sin(f.phase))*strength;}}
   const acceleration=Math.hypot(ax,ay,az),limit=speed*1.1;force[0]=ax*Math.min(1,limit/(acceleration||1));force[1]=ay*Math.min(1,limit/(acceleration||1));force[2]=az*Math.min(1,limit/(acceleration||1));
  }
  for(let i=0;i<count;i++){const f=fish[i];Object.assign(previous[i],f);const a=forces[i];f.vx+=a[0]*STEP;f.vy+=a[1]*STEP;f.vz+=a[2]*STEP;const length=Math.hypot(f.vx,f.vy,f.vz),pace=clamp(length,f.pace*.65,f.pace*1.45),k=pace/(length||1);f.vx*=k;f.vy*=k;f.vz*=k;f.x+=f.vx*STEP;f.y+=f.vy*STEP;f.z+=f.vz*STEP;
   // A safety boundary after prolonged avoidance; steering normally turns before this.
   for(let j=0;j<3;j++){const axis=axes[j],velocity=velocities[j],bound=clamp(f[axis],centre[j]-extent[j],centre[j]+extent[j]);if(bound!==f[axis]){f[axis]=bound;f[velocity]*=-.3;}}
  }
 }
 function update(time,player=null,reduced=false){if(last===null)last=time;const delta=clamp(time-last,0,.15);last=time;if(!reduced){accumulator+=delta;while(accumulator+1e-9>=STEP){step(player);accumulator-=STEP;}}const blend=clamp(accumulator/STEP,0,1);for(let i=0;i<count;i++){const f=fish[i],p=previous[i],d=display[i];for(const k of keys)d[k]=p[k]+(f[k]-p[k])*blend;}return display;}
 return {update,stats:()=>({count,steps}),bounds:{centre,extent}};
}
