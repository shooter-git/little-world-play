import {WINGS} from './wing-upgrades.mjs';
import {sampleUpdraft} from '../world/air-currents.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const FLIGHT_CEILING=220,FLIGHT_GRAVITY=12;
// Velocity carries flight energy, so pitch cannot manufacture altitude by restoring cruise speed.
export function advanceFlight({gear=0,speed,vertical,altitude,normal,time,pitch=0,bank=0,brake=false,clearance=Infinity,energy=1,level=1},dt){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.08);if(dt===0)return {speed,vertical,energy,lift:0,zone:null,powered:gear===2&&energy>0};
 const wing=WINGS[gear],powered=gear===2&&energy>0,g=FLIGHT_GRAVITY,cruise=Math.min(25,wing.cruise+level*.5),minimum=gear===0?9:7;
 const current=sampleUpdraft(normal,altitude,time),lift=current.lift*(gear===0?1:1.2),sink=wing.sink*(1+.25*bank*bank);
 const reserve=clamp((speed-minimum)/(cruise-minimum),0,1),control=clamp(pitch,-1,1);
 let target=powered?lift+(control<0?-control*4.8:-control*6):lift-sink+(speed-cruise)*.4+(control<0?-control*5*reserve:-control*6);
 if(speed<minimum+1)target=Math.min(target,lift-sink-3*(1-reserve));
 target=Math.min(target,(FLIGHT_CEILING-altitude)*.5-1);
 // Haul both brake toggles to spill lift. Preserve lateral control,
 // bleed forward energy, then round out the sink near the grass.
 const braking=gear===1&&brake;
 if(braking){
  const approach=Math.sqrt(Math.max(0,clearance-.35)*24);
  target=-clamp(approach,1.15,13.5);
 }
 const nextVertical=vertical+clamp(target-vertical,-(braking?18:12)*dt,(braking?17:8)*dt);
 // Thrust pays for climb and cruise recovery, bounded by the motor's output and remaining charge.
 const work=powered?clamp(sink+target-lift+(cruise-speed)*1.5,0,9):0;
 const drag=sink*clamp((speed*speed+vertical*vertical)/(minimum*minimum),0,1);
 const energyHeight=speed*speed+vertical*vertical+2*g*(lift+work-drag)*dt;
 const available=Math.sqrt(Math.max(0,energyHeight+(g*dt)**2));
 let w=clamp(nextVertical,-g*dt-available,-g*dt+available);
 if(altitude<=FLIGHT_CEILING)w=Math.min(w,(FLIGHT_CEILING-altitude)/dt);
 let v=Math.sqrt(Math.max(0,energyHeight-w*w-2*g*w*dt));
 if(braking)v=Math.min(v,Math.max(4.2,speed-Math.max(0,speed-4.2)*1.28*dt));
 return {speed:Math.min(32,v),vertical:w,energy:powered?Math.max(0,energy-dt/18):energy,lift:current.lift,zone:current.zone,powered};
}
