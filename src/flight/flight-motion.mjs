// Visual flight response only. Never writes a player, camera or simulation input.
import {Vector3,Quaternion} from '../../vendor/three.module.min.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,fallback=0)=>Number.isFinite(x)?x:fallback;
function spring(s,key,target,frequency,damping,dt){
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,v=key+'Velocity';
 for(let i=0;i<steps;i++){s[v]+=(frequency*frequency*(target-s[key])-2*damping*frequency*s[v])*h;s[key]+=s[v]*h;}
}
export function createFlightMotion(){return {bank:0,bankVelocity:0,pitch:0,pitchVelocity:0,sway:0,swayVelocity:0,legSway:0,propSpeed:0,turnRate:0,active:false,up:new Vector3(0,1,0),heading:new Vector3(0,0,1),transport:new Quaternion(),previous:new Vector3(),cross:new Vector3(),time:0};}
export function updateFlightMotion(s,{mode,gear=0,speed=0,verticalVelocity=0,clearance=Infinity,normal=[0,1,0],heading=[0,0,1],wind=0,energy=1,drive=true,reducedMotion=false,teleported=false},dt){
 dt=clamp(finite(dt),0,.08);speed=clamp(finite(speed),0,40);wind=clamp(finite(wind),0,1);s.time+=dt;
 const up=s.cross.fromArray(normal).normalize(),forward=s.previous.fromArray(heading).projectOnPlane(up).normalize();
 const active=mode==='glide',reset=teleported||!active||!s.active||s.gear!==gear||up.dot(s.up)<.98;
 // Parallel transport removes the apparent heading change caused by spherical terrain.
 let rate=0;
 if(!reset&&dt>0&&up.lengthSq()>.9&&forward.lengthSq()>.9){
  s.transport.setFromUnitVectors(s.up,up);s.heading.applyQuaternion(s.transport).projectOnPlane(up).normalize();
  const sine=up.x*(s.heading.y*forward.z-s.heading.z*forward.y)+up.y*(s.heading.z*forward.x-s.heading.x*forward.z)+up.z*(s.heading.x*forward.y-s.heading.y*forward.x);
  rate=clamp(Math.atan2(sine,s.heading.dot(forward))/dt,-2.4,2.4);
 }
 s.up.copy(up);s.heading.copy(forward);s.active=active;s.gear=gear;
 if(reset){s.bank=s.bankVelocity=s.pitch=s.pitchVelocity=s.sway=s.swayVelocity=s.legSway=s.turnRate=0;if(teleported||!active)s.propSpeed=0;}
 if(!active)return s;
 s.turnRate+=(rate-s.turnRate)*(1-Math.exp(-dt*8));
 const air=clamp(speed/18,0,1.4),gust=reducedMotion?0:wind*air*(Math.sin(s.time*1.31)*.012+Math.sin(s.time*2.17+.8)*.006);
 // Level the tips, pitch the nose up and bring the boots under the load
 // before contact. This is rotation around the harness, never extra lift.
 const close=gear===0&&verticalVelocity<0&&!reducedMotion?clamp(1-clearance/Math.max(1.72,-verticalVelocity*.68),0,1):0;
 const flare=close*close*(3-2*close);
 const limit=reducedMotion?.22:.58,bank=clamp(-Math.atan2(speed*s.turnRate,27),-limit,limit)+gust;
 const pitch=clamp((gear===0?.10:.035)-Math.atan2(finite(verticalVelocity),Math.max(5,speed))*.3,-.16,.25);
 spring(s,'bank',bank*(1-flare),7+9*flare,.85,dt);
 spring(s,'pitch',reducedMotion?pitch*.5:pitch*(1-flare)-.125*flare,5+10*flare,.95,dt);
 // A suspended canopy leads a turn slightly; the hanging legs lag behind it.
 spring(s,'sway',reducedMotion?0:clamp(-s.turnRate*.055+gust*2,-.11,.11),4.5,.65,dt);
 s.legSway+=(clamp(reducedMotion?0:s.bankVelocity*.075-gust*2,-.13,.13)-s.legSway)*(1-Math.exp(-dt*4));
 const powered=drive&&gear===2&&finite(energy)>0,target=gear===2?(reducedMotion?(powered?2:.32):powered?48+clamp(speed/22,0,1)*42:Math.min(15,speed*.55)):0;
 if(reducedMotion)s.propSpeed=Math.min(2,s.propSpeed);
 s.propSpeed+=(target-s.propSpeed)*(1-Math.exp(-dt*(powered?2.5:1.3)));
 return s;
}

// Reserve space for both swept tips at the default follow distance. Zoom
// remains continuous in both directions. A free orbit keeps its chosen range.
export function wingCameraOffset(aspect,gear,distance){
 const halfSpan=gear===0?2.92:3.81;
 const fit=halfSpan/(Math.max(.32,aspect)*Math.tan(55*Math.PI/360)*.91)+2.05;
 return clamp(fit-7,0,14)*clamp((32-distance)/25,0,1);
}
