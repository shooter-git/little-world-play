import {SURVEY_SIGHT,carriesSight} from '../story/chapter-two/heights/heights-layout.mjs';
import {COASTAL_ATTACHMENTS} from '../story/chapter-two/coast/coastal-investigation-layout.mjs';
import {SAILBOARD,hasSailboard} from '../movement/sailboard.mjs';
import {TOOLS,ownsTool,KEEPSAKES,secretState} from '../story/secrets.mjs';
import {WINGS,UPGRADES} from '../flight/wing-upgrades.mjs';
import {BIOMES} from '../world/world-data.mjs';
// Stable item identities; inventory reads the authoritative campaign ledgers.
// Quantities and unlocks have one source, so spending supplies cannot leave a stale copy.
export const TRANSPORTS=WINGS.map((wing,tier)=>({id:['trailwing','canopywing','sunspindle'][tier],category:'transport',tier,name:wing.name,description:['A quick running takeoff and a fast glide.','A gentler descent and longer flights.','Powered flight with a rechargeable crystal cell.'][tier],keeper:UPGRADES.find(u=>u.tier===tier)?.npc}));
// Keep the legacy Shell Cove key for saves and mixed-version parties.
// The pack and pickup notice describe the glassware Nori actually asks for.
const fieldNotes={
 fernwood:'A bead of water hangs from the first pair of leaves.',
 clover:'The heads bow under the weight of the grain. A red tie holds the stems together.',
 shell:'A ridged lens and two flasks of lamp oil, packed together for the lighthouse.',
 tideglass:'The tide has worn the sharp edges of the glass smooth.',
 sunstone:'Turn a shard in the sun and a band of colour travels along its edge.',
 ember:'Even in the shade, heat seeps through the dark crust.',
 northlight:'Six points of ice meet in a violet star.'
};
export const SUPPLIES=[
 ...BIOMES.map(b=>({
  id:`supply-${b.id}`,category:'supply',region:b.id,source:b.resource,
  name:b.id==='shell'?'Lens and oil':b.resource,description:fieldNotes[b.id],landmark:b.landmark
 })),
 {id:'trail-provisions',category:'supply',name:'Trail provisions',source:'Trail provisions',
  description:'Dried apple rings wrapped in cloth. The scent sometimes draws a curious animal close.'}
];
// Use earned milestones as the shared locker. No second inventory to reconcile
// when a peer reconnects or a save predates the physical documents.
export const EXPEDITION_PAPERS=[
 {id:'trace-original',name:'First resonator trace',description:'The four knocks I heard before moving the peg. The paper still smells of warm wax.'},
 {id:'trace-altered',name:'Altered resonator trace',description:'A red notch marks the beat I moved. The last knock came back later, too.'},
 {id:'crown-recording',name:'Signal Crown recording',description:'The brass tabs are still warm. Gold above, blue below. The last pair sits a heartbeat apart.'},
 {id:'parallax-chart',name:'Eira’s parallax chart',description:'Eira stitched the compass rose into the linen. The line she drew runs right off the edge of Aven’s maps.'}
].map(item=>({...item,category:'record'}));
function expeditionPapers(sim){
 const h=sim.heights,o=sim.observatory;
 const earned=[h?.baseline,h?.challenge,o?.confirmed,o?.reported];
 return EXPEDITION_PAPERS.filter((_,i)=>earned[i]).map(({id})=>({id,owned:true}));
}
export const CROWN_KEYS=[
 {id:'wave-key',name:'Wave key',plate:'reef',category:'key',description:'Eira gave me two bronze keys. A wave curls around this one, like the water above Iona’s listening well.'},
 {id:'mountain-key',name:'Mountain key',plate:'ridge',category:'key',description:'Two peaks cut into cold bronze. I can trace the same notch I saw through the survey sight.'}
];
export const ITEM_CATALOG=Object.freeze([...CROWN_KEYS,...EXPEDITION_PAPERS,SURVEY_SIGHT,...COASTAL_ATTACHMENTS,...TRANSPORTS,...SUPPLIES,...TOOLS.map(t=>({...t,category:"tool"})),SAILBOARD,{id:'pinecone',category:'misc',name:'Small pinecone',description:'A small pinecone.'},...KEEPSAKES.map((name,i)=>({id:`keepsake-${BIOMES[i].id}`,name,category:"keepsake",region:BIOMES[i].id}))]);
export const STOWED_TRANSPORT={id:'none',name:'Stowed flight gear',tier:0};
// Mira hands over the journal, pack and first wing in one shared story beat.
// Tier zero describes a design, not ownership of it.
export const hasPack=sim=>ownsTool(sim,'journal');
export function ownsTransport(sim,itemId){if(itemId==='none')return true;const item=TRANSPORTS.find(x=>x.id===itemId);return !!item&&hasPack(sim)&&item.tier<=(sim.wingTier||0);}
export function equippedTransport(sim,playerId){if(!hasPack(sim)||sim.players[playerId]?.equippedTransport==='none')return STOWED_TRANSPORT;const item=TRANSPORTS.find(x=>x.id===sim.players[playerId]?.equippedTransport);return item&&ownsTransport(sim,item.id)?item:TRANSPORTS[sim.wingTier||0];}
export function backpackContents(sim,playerId){const equipped=equippedTransport(sim,playerId);return {equipped,records:expeditionPapers(sim),keys:CROWN_KEYS.filter(k=>sim.observatory?.eira&&(sim.observatory.confirmed||!sim.observatory.plates.includes(k.plate))).map(k=>({id:k.id,owned:true})),keepsakes:secretState(sim).echoes.map(region=>({id:`keepsake-${region}`,name:KEEPSAKES[BIOMES.findIndex(b=>b.id===region)]})),tools:[{...SURVEY_SIGHT,owned:carriesSight(sim.heights)},...COASTAL_ATTACHMENTS.map(t=>({...t,owned:t.id==='current-ribbon'?!!sim.coastal?.nori:!!sim.coastal?.iona})),...TOOLS.map(t=>({...t,owned:ownsTool(sim,t.id)})),{...SAILBOARD,owned:hasSailboard(sim)}, {id:'pinecone',owned:hasPack(sim)}],transports:TRANSPORTS.map(item=>({...item,owned:ownsTransport(sim,item.id),equipped:item.id===equipped.id})),supplies:SUPPLIES.map(item=>({...item,quantity:sim.inventory[item.source]||0})).filter(item=>item.quantity>0),energy:sim.players[playerId]?.flight?.energy??1};}
export function loadoutPreference(storage,key,sim){try{const p=JSON.parse(storage.getItem(key));return p?.epoch===sim.epoch&&ownsTransport(sim,p.transport)?p.transport:null;}catch{return null;}}
export function rememberLoadout(storage,key,sim,itemId){if(!ownsTransport(sim,itemId))return false;try{storage.setItem(key,JSON.stringify({epoch:sim.epoch,transport:itemId}));return true;}catch{return false;}}
