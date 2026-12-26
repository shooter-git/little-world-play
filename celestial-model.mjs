// Versioned identities and one deterministic, miniature sky coordinate frame.
// Positions are authored scene units, NOT astronomical distances or an N-body simulation.
import {BIOMES,WORLD_RADIUS,offsetNormal,normalize,dot,sub,scale,cross} from './world-data.mjs';
import {sampleSunlight} from './environment.mjs';
export const CELESTIAL_SCHEMA=3;
export const UNIVERSE={id:'little-world-universe',galaxies:['home-galaxy']};
export const GALAXIES=[{id:'home-galaxy',name:'Home galaxy',systems:['home-system']}];
export const SYSTEMS=[{id:'home-system',galaxyId:'home-galaxy',name:'Home system',frame:'little-world-centred-v1',bodies:['home-sun','little-world','pale-moon','aster','ringed-world']}];
const home=BIOMES.find(b=>b.id==='sunstone').normal;
const patterns=[['lantern','The Lantern',-90,[[-9,-8],[-9,7],[0,14],[9,7],[9,-8]]],['wing','The Wing',0,[[-15,-6],[-7,3],[0,8],[7,3],[15,-6]]],['gate','The Gate',90,[[-10,-9],[-10,9],[0,13],[10,9],[10,-9]]]];
export const ASTER={id:'aster',name:'Aster',direction:offsetNormal(home,22,65),description:'An ocean planet beyond the pale moon. Its arrival shore can be reached in Wayfarer after the Chapter Three flight programme.'};
export const STAR_NAMES=['Amber seed','Blue shoulder','White crown','Rose hinge','Gold tail'];
export const STAR_COLORS=['#ffd086','#92d4ff','#f8ffff','#edacdb','#eddf91'];
export const CONSTELLATIONS=patterns.map(([id,name,x,points])=>{const centre=offsetNormal(home,x,0);return {id,name,centre,stars:points.map(([a,b],i)=>({id:`${id}:${i}`,index:i,name:STAR_NAMES[i],color:STAR_COLORS[i],direction:offsetNormal(centre,a*2,b*2)}))};});

