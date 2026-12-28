import {WINGS} from './wing-upgrades.mjs';
import {add,sub,scale,dot,cross,length,normalize} from '../world/world-data.mjs';
export const FLIGHT={runup:.55,runSpeed:18.5,runAcceleration:34,jumpSpeed:15,deployDelay:.24,cruise:18,sink:2.8,turn:1.25,cooldown:.8};
// Power is independent of pitch. Opening the fabric always comes first.
// The switch is per pilot. A missing input retains the last chosen state.
export function motorState(f){
 if(f?.gear!==2)return '';
 if(f.energy<=0)return 'empty';
 if(f.cut)return 'off';
 return f.elapsed<2?'armed':'on';
}
export const newFlight=()=>({phase:'idle',elapsed:0,cooldown:0,held:false,reason:'',gear:0,energy:1});
export function validFlight(f){return f&&(f.cut===undefined||typeof f.cut==='boolean'&&f.phase==='glide'&&f.gear===2)&&(f.braking===undefined||typeof f.braking==='boolean')&&(f.gear===undefined||Number.isInteger(f.gear)&&f.gear>=0&&f.gear<=2)&&(f.energy===undefined||Number.isFinite(f.energy)&&f.energy>=0&&f.energy<=1)&&['idle','runup','launch','glide'].includes(f.phase)&&Number.isFinite(f.elapsed)&&f.elapsed>=0&&f.elapsed<1e6&&Number.isFinite(f.cooldown)&&f.cooldown>=0&&f.cooldown<=1&&typeof f.held==='boolean'&&['','clearance','water','landed','cancelled'].includes(f.reason);}
export function endFlight(p,reason){delete p.flight.cut;if(p.flight.braking)delete p.flight.braking;p.flight.phase='idle';p.flight.elapsed=0;p.flight.cooldown=FLIGHT.cooldown;p.flight.reason=reason;}
export function prepareFlight(p,input,up,direction,underwater,dt,clearRunway,tier=0){
 const f=p.flight||=newFlight();f.energy??=1;f.gear??=0;if(p.grounded)f.energy=Math.min(1,f.energy+dt/12);f.cooldown=Math.max(0,f.cooldown-dt);const pressed=!!input.glide&&!f.held;f.held=!!input.glide;let jump=false;
 if(!input.glide&&f.phase!=='idle')endFlight(p,'cancelled');
 if(underwater&&f.phase!=='idle')endFlight(p,'water');
 if(pressed&&f.phase==='idle'&&f.cooldown===0){f.elapsed=0;f.reason='';f.gear=tier;if(underwater)endFlight(p,'water');else if(p.grounded){if(clearRunway())f.phase='runup';else endFlight(p,'clearance');}else f.phase='glide';}
 if(f.phase==='runup'){f.elapsed+=dt;if(!p.grounded){f.phase='glide';f.elapsed=0;}else if(f.elapsed>=FLIGHT.runup||input.jumpPending){if(clearRunway()){f.phase='launch';f.elapsed=0;jump=true;}else endFlight(p,'clearance');}}
 else if(f.phase==='launch'){f.elapsed+=dt;if(f.elapsed>=FLIGHT.deployDelay){f.phase='glide';f.elapsed=0;}}
 if(f.gear===2&&f.phase==='glide'){
  f.elapsed=Math.min(2,f.elapsed+dt);
  if(input.motorOff!==undefined)f.cut=input.motorOff;
 }
 if(f.phase!=='idle'){
  let heading=normalize(sub(p.heading,scale(up,dot(p.heading,up))));
  if(f.phase==='glide'){const a=-Math.max(-1,Math.min(1,input.moveX||0))*WINGS[f.gear].turn*dt;heading=normalize(add(scale(heading,Math.cos(a)),scale(cross(up,heading),Math.sin(a))));}
  else if(length(direction)>.08){const wanted=normalize(direction),angle=Math.atan2(dot(up,cross(heading,wanted)),Math.max(-1,Math.min(1,dot(heading,wanted)))),a=Math.max(-dt*(f.phase==='runup'?2.6:WINGS[f.gear].turn),Math.min(dt*(f.phase==='runup'?2.6:WINGS[f.gear].turn),angle));heading=normalize(add(scale(heading,Math.cos(a)),scale(cross(up,heading),Math.sin(a))));}
  direction=heading;
 }
 return {direction,jump,active:f.phase!=='idle',gliding:f.phase==='glide',running:f.phase==='runup'};
}
