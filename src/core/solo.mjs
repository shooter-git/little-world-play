import {interactOnce as interact} from '../instruments/reef-command.mjs';
import {stepSimulation,addPlayer,setInput,equipTransport,returnHome,travel} from './simulation.mjs';
import {rosterIdentities} from '../characters/explorer-profile.mjs';

// The local clock delivers the reply without another interaction. Only
// sound that transition, never a sheet already waiting in a restored save.
export function stepSolo(sim,dt,sound){
  const pending=sim.heights?.due;
  stepSimulation(sim,dt,null);
  if(pending&&!sim.heights.due&&sim.heights.reply>=0){
    sound.cue(sim.heights.reply?'mountain-reply-b':'mountain-reply-a');
  }
}

// Keep the explorer ID stable across reloads, including in the ship's crew.
export function createSolo(getSim,name,onResult) {
  const id='solo',role='owner',peers=[{id,role}];
  let sequence=0, roster;
  function rename(label) { roster=rosterIdentities(peers,new Map([[id,label]])); }
  rename(name);
  const actions={interact,equip:equipTransport,home:returnHome,travel};
  getSim()._connected=new Set([id]);
  addPlayer(getSim(),id);
  return {
    id,role,peers,serverManaged:false,connectionState:'ready',stale:false,
    social:{identities:()=>roster,async rename(label){rename(label)}},
    input(value){setInput(getSim(),id,value)},
    action(kind,target){
      const sim=getSim();
      onResult(actions[kind](sim,id,target,`${sim.epoch}:solo:${++sequence}`));
    },
    sync(){getSim()._inputs.clear()},
    stop(){getSim()._inputs.clear()}
  };
}

// Synchronous writes also run on pagehide. A stale tab must never replace a
// newer expedition. Store both slots in one atomic localStorage operation.
const key='little-world-play:journeys:v1';
let revision;
function read() {
  const raw=localStorage.getItem(key);
  if(raw===null)return {revision:null,current:null,previous:null};
  const file=JSON.parse(raw);
  if(!file?.revision||!('current' in file))throw Error('Cannot read the saved expedition.');
  return file;
}
export function loadJourney(){
  try{
    const file=read();
    revision=file.revision;
    return file.current;
  }catch{throw Error('Check access to site storage and reload. Your existing expedition has been left in place.')}
}
export function hasPrevious(){try{return !!read().previous}catch{return false}}
export function writeJourney(current,swap=false,reset=false) {
  let file;
  try{file=read()}catch{throw Error('Storage is unavailable. Check site permissions and available space.')}
  if(file.revision!==revision)throw Error('Progress changed in another window. Close this tab and reopen the game.');
  const next=crypto.randomUUID();
  const saved={revision:next,current:swap?file.previous:current,previous:reset?file.current:swap?current:file.previous};
  try{localStorage.setItem(key,JSON.stringify(saved))}
  catch{throw Error('Unable to save. Check site permissions and free some storage before closing.')}
  revision=next;
}
