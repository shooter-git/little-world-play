import {departureSites,starboard} from '../../chapter-three/departure.mjs';
import {sub,dot,tangentBasis} from '../../../world/world-data.mjs';

// Read the existing wind test. A centre run can prove power but never
// counts as one of the two exposed positions.
export function ridgeReading(sim,id){
 const d=sim.departure,b=d.bench,site=departureSites(sim.world)[2];
 const x=dot(sub(sim.players[id].position,site.position),tangentBasis(site.normal).right);
 const side=x< -6?'lee':x>6?'windward':'';
 const pack=d.flags.includes('guidance'),job=pack?'pack':'steer';
 const got=d.observations.ridgeExposures||[],done=got.includes(side);
 const target=side==='lee'?1:3;
 const name=pack?'Trailjet':side==='lee'?'Lee · one bar':side?'Windward · three bars':'Centre of deck';
 const drive=pack&&d.observations.drive;
 const source=drive==='loose'?(sim.wingTier>=2?'sunspindle':'spare'):null;
 const running=d.crew[id]?.working===job;
 const busy=Object.keys(d.crew).some(k=>k!==id&&d.crew[k].working);
 const go=got.includes('lee')?'Walk against the flags to the three gold bars.':'Follow the flags to the single gold bar.';
 const next=!pack&&(!side||done);
 let hint=busy?'A companion is operating the equipment.':
  next?go:
  source?(source==='sunspindle'?'Lift the crystal from your Sunspindle.':'Rook left a spare crystal in the case.')+' Fit it to the harness.':
  pack?(b.jet!==2?'Slide the left nozzle in along the brass rail.':starboard(b)!==2?'Slide the right nozzle in to match.':b.latch<3?'Lock the folding latch.':''):
  b.collector!==2?'Balance the two collectors.':
  b.reserve<2?'Raise the reserve to at least half.':
  b.yaw!==target?(b.yaw<target?'Raise':'Lower')+' the nose trim.':
  b.damping<2?'Increase the damping to steady the nose.':'';
 const ready=!hint&&running&&(pack||d.machine.sway<.1);
 if(!hint)hint=!running?'Start the test to put the rig under load.':ready?'Hold steady for three seconds.':'The nose is settling. Keep this trim.';
 const progress=ready?Math.min(100,Math.floor(d.machine.proof*100/3)):0;
 const label=name+(done&&!pack?' · recorded':ready?' · '+Math.floor(progress/10)*10+'%':'');
 return {label,hint,pack,drive,source,job,running,busy,progress,next,got,side,target,done};
}
export function ridgeContext(sim,id,context){
 if(context&&context.id!=='departure-ridge')return context;
 const d=sim.departure,p=sim.players[id];
 if(!p||!d?.flags.includes('coast')||d.flags.includes('pack-rig')||d.crew[id]?.active)return context;
 const site=departureSites(sim.world)[2],a=p.position,b=site.position;
 if((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2>=324)return context;
 const r=ridgeReading(sim,id);
 return {kind:'departure',id:site.id,label:r.label,description:r.hint};
}
