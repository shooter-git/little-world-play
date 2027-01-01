import {motorState} from '../flight/flight.mjs';
import {WORK_RECIPES,WORLD_RADIUS,WATER_LEVEL} from '../world/world-data.mjs';
import {DEEP_REEF,HIGH_MOUNTAIN,landscapeLocal} from '../world/terrain/living-landscape.mjs';
import {whisperLocal} from '../story/chapter-two/investigation.mjs';
import {chatChimeSamples} from './chat-audio.mjs';
import {WATER_FILES,createSwimmingSoundState,swimmingSounds,strokeSample} from './swimming-audio.mjs';
import {CLIMATES,sampleEnvironment} from '../world/environment.mjs';
// Leather heel, sole and a few loose grains on a hard flagstone.
// Two repeatable mono buffers, made once when sound is unlocked.
export function stoneHeel(rate,side){
 const samples=new Float32Array(Math.round(.185*rate));
 let seed=174+side*493,wood=0,last=0;
 for(let i=0;i<samples.length;i++){
  const t=i/rate,x=t-(side?.049:.042);
  const noise=(seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1;
  wood+=(noise-wood)*(1-Math.exp(-3200/rate));
  const kick=Math.sin(t*(610+side*51+244*Math.exp(-52*t)));
  const heel=(.45*kick+.43*wood)*Math.exp(-38*t)+.32*noise*Math.exp(-205*t);
  const toe=x<0?0:(.38*wood+.12*(noise-last)+.16*Math.sin(x*974))*Math.exp(-46*x);
  samples[i]=(heel+toe)*Math.min(1,t*2200)*Math.min(1,(samples.length-i)/(.008*rate));
  last=noise;
 }
 return samples;
}
const FILES={surf:'./audio/region-waves-soft.mp3','two-horizons':'./audio/two-horizons.mp3',motor:'./audio/sunspindle-loop.mp3',music:'./audio/little-planet-theme.mp3',wind:'./audio/region-wind.mp3',step:'./audio/step-a.mp3',jump:'./audio/jump.mp3',discover:'./audio/discover.mp3',restore:'./audio/restoration-awakening.mp3',complete:'./audio/complete.mp3','lamp-inland':'./audio/lamp-inland.mp3'};
// A remote receipt can arrive before or after the world snapshot. Match the
// same recipe used to issue it, including the final site-count suffix.
const plantingSounds=['dew-loam','dew-shell','dew-bells'];
export function plantingCue(receipt){
 if(receipt?.ok&&receipt.changed&&receipt.kind==='resource'&&/^clover-resource(?:-[23])?$/.test(receipt.entityId)){
  const i=WORK_RECIPES.clover.messages.findIndex(m=>receipt.message?.startsWith(m));
  return ['dew-loam','water-entry','dew-bells'][i];
 }
 if(!receipt?.ok||!receipt.changed||receipt.kind!=='resource'||!/^fernwood-resource(?:-[23])?$/.test(receipt.entityId))return;
 const index=WORK_RECIPES.fernwood.messages.findIndex(m=>receipt.message?.startsWith(m));
 return plantingSounds[index];
}
const forestCalls=['call-fernwood','fern-answer','fern-whistle'];
for(const id of ['fern-rain','fern-night',...forestCalls.slice(1)])FILES[id]='./audio/'+id+'.mp3';
for(const id of plantingSounds)FILES[id]='./audio/'+id+'.mp3';
Object.assign(FILES,WATER_FILES);for(const id of ['board-loop','board-launch','board-marker','whisper-paddle','whisper-open','coast-mechanism','coast-record','reef-vane','harbour-pulse','reef-response','reef-pulse-wide','reef-pulse-close','reef-chamber'])FILES[id]=`./audio/${id}.mp3`;
for(let i=1;i<=3;i++)FILES[`landing-roll-${i}`]=`./audio/landing-roll-${i}.mp3`;
for(const id of ['secrets-theme','grotto-water','underwater-bed','cliff-wind','lantern','star','star-miss','constellation','echo','camp','dive'])FILES[id]=`./audio/${id}.mp3`;
for(const region of Object.keys(CLIMATES))for(const kind of ['habitat','call','step'])FILES[`${kind}-${region}`]=`./audio/${kind}-${region}.mp3`;
export function movementCue(previous,current,speed,time,lastStep,jumped=false){if(jumped)return current==='sail'?'board-launch':'jump';if(speed>1&&time-lastStep>(current==='run'?.36:.57)&&!['jump','glide','sail'].includes(current))return ['swim','dive'].includes(current)?'swim':'step';return null;}
export function soundscapeFor(region,time,normal,local){
 const id=CLIMATES[region]?region:'fernwood',weather=local??sampleEnvironment(id,time,normal);
 if(id==='fernwood'){
  const rain=Math.max(0,(weather.intensity-.035)/.965);
  const sun=weather.daylight;
  return {habitat:'habitat-fernwood',footstep:'step-fernwood',call:forestCalls[0],
   bedGain:.52+.12*sun,windGain:.055*weather.wind,
   callGain:weather.night?0:(.23+.1*(1-sun))*(1-.86*rain),
   callInterval:12+rain*6,rainGain:.52*rain,nightGain:.45*(1-sun)*(1-.87*rain)};
 }
 return {habitat:`habitat-${id}`,footstep:`step-${id}`,call:`call-${id}`,bedGain:.52+(weather.night?-.08:.04),windGain:weather.wind*(id==='northlight'?.22:.10),callGain:weather.night&&['fernwood','clover'].includes(id)?0:.25,callInterval:13+Object.keys(CLIMATES).indexOf(id)*1.7};
}
export function expansionMix(sim,player){const distance=id=>{const p=sim?.world.pois.find(p=>p.id===id);return p&&player?Math.hypot(...p.position.map((v,i)=>v-player.position[i])):Infinity;};const local=player?.normal&&sim?.world?whisperLocal(sim.world,player.normal):null;const channel=distance('salt-channel');return {tidalGallery:channel<4.75&&player?.mode==='dive',deepReef:!!player?.normal&&player.mode==='dive'&&landscapeLocal(player.normal,DEEP_REEF).distance<60,highCountry:!!player?.normal&&landscapeLocal(player.normal,HIGH_MOUNTAIN).distance<105&&Math.hypot(...player.position)>275,mountain:distance('mountain-phase')<17,ridgeSheltered:distance('ridge-survey')<15,reefChamber:distance('reef-well')<28&&player?.mode==='dive',shelteredCoast:channel<28,grottoSheltered:!!local?.near&&Math.abs(local.x)<9&&local.z< -7&&local.z> -21,underwater:player?.mode==='dive',grotto:distance('fernwood-secret')<38,cliff:distance('clover-secret')<50,secrets:!!sim?.completed||(sim?.secrets?.echoes.length||0)>0};}
const DEPARTURE_AUDIO=['departure-drive','departure-breath','departure-rig','departure-fit','departure-reference','departure-changed','departure-stage','departure-air'];
const HEIGHTS_AUDIO=[...DEPARTURE_AUDIO,'assent','tighten','bayonet','deep-reef-bed','high-country-bed','mountain-echo-call','observatory-fit','observatory-record','another-dawn','heights-record','heights-mechanism','mountain-send-a','mountain-send-b','mountain-reply-a','mountain-reply-b','mountain-bed'];
// Dry friction as charcoal catches on the paper fibres. Short filtered
// noise grains overlap while the hand moves, with no sustained source.
export function charcoalGrain(rate){
 const length=Math.round(rate*.132),samples=new Float32Array(length);
 let seed=581,low=0,high=0;
 const a=1-Math.exp(-Math.PI*2*640/rate),b=1-Math.exp(-Math.PI*2*4900/rate);
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const v=seed/2147483648-1;
  low+=(v-low)*a;high+=(v-high)*b;
  const grain=.59+.21*Math.sin(i*345/rate)+.14*Math.cos(i*479/rate);
  samples[i]=(high-low)*grain*Math.min(1,i/(rate*.009),(length-1-i)/(rate*.057));
 }
 return samples;
}
// Stick-slip under load, a shorter return and the canvas cracking taut.
// A repeatable effect, mixed through the same effects bus as the boots.
export function sparSound(rate){
 const out=new Float32Array(Math.ceil(.41*rate));
 let seed=371,wood=0,low=0,phase=0,pressure=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,x=t-.144;
  const grain=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
  wood+=(grain-wood)*Math.min(1,11600/rate);
  low+=(wood-low)*Math.min(1,2200/rate);
  phase+=(42+300*t+14*wood)/rate;
  pressure+=((phase>=1?1:0)-pressure)*Math.min(1,3800/rate);
  if(phase>=1)phase--;
  const strain=Math.sin(Math.PI*Math.min(1,t/.158));
  const creak=strain*(.19*low+pressure*(1.21+wood)*Math.sin(t*(1410+2307*t)));
  const snap=x<0?0:Math.exp(-x*23)*(.39*wood+.46*low+.35*Math.sin(x*(535+301*Math.exp(-x*48))))+
    .12*(wood-low)*Math.exp(-42*Math.abs(x-.071));
  out[i]=(creak+snap)*Math.min(1,(out.length-i-1)/(.024*rate));
 }
 return out;
}
// A contact snap followed by increasingly spaced pawl ticks.
export function driveClick(rate){
 const out=new Float32Array(Math.ceil(1.16*rate));
 for(const t of [0,.105,.202,.317,.462,.648,.874,1.11]){
  const first=Math.floor(t*rate);
  for(let j=0;j<.048*rate;j++){
   const d=j/rate,k=d*(13800-1400*t);
   out[first+j]=Math.exp(-d*150)*(1-Math.exp(-d*4100))*(t?.21-.095*t:.45)*
    (Math.sin(k)+.48*Math.sin(k*1.82)+.32*Math.sin(k*.24));
  }
 }
 return out;
}
export function createAudio(){
 let ctx,master,buffers={},sources=[],muted=false,loadPromise,lastStep=0,mode='walk',activeVoices=0,lastRegion='',nextCall=0,lastJumpAt=0,rollVariant=0,rollUntil=0,lastChat=-Infinity;
 const waterState=createSwimmingSoundState();
 let driving=false;
 let lastWood=0,lastTapAt=-1;
 let lastRub=-Infinity,rubIndex=0;
 let afloat=false,lastBoardTime=-1;
 let phrase=0,reply=false,calling=null;
 // Never replay a downloaded bird call after the listener has left its habitat.
 // Warm only the next phrase. The audio clock still drives every gain ramp.
 function wildlife(region,time,mix,audible){
  const changed=region!==lastRegion||time<nextCall-40;
  const quiet=!audible||!mix.callGain;
  if(changed||quiet){
   if(calling){
    calling.gain.gain.setTargetAtTime(0,ctx.currentTime,.09);
    calling=null;
   }
   lastRegion=region;
   nextCall=time+(quiet?3:4);
   reply=false;
   return;
  }
  if(time<nextCall-2)return;
  const forest=region==='fernwood';
  const id=forest?forestCalls[reply?1:phrase%2?2:0]:mix.call;
  if(!buffers[id]){
   if(!pending.has(id)){
    if((retry.get(id)||0)>Date.now()){nextCall=time+mix.callInterval;reply=false;}
    else void ensureHeights(id);
   }
   return;
  }
  if(time<nextCall)return;
  const pan=forest?(phrase%2?.46:-.53)*(reply?-1:1):.62*Math.cos(time*.87);
  calling=play(id,'ambience',mix.callGain*(reply?.64:1),false,.975+.045*Math.sin(time),pan);
  if(calling&&forest&&!reply&&phrase%3!==2){
   reply=true;nextCall=time+2.6+.4*Math.sin(phrase);
  }else{
   reply=false;
   nextCall=time+mix.callInterval+(forest?3.8*Math.sin(++phrase*2.4):0);
  }
 }
 function tune(id,rate){
  const v=loops.get(id);
  if(!v||Math.abs((v.rate??1)-rate)<.018)return;
  v.rate=rate;v.source.playbackRate?.setTargetAtTime?.(rate,ctx.currentTime,id==='motor'?.22:.09);
 }
 const pending=new Map(),retry=new Map(),loops=new Map();
 let disposed=false,stride=0,lastMix=-Infinity,previousMix;
 async function ensureHeights(id){
  if(disposed||!ctx||buffers[id]||!FILES[id]&&!HEIGHTS_AUDIO.includes(id))return;
  if((retry.get(id)||0)>Date.now())return;
  if(!pending.has(id))pending.set(id,(async()=>{
   try{
    const r=await fetch(FILES[id]||'./audio/'+id+'.mp3');
    if(!r.ok)throw Error('unavailable');
    const data=await ctx.decodeAudioData(await r.arrayBuffer());
    if(!disposed)buffers[id]=data;
   }catch{retry.set(id,Date.now()+30000);}
   finally{pending.delete(id);}
  })());
  return pending.get(id);
 }
 const buses={},levels={music:.23,ambience:.57,effects:.6};
 function unlock(){if(!ctx){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return Promise.resolve(false);ctx=new AC();master=ctx.createGain();master.gain.value=muted?0:.75;master.connect(ctx.destination);for(const key of Object.keys(levels)){buses[key]=ctx.createGain();buses[key].gain.value=levels[key];buses[key].connect(master);}
  if(ctx.createBuffer&&ctx.sampleRate){
   const click=driveClick(ctx.sampleRate),buffer=ctx.createBuffer(1,click.length,ctx.sampleRate);
   buffer.getChannelData(0).set(click);buffers['drive-switch']=buffer;
   const samples=sparSound(ctx.sampleRate),b=ctx.createBuffer(1,samples.length,ctx.sampleRate);
   b.getChannelData(0).set(samples);buffers['trailwing-open']=b;
  }
  if(ctx.createBuffer&&ctx.sampleRate)for(const side of [0,1]){
   const samples=stoneHeel(ctx.sampleRate,side),b=ctx.createBuffer(1,samples.length,ctx.sampleRate);
   b.getChannelData(0).set(samples);buffers['step-stone-'+side]=b;
  }
 }return ctx.resume().then(()=>true).catch(()=>false);}
 function play(id,bus='effects',volume=1,loop=false,rate=1,pan=0){
  if(disposed||!ctx||!buses[bus]||(!loop&&activeVoices>=10))return null;
  if(!buffers[id]){
   if(!loop&&FILES[id]&&!pending.has(id)&&(retry.get(id)||0)<Date.now()){
    const start=ctx.currentTime;
    void ensureHeights(id).then(()=>{if(buffers[id]&&ctx.currentTime-start<1.6)play(id,bus,volume,false,rate,pan);});
   }
   return null;
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain(),stereo=pan?ctx.createStereoPanner?.():null;
  source.buffer=buffers[id];source.loop=loop;
  if(source.playbackRate)source.playbackRate.value=rate;
  gain.gain.value=volume;source.connect(gain);
  if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(buses[bus]);}else gain.connect(buses[bus]);
  const obj={id,source,gain};
  if(!loop)activeVoices++;
  function release(){
   if(!loop)activeVoices--;
   if(calling===obj)calling=null;
   source.disconnect();gain.disconnect();stereo?.disconnect();
   const i=sources.indexOf(obj);if(i>=0)sources.splice(i,1);
  }
  if(!loop)source.onended=release;else obj.release=release;
  sources.push(obj);source.start();return obj;
 }
 // A voice exists only while audible, during its fade or during a short
 // grace period at a region boundary. Asynchronous decodes never restart
 // an old bed after the listener has crossed the boundary or disconnected.
 const core=new Set(['jump','lantern','restore','motor','wind',...Object.keys(WATER_FILES),...Object.keys(CLIMATES).map(r=>'step-'+r),'landing-roll-1','landing-roll-2','landing-roll-3']);
 function bed(id,volume,fade=.65,prewarm=false){
  let voice=loops.get(id);
  if(!voice&&volume<.001&&!prewarm)return;
  if(!voice){
   if(!buffers[id]){
    if(!pending.has(id))void ensureHeights(id);
    return;
   }
   const bus=['music','secrets-theme','two-horizons'].includes(id)?'music':['motor','departure-drive','departure-breath'].includes(id)?'effects':'ambience';
   voice=play(id,bus,0,true);
   if(!voice)return;
   loops.set(id,voice);
  }
  voice.touched=true;
  if(!volume&&voice.target===0&&ctx.currentTime-voice.changed>Math.max(3,fade*6)){
   voice.source.stop();voice.release();loops.delete(id);
   if(!core.has(id))delete buffers[id];
   return;
  }
  if(Math.abs(voice.target-volume)<.003&&(!volume===!voice.target))return;
  voice.changed=ctx.currentTime;voice.target=volume;
  voice.gain.gain.setTargetAtTime(volume,ctx.currentTime,fade);
 }
 function fadeUnused(fade){
  for(const [id,voice] of loops){
   if(!voice.touched)bed(id,0,fade);
   voice.touched=false;
  }
 }
 async function load(){
  if(!ctx)return;
  if(!loadPromise)loadPromise=Promise.all([...core].map(ensureHeights)).then(()=>{
   if(disposed)return;
   for(const id of ['wind','motor']){bed(id,0,.12,true);if(loops.has(id))loops.get(id).touched=false;}
  });
  return loadPromise;
 }
 return{unlock,load,departure(sim,id){
  if(!ctx||disposed)return;
  const c=sim.departure?.crew[id],p=sim.departure?.flight.players[id];
  if(!c?.active)return;
  if((c.tap||0)!==lastWood){
   lastWood=c.tap||0;
   if(lastWood&&ctx.currentTime-lastTapAt>.24){
    play('step-stone-1','effects',.65,false,.72);
    play('drive-switch','effects',.25,false,.86);
    lastTapAt=ctx.currentTime;
   }
  }
  bed('departure-drive',(p?.thrust||0)*.5,.12);
  bed('departure-breath',p?.mode==='excursion'?(c.sealed?.37+.18*Math.sin(c.airTest*Math.PI/1.2):.32):0,.12);
  bed('two-horizons',p?.mode==='excursion'?.37:.47,1.2);
  fadeUnused(.14);
 },listenReef(id){
  if(!ctx||disposed||muted||levels.effects<=0||ctx.state!=='running')return;
  let stopped=false,voice,at;
  function strike(){
   if(stopped||disposed||muted||ctx.state!=='running'||!buffers[id])return;
   at=ctx.currentTime;
   voice=play(id,'effects',.68);
  }
  if(buffers[id])strike();else void ensureHeights(id).then(strike);
  return {
   elapsed:()=>voice?(ctx.currentTime-at)*1000:undefined,
   stop(){stopped=true;voice?.source.stop();voice=null}
  };
 },knock(samples,rate,key='hull'){
  if(!ctx||disposed||ctx.state!=='running'||muted||levels.effects<=0||!ctx.createBuffer)return;
  if(!buffers[key]){
   const a=samples(ctx.sampleRate),b=ctx.createBuffer(1,a.length,ctx.sampleRate);
   b.getChannelData(0).set(a);buffers[key]=b;
  }
  play(key,'effects',.53,false,rate,.12);
 },charcoal(speed){
  if(!ctx||disposed||ctx.state!=='running'||muted||levels.effects<=0||ctx.currentTime-lastRub<.062||!ctx.createBuffer)return;
  if(!buffers.rub){
   const samples=charcoalGrain(ctx.sampleRate),b=ctx.createBuffer(1,samples.length,ctx.sampleRate);
   b.getChannelData(0).set(samples);buffers.rub=b;
  }
  lastRub=ctx.currentTime;
  play('rub','effects',.14+.21*speed,false,.78+.36*speed+.08*(rubIndex++%3));
 },chatAlert(){if(!ctx||ctx.state!=='running'||muted||levels.effects<=0||ctx.currentTime-lastChat<2.5)return false;
 if(!buffers['chat-alert']){const samples=chatChimeSamples(ctx.sampleRate);const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);buffers['chat-alert']=buffer;}
 const voice=play('chat-alert','effects',.42);if(!voice)return false;lastChat=ctx.currentTime;return true;},landingRoll(strength=0){if(!ctx)return;const bounded=Math.max(0,Math.min(1,Number.isFinite(strength)?strength:0));rollVariant=rollVariant%3+1;play(`landing-roll-${rollVariant}`,'effects',.72+bounded*.18);rollUntil=ctx.currentTime+1.02;for(const voice of sources)if(voice.id.startsWith('step-'))voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.015);},cue(id,make){
  if(make&&ctx&&(id==='fork-dry'||id==='fork-ring'||id==='wheel-slip'||id==='flue-breath'||id==='vent-clack'||id==='vellum'||id==='salt-chain'||id==='tide-rush')){
   if(!buffers[id]){
    const data=make(ctx.sampleRate);
    buffers[id]=ctx.createBuffer(1,data.length,ctx.sampleRate);
    buffers[id].getChannelData(0).set(data);
   }
   return play(id,'effects',.62);
  }
  if(id==='assent'||id==='tighten'||id==='bayonet'){
   if(!ctx||disposed||ctx.state!=='running'||muted||levels.effects<=0)return;
   const from=ctx.currentTime;
   void ensureHeights(id).then(()=>{if(!disposed&&ctx&&ctx.currentTime-from<(id==='assent'?.48:.19))play(id,'effects',id==='assent'?.63:.46)});
   return;
  }
  // Cache the corresponding recording during the three-second trip.
  if(id==='mountain-send-a'||id==='mountain-send-b')void ensureHeights(id==='mountain-send-a'?'mountain-reply-a':'mountain-reply-b');
  if(HEIGHTS_AUDIO.includes(id)){void ensureHeights(id).then(()=>play(id,'effects',.58));return;}if(id==='dive')return;/* Water transitions supply the actual submerge sound once. */play(id,'effects',id==='restore'?.48:id==='step'?.25:.7);},stroke(p,t,speed){
  if(!ctx||waterState.mode!==p.mode||t-waterState.lastTransition<.32||t-waterState.lastStroke<.35)return;
  const e=strokeSample(waterState,p.mode,speed,t);
  play(e.id,'effects',e.volume,false,e.rate);
 },step(region,side,speed,wet=false,slab=false){
  if(!ctx||disposed||ctx.currentTime<rollUntil)return;
  const stone='step-stone-'+side;
  const id=wet?'swim-stroke-'+(stride%4+1):slab&&buffers[stone]?stone:'step-'+region;
  if(!buffers[id])return;
  const effort=Math.min(1,speed/8);
  play(id,'effects',(wet?.14:.17)+effort*.12,false,.91+.13*effort+.05*Math.sin(++stride*2.32),side?.09:-.09);
 },update(player,region,time,sim,tracked=false,atTent=false,weather){
  if(!ctx||disposed)return;if(player?.mode==='dive'&&mode!=='dive')for(const voice of sources)if(voice.id.startsWith('swim-stroke-')||voice.id==='water-entry')voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.06);
  // Weather and large area transitions change much slower than foot contacts.
  if(!previousMix||lastRegion!==region||mode!==player?.mode||time<lastMix||time-lastMix>.14||weather&&previousMix.night!==weather.night){
   lastMix=time;
   previousMix={mix:soundscapeFor(region,time,player?.normal,weather),extra:expansionMix(sim,player),night:weather?.night,
    aboveCanopy:!!player?.position&&Math.hypot(...player.position)>=WORLD_RADIUS+WATER_LEVEL+88};
  }
  const {mix,extra}=previousMix;
  const soft=extra.underwater?.25:.65;
  const score=extra.highCountry||extra.deepReef||extra.reefChamber;
  if(score)bed('two-horizons',extra.reefChamber?.12:.38,1.6);
  else if(extra.secrets)bed('secrets-theme',extra.mountain?.08:.65,1.35);
  else bed('music',extra.mountain?.015:.65,1.1);
  if(extra.deepReef)bed('deep-reef-bed',.65);
  if(extra.highCountry)bed('high-country-bed',.6);
  if(extra.mountain)bed('mountain-bed',.7);
  if(extra.reefChamber||extra.tidalGallery)bed('reef-chamber',extra.tidalGallery?.38:.65);
  if(extra.underwater)bed('underwater-bed',extra.tidalGallery?.54:.9,.25);
  if(extra.grotto&&!extra.underwater)bed('grotto-water',extra.grottoSheltered?.28:.75);
  if(extra.cliff&&!extra.underwater)bed('cliff-wind',extra.ridgeSheltered?.18:.6);
  if(atTent&&!extra.underwater)bed('surf',.28,1.4);
  const forest=region==='fernwood',high=forest&&previousMix.aboveCanopy;
  const woods=forest&&!extra.underwater&&!high;
  if(woods&&levels.ambience>0&&!muted){
   const shelter=extra.grottoSheltered||atTent;
   bed(mix.habitat,mix.bedGain*(shelter?.42:1));
   bed('fern-night',mix.nightGain*(shelter?.2:1));
   bed('fern-rain',mix.rainGain*(shelter?.22:1),.34);
  }else if(!forest&&!extra.underwater)bed(mix.habitat,mix.bedGain*(extra.shelteredCoast?.35:1));
  if(player?.mode==='sail'){
   const s=player.sail,drive=Math.min(1,(s?.speed||0)/15),bank=s?.bank||0,air=s?.hop>.08;
   bed('board-loop',air?0:drive*(.54+.54*Math.abs(bank)),air?.015:.08);
   tune('board-loop',.75+.32*drive+.38*Math.abs(bank));
   if(afloat&&!air&&time>=lastBoardTime&&time-lastBoardTime<.3)play('water-entry','effects',.19+.24*drive,false,1.15+.13*drive,bank*.51);
   afloat=air;lastBoardTime=time;
  }else afloat=false;
  const drive=player?.mode==='glide'&&motorState(player.flight)==='on';
  bed('motor',drive?.24:0,drive?.12:.29);
  if(drive!==driving){
   if(player?.mode==='glide'&&player.flight?.gear===2){
    if(drive){
     loops.get('motor')?.source.playbackRate?.setValueAtTime?.(.42,ctx.currentTime);
     const click=play('drive-switch','effects',.43,false,1);
     if(click)click.gain.gain.setTargetAtTime(0,ctx.currentTime+.06,.012);
    }else play('drive-switch','effects',.46);
   }
   const voice=loops.get('motor');if(voice)voice.rate=0;
   driving=drive;
  }
  if(drive){
   const [x,y,z]=player.velocity,n=player.normal;
   tune('motor',.98+.16*Math.max(-1,Math.min(1,(x*n[0]+y*n[1]+z*n[2])/5)));
  }else tune('motor',.32);
  const flying=player?.mode==='glide',rush=flying?Math.min(1,Math.hypot(...player.velocity)/26):0;
  if(flying&&mode==='jump'&&player.flight?.gear===0&&!extra.underwater)
   play('trailwing-open','effects',.58,false,1,-.36);
  bed('wind',extra.underwater?0:mix.windGain+(flying?.04+.36*rush*rush:0),flying?.17:soft);
  tune('wind',flying?.72+.68*rush:1);
  fadeUnused(soft);
  wildlife(region,time,mix,!extra.underwater&&!high&&!extra.grottoSheltered&&!muted&&levels.ambience>0);
  if(!player)return;const speed=Math.hypot(...player.velocity),cue=movementCue(mode,player.mode,speed,time,lastStep,(player.jumpAt||0)>lastJumpAt&&time-player.jumpAt<.3);lastJumpAt=player.jumpAt||0;
  const water=swimmingSounds(waterState,player,time,tracked);for(const event of water)play(event.id,'effects',event.volume,false,event.rate);
  if(cue&&cue!=='swim'&&!(cue==='step'&&(tracked||ctx.currentTime<rollUntil))&&!(cue==='jump'&&['swim','dive'].includes(mode))){play(cue==='step'?mix.footstep:cue,'effects',cue==='step'?.32:.45,false,cue==='step'?1+.042*Math.sin(++stride*2.32):1,cue==='step'?(stride%2?.095:-.095):0);lastStep=time;}mode=player.mode;
 },setLevel(key,v){levels[key]=Math.max(0,Math.min(1,v));if(buses[key])buses[key].gain.setTargetAtTime(levels[key],ctx.currentTime,.1);},getLevel:key=>levels[key],mute(v){muted=v;if(master)master.gain.setTargetAtTime(v?0:.75,ctx.currentTime,.1);},get muted(){return muted;},duck(v){if(master)master.gain.setTargetAtTime(muted?0:v?.2:.75,ctx.currentTime,.2);},stats:()=>({activeLoops:loops.size,activeVoices,decodes:pending.size,clips:Object.keys(buffers).length}),dispose(){disposed=true;loops.clear();buffers={};sources.forEach(x=>{try{x.source.stop();}catch{}});sources=[];ctx?.close();}};
}
