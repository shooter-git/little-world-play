import {CHAPTER_ONE_STORY,chapterOneComplete} from './chapter-one.mjs';
import {campsiteAction} from './campsite.mjs';
import {BIOMES,WORLD_RADIUS,positionAt,sampleSurface,tangentBasis,offsetNormal,normalize,dot} from './world-data.mjs';
import {sampleSunlight} from './environment.mjs';
export const TOOLS=[
 {id:'journal',name:'Living field journal',region:'fernwood',stage:1,description:'Identify the planet’s inhabitants and follow the places and people you discover.',verb:'Read'},
 {id:'lantern',name:'Tide lantern',region:'shell',stage:4,description:'A steady light for caves and submerged inscriptions.',verb:'Light / extinguish'},
 {id:'charm',name:'Breathing charm',region:'tideglass',stage:4,description:'Breathe freely underwater. Hold the wing button to descend; hold Jump to rise.',verb:'Dive'},
 {id:'telescope',name:'Folding telescope',region:'sunstone',stage:4,description:'Find three star patterns in the real night sky and chart the unknown.',verb:'Look through'},
 {id:'cell',name:'Resonance cell',region:'ember',stage:4,description:'Powers the forgotten signal stations. Keep it for later machinery.',verb:'Find resonator'},
 {id:'atlas',name:'Star atlas',region:'northlight',stage:4,description:'Connect the explorer’s seven echoes with your constellation records.',verb:'Read atlas'},
 {id:'camp',name:'Foldaway campsite',region:'clover',stage:4,description:'Pitch a tent on open, gentle ground. Display keepsakes recovered on your travels.',verb:'Pitch / pack camp'}
];
export const STORY=CHAPTER_ONE_STORY;
export const SECRET_TEXT={
 fernwood:'Rowan’s first echo: “The falls conceal a door. The light remembers my hand.”',
 clover:'Rowan’s second echo: “From the cliff I saw a shadow cross the stars. It moved against the wind.”',
 shell:'Rowan’s third echo: “The tide marks repeat every night. Something below is keeping time.”',
 tideglass:'Rowan’s fourth echo: “The reef is not calling for help. It is answering.”',
 sunstone:'Rowan’s fifth echo: “Lantern, Wing, Gate. Three shapes. One destination.”',
 ember:'Rowan’s sixth echo: “The cell carries no stored voice. The message is arriving now.”',
 northlight:'Rowan’s last echo: “If you are reading this, keep the lantern lit. I can see another dawn.”'
};
export const KEEPSAKES=['Moss lantern','Wind pennant','Star mobile','Shell chime','Reef terrarium','Warmstone brazier','Aurora crystal'];
export const ownsTool=(sim,id)=>{const t=TOOLS.find(t=>t.id===id);return !!t&&(sim.quests[t.region]||0)>=t.stage;};
export const newSecrets=()=>({echoes:[],constellations:[],traces:{},planet:false});
export function secretState(sim){return sim.secrets||newSecrets();}
const v=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export function secretRequirement(sim,p,poi){if(!chapterOneComplete(sim)&&!sim.secrets?.echoes?.includes(poi.region))return "There is more to discover here after your first round of visits and celebrations.";if(v(p.position,poi.position)>3.2)return poi.region==='tideglass'?'Swim through the chamber opening and approach the echo stone.':'Approach the echo stone to read its inscription.';if((sim.quests[poi.region]||0)<4)return 'Celebrate this region’s restoration with its keeper first.';if(poi.requires&&!ownsTool(sim,poi.requires))return `Earn the ${TOOLS.find(t=>t.id===poi.requires)?.name} first.`;if(['shell','fernwood','tideglass'].includes(poi.region)&&!p.lanternOn)return 'Light your tide lantern to reveal this inscription.';if(poi.region==='tideglass'&&(!p.diving||Math.hypot(...p.position)>WORLD_RADIUS-.4))return 'Dive below the surface to read the reef chamber.';if(poi.region==='clover'&&(!p.flightVisits||!p.grounded))return 'Launch from Copperwind Cliffs and land before recording this echo.';return '';}
export function lanternProfile(daylight=1,depth=0){
 const day=Number.isFinite(daylight)?Math.max(0,Math.min(1,daylight)):1,submerged=depth>.1,distance=submerged?10:20;
 // Constant lamp output; daylight changes apparent glow, not the physical falloff.
 return {intensity:90,distance,decay:2,color:submerged?'#b7f0d2':'#ffe0a1',glow:.25+(1-day)*1.15,halo:.08+(1-day)*.24,shadowNear:.12,shadowFar:distance};
}
export function expeditionAction(sim,p,target){const state=sim.secrets??=newSecrets();
 if(target.startsWith('tool:')){const id=target.slice(5);if(!ownsTool(sim,id))return {ok:false,message:'That tool has not been earned yet.'};if(id==='lantern'){p.lanternOn=!p.lanternOn;return {ok:true,changed:true,kind:'tool',entityId:id,message:p.lanternOn?'Tide lantern lit. Its light reveals hidden inscriptions.':'Tide lantern extinguished.',cue:'lantern'};}
 if(id==='charm'){if(p.diving&&!p.surfacing){p.surfacing=true;return {ok:true,changed:true,kind:'tool',entityId:id,message:'Rising gently to the surface. Your charm keeps you breathing.'};}p.surfacing=false;if(sampleSurface(p.normal)>-2.2)return {ok:false,message:'Reach deeper water before diving.'};p.diving=true;p.grounded=false;p.velocity=p.normal.map(n=>n*-2);return {ok:true,changed:true,kind:'tool',entityId:id,message:'Breathing charm active. Hold the wing button to descend; hold Jump to rise.',cue:'dive'};}
 if(id==='camp'){if(p.camp){p.camp=null;return {ok:true,changed:true,kind:'tool',entityId:id,message:'Camp packed away.'};}if(!p.grounded||sampleSurface(p.normal)<.3)return {ok:false,message:'Pitch camp on dry ground.'};const centre=positionAt(p.normal);if(sim.world.pois.some(q=>v(q.position,centre)<9)||(sim.world.scenery||[]).some(q=>v(q.position,centre)<q.radius+4))return {ok:false,message:'Find an open clearing away from structures and rocks.'};if([[-4,0],[4,0],[0,4],[0,-4]].some(([x,y])=>Math.abs(sampleSurface(offsetNormal(p.normal,x,y))-sampleSurface(p.normal))>1))return {ok:false,message:'This slope is too steep for your tent.'};p.camp=[...p.normal];return {ok:true,changed:true,kind:'tool',entityId:id,message:'Your camp is ready. Recovered keepsakes are displayed beside it.',cue:'camp'};}
 return {ok:true,changed:false,kind:'tool',entityId:id,message:`${TOOLS.find(t=>t.id===id).name} opened.`};}
 if(target.startsWith('camp:'))return campsiteAction(sim,p,target);
 return {ok:false,message:'Unknown backpack action.'};
}
export function validSecrets(s,quests){if(s===undefined)return true;if(!s||typeof s!=='object'||!Array.isArray(s.echoes)||s.echoes.length>7||new Set(s.echoes).size!==s.echoes.length||s.echoes.some(id=>!BIOMES.some(b=>b.id===id)||quests[id]<4))return false;if(s.constellations?.length&&quests.sunstone<4)return false;if(s.echoes.some(id=>['fernwood','shell','tideglass'].includes(id)&&quests.shell<4))return false;if(!Array.isArray(s.constellations)||s.constellations.length>3||new Set(s.constellations).size!==s.constellations.length||s.constellations.some(id=>!['lantern','wing','gate'].includes(id)))return false;if(!s.traces||typeof s.traces!=='object'||Array.isArray(s.traces)||Object.keys(s.traces).length>4)return false;for(const t of Object.values(s.traces))if(!t||!['lantern','wing','gate'].includes(t.id)||!Number.isInteger(t.step)||t.step<0||t.step>4)return false;return typeof s.planet==='boolean'&&(!s.planet||s.echoes.length===7&&s.constellations.length===3);}
