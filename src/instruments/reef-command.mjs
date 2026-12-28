// Optional phase-qualified action for the Tideglass ratchet. Legacy worlds
// send the base id. Both paths go through normal range and quest checks.
import {WORK_RECIPES} from '../world/world-data.mjs';
import {interact} from '../core/simulation.mjs';

export function interactOnce(sim,id,target,nonce){
 // The intro runs locally. Only lifting the pack commits the shared handoff.
 // A second player accepting it later must never advance a later quest stage.
 if(target==='fernwood-npc:pack'){
  if(sim.quests.fernwood>0)return {ok:true,changed:false,kind:'handoff'};
  const result=interact(sim,id,'fernwood-npc',nonce);
  return {...result,kind:'handoff'};
 }
 // Apply the selected detent through the same quest and range checks as
 // the legacy controls. No transient intermediate turn is broadcast.
 const align=typeof target==='string'&&/^((?:sunstone|ember|northlight)-resource(?:-[23])?):align:([0-3])$/.exec(target);
 if(align){
  const site=align[1],work=sim.workProgress[site],value=Number(align[2]);
  if(!work||work.complete)return {ok:true,changed:false,kind:'resource',entityId:site};
  const region=site.split('-')[0],recipe=WORK_RECIPES[region];
  const index=site.endsWith('-3')?2:site.endsWith('-2')?1:0;
  if(recipe.target[index]!==value)return {ok:false,message:'The instrument is out of alignment.'};
  for(let i=0;i<3&&work.setting!==value;i++){
   const result=interact(sim,id,site+':adjust',nonce+'-turn-'+i);
   if(!result.changed)return result;
  }
  return interact(sim,id,site,nonce);
 }
 // Two sailors can lift the same part. Do not let a late fin command
 // step the mast, even when the sender missed the last snapshot.
 if(target==='shell-board-workbench:fin'||target==='shell-board-workbench:mast'){
  const site='shell-board-workbench',phase=target.endsWith(':fin')?0:1;
  if(sim.chapterOne.sailStage!==phase)return {ok:true,changed:false,kind:'activity',entityId:site};
  return interact(sim,id,site,nonce);
 }
 // A second visitor lifting the same gate cannot also harvest the grain.
 const row=typeof target==='string'&&/^(clover-resource(?:-[23])?):(sow|water|reap)$/.exec(target);
 if(row){
  const site=row[1],phase=row[2]==='sow'?0:row[2]==='water'?1:2;
  if(sim.workProgress[site]?.phase!==phase)return {ok:true,changed:false,kind:'resource',entityId:site};
  return interact(sim,id,site,nonce);
 }
 const cargo=typeof target==='string'&&/^(shell-resource(?:-[23])?):(unlatch|recover)$/.exec(target);
 if(cargo){
  const site=cargo[1];
  if(sim.workProgress[site]?.phase!==(cargo[2]==='recover'?1:0))return {ok:true,changed:false,kind:'resource',entityId:site};
  return interact(sim,id,site,nonce);
 }
 const step=typeof target==='string'&&/^(tideglass-resource(?:-[23])?):(release|wind)$/.exec(target);
 if(step&&sim.workProgress[step[1]]?.phase!==(step[2]==='release'?0:1)){
  return {ok:true,changed:false,kind:'resource',entityId:step[1]};
 }
 return interact(sim,id,step?step[1]:target,nonce);
}
