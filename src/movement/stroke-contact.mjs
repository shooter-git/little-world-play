import {Vector3} from '../../vendor/three.module.min.js';
import {OCEAN_RADIUS,waveHeight} from '../world/terrain/ocean.mjs';
const probe=new Vector3(),normal=new Vector3(),coords=[];
function glove(){
 return {time:-Infinity,anchor:new Vector3(),forward:new Vector3(),above:false,previous:new Vector3(),height:0};
}
// Follow the actual moving hand, including the tilt on entry and on surfacing.
// Return the striking side for audio, even before the wake has streamed in.
export function strokeContact(a,mode,speed,lit,t,reset){
 const wet=mode==='swim'||mode==='dive';
 if(!wet){if(a.stroke){a.stroke.active=false;a.stroke.mode=mode;}return -1}
 const r=a.stroke??={active:false,gloves:[glove(),glove()],centre:new Vector3(),forward:new Vector3()};
 const fresh=reset||r.mode!==mode||t<r.t||t-r.t>.28||r.centre.dot(a.root.position)<a.root.position.length()-.1;
 r.centre.copy(a.root.position).normalize();
 r.forward.set(0,1,0).applyQuaternion(a.root.quaternion).projectOnPlane(r.centre).normalize();
 r.centre.multiplyScalar(OCEAN_RADIUS).addScaledVector(r.forward,1.34).normalize();
 r.active=mode==='swim';r.speed=speed;
 let side=-1;
 if(mode==='swim'){
  for(let i=0;i<2;i++){
   const g=r.gloves[i],l=a.rig.sides[i];
   const off=speed<.65||i===1&&lit;
   if(fresh||off){g.above=false;g.time=-Infinity}
   if(off)continue;
   (l.tip||l.hand).getWorldPosition(probe);
   normal.copy(probe).normalize().multiplyScalar(OCEAN_RADIUS).toArray(coords);
   const height=probe.length()-OCEAN_RADIUS-waveHeight(coords,t);
   if(height>.042)g.above=true;
   if(g.above&&height<=0&&g.height>0){
    g.above=false;
    if(t-g.time>.53){
     const u=g.height/(g.height-height);
     g.anchor.lerpVectors(g.previous,probe,u).normalize();
     g.forward.copy(r.forward);g.time=t-(1-u)*(t-r.t);side=i;
    }
   }
   g.height=height;g.previous.copy(probe);
  }
 }else if(!fresh&&speed>.65){
  const half=Math.floor(a.swimPhase/Math.PI);
  if(half!==r.half&&(!lit||!(half&1)))side=half&1;
 }
 r.half=Math.floor(a.swimPhase/Math.PI);r.t=t;r.mode=mode;
 return side;
}
