// Reusable stock stays in the jig; a mistaken bend can be eased back out.
export const RIB_PROFILE=[35,70,35];
export function newWorkshop(){return {bends:[0,0,0],jaw:0,formed:false,hoisted:false,rolled:false,cradle:{x:-2,z:3,yaw:Math.PI/2},bump:false};}
export function workshopStep(w,operation,input,dt,assist=false){
 if(operation==='form'&&!w.formed){
  w.bends[w.jaw]=Math.max(0,Math.min(RIB_PROFILE[w.jaw],w.bends[w.jaw]+(input.vertical>0?1:input.moveY||0)*dt*22));
 }
 if(operation==='roll'&&w.hoisted&&!w.rolled){
  const c=w.cradle,yaw=c.yaw+(input.moveX||0)*dt*.85,x=c.x+Math.sin(yaw)*(input.moveY||0)*dt*2,z=c.z-Math.cos(yaw)*(input.moveY||0)*dt*2;
  // Cradle has a long load: both ends must clear posts and the workbench.
  w.bump=[-2.2,0,2.2].some(a=>{const px=x+Math.sin(yaw)*a,pz=z-Math.cos(yaw)*a;return Math.abs(px)>9.2||Math.abs(pz)>7.7||px< -3&&pz< -2.3||[-8,8].some(gx=>[-5,5].some(gz=>Math.hypot(px-gx,pz-gz)<1.2));});
  if(!w.bump)Object.assign(c,{x,z,yaw});
  const aligned=Math.abs(Math.sin(c.yaw))<(assist?.55:.3);if(Math.hypot(c.x-3,c.z)<1.3&&aligned)w.rolled=true;
 }
}
export function checkRib(w,assist=false){
 if(Math.abs(w.bends[w.jaw]-RIB_PROFILE[w.jaw])>(assist?13:7))return false;
 if(w.jaw<2)w.jaw++;else w.formed=true;return true;
}
export function workshopGuidance(w,operation){return operation==='form'?`Forming bend ${w.jaw+1} of 3 · ${Math.round(w.bends[w.jaw])}° / template ${RIB_PROFILE[w.jaw]}°. Hold ↑ to press against the template stop; pull the stick back to release. Open the bench to seat this bend.`:w.bump?'The long load meets an obstacle. Reverse and make a wider turn.':`Powered cradle · guide it onto the brass launch marks. Stick: push/reverse and steer. Distance ${Math.hypot(w.cradle.x-3,w.cradle.z).toFixed(1)} m.`;}
export function validWorkshop(w){return !!w&&Array.isArray(w.bends)&&w.bends.length===3&&w.bends.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&Number.isInteger(w.jaw)&&w.jaw>=0&&w.jaw<=2&&['formed','hoisted','rolled','bump'].every(k=>typeof w[k]==='boolean')&&['x','z','yaw'].every(k=>Number.isFinite(w.cradle?.[k])&&Math.abs(w.cradle[k])<1e6)&&(!w.formed||w.jaw===2&&w.bends.every((v,i)=>Math.abs(v-RIB_PROFILE[i])<=13))&&(!w.rolled||w.hoisted)&&(!w.hoisted||w.formed);}
