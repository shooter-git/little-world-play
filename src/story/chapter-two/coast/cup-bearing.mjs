// The cup listens across the local tangent plane. Depth remains on its own dial.
import {coastalHint} from './coastal-investigation.mjs';
import {dot,sub} from '../../../world/world-data.mjs';

export function strength(player,forward,source){
 const delta=sub(source.position,player.position),r2=dot(delta,delta);
 if(r2>=48*48)return 0;
 const vertical=dot(delta,player.normal),flat=Math.sqrt(Math.max(0,r2-vertical*vertical));
 const facing=flat<1?1:Math.max(0,Math.min(1,dot(delta,forward)/flat));
 return (.12+.88*facing**4)*(1-.56*Math.sqrt(r2)/48);
}

export function wash(rate){
 const a=new Float32Array(Math.round(.51*rate));
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  a[i]=(.32*Math.sin(1640*t+9*t*t)+.105*Math.sin(4141*t)+.05*Math.sin(5177*t))*(1-Math.exp(-160*t))*Math.exp(-10*t);
 }
 return a;
}

const meters=new WeakMap();
export function hearCup(element,player,sim,renderer,sound,active,quiet,now=performance.now()){
 let meter=meters.get(element);
 if(!active||player.mode!=='dive'||!sim?.coastal?.iona||sim.coastal.response){
  if(meter){meters.delete(element);element.removeAttribute('data-cup');element.removeAttribute('data-ping')}
  return '';
 }
 if(!meter){meter={sample:0,next:0,label:''};meters.set(element,meter)}
 if(now<meter.sample)return meter.label;
 meter.sample=now+95;
 const id=coastalHint(sim)?.[2],source=sim.world.pois.find(o=>o.id===id);
 const gain=source?strength(player,renderer.getForward(player.normal),source):0;
 const band=!gain?0:gain<.26?1:gain<.55?2:3;
 meter.label=['','Faint','Warmer','Clear'][band];
 if(band!==meter.band){
  if(band)element.setAttribute('data-cup',band);
  else element.removeAttribute('data-cup');
  meter.band=band;
 }
 if(gain&&now>=meter.next){
  meter.next=now+1720-990*gain;
  meter.lit=now+225;
  sound?.knock(wash,.75+.64*gain,'cup-water');
 }
 const lit=!!gain&&!quiet&&now<meter.lit;
 if(lit!==meter.pulse){element.toggleAttribute('data-ping',lit);meter.pulse=lit}
 return meter.label;
}
