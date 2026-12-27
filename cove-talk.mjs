// Separate the two exchanges from repeat visits. No award or save writes here.
import {meetKeeper as meet} from './window-moth.mjs';
import {CHAPTER_ONE_STORY} from './chapter-one.mjs';
export const paginate=message=>message.replaceAll('. ','.\n').replace('thumb, those','thumb,\nthose');
export function meetKeeper(options){
 const {guide,message}=options;
 if(guide.region!=='shell'||!CHAPTER_ONE_STORY.shell.includes(message))return meet(options);
 const w=meet({...options,message:paginate(message)});
 w.handoff=message===CHAPTER_ONE_STORY.shell[1];
 return w;
}