export const BODIES=Object.freeze([
 {id:'home-sun',systemId:'home-system',name:'Home sun',kind:'star',radius:18,ephemeris:{kind:'day-cycle',distance:1900},destination:false},
 {id:'little-world',physicsId:'little-world',systemId:'home-system',name:'Little World',kind:'planet',radius:WORLD_RADIUS,ephemeris:{kind:'fixed',position:[0,0,0]},destination:{part:1,content:'living-wilds',status:'available'}},
 {id:'pale-moon',systemId:'home-system',parentId:'little-world',name:'Pale moon',kind:'moon',radius:35,ephemeris:{kind:'day-cycle',distance:-1650},destination:{part:2,content:null,status:'planned'}},
 {id:'aster',physicsId:'aster',systemId:'home-system',name:'Aster',unidentifiedName:'Uncharted ocean world',kind:'planet',radius:140,ephemeris:{kind:'fixed',position:[1600,0,0]},archiveEphemeris:{kind:'orbit',position:scale(ASTER.direction,2200),axis:normalize(cross(ASTER.direction,BIOMES.find(b=>b.id==='northlight').normal)),period:21600},discovery:'rowan-signal',destination:{part:2,content:null,status:'planned'}},
 {id:'ringed-world',systemId:'home-system',name:'Ringed world',kind:'planet',radius:80,rings:{inner:110,outer:169,tiltX:1.1,tiltY:.4},ephemeris:{kind:'fixed',position:[-1150,620,-1250]},destination:{part:2,content:null,status:'planned'}}
]);
export const BODY_BY_ID=Object.freeze(Object.fromEntries(BODIES.map(b=>[b.id,b])));
export const CHART_DISTANCE=2000;
export const CHART_STARS=Object.freeze(CONSTELLATIONS.flatMap(c=>c.stars.map(s=>({...s,kind:'star',galaxyId:'home-galaxy',systemId:null,radius:s.index===0?5:3.2,position:scale(s.direction,CHART_DISTANCE)}))));
export const BACKGROUND_STAR_COUNT=1400; // Scenic light points, not 1,400 authored destinations.
// The playable system uses a local encounter frame. Dated plates retain their
// original ephemeris: changing the live encounter must never rewrite earned clues.
function ephemerisPosition(e,time){if(e.kind==='orbit'){const a=time/e.period*Math.PI*2,c=Math.cos(a),s=Math.sin(a),v=e.position,k=e.axis,t=cross(k,v),d=dot(k,v);return v.map((x,i)=>x*c+t[i]*s+k[i]*d*(1-c));}return e.kind==='fixed'?[...e.position]:scale(sampleSunlight(time).sunDirection,e.distance);}
export function celestialPosition(id,time=0){const body=BODY_BY_ID[id];if(body)return ephemerisPosition(body.ephemeris,time);const star=CHART_STARS.find(s=>s.id===id);if(star)return [...star.position];throw new Error('Unknown celestial body: '+id);}
export function archiveCelestialPosition(id,time=0){const body=BODY_BY_ID[id];return body?.archiveEphemeris?ephemerisPosition(body.archiveEphemeris,time):celestialPosition(id,time);}
export function archiveCelestialDirection(id,time,observer=[0,0,0]){return normalize(sub(archiveCelestialPosition(id,time),observer));}
export function celestialDirection(id,time,observer=[0,0,0]){return normalize(sub(celestialPosition(id,time),observer));}
export function relativeBodyPosition(id,time,originId='little-world'){return sub(celestialPosition(id,time),celestialPosition(originId,time));}
export function bodyLabel(body,state){return body.discovery&&!state?.secrets?.planet?body.unidentifiedName:body.name;}
// Spherical ground occlusion uses the actual observer, including altitude and parallax.
export function bodyVisibility(id,time,observer,archived=false){const target=archived?archiveCelestialPosition(id,time):celestialPosition(id,time),delta=sub(target,observer),distance=Math.hypot(...delta),direction=normalize(delta),radius=BODY_BY_ID[id]?.radius||CHART_STARS.find(s=>s.id===id)?.radius||0;
 const near=-dot(observer,direction),closest2=dot(observer,observer)-near*near,ground=WORLD_RADIUS;
 const blocked=near>0&&near<distance&&closest2<ground*ground;
 const angularRadius=Math.asin(Math.min(1,radius/Math.max(radius,distance))),separation=Math.acos(Math.max(-1,Math.min(1,-dot(normalize(observer),direction)))),groundAngle=Math.asin(Math.min(1,ground/Math.max(ground,Math.hypot(...observer))));return {direction,distance,angularRadius,centreVisible:!blocked,visible:(!blocked||separation+angularRadius>groundAngle)&&id!=='little-world'};
}
export function destinationStatus(id,progress={}){if(id==='aster'&&progress.departure?.flags?.includes('course'))return {available:true,unlocked:true,part:1,content:'aster-arrival',reason:'Arrival shore · pilot Wayfarer; the inland journey belongs to Part Two'};const body=BODY_BY_ID[id];if(!body)return {available:false,reason:'Unknown destination'};if(!body.destination)return {available:false,reason:'This star is not a landing destination'};const unlocked=body.destination.part===1||!!(progress.completed&&progress.secrets?.planet);return {available:unlocked&&body.destination.status==='available'&&!!body.destination.content,unlocked,part:body.destination.part,content:body.destination.content,reason:body.destination.status!=='available'?'Part Two · world not built yet':unlocked?'Ready':'Complete Rowan’s trail first'};}
// Destination admission is metadata-only. Never fetch or instantiate a planned world.
export function worldLoadPlan(id,progress){const status=destinationStatus(id,progress);if(!status.available)return {...status,bodyId:id,load:[]};return {...status,bodyId:id,load:[status.content],residentWorldLimit:1,previousWorldPolicy:'checkpoint-and-unload'};}

export const CAMPAIGN_PARTS=Object.freeze([{id:'part-one',scope:'little-world',chapters:['seven-lights','rowans-trail','another-shore'],status:'available'},{id:'part-two',scope:'home-system',chapters:[],status:'planned',requires:['seven-lights','rowans-trail']},{id:'future-parts',scope:'other-systems',chapters:[],status:'unwritten'}]);
export function celestialAddress(bodyId){const body=BODY_BY_ID[bodyId];if(!body)throw new Error('Unknown destination');const system=SYSTEMS.find(s=>s.id===body.systemId);return {universeId:UNIVERSE.id,galaxyId:system.galaxyId,systemId:system.id,bodyId};}

export const archiveBodyVisibility=(id,time,observer)=>bodyVisibility(id,time,observer,true);
