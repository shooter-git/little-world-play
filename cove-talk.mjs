// Separate the two exchanges from repeat visits. No award or save writes here.
import {meetKeeper as meet} from './window-moth.mjs';
import {CHAPTER_ONE_STORY} from './chapter-one.mjs';
export const paginate=message=>message.replaceAll('. ','.\n').replace('thumb, those','thumb,\nthose');
export const reefPages=message=>message.replace(/ (?=Folks call|Keep your breath|Just don’t|Go slowly|Rowan swore|I told them|I didn’t)/g,'\n');
export function meetKeeper(options){
 const {guide,message}=options;
 if(guide.region==='sunstone'&&message===CHAPTER_ONE_STORY.sunstone[0]){
  const w=meet(options);
  w.bezel=true;
  w.catchLight=()=>options.cue('observatory-fit');
  return w;
 }
 if(guide.id==='shell-npc'&&message==='Nori: Back in one piece. Anything down there worth losing sleep over?'){
  const w=meet(options);
  w.nightAtPier=true;
  return w;
 }
 if(guide.region==='tideglass'&&message===CHAPTER_ONE_STORY.tideglass[0]){
  const w=meet(options);
  w.shallows=true;
  return w;
 }
 if(guide.region==='tideglass'&&message===CHAPTER_ONE_STORY.tideglass[1]){
  const w=meet({...options,message:reefPages(message)});
  w.siphon=true;
  return w;
 }
 if(guide.region!=='shell'||!CHAPTER_ONE_STORY.shell.includes(message))return meet(options);
 const w=meet({...options,message:paginate(message)});
 w.handoff=message===CHAPTER_ONE_STORY.shell[1];
 return w;
}
