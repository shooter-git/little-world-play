// Clover Fields. Swing in the local tangent frame, with an independent hinge
// and a cloth tail whose fixed edge stays at the pin.
import {Vector3} from '../../../../vendor/three.module.min.js';
import {wicketFrame} from './meadow.mjs';
import {WICKET} from './wicket-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

// A brief uneven scrape and the light stop of the iron pin. The audio
// bus caches one sample, and a returning rail plays it more slowly.
export function hingeSound(rate){
 const out=new Float32Array(Math.ceil(rate*.52));
 let phase=0,seed=1947;
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/.52;
  const noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
  phase+=6.283185*(318-140*u+57*Math.sin(t*24)+8*Math.sin(113*t))/rate;
  const rub=(.12*Math.sin(phase)+.047*Math.sin(phase*2.03)+.038*noise)*(.72+.28*Math.sin(t*87));
  const stop=t-.383;
  out[i]=(rub*Math.sin(Math.PI*u)**2+(stop<0?0:(.265*Math.sin(1326*stop)+.18*noise)*Math.exp(-42*stop)))*Math.min(1,(out.length-1-i)/(rate*.016));
 }
 return out;
}

export async function orchardGate({ground,jun,loader,material}){
 const art=await loadSculpture(loader,WICKET,'wicket.task');
 const matrix=wicketFrame(ground,jun);
 const centre=new Vector3().setFromMatrixPosition(matrix);
 // Centre the trigger in the swept area, beyond the hinge line.
 const approach=new Vector3(0,1,-1.65).applyMatrix4(matrix);
 art.name='wicket';art.matrixAutoUpdate=false;art.matrix.copy(matrix);
 const stone=art.getObjectByName('wicket-stone'),hill=art.getObjectByName('wicket-stone-hill');
 const nearLeaf=art.getObjectByName('wicket-leaf'),farLeaf=art.getObjectByName('wicket-leaf-hill');
 const knot=art.getObjectByName('wicket-knot');
 const glaze=material.clone();
 // Leave some of the pale wood and painted enamel visible through the patina.
 glaze.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,.57);');
 };
 for(const o of art.children){
  o.material.dispose();o.material=glaze;o.receiveShadow=true;
 }
 for(const o of [nearLeaf,farLeaf])o.position.set(-1.548,0,-.241);
 knot.geometry.translate(-1.645,-1.18,-.3);knot.position.set(1.645,1.18,.3);
 let lift=0,velocity=0,far=false,open=false,seen=false,last=-Infinity;
 function set(position,people,clock,delta,quiet,knock){
  const d=position.distanceToSquared(centre);
  art.visible=d<(art.visible?50*50:46*46);
  if(!art.visible){seen=false;return}
  far=d>(far?13*13:16*16);
  stone.visible=nearLeaf.visible=knot.visible=!far;
  nearLeaf.castShadow=stone.castShadow=!far;
  hill.visible=farLeaf.visible=far;
  let near=position.distanceToSquared(approach);
  if(people)for(const actor of people.values())near=Math.min(near,actor.position.distanceToSquared(approach));
  // A visitor approaching from the orchard passes the free end first.
  const was=open;
  open=near<(open?5.85:5.32)**2;
  if(knock&&seen&&was!==open&&d<9*9&&clock-last>.74){
   knock(hingeSound,open?1:.81,'orchard-hinge');last=clock;
  }
  seen=true;
  const goal=open?1:0;
  const dt=Math.max(0,Math.min(delta,.1));
  if(quiet||far){lift=quiet?1:goal;velocity=0}
  else{
   const speed=goal?11:5,b=velocity+speed*(lift-goal),fall=Math.exp(-dt*speed);
   velocity=(velocity-b*dt*speed)*fall;
   lift=goal+((lift-goal)+b*dt)*fall;
  }
  const yaw=1.025+lift*.55+(quiet?0:.011*Math.sin(clock*2.51)*(1-lift));
  nearLeaf.rotation.y=farLeaf.rotation.y=yaw;
  knot.rotation.x=quiet?0:-.1-.067*Math.sin(clock*3.2)-.038*Math.sin(clock*6.7);
  knot.rotation.z=quiet?0:.12*Math.sin(clock*2.1)-.07*Math.sin(clock*5);
 }
 return {art,set,dispose(){
  art.removeFromParent();glaze.dispose();
  for(const o of art.children)o.geometry.dispose();
 }};
}
