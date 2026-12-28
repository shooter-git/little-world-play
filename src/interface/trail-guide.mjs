import {CHAPTER_ONE_ORDER,chapterOneComplete} from '../story/chapter-one/chapter-one.mjs';
import {questInfo} from '../core/simulation.mjs';
import {coastalHint} from '../story/chapter-two/coast/coastal-investigation.mjs';
import {heightsHint} from '../story/chapter-two/heights/heights.mjs';
import {observatoryHint} from '../story/chapter-two/observatory/observatory.mjs';
import {departureObjective} from '../story/chapter-three/departure-objectives.mjs';

// Keep the compass, field notes and the illustrated journal on the same trail.
// Personal destinations are applied separately and never enter shared saves.
export function trailGuide(sim,id,region){
 if(!chapterOneComplete(sim)){
  const current=sim.quests[region]<4?region:CHAPTER_ONE_ORDER.find(r=>sim.quests[r]<4);
  return {...questInfo(sim,current),chapter:1};
 }
 if(sim.observatory?.reported&&sim.departure){
  const d=sim.departure;
  if(!d.begun&&!d.flags.length)return {chapter:2,title:'Another dawn',text:'Open the field journal to begin Chapter Three.',targetId:null};
  const {title,text,target}=departureObjective(d,id);
  return {chapter:3,title,text,targetId:target};
 }
 const hint=sim.heights?.reported?observatoryHint(sim):sim.coastal?.reported?heightsHint(sim):coastalHint(sim);
 const [title,text,targetId]=hint||(sim.investigation?.sketch?
  ['Rowan’s unfinished sketch','Follow the stream at Whisperfall. Compare the cedar with the sketch.','fernwood-secret']:
  ['A visit to Mira','Mira has found another page among the potting notes.','fernwood-npc']);
 return {chapter:2,title,text,targetId};
}

// Do not throttle sustained movement, release edges, camera steering or flight.
export function idleHeartbeat(value,previous){
 return previous&&!value.moveX&&!value.moveY&&!value.vertical&&!value.jump&&!value.glide&&!value.sprint&&
  !previous.moveX&&!previous.moveY&&!previous.vertical&&!previous.jump&&!previous.glide&&!previous.sprint&&
  value.forward.every((v,i)=>Math.abs(v-previous.forward[i])<.001);
}

// Deliver starts, stops and reversals ahead of the ordinary movement heartbeat.
// Continuous stick corrections stay on the regular cadence.
export function inputEdge(now,previous){
 if(!previous)return true;
 const moving=v=>Math.hypot(v.moveX,v.moveY)>.01;
 return moving(now)!==moving(previous)||
  now.moveX*previous.moveX+now.moveY*previous.moveY<-.04||
  Math.sign(now.vertical||0)!==Math.sign(previous.vertical||0)||
  now.motorOff!==previous.motorOff||!!now.glide!==!!previous.glide||!!now.sprint!==!!previous.sprint;
}
