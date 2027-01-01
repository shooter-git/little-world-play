import test from 'node:test';import assert from 'node:assert/strict';
import {activityControls} from '../src/controls/desktop-controls.mjs';
test('desktop legend follows ground, airborne and flight controls without advertising unavailable actions',()=>{
 const text=(p,o)=>activityControls(p,o).flat().join(' ');
 assert.match(text({mode:'walk'}),/Shift Run Space Jump G Run, jump & fly/);
 assert.match(text({mode:'walk',equippedTransport:'none'}),/Choose flight gear/);
 assert.match(text({mode:'walk'},{wingActive:true}),/Cancel launch/);
 const airborne=text({mode:'jump'});assert.match(airborne,/Air steer/);assert.match(airborne,/Deploy wing/);assert(!airborne.includes('Space'));
 const flight=text({mode:'glide'});assert.match(flight,/Bank/);assert.match(flight,/W \/ ↑ Lift · nose up/);assert.match(flight,/S \/ ↓ Dive · nose down/);assert.match(flight,/Fold wing/);assert(!flight.includes('Space'));
});
test('water legend distinguishes earned diving, held depth controls and tap-to-surface behavior',()=>{
 const surface=activityControls({mode:'swim'}).flat().join(' ');assert.match(surface,/Swim faster/);assert.match(surface,/Jump out/);assert(!surface.includes('Dive'));
 assert.match(activityControls({mode:'swim'},{charm:true}).flat().join(' '),/Dive · hold to descend/);
 const dive=activityControls({mode:'dive',diving:true},{charm:true}).flat().join(' ');assert.match(dive,/Hold G Descend/);assert.match(dive,/Hold Space Rise/);assert.match(dive,/Tap G Auto-surface/);assert(!dive.includes('Jump out'));
 assert.match(activityControls({mode:'dive',diving:true,surfacing:true}).flat().join(' '),/Cancel auto-rise/);
});
import {actionMark,actionText,actionTitle,updateDesktopControls} from '../src/controls/desktop-controls.mjs';
test('Field seals retain interaction clues and simplify repeated invitations',()=>{
 const npc={kind:'npc',label:'Speak to the keeper',description:'Meet the keeper at the shelter.'};
 assert.equal(actionText(npc),'');
 assert.equal(actionText({...npc,description:'Read the trail first.'}),'Read the trail first.');
 assert.equal(actionText({...npc,description:'Meet a keeper. Restore both landmarks, then celebrate with both keepers.'}),'Restore both landmarks, then celebrate with both keepers.');
 assert.equal(actionMark({id:'coast-npc',kind:'observatory'}),'talk');
 assert.equal(actionText({kind:'resource',description:'Follow the arrow.'}),'Follow the arrow.');
 assert.equal(actionTitle('Notice The shelter'),'Notice the shelter');
 assert.equal(actionTitle('The shelter'),'The shelter');
 assert.equal(new Set(['npc','building','resource','shrine','cache','observation','camp','board','flight-trail'].map(kind=>actionMark({kind}))).size,9);
});
test('The cockpit can unlock separate controls without leaving the current travel mode',()=>{
 const root={dataset:{},querySelector(){return {replaceChildren(){}}}};
 const prior=globalThis.document;
 globalThis.document={createElement:()=>({append(){}}),createTextNode:s=>s};
 try{
  const craft={mode:'excursion',packFolded:false,qualifiedPack:false};
  updateDesktopControls(root,{mode:'walk'},{craft});
  assert.match(root.dataset.controls,/E \/ G/);
  craft.qualifiedPack=true;
  updateDesktopControls(root,{mode:'walk'},{craft});
  assert.match(root.dataset.controls,/Fold/);
  assert.doesNotMatch(root.dataset.controls,/E \/ G/);
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});
