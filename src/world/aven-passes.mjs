// Distances along great circles between villages, in metres. Keep the
// centre of each saddle open for a footpath and a low approach in either direction.
const passages=[
 // origin, destination, local wind, lift strength, lift centres, sculpted shoulders
 [0,1,'Orchard breeze',8,[67,173,279,335],[[170,1,17],[239,-1,24]]],
 [0,3,'Saltwind',8,[74,186,296,364],[[167,-1,21],[261,1,13,1]]],
 [1,2,'Sundial rise',9,[78,201,320,390],[[235,1,31],[308,-1,20]]],
 [2,5,'Ochre divide',9,[84,209,338,406],[[161,-1,16],[225,-1,30],[303,1,23]]],
 [5,6,'Snowmelt',9,[89,217,342,469,591,723],[[172,1,24],[274,-1,30,1],[393,1,44],[478,1,22],[570,-1,25],[637,1,15]]],
 [6,0,'Bluewater reach',8.5,[74,196,316,444,568,637],[[171,-1,28],[259,1,18],[364,-1,37,1],[468,1,21],[534,-1,13]]],
 [1,6,'The high lakes',8.5,[78,194,322,449,585],[[163,1,19],[268,-1,32],[373,1,20,1],[464,-1,26]]]
];
export function survey(biomes,R,basis){
 const hills=[],winds=[];
 for(const [from,to,name,strength,stops,spurs] of passages){
  const a=biomes[from].normal,b=biomes[to].normal,{forward:f,right}=basis(a,b);
  const at=m=>a.map((v,k)=>v*Math.cos(m/R)+f[k]*Math.sin(m/R));
  for(const m of stops)winds.push({id:'pass-'+from+'-'+to+'-'+m,name,kind:'pass',region:biomes[from].id,normal:at(m),radius:62,strength});
  for(const [m,side,h,lake] of spurs){
   const normal=at(m),forward=basis(normal,b).forward;
   hills.push({normal,forward,right,side,h,lake,min:Math.cos(106/R)});
  }
 }
 return {hills,winds};
}
// Taper each spur to zero with a level tangent. A smaller offset crown
// makes the silhouettes asymmetrical. Tarns use the actual ocean surface.
function rise(x,z){
 const t=Math.max(0,1-x*x-z*z);
 return t*t*(3-2*t);
}
export function relief(n,hills,R){
 let dh=0;
 for(const {normal:a,forward:f,right:r,side,h,lake,min} of hills){
  if(a[0]*n[0]+a[1]*n[1]+a[2]*n[2]<min)continue;
  const x=(r[0]*n[0]+r[1]*n[1]+r[2]*n[2])*R*side,z=(f[0]*n[0]+f[1]*n[1]+f[2]*n[2])*R;
  dh+=h*(.68*rise((x-48)/45,z/62)+.32*rise((x-55)/26,(z+14)/32));
  if(lake)dh-=10*rise((x+38)/30,(z-3)/47);
 }
 return dh;
}
export function shoulderPoint(hill,R,x,z){
 const {normal:a,forward:f,right:r,side}=hill;
 const len=Math.hypot(R,x,z);
 return a.map((v,k)=>(v*R+x*side*r[k]+z*f[k])/len);
}
