import {DoubleSide,MeshStandardMaterial} from '../../../vendor/three.module.min.js';

// One atlas per kit. Each placement has its own hinge and cargo state.
const finishes=new WeakMap();
export function fitCoffer(root,atlas){
 const body=root.getObjectByName('burl-cabinet');
 if(!body)return;
 const lid=root.getObjectByName('arched_lid'),tray=root.getObjectByName('burl-cargo');
 const base=root.getObjectByName('burl-base-far'),top=root.getObjectByName('burl-lid-far');
 let m=finishes.get(atlas);
 if(!m){
  m=new MeshStandardMaterial({name:'Cedar, gilt and peacock enamel',vertexColors:true,map:atlas||null,side:DoubleSide,roughness:.64,metalness:.035,emissive:atlas?0x535051:0x000000,emissiveMap:atlas||null});
  if(atlas)finishes.set(atlas,m);
 }
 for(const o of [body,lid,tray,base,top])o.material=m;
 const state=lid.coffer={top,tray,far:false,value:null,from:0,to:0,start:0,cargo:false};
 tray.visible=top.visible=base.visible=false;
 return (distance,tier,map)=>{
  const far=distance>(tier==='performance'?10:16)*(state.far?.84:1)||map>.35;
  state.far=top.visible=base.visible=far;
  lid.visible=body.visible=!far;
  tray.visible=state.cargo&&!far;
 };
}

export function openCoffer(r,work,collected,time,reduced){
 const c=r.part.coffer;
 const open=work?work.phase>0||work.complete:collected?.includes(r.poi.id);
 const target=open?1:0;
 c.reveal?.(!!open,time,reduced,c.value===null);
 if(c.to!==target){
  c.from=c.value??target;
  c.to=target;
  c.start=time;
 }
 const t=Math.max(0,Math.min(1,(time-c.start)/.43));
 c.value=c.value===null||reduced||!r.obj.visible?target:c.from+(target-c.from)*t*t*(3-2*t);
 c.top.rotation.x=r.part.rotation.x=r.rotation.x-1.59*c.value;
 c.cargo=!!(work?.phase&&!work.complete);
 c.tray.visible=c.cargo&&!c.far;
 r.halo.visible=false;
}
