import {DEPARTURE_SITES} from './departure-layout.mjs';
import {offsetNormal,positionAt,WORLD_RADIUS} from './world-data.mjs';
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
 c.stationRecords??=[];c.stationRecords.push(next.id);return next;
}
export function missionNavigation(c,ship){
 const q=nextFlightStation(c);if(!q)return null;const destination=flightStationPosition(q),delta=destination.map((v,i)=>v-ship.position[i]),range=Math.hypot(...delta);
 return {target:q.name,destination,range,direction:delta.map(v=>v/(range||1)),maneuver:range>35?`${q.name} · ${Math.round(range)} m. Steer towards the bearing; leave room to slow down.`:'Release the drive, slow below 32 m/s and coast quietly across the receiving area.'};
}
