import {RIDGE_ANCHOR} from '../story/chapter-two/heights/heights-layout.mjs';
import {PASSES,BIOMES,FLIGHT_CLIFF,WORLD_RADIUS,offsetNormal,sampleSurface,length,sub} from './world-data.mjs';
import {sampleEnvironment,sampleSunlight} from './environment.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x);};
export const AIR_CURRENTS=[
 {id:'clover-thermal',name:'Meadow thermal',kind:'thermal',region:'clover',normal:offsetNormal(BIOMES[1].normal,65,-35),radius:36,strength:7},
 {id:'sunstone-thermal',name:'Sunstone thermal',kind:'thermal',region:'sunstone',normal:offsetNormal(BIOMES[2].normal,58,34),radius:40,strength:7.5},
 {id:'fernwood-thermal',name:'Forest thermal',kind:'thermal',region:'fernwood',normal:offsetNormal(BIOMES[0].normal,-62,35),radius:32,strength:6.5},
 {id:'ember-thermal',name:'Ember thermal',kind:'geothermal',region:'ember',normal:offsetNormal(BIOMES[5].normal,52,28),radius:34,strength:6.5},
 {id:'clover-ridge',name:'Cliff updraft',kind:'ridge',region:'clover',normal:offsetNormal(FLIGHT_CLIFF,10,0),radius:32,strength:6.5},
 {id:'survey-lift',name:'Survey slope lift',kind:'geothermal',region:'clover',normal:offsetNormal(RIDGE_ANCHOR,-24,6),radius:27,strength:6.5},
 ...PASSES.winds
];
export function currentStrength(zone,time){
 if(zone.kind==='thermal')return zone.strength*sampleSunlight(time,zone.normal).daylight;
 if(zone.kind==='ridge')return zone.strength*(.45+.55*sampleEnvironment(zone.region,time,zone.normal).wind);
 return zone.strength*(.9+.1*Math.sin(time*.03));
}
export function sampleUpdraft(normal,altitude,time){
 const height=altitude-Math.max(0,sampleSurface(normal)),ceiling=1-smooth(165,210,altitude);let lift=0,zone=null;
 if(height<=0||ceiling<=0)return {lift,zone};
 for(const candidate of AIR_CURRENTS){
  const a=candidate.normal, chord=1-normal[0]*a[0]-normal[1]*a[1]-normal[2]*a[2];
  if(chord>candidate.radius**2/(2*WORLD_RADIUS**2))continue;
  const distance=Math.sqrt(Math.max(0,2*chord))*WORLD_RADIUS;if(distance>=candidate.radius)continue;
  const shape=1-smooth(candidate.radius*.3,candidate.radius,distance),top=candidate.kind==='ridge'?85:145;
  const value=currentStrength(candidate,time)*shape*smooth(0,5,height)*(1-smooth(top*.65,top,height))*ceiling;
  if(value>lift){lift=value;zone=candidate;}
 }
 return {lift,zone:lift>.15?zone:null};
}
