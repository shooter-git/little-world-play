import {motorState} from '../flight/flight.mjs';

// Keep the same touch target through lift-off. Clear its presentation
// before handing control to the pilot HUD or bringing back the jump.
export function wingSwitch(button,player,craft){
 const wing=!craft&&player.mode==='glide'&&player.flight;
 const drive=motorState(wing);
 const label=wing?.gear===1?'Brake':drive==='empty'?'Empty':drive==='off'?'Start':drive?'Cut':'';
 const hint=drive==='empty'?'Cell empty, gliding':drive==='off'?'Start motor':drive?'Cut power and glide':label?'Hold to brake and land':'';
 if((button.dataset.wing||'')!==label){
  if(label)button.dataset.wing=label;else delete button.dataset.wing;
  button.querySelector('.button-label').textContent=label||'Jump';
  button.title=hint||'Jump';
  if(drive==='empty')button.setAttribute('aria-disabled','true');
  else button.removeAttribute('aria-disabled');
 }
 return hint;
}
export function activityControls(player,{charm=false,wingActive=false,craft,collar,hasWing=true}={}){
 if(craft){
  const instruments=['E / G','Flight instruments'];
  if(craft.mode==='pod')return [instruments];
  if(craft.mode==='excursion')return [['WASD / ↑ ↓ ← →','Walk'],['Space','Jump'],...(!craft.packFolded?[['Hold Space','Trailjet']]:[]),['Shift','Brake'],...(craft.qualifiedPack?[['G',craft.packFolded?'Unfold':'Fold'],['E',collar||'Instruments']]:[instruments])];
  if(craft.mode==='landed')return [['Hold Space','Test drive'],instruments];
  return [['A D','Turn'],['W S','Pitch down / up'],['Hold Space','Thrust'],['Shift','Brake'],instruments];
 }
 if(player.mode==='sail')return [['A D / ← →','Carve turn'],['W / ↑','Build speed'],['Hold Shift','Trim for speed'],['S / ↓','Slow down'],['Space','Wave hop'],['E','Marker / dismount'],['G','Leave board']];
 const diving=player.diving||player.mode==='dive',water=diving||player.mode==='swim';
 const move=['WASD / ↑ ↓ ← →',water?'Swim':'Move'];
 if(diving)return [move,['Shift','Swim faster'],['Hold G','Descend'],['Hold Space','Rise'],['Tap G',player.surfacing?'Cancel auto-rise':'Auto-surface'],['E','Interact']];
 if(water)return [move,['Shift','Swim faster'],['Space','Jump out'],...(charm?[['G','Dive · hold to descend']]:[]),['E','Interact']];
 if(player.mode==='glide')return [['A D / ← →','Bank'],['W / ↑','Lift · nose up'],['S / ↓','Dive · nose down'],['Hold Shift','Flare in a turn'],...(player.flight?.gear===1?[['Hold Space','Brake to land']]:player.flight?.gear===2&&player.flight.energy>0?[['Space',player.flight.cut?'Start motor':'Cut power']]:[]),['G','Fold wing'],['E','Interact']];
 return [player.mode==='jump'?[move[0],'Air steer']:move,...(player.mode==='jump'?[]:[['Shift','Run'],['Space','Jump']]),...(hasWing?[['G',wingActive?'Cancel launch / fold':player.equippedTransport==='none'?'Choose flight gear':player.mode==='jump'?'Deploy wing' :'Run, jump & fly']]:[]),['E','Interact']];
}
const legends=new WeakMap();
export function updateDesktopControls(root,player,options={}){
 if(!root)return;
 const {mode,diving,surfacing,equippedTransport}=player,{charm,wingActive,hasWing}=options;
 const collar=options.collar,craft=options.craft?.mode,folded=options.craft?.packFolded,qualified=options.craft?.qualifiedPack;
 const gear=player.flight?.gear,drive=motorState(player.flight),old=legends.get(root);
 if(old&&collar===old.collar&&drive===old.drive&&gear===old.gear&&old.craft===craft&&old.folded===folded&&old.qualified===qualified&&old.mode===mode&&old.diving===diving&&old.surfacing===surfacing&&old.equippedTransport===equippedTransport&&old.charm===charm&&old.wingActive===wingActive&&old.hasWing===hasWing)return;
 legends.set(root,{collar,drive,gear,craft,folded,qualified,mode,diving,surfacing,equippedTransport,charm,wingActive,hasWing});
 const hints=activityControls(player,options);root.dataset.controls=JSON.stringify(hints);
 const row=root.querySelector('[data-activity-controls]');row.replaceChildren(...hints.map(([key,label])=>{const span=document.createElement('span'),kbd=document.createElement('kbd');kbd.textContent=key;span.append(kbd,document.createTextNode(label));return span;}));
}

// Field actions share one painted sheet and one native button. Keep flight
// telemetry, workbench controls and the independent second action separate.
const stamps={
 npc:'talk',landscape:'study',observation:'study',specimen:'study',secret:'study',
 cache:'chest',camp:'camp',shrine:'stone',resource:'tools',heights:'tools',
 'flight-trail':'wing',board:'wave','coast-watch':'wave','channel-marker':'wave',
 'board-work':'tools',coastal:'wave',departure:'tools'
};
export function actionMark(a){
 if(a.id?.endsWith('-npc'))return 'talk';
 if(a.id==='kelp-observation'||a.id==='anemone-observation'||a.id==='lanternfish-observation')return 'wave';
 return stamps[a.kind]||'glass';
}
export function actionText(a){
 if(a.secondary?.id?.endsWith(':upgrade'))return 'Flight upgrade ready.';
 if(a.kind==='npc'&&a.description?.endsWith('then celebrate with both keepers.')){
  // The conversation retains the keeper's full backstory.
  return a.description.slice(a.description.lastIndexOf('Restore '));
 }
 if(a.kind==='npc'&&a.label.startsWith('Speak to ')&&a.description?.startsWith('Meet '))return '';
 if(a.kind==='building')return 'Read the station’s field notes.';
 if(a.kind==='cache'&&!a.description?.startsWith('Swim'))return '';
 if(a.kind==='landscape'&&a.description==='Take a closer look; there is no hurry.')return '';
 return a.description;
}
export function actionTitle(label){
 return label.replace(/^(Explore|Pause at|Notice|Visit) The /,'$1 the ');
}
