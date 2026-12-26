import {Vector3} from './vendor/three.module.min.js';
import {OCEAN_RADIUS,waveHeight} from './ocean.mjs';
import {sampleSurface} from './world-data.mjs';
// The roll and coat float behind the neck. Drop the hips seven degrees
// while keeping the mouth on the same swell and the dive pose unchanged.
export const SURFACE_SWIM_PITCH=1.12;
const point=new Vector3(),up=new Vector3();
export function swimmerWaterline(normal,time){
 const depth=Math.max(0,-sampleSurface(normal)),x=Math.max(0,Math.min(1,(depth-.15)/1.85));
 return OCEAN_RADIUS+waveHeight(normal.map(n=>n*OCEAN_RADIUS),time)*x*x*(3-2*x);
}
// The movement reference is standing-height. Keep the breathing point just above
// the swell instead of placing the pitched torso at that reference. Apply the
// same ceiling during ascent, so changing dive/swim modes cannot pop the body up.
export function placeSurfaceSwimmer(actor,normal,mode,time,dt){
 let offset=0;up.fromArray(normal);
 if(mode==='swim'||mode==='dive'){
  const head=actor.rig?.head;
  if(head){point.set(0,-.067,.12);head.localToWorld(point);const n=point.clone().normalize().toArray();offset=Math.min(0,(swimmerWaterline(n,time)+.075-point.length())/Math.max(.5,point.clone().normalize().dot(up)));}
 }else if(mode==='jump'||mode==='glide')offset=(actor.surfaceSwimOffset||0)*Math.exp(-20*Math.max(0,dt));
 actor.surfaceSwimOffset=offset;if(offset){actor.root.position.addScaledVector(up,offset);actor.root.updateMatrixWorld(true);}return offset;
}
