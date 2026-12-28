import {CHAPTER_ONE_ORDER,chapterOneComplete} from '../story/chapter-one/chapter-one.mjs';
import {BIOMES} from '../world/world-data.mjs';
// Journal knowledge follows the shared expedition, not a complete quest catalogue.
export function journalRegions(sim){
 const next=CHAPTER_ONE_ORDER.find(id=>(sim.quests[id]||0)<4);
 const seen=new Set((sim.discovered||[]).map(id=>sim.world.pois.find(p=>p.id===id)?.region));
 return CHAPTER_ONE_ORDER.filter(id=>id===next||(sim.quests[id]||0)>0||seen.has(id)).map(id=>BIOMES.find(b=>b.id===id));
}
export function echoTrails(sim){
 const found=sim.secrets?.echoes||[];
 if(!chapterOneComplete(sim))return CHAPTER_ONE_ORDER.filter(id=>found.includes(id));
 if(sim.investigation&&!sim.investigation.legacyFinale)return ['fernwood','shell','tideglass','clover','ember','sunstone','northlight'].filter(id=>found.includes(id)||(!['fernwood','shell','tideglass'].includes(id)&&(sim.discovered||[]).includes(id+'-secret')));
 const next=CHAPTER_ONE_ORDER.find(id=>!found.includes(id));
 return CHAPTER_ONE_ORDER.filter(id=>found.includes(id)||id===next||(sim.discovered||[]).includes(id+'-secret'));
}
export const ECHO_HINTS={
 fernwood:'Take your lantern back to the falls in Fernwood. Look closely where the water meets the rock.',
 clover:'Try the view from Copperwind Cliffs. Set down after your flight and look around the ridge.',
 shell:'Nori remembered Rowan watching the crossing. Take a light along the sheltered passage.',
 tideglass:'Iona heard an unusual rhythm in the reef. Take your light below and look underneath the stone.',
 sunstone:'Return to Sunstone’s terrace with your telescope. Compare the marks there with the sky.',
 ember:'Rook’s cell works with old listening equipment. Look around the resonator in Ember Heights.',
 northlight:'Bring the atlas to the instruments above Northlight. See what your records have in common.'
};
