// Shared deterministic weather: companions see and hear the same passing fronts.
export const CLIMATES={
 fernwood:{particle:'rain',calm:'Forest breeze',active:'Passing forest shower',color:'#bbd6df',size:.08,fall:13,phase:.2,cloud:.4},
 clover:{particle:'pollen',calm:'Meadow breeze',active:'Pollen on the wind',color:'#f3e4ab',size:.10,fall:-.45,phase:1.6,cloud:.16},
 sunstone:{particle:'sand',calm:'Dry desert air',active:'Drifting sand',color:'#d9b680',size:.08,fall:.3,phase:2.7,cloud:.08},
 shell:{particle:'spray',calm:'Sea breeze',active:'Salt spray squall',color:'#d4eceb',size:.09,fall:4,phase:.8,cloud:.32},
 tideglass:{particle:'mist',calm:'Still lagoon',active:'Rolling sea mist',color:'#bbe1e4',size:.4,fall:.2,phase:3.8,cloud:.3},
 ember:{particle:'ash',calm:'Warm volcanic air',active:'Embers on the wind',color:'#f2a76f',size:.075,fall:-1.2,phase:4.7,cloud:.25},
 northlight:{particle:'snow',calm:'Quiet snowfall',active:'Snow flurries',color:'#ecf5ff',size:.14,fall:1.4,phase:5.7,cloud:.36}
};
export const DAY_SECONDS=900;
const AXIAL_TILT=23.4*Math.PI/180;
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
export function sampleSunlight(time,normal=[0,1,0]){
 const t=Number.isFinite(time)?time:0,angle=(t%DAY_SECONDS)/DAY_SECONDS*Math.PI*2+.35;
 // A circular solar orbit without a permanent northward bias. Both hemispheres
 // share the same clock, with local sunrise determined by their surface normal.
 const sunDirection=[Math.cos(angle),Math.sin(angle)*Math.sin(AXIAL_TILT),Math.sin(angle)*Math.cos(AXIAL_TILT)];
 const sunElevation=sunDirection.reduce((sum,x,i)=>sum+x*normal[i],0);
 const rising=-Math.sin(angle)*normal[0]+Math.cos(angle)*(Math.sin(AXIAL_TILT)*normal[1]+Math.cos(AXIAL_TILT)*normal[2])>0;
 const daylight=smooth(-.16,.12,sunElevation);
 return {sunDirection,sunElevation,daylight,night:daylight<.25,timeOfDay:sunElevation<-.16?'Night':sunElevation<.12?(rising?'Dawn':'Dusk'):'Day'};
}
export function sampleEnvironment(region,time,normal=[0,1,0]){
 const c=CLIMATES[region]||CLIMATES.fernwood,t=Number.isFinite(time)?time:0;
 const front=(Math.sin(t*Math.PI*2/210+c.phase)+1)/2;
 const intensity=Math.max(0,Math.min(1,(front-.28)/.72));
 return {...c,...sampleSunlight(t,normal),intensity:c.particle==='snow'?.25+intensity*.75:intensity,wind:.2+intensity*.8,cloudiness:Math.min(.85,c.cloud+intensity*.35),label:intensity>.5?c.active:c.calm};
}
