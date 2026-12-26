import {statSync} from 'node:fs';
import {resolve} from 'node:path';
export const GAME_SOFT_CAP=150_000_000;
const mb=n=>(n/1_000_000).toFixed(2)+' MB';

// Count downloadable files on disk, including alternate formats. Exclude
// editable art, captures, build scripts, repository metadata and server state.
export function reportBudget(root,paths){
 const totals=new Map();
 let total=0;
 for(const path of new Set(paths)){
  const bytes=statSync(resolve(root,path)).size;
  const category=path.startsWith('audio/')?'Sound':path.startsWith('assets/stream/')?'Streamed art':
   path.startsWith('assets/')?'Other art':'Code and interface';
  totals.set(category,(totals.get(category)||0)+bytes);
  total+=bytes;
 }
 console.log('Playable files',total,'bytes');
 for(const [category,n] of totals)console.log(' ',category,mb(n));
 const room=GAME_SOFT_CAP-total;
 console.log(mb(total),'of',mb(GAME_SOFT_CAP),'·',mb(Math.abs(room)),room<0?'over':'available');
 if(room<0)console.warn('WARNING · Game exceeds the 150 MB soft cap. Review the largest assets before publishing.');
 else if(room<GAME_SOFT_CAP*.1)console.warn('Budget notice · Less than 10% of the game allowance remains.');
 return total;
}
