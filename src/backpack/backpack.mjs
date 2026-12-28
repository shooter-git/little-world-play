import {SURVEY_SIGHT} from '../story/chapter-two/heights/heights-layout.mjs';
import {COASTAL_ATTACHMENTS} from '../story/chapter-two/coast/coastal-investigation-layout.mjs';
import {SAILBOARD,hasSailboard} from '../movement/sailboard.mjs';
import {TOOLS,ownsTool,KEEPSAKES,secretState} from '../story/secrets.mjs';
import {WINGS,UPGRADES} from '../flight/wing-upgrades.mjs';
import {BIOMES} from '../world/world-data.mjs';
// Stable item identities; inventory reads the authoritative campaign ledgers.
// Quantities and unlocks have one source, so spending supplies cannot leave a stale copy.
export const TRANSPORTS=WINGS.map((wing,tier)=>({id:['trailwing','canopywing','sunspindle'][tier],category:'transport',tier,name:wing.name,description:['A quick running takeoff and a fast glide.','A gentler descent and longer flights.','Powered flight with a rechargeable crystal cell.'][tier],keeper:UPGRADES.find(u=>u.tier===tier)?.npc}));
export const SUPPLIES=[...BIOMES.map(b=>({id:`supply-${b.id}`,category:'supply',name:b.resource,source:b.resource,description:`Used to restore ${b.landmark}.`,region:b.id})),{id:'trail-provisions',category:'supply',name:'Trail provisions',source:'Trail provisions',description:'Some wildlife approaches while these are in your pack.'}];
export const ITEM_CATALOG=Object.freeze([SURVEY_SIGHT,...COASTAL_ATTACHMENTS,...TRANSPORTS,...SUPPLIES,...TOOLS.map(t=>({...t,category:"tool"})),SAILBOARD,{id:'pinecone',category:'misc',name:'Small pinecone',description:'A small pinecone.'},...KEEPSAKES.map((name,i)=>({id:`keepsake-${BIOMES[i].id}`,name,category:"keepsake"}))]);
export const STOWED_TRANSPORT={id:'none',name:'Stowed flight gear',tier:0};
// Mira hands over the journal, pack and first wing in one shared story beat.
// Tier zero describes a design, not ownership of it.
export const hasPack=sim=>ownsTool(sim,'journal');
export function ownsTransport(sim,itemId){if(itemId==='none')return true;const item=TRANSPORTS.find(x=>x.id===itemId);return !!item&&hasPack(sim)&&item.tier<=(sim.wingTier||0);}
export function equippedTransport(sim,playerId){if(!hasPack(sim)||sim.players[playerId]?.equippedTransport==='none')return STOWED_TRANSPORT;const item=TRANSPORTS.find(x=>x.id===sim.players[playerId]?.equippedTransport);return item&&ownsTransport(sim,item.id)?item:TRANSPORTS[sim.wingTier||0];}
export function backpackContents(sim,playerId){const equipped=equippedTransport(sim,playerId);return {equipped,keepsakes:secretState(sim).echoes.map(region=>({id:`keepsake-${region}`,name:KEEPSAKES[BIOMES.findIndex(b=>b.id===region)]})),tools:[{...SURVEY_SIGHT,owned:!!sim.heights?.sight},...COASTAL_ATTACHMENTS.map(t=>({...t,owned:t.id==='current-ribbon'?!!sim.coastal?.nori:!!sim.coastal?.iona})),...TOOLS.map(t=>({...t,owned:ownsTool(sim,t.id)})),{...SAILBOARD,owned:hasSailboard(sim)}, {id:'pinecone',owned:hasPack(sim)}],transports:TRANSPORTS.map(item=>({...item,owned:ownsTransport(sim,item.id),equipped:item.id===equipped.id})),supplies:SUPPLIES.map(item=>({...item,quantity:sim.inventory[item.source]||0})).filter(item=>item.quantity>0),energy:sim.players[playerId]?.flight?.energy??1};}
export function loadoutPreference(storage,key,sim){try{const p=JSON.parse(storage.getItem(key));return p?.epoch===sim.epoch&&ownsTransport(sim,p.transport)?p.transport:null;}catch{return null;}}
export function rememberLoadout(storage,key,sim,itemId){if(!ownsTransport(sim,itemId))return false;try{storage.setItem(key,JSON.stringify({epoch:sim.epoch,transport:itemId}));return true;}catch{return false;}}
