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
 if(!bed.visible)return;
 s.far=far;
 const t=s.age,active=byStage[phase],previous=byStage[s.last];
 const breeze=quiet||far?0:Math.sin(clock*1.62+s.offset)*.038+Math.sin(clock*3.08+s.offset)*.014;
 for(let i=0;i<8;i++){
  const m=bed.children[i],type=i%4;
  const leaving=type!==0&&type===previous&&t<.29;
  // The new tree grows through the shoot. Use the compact model
  // for the shrinking shoot while the two crowns overlap.
  const small=far||(type===2&&leaving);
  m.visible=small===(i>=4)&&(!type||type===active||leaving);
  if(i===2&&m.userData.fold)m.userData.fold(m.visible&&!leaving&&t>0&&t<.98?t:0);
  if(!m.visible||!type)continue;
  const k=leaving?(1-t/.29)**2:Math.max(.008,1-(1-t)**3+.12*Math.sin(2*Math.PI*t)*(1-t));
  const width=Math.sqrt(k)*(type===2&&!leaving?1-.66*(1-t)**3:1);
  m.scale.set(width,k,width);
  m.position.y=.196*(1-k);
  m.rotation.z=breeze*(type===1?.35:1);
  m.rotation.y=s.offset*.09;
 }
}
