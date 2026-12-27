export function activityControls(player,{charm=false,wingActive=false,craft}={}){
 if(craft){
  const instruments=['E / G','Flight instruments'];
  if(craft.mode==='pod')return [instruments];
  if(craft.mode==='excursion')return [['WASD / ↑ ↓ ← →','Walk'],['Space','Jump'],...(!craft.packFolded?[['Hold Space','Trailjet']]:[]),['Shift','Brake'],instruments];
  if(craft.mode==='landed')return [['Hold Space','Test drive'],instruments];
  return [['A D','Turn'],['W S','Pitch down / up'],['Hold Space','Thrust'],['Shift','Brake'],instruments];
 }
 if(player.mode==='sail')return [['A D / ← →','Carve turn'],['W / ↑','Build speed'],['Hold Shift','Trim for speed'],['S / ↓','Slow down'],['Space','Wave hop'],['E','Marker / dismount'],['G','Leave board']];
 const diving=player.diving||player.mode==='dive',water=diving||player.mode==='swim';
 const move=['WASD / ↑ ↓ ← →',water?'Swim':'Move'];
 if(diving)return [move,['Shift','Swim faster'],['Hold G','Descend'],['Hold Space','Rise'],['Tap G',player.surfacing?'Cancel auto-rise':'Auto-surface'],['E','Interact']];
 if(water)return [move,['Shift','Swim faster'],['Space','Jump out'],...(charm?[['G','Dive · hold to descend']]:[]),['E','Interact']];
 if(player.mode==='glide')return [['A D / ← →','Bank'],['W / ↑','Nose down · speed up'],['S / ↓','Nose up · flare'],['Hold Shift','Flare in a turn'],...(player.flight?.gear===1?[['Hold Space','Brake to land']]:[]),['G','Fold wing'],['E','Interact']];
 return [player.mode==='jump'?[move[0],'Air steer']:move,...(player.mode==='jump'?[]:[['Shift','Run'],['Space','Jump']]),['G',wingActive?'Cancel launch / fold':player.equippedTransport==='none'?'Choose flight gear':player.mode==='jump'?'Deploy wing':'Run, jump & fly'],['E','Interact']];
}
const legends=new WeakMap();
export function updateDesktopControls(root,player,options={}){
 if(!root)return;
 const {mode,diving,surfacing,equippedTransport}=player,{charm,wingActive}=options;
 const craft=options.craft?.mode,folded=options.craft?.packFolded;
 const gear=player.flight?.gear,old=legends.get(root);
 if(old&&gear===old.gear&&old.craft===craft&&old.folded===folded&&old.mode===mode&&old.diving===diving&&old.surfacing===surfacing&&old.equippedTransport===equippedTransport&&old.charm===charm&&old.wingActive===wingActive)return;
 legends.set(root,{gear,craft,folded,mode,diving,surfacing,equippedTransport,charm,wingActive});
 const hints=activityControls(player,options);root.dataset.controls=JSON.stringify(hints);
 const row=root.querySelector('[data-activity-controls]');row.replaceChildren(...hints.map(([key,label])=>{const span=document.createElement('span'),kbd=document.createElement('kbd');kbd.textContent=key;span.append(kbd,document.createTextNode(label));return span;}));
}
