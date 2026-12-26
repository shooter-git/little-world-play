// Original Little World notification: rounded E–B–E plucks with a quiet glass overtone.
// Synthesized locally once per audio context; no downloaded recording or audio service.
export function chatChimeSamples(sampleRate){
 const duration=.78,data=new Float32Array(Math.ceil(sampleRate*duration));
 const notes=[[.012,659.255,.32,.15],[.102,987.767,.21,.18],[.202,1318.51,.105,.19]];
 let peak=0;
 for(let i=0;i<data.length;i++){
  const t=i/sampleRate;let v=0;
  for(const [start,hz,gain,decay]of notes){const age=t-start;if(age<0)continue;const phase=2*Math.PI*hz*age,attack=1-Math.exp(-age/.007);
   v+=gain*attack*(Math.sin(phase)*Math.exp(-age/decay)+.17*Math.sin(phase*2.012)*Math.exp(-age/.065)+.035*Math.sin(phase*3.98)*Math.exp(-age/.035));
  }
  const fade=t>duration-.08?.5+.5*Math.cos(Math.PI*(t-duration+.08)/.08):1;
  data[i]=v*fade*fade;peak=Math.max(peak,Math.abs(data[i]));
 }
 if(peak)for(let i=0;i<data.length;i++)data[i]*=.52/peak;
 return data;
}
