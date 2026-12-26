import {Group,Mesh,MeshStandardMaterial,DoubleSide} from './vendor/three.module.min.js';
import {brush} from './atelier-cloth.mjs';
import {RAINDROP} from './raindrop-art.mjs';
import {loadSculpture} from './packed-sculpture.mjs';

export const isDewBed=p=>p.kind==='resource'&&p.region==='fernwood';
const byStage=[1,0,2,3];
export async function loadNursery(loader){
 return await loadSculpture(loader,RAINDROP,'raindrop.task');
}
const materials=new WeakMap();
export function plantBed(source,poi,pigment){
 if(!materials.has(source))materials.set(source,brush(new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.81}),pigment,1));
 const bed=new Group();
 bed.name=poi.name;
 for(const end of ['','-far']){
  for(const key of ['willow','untended','shoot','raindrop']){
   const name=key+end;
   const m=new Mesh(source.getObjectByName(name).geometry,materials.get(source));
   m.name=name;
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
  m.visible=far===(i>=4)&&(!type||type===active||leaving);
  if(!m.visible||!type)continue;
  const k=leaving?(1-t/.29)**2:Math.max(.008,1-(1-t)**3+.12*Math.sin(2*Math.PI*t)*(1-t));
  const width=Math.sqrt(k);
  m.scale.set(width,k,width);
  m.position.y=.196*(1-k);
  m.rotation.z=breeze*(type===1?.35:1);
  m.rotation.y=s.offset*.09;
 }
}
