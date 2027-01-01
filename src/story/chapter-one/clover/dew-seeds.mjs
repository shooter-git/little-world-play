import {Group,Mesh,MeshStandardMaterial,DoubleSide} from '../../../../vendor/three.module.min.js';
import {brush} from '../../../characters/atelier-cloth.mjs';
import {RAINDROP} from '../../../art/raindrop-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

export const isDewBed=p=>p.kind==='resource'&&p.region==='fernwood';
const byStage=[1,0,2,3];
export async function loadNursery(loader){
 return await loadSculpture(loader,RAINDROP,'raindrop.task');
}
const materials=new WeakMap();
// Keep one draw per shoot. A new plot owns the movable near surface,
// while the accessors on the loaded sculpture remain the rest pose.
function hinges(m,template){
 const {regions,splitStart,parents}=template.userData;
 if(!regions)return;
 const rest=template.geometry.attributes;
 const g=m.geometry=template.geometry.clone();
 const sides=new Int8Array(rest.position.count);
 for(let i=0;i<sides.length;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  sides[i]=k<regions.east||k>=regions.tip?0:k<regions.west?1:-1;
 }
 let last=0;
 m.userData.fold=t=>{
  if(last===t)return;
  last=t;
  // Leaves share the stem fork. Rotate each dew drop and its veins
  // with its own blade. The left blade trails by two frames at 30 Hz.
  for(let side=-1;side<=1;side+=2){
   const u=Math.min(1,Math.max(0,(t-(side===1?.19:.29))/.69));
   const angle=t===0?0:side*(.65*(1-u)**2-.095*Math.sin(Math.PI*u)**2);
   const c=Math.cos(angle),s=Math.sin(angle);
   for(let i=0;i<sides.length;i++){
    if(sides[i]!==side)continue;
    const x=rest.position.getX(i)-.007,y=rest.position.getY(i)-.603;
    const nx=rest.normal.getX(i),ny=rest.normal.getY(i);
    g.attributes.position.setXY(i,.007+c*x-s*y,.603+s*x+c*y);
    g.attributes.normal.setXY(i,c*nx-s*ny,s*nx+c*ny);
   }
  }
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
 };
}
// Each fork grows out of the trunk before its leaves open and its bells
// drop. Use the sculpt's own pivots, including vertices split at UV seams.
// Only the moving bed needs a writable copy. Resting beds share the asset.
function crown(m,template){
 const {regions,splitStart,parents,branches}=template.userData;
 if(!branches)return;
 const rest=template.geometry.attributes.position;
 let motion;
 m.userData.bloom=t=>{
  if(t===1){
   if(motion){
    m.geometry=template.geometry;
    motion.geometry.dispose();
    motion=null;
   }
   return;
  }
  if(!motion){
   const groups=branches.map(([root,tip],j)=>{
    const fork=[],leaf=[],bell=[];
    for(let i=0;i<rest.count;i++){
     const k=i<splitStart?i:parents[i-splitStart];
     if(k<regions['fork'+j]||k>=(regions['fork'+(j+1)]??splitStart))continue;
     (k<regions['leaf'+j]?fork:k<regions['bell'+j]?leaf:bell).push(i);
    }
    return {fork,leaf,bell,root,tip,delay:j*.049};
   });
   const geometry=m.geometry=template.geometry.clone();
   motion={geometry,groups};
  }
  const p=m.geometry.attributes.position;
  for(let j=0;j<motion.groups.length;j++){
   const {root,tip,fork,leaf,bell,delay}=motion.groups[j];
   const age=t-delay;
   const u=Math.min(1,Math.max(0,(age-.07)/.47));
   const reach=u*u*(3-2*u);
   growPart(rest,p,fork,root,reach,0,0,0);
   const dx=(root[0]-tip[0])*(1-reach),dy=(root[1]-tip[1])*(1-reach),dz=(root[2]-tip[2])*(1-reach);
   growPart(rest,p,leaf,tip,openBud((age-.23)/.51),dx,dy,dz);
   growPart(rest,p,bell,tip,openBud((age-.47)/.43),dx,dy,dz);
  }
  p.needsUpdate=true;
 };
}
function openBud(t){
 if(t<=0||t>=1)return t<=0?0:1;
 return t*t*(3-2*t)+.78*Math.sin(t*Math.PI)**2*t;
}
function growPart(rest,p,indices,o,f,dx,dy,dz){
 const x=dx+o[0]*(1-f),y=dy+o[1]*(1-f),z=dz+o[2]*(1-f);
 for(let j=0;j<indices.length;j++){
  const i=indices[j];
  p.setXYZ(i,x+f*rest.getX(i),y+f*rest.getY(i),z+f*rest.getZ(i));
 }
}
export function plantBed(source,poi,pigment){
 if(!materials.has(source))materials.set(source,brush(new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.81}),pigment,1));
 const bed=new Group();
 bed.name=poi.name;
 for(const end of ['','-far']){
  for(const key of ['willow','untended','shoot','raindrop']){
   const name=key+end;
   const m=new Mesh(source.getObjectByName(name).geometry,materials.get(source));
   m.name=name;
   if(name==='shoot')hinges(m,source.getObjectByName(name));
   if(name==='raindrop')crown(m,source.getObjectByName(name));
   m.castShadow=m.receiveShadow=true;
   m.visible=!end&&(key==='willow'||key==='untended');
   bed.add(m);
  }
 }
 bed.userData.seed={phase:-1,last:-1,age:1,far:false,offset:poi.workIndex*2.3};
 return bed;
}
// All local animation is derived from authoritative workProgress. Restoring
// a save or catching up to another player must show the correct plant at once.
export function tend(bed,phase,clock,dt,quiet,distance){
 const s=bed.userData.seed;
 const far=distance>(s.far?10:13);
 if(phase!==s.phase){
  s.last=s.phase;
  s.age=s.phase>=0&&phase===s.phase+1?0:1;
  s.phase=phase;
 }
 if(quiet||far||!bed.visible)s.age=1;
 else if(s.age<1)s.age=Math.min(1,s.age+dt/.72);
 if(!bed.visible){
  bed.children[3].userData.bloom?.(1);
  return;
 }
 s.far=far;
 const t=s.age,active=byStage[phase],previous=byStage[s.last];
 const breeze=quiet||far?0:Math.sin(clock*1.62+s.offset)*.038+Math.sin(clock*3.08+s.offset)*.014;
 for(let i=0;i<8;i++){
  const m=bed.children[i],type=i%4;
  const end=type===2?.46:.29;
  const leaving=type!==0&&type===previous&&t<end;
  // The new tree grows through the shoot. Use the compact model
  // for the shrinking shoot while the two crowns overlap.
  const small=far||(type===2&&leaving);
  m.visible=small===(i>=4)&&(!type||type===active||leaving);
  if(i===2&&m.userData.fold)m.userData.fold(m.visible&&!leaving&&t>0&&t<.98?t:0);
  if(i===3)m.userData.bloom?.(m.visible?t:1);
  if(!m.visible||!type)continue;
  // Hold the old leaf pair until the trunk can carry the new canopy.
  const retreat=type===2?Math.max(0,(t-.16)/.30):t/end;
  const k=type===3?.35+.65*(1-(1-t)**4):leaving?1-retreat*retreat*(3-2*retreat):Math.max(.008,1-(1-t)**3+.12*Math.sin(2*Math.PI*t)*(1-t));
  const width=type===3?k:Math.sqrt(k)*(type===2&&!leaving?1-.66*(1-t)**3:1);
  m.scale.set(width,k,width);
  m.position.y=.196*(1-k);
  m.rotation.z=breeze*(type===1?.35:1);
  m.rotation.y=s.offset*.09;
 }
}
