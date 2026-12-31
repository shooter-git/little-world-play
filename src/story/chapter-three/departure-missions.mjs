import {DEPARTURE_SITES} from './aster/departure-layout.mjs';
import {offsetNormal,positionAt,WORLD_RADIUS,add,sub,dot,scale,normalize,length,tangentBasis} from '../../world/world-data.mjs';
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export function flightStations(test){
 if(test===3){const n=DEPARTURE_SITES.find(q=>q.id==='departure-tidal').normal;return [{id:'headland',name:'Beyond the headland',normal:offsetNormal(n,-32,20),height:58},{id:'open-coast',name:'The open-coast comparison',normal:offsetNormal(n,48,-32),height:65}];}
 if(test===4){const n=DEPARTURE_SITES.find(q=>q.id==='departure-ridge').normal;return [{id:'lee-view',name:'The ridge lee',normal:offsetNormal(n,-35,0),height:88},{id:'windward-view',name:'Above the windward face',normal:offsetNormal(n,40,0),height:92}];}
 return [];
}
export function nextFlightStation(c){return flightStations(c.flightTest).find(q=>!c.stationRecords?.includes(q.id));}
export function flightStationPosition(q){return positionAt(q.normal,q.height);}
export function observeFlightStation(c,ship,e){
 const next=nextFlightStation(c);if(!next||ship.mode!=='flight'||ship.world!=='little-world'||c.quiet<.65||e.clearance<next.height-18||Math.hypot(...ship.velocity)>32)return null;
 if(distance(e.up,next.normal)*WORLD_RADIUS>24)return null;
 if(c.flightTest===4){
  if(!c.windowAway&&!c.windowStep&&e.clearance<=140)c.windowStep=next.id==='lee-view'?'mount':'shade';
  return null;
 }
 c.stationRecords??=[];c.stationRecords.push(next.id);return next;
}
// The direct distance measures range. For steering, follow the surface
// toward the receiver instead of following a chord through Aven.
export function missionNavigation(c,ship,e){
 const q=nextFlightStation(c);if(!q)return null;
 const destination=flightStationPosition(q),range=distance(destination,ship.position);
 const gap=distance(q.normal,e.up)*WORLD_RADIUS,hold=gap<=24;
 const horizontal=sub(q.normal,scale(e.up,dot(q.normal,e.up)));
 const along=length(horizontal)<1e-6?tangentBasis(e.up).forward:normalize(horizontal);
 const direction=hold?e.up:normalize(add(along,scale(e.up,Math.max(0,q.height-e.clearance)/gap)));
 const climb=hold&&e.clearance<q.height-18;
 const maneuver=!hold?`${q.name} · ${Math.round(range)} m. Follow the dial and leave room to brake.`:
  climb?`Climb to ${q.height-18} m clearance.`:c.flightTest!==4?'Slow to 32 m/s or less, then release thrust and brakes to record.':
  c.windowAway?'Brake briefly, then coast to look again.':'Below 32 m/s, release thrust and brakes to use the sight.';
 return {target:q.name,destination,range,direction,hold,climb,maneuver};
}
