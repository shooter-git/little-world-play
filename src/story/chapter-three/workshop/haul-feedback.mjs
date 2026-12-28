import {ridgeContext} from '../../chapter-two/heights/ridge-feedback.mjs';
import {departureSites} from '../departure.mjs';
import {tangentBasis,sub,dot} from '../../../world/world-data.mjs';

export function haulReading(d,id){
 const b=d.bench,m=d.machine,h=m.float,flow=b.intake-b.return;
 const low=h<=1.3,high=h>=2.7,secure=b.seal>=2;
 const working=d.crew[id]?.working==='float';
 const trend=working&&flow>0&&h<4?'rising':working&&flow<0&&h>0?'falling':'steady';
 const level=low?'Too low':high?'Too high':'In band';
 const hint=!secure?'Secure the sling before towing.':
  low&&flow<=0?'Set intake higher than release to rise.':
  high&&flow>=0?'Set release higher than intake to lower.':
  !working?'Take the haul line to start.':
  low||high?'Match the valves when the gauge enters the band.':
  flow?'Hold this lift by matching the valves.':'Swim ahead of the load to guide it.';
 return {level,trend,hint,working,ready:secure&&!high&&!low&&!flow&&working};
}

export function haulContext(sim,id,context){
 context=ridgeContext(sim,id,context);
 const d=sim.departure,p=sim.players[id];
 if(!p||!d||!d.flags.includes('hop')||d.flags.includes('condenser')||
    d.crew[id]?.active||context&&context.id!=='departure-tidal')return context;
 const site=departureSites(sim.world)[1],a=p.position,b0=site.position;
 if((a[0]-b0[0])**2+(a[1]-b0[1])**2+(a[2]-b0[2])**2>=18*18)return context;
 const delta=sub(a,b0);
 const r=haulReading(d,id),m=d.machine;
 if(!r.working&&Object.values(d.crew).some(c=>c.working==='float'))return context;
 if(!r.working)return {kind:'departure',id:site.id,label:'Condenser controls',description:r.hint};
 const b=tangentBasis(site.normal);
 const distance=Math.hypot(dot(delta,b.right)-m.cargoX,-dot(delta,b.forward)-m.cargoZ);
 const label='Lift · '+r.level+' · '+r.trend;
 let description=r.hint;
 if(r.ready){
  if(distance>=5)description='Move closer to the condenser to take up the slack.';
  else if(d.route==='current')description='Follow the gold arrows past the last pair of lights.';
  else if(m.cargoZ>-1.65)description='Follow the arrows to the blue fins on the right.';
  else if(m.cargoZ< -3.35)description='Bring the load back between the blue fins.';
  else description='Lead the load out between the blue fins.';
 }
 return {kind:'departure',id:site.id,label,description};
}
