// Local visual preferences only: never included in campaign or multiplayer state.
export const QUALITY_KEY='little-planet.graphics.v1';
export const GRAPHICS_PROFILES=Object.freeze([
 Object.freeze({id:'performance',label:'Performance',pixelRatio:.75,pixelBudget:900000,shadows:false,shadowSize:512,coverDensity:.4,weatherDensity:.4}),
 Object.freeze({id:'balanced',label:'Balanced',pixelRatio:1,pixelBudget:1600000,shadows:true,shadowSize:768,coverDensity:.7,weatherDensity:.7}),
 Object.freeze({id:'high',label:'High',pixelRatio:1.25,pixelBudget:2600000,shadows:true,shadowSize:1536,coverDensity:1,weatherDensity:1}),
 Object.freeze({id:'ultra',label:'Ultra · up to 8.4 MP',pixelRatio:3.5,pixelBudget:8400000,shadows:true,shadowSize:2048,coverDensity:1,weatherDensity:1})
]);
// Only an explicit High or Ultra selection can spend the extra pixels. Automatic
// keeps the responsive startup budget, including on high-density displays.
const manualHigh=Object.freeze({...GRAPHICS_PROFILES[2],pixelRatio:3,pixelBudget:4200000});
export const QUALITY_MODES=['auto','ultra','high','balanced','performance'];
export function createAdaptiveQuality({storage,onChange=()=>{}}={}){
 let mode='auto';try{const saved=storage?.getItem(QUALITY_KEY);if(QUALITY_MODES.includes(saved))mode=saved;}catch{}
 let level=mode==='auto'?2:GRAPHICS_PROFILES.findIndex(p=>p.id===mode),warmup=3,cooldown=0,elapsed=0,frames=0,slow=0,bad=0,good=0,activeTime=0,lastUpgrade=-Infinity,retryAfter=0,meanMs=null;
 const clearWindow=()=>{elapsed=0;frames=0;slow=0;};
 function reset(){clearWindow();bad=0;good=0;warmup=3;}
 function change(next){if(next===level)return;level=next;clearWindow();bad=0;good=0;cooldown=8;onChange(profile());}
 const profile=()=>mode==='high'?manualHigh:GRAPHICS_PROFILES[level];
 function setMode(value){if(!QUALITY_MODES.includes(value))return false;
  const previous=profile(),before=level;
  mode=value;reset();if(mode==='auto')change(Math.min(level,2));else change(GRAPHICS_PROFILES.findIndex(p=>p.id===mode));
  if(before===level&&previous!==profile())onChange(profile());
  try{storage?.setItem(QUALITY_KEY,mode);}catch{}return true;}
 function sample(seconds,{active=true}={}){
  // Loading, modal UI, background time and a resumed tab are not representative gameplay frame times.
  if(!active||!Number.isFinite(seconds)||seconds<=0||seconds>1){reset();return;}
  activeTime+=seconds;
  if(mode!=='auto')return;
  if(warmup>0){warmup-=seconds;return;}
  if(cooldown>0){cooldown-=seconds;return;}
  elapsed+=seconds;frames++;if(seconds>1/30+.001)slow++;
  if(elapsed<2)return;
  const duration=elapsed,mean=elapsed/frames,slowRatio=slow/frames;meanMs=mean*1000;clearWindow();
  const struggling=mean>.026||slowRatio>.16;
  bad=struggling?bad+duration:0;
  good=mean<.0185&&slowRatio<.02?good+duration:0;
  if(level>0&&(bad>=4||mean>.055)){
   // A failed upward probe waits two minutes before another, avoiding quality pumping.
   if(activeTime-lastUpgrade<24)retryAfter=activeTime+120;
   change(level-1);
  }else if(level<2&&good>=30&&activeTime>=retryAfter){lastUpgrade=activeTime;change(level+1);}
 }
 return {sample,setMode,reset,get profile(){return profile();},status:()=>({mode,tier:GRAPHICS_PROFILES[level].id,label:GRAPHICS_PROFILES[level].label,frameMs:meanMs})};
}
export function graphicsPixelRatio(profile,dpr,width,height){
 const ratio=Number.isFinite(dpr)&&dpr>0?dpr:1,w=Number.isFinite(width)?Math.max(1,width):1,h=Number.isFinite(height)?Math.max(1,height):1;
 return Math.max(.5,Math.min(ratio,profile.pixelRatio,Math.sqrt(profile.pixelBudget/(w*h))));
}
// Keep the same light/shadow shader layout across quality tiers. Uniforms turn
// shadows off without invalidating every material while a player is moving.
export function installShadowQuality(chunks){
 if(chunks.shadowmap_pars_fragment.includes('littleWorldShadowQuality'))return;
 // Give lanterns a finite light radius so close surfaces retain their colour.
 if(chunks.lights_pars_begin)chunks.lights_pars_begin=chunks.lights_pars_begin.replace(
  'getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )',
  'getDistanceAttenuation( sqrt(lightDistance*lightDistance+5.0), pointLight.distance, pointLight.decay )'
 );
 chunks.shadowmap_pars_fragment=chunks.shadowmap_pars_fragment.replace(
  /(float get(?:Point)?Shadow\([^{}]*\) \{)/g,
  '$1\n // littleWorldShadowQuality: skip texture filtering on Performance.\n if (shadowIntensity <= 0.0) return 1.0;'
 );
}
export function setShadowQuality(light,enabled){
 light.castShadow=true;
 light.shadow.intensity=enabled?1:0;
 light.shadow.autoUpdate=enabled;
 // WebGL validates sampler/texture compatibility even behind a zero-intensity branch.
 // Allocate a valid shadow target once before disabling subsequent shadow passes.
 light.shadow.needsUpdate=enabled||!light.shadow.map;
}
// Three normally walks even invisible branches when updating world matrices.
// Skip whole hidden roots, then force refresh on re-entry (including map view).
export function skipHiddenSceneTransforms(scene){
 const installed=new WeakSet();
 function install(root){if(installed.has(root))return;installed.add(root);const update=root.updateMatrixWorld;let skipped=false;
  root.updateMatrixWorld=function(force){if(!this.visible){skipped=true;return;}const refresh=force||skipped;skipped=false;return update.call(this,refresh);};
 }
 scene.children.forEach(install);const listener=event=>install(event.child);scene.addEventListener('childadded',listener);
 return ()=>scene.removeEventListener('childadded',listener);
}
// Renderer integration shared by the live scene and browser-neutral resource tests.
export function applyGraphicsProfile({renderer,sun,groundCover},profile,{dpr=1,width=1,height=1}={}){
 const ratio=graphicsPixelRatio(profile,dpr,width,height);if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 if(profile.shadows&&sun.shadow.mapSize.x!==profile.shadowSize){
  sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapPass?.dispose();sun.shadow.mapPass=null;
  sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize);
 }
 renderer.shadowMap.enabled=true;
 setShadowQuality(sun,profile.shadows);
 groundCover.setDensity(profile.coverDensity);
 return ratio;
}
export function graphicsSettingsMarkup(status){
 const mode=QUALITY_MODES.includes(status.mode)?status.mode:'auto';
 return `<label class="setting"><span>Graphics</span><select id="graphics-quality" aria-describedby="graphics-quality-note">${QUALITY_MODES.map(id=>`<option value="${id}"${mode===id?' selected':''}>${id==='auto'?'Automatic':id==='high'?'High · up to 4.2 MP':GRAPHICS_PROFILES.find(p=>p.id===id).label}</option>`).join('')}</select></label><p id="graphics-quality-note">${mode==='auto'?`Automatic · ${GRAPHICS_PROFILES.find(p=>p.id===status.tier)?.label||'High'}. Adjusts detail to keep play smooth.`:'Applies to this device only.'}</p>`;
}
