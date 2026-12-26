// Receipts and snapshots can describe the same achievement in either order.
// Remember identities for this expedition; time-based debouncing loses late duplicates.
export function createAchievementAudio(play){
 let epoch,seen=new Set();
 const keys=s=>[...(s.restored||[]),...(s.chapterOne?.sailStage===3?['sailboard-earned']:[])];
 function seed(s){epoch=s.epoch;seen=new Set(keys(s));}
 function emit(ids){let fresh=false;for(const id of ids)if(!seen.has(id)){seen.add(id);fresh=true;}if(fresh)play('restore');return fresh;}
 return {
  result(r,s){if(!r?.ok||!r.changed||(r.kind!=='landmark'&&r.cue!=='restore'))return false;
   if(epoch!==s.epoch){epoch=s.epoch;seen.clear();}
   emit([r.kind==='landmark'?r.entityId:'sailboard-earned']);return true;
  },
  snapshot(previous,current){
   if(previous.epoch!==current.epoch){seed(current);return;}
   if(epoch!==current.epoch)seed(previous);
   const before=new Set(keys(previous));emit(keys(current).filter(id=>!before.has(id)));
  }
 };
}
