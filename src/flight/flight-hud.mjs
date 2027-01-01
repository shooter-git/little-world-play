import {hearCup} from '../story/chapter-two/coast/cup-bearing.mjs';
import {motorState} from './flight.mjs';
import {WORLD_RADIUS,WATER_LEVEL,sampleSurface,dot,length} from '../world/world-data.mjs';
import {sampleUpdraft} from '../world/air-currents.mjs';
export function flightInstrument(player,time){
 const diving=player.mode==='dive',airborne=player.mode==='glide'||player.mode==='jump',powered=player.equippedTransport?player.equippedTransport==='sunspindle':player.flight?.gear===2;
 const visible=airborne||diving||powered;
 const altitude=length(player.position)-WORLD_RADIUS-1,ground=Math.max(WATER_LEVEL,sampleSurface(player.normal)),height=Math.max(0,altitude-ground),vertical=dot(player.velocity,player.normal),current=sampleUpdraft(player.normal,altitude,time);
 const rate=Math.abs(vertical)<.25?'Level':`${vertical>0?'↑':'↓'} ${Math.abs(vertical).toFixed(1)} m/s`;
 const drive=player.mode==='glide'?motorState(player.flight):'';
 const status=player.mode==='jump'?'Airborne':player.flight?.braking?(height<3?'Flare':'Braking'):altitude>210?'Altitude limit':drive==='armed'?'Wing opening':drive==='off'?'Motor off':drive==='empty'?'Cell empty':current.zone?current.zone.name:drive==='on'?'Powered flight':'Gliding';
 return {visible,airborne,diving,powered,height,vertical,label:`${Math.round(height)} m`,rate,status,description:`${Math.round(height)} metres above ground or water. ${Math.abs(vertical)<.25?'Level flight':`${vertical>0?'Climbing':'Descending'} at ${Math.abs(vertical).toFixed(1)} metres per second`}. ${status}.`};
}
function assign(node,key,value){
 if(node[key]!==value)node[key]=value;
}
function attribute(node,key,value){
 if(node.getAttribute?.(key)!==value)node.setAttribute(key,value);
}
export function updateFlightInstrument(element,player,time,sim,renderer,sound,active,quiet){
 const cup=hearCup(element,player,sim,renderer,sound,active,quiet);
 const reading=flightInstrument(player,time);
 assign(element,'hidden',!reading.visible);
 attribute(element,'data-mode',player.mode);
 attribute(element,'data-activity',reading.diving?'dive':reading.airborne?'flight':'idle');
 if(!reading.visible)return;
 const q=name=>element.querySelector(`[data-${name}]`);
 const depth=Math.round(Math.max(0,WATER_LEVEL-(length(player.position)-WORLD_RADIUS-1)));
 const hideReading=!reading.airborne&&!reading.diving;
 assign(q('flight-reading'),'hidden',hideReading);
 assign(q('flight-detail'),'hidden',hideReading);
 assign(q('altitude'),'textContent',reading.diving?`${depth} m`:reading.label);
 assign(q('climb'),'textContent',reading.rate);
 // The centre notch is level. Clamp just the needle, never the numeric rate.
 const tick=String(Math.round(Math.max(-1,Math.min(1,reading.vertical/10))*15))+'px';
 if(element.style&&element.style.getPropertyValue('--lift')!==tick)element.style.setProperty('--lift',tick);
 assign(q('current'),'textContent',cup?'Cup · '+cup:reading.diving?'Reef Siphon':reading.status);
 assign(q('reference'),'textContent',reading.diving?'Depth':'Above ground');
 const charge=Math.round((player.flight?.energy??1)*100);
 assign(q('power'),'hidden',!reading.powered||reading.diving);
 assign(q('charge'),'value',charge/100);
 const f=player.flight,drive=player.mode==='glide'?motorState(f):'';
 const flag=drive==='armed'?'In '+Math.ceil(2-f.elapsed)+'s':drive==='off'?'Off':drive==='on'?'On':'';
 assign(q('charge-label'),'textContent',(flag?flag+' · ':'')+charge+'%');
 attribute(element,'aria-label',(reading.diving?`${depth} metres underwater.${cup?" Listening Cup. "+cup+".":""}`:reading.airborne?reading.description:'')+(reading.powered?` Solar cell ${charge} percent.`:''));
}
