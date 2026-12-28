// The host owns progression. These keepsakes only present the earned moment.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function chapter(number,title,message,art,seal,description,continueTool){
 return Object.freeze({
  part:'Part One',chapter:'Chapter '+number,title,message,description,
  art:'./assets/chapter-'+art+'.webp',seal:'./assets/chapter-seal-'+seal+'.webp',
  continueTool,continueLabel:continueTool==='journal'?'Open field journal':'Keep exploring'
 });
}
export const CHAPTER_MILESTONES=Object.freeze({
 'seven-lights':chapter('One','A little home everywhere',
  'All seven lights are burning. Across Aven, seven people are finally asking the same question.',
  'homecoming','hearth','Morning light shines through the conservatory glass. A deer watches from the flowers beside the path.'),
 'rowans-trail':chapter('Two','Another dawn',
  'Every star held still. Over the ridge, one world answered back. You found Aster.',
  'another-dawn','north','The Northlight Orrery shines under the aurora. A single light hangs over the peaks.','journal'),
 'another-shore':chapter('Three','Another shore ahead',
  'On Aster, you found Mira’s brass bail above the tide—and someone inland just answered your light.',
  'another-shore','shore','A brass lantern shines beside the turquoise seam of a stone arch on Aster.')
});
export function chapterMilestoneMarkup(chapter,still=false,replay=false){
 return `<article class="chapter-milestone"${still?' data-still':''}>
  <div class="milestone-art"><img src="${esc(chapter.art)}" width="1280" height="720" alt="${esc(chapter.description)}" decoding="async"></div>
  <div class="milestone-copy">
   <div class="milestone-crest" aria-hidden="true"><img src="${esc(chapter.seal)}" width="168" height="168" alt=""></div>
   <p class="milestone-label">${esc(chapter.part)} · ${esc(chapter.chapter)} complete</p>
   <h3>${esc(chapter.title)}</h3>
   <p class="milestone-message">${esc(chapter.message)}</p>
   <button id="milestone-continue" class="primary" ${replay||chapter.continueTool==='journal'?'data-tool="journal"':'data-do="resume"'}>${replay?'Back to journal':esc(chapter.continueLabel)}</button>
  </div>
 </article>`;
}

// A relay owner advances their own simulation. Other explorers receive snapshots.
// Check the same saved flag on both paths and keep playback local to this session.
export function shoreCrossing(){
 let epoch,seen;
 return (s,entering=false)=>{
  const complete=!!s.departure?.flags.includes('complete');
  if(entering||s.epoch!==epoch||seen===undefined){
   epoch=s.epoch;
   seen=complete;
   return false;
  }
  if(seen||!complete)return false;
  seen=true;
  return true;
 };
}

export function earnedCard(sim,id){
 if(id==='seven-lights')return !!sim.completed;
 if(id==='rowans-trail')return !!sim.observatory?.reported;
 if(id==='another-shore')return !!sim.departure?.flags.includes('complete');
 return false;
}
