// A wet snap, then an intake of air and a low rush. Generated once per audio context.
export function rush(rate){
 const noise=new Float32Array(Math.ceil(rate*2.21));
 let seed=6007,low=0,mid=0,phase=0;
 for(let i=0;i<noise.length;i++){
  const t=i/rate,u=Math.max(0,t-.48);
  seed=(1664525*seed+1013904223)>>>0;
  const white=seed/2147483648-1;
  low+=(white-low)*Math.min(.9,1230/rate);
  mid+=(white-mid)*Math.min(.9,9630/rate);
  phase+=6.283185*(112+19*Math.cos(12*t)+53*Math.sin(t*7.2))/rate;
  const crack=Math.exp(-37*Math.abs(t-.233))*(mid+.36*Math.sin(t*1040));
  const body=(1.32*low+.34*mid)*(.77+.21*Math.sin(9*t))+.082*Math.sin(phase)*Math.exp(-5*u);
  noise[i]=Math.tanh(crack+body*Math.min(1,14*u)*Math.min(1,(2.21-t)*1.32));
 }
 return noise;
}
