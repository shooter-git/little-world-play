// Presentation sequencing only. The simulation remains the authority for ownership/use.
export function createBackpackFlow({animate,dispatch,owned,busy,feedback,close,schedule=setTimeout,unschedule=clearTimeout}){
 let pending=null;
 function clear(){const op=pending;pending=null;if(op?.timer)unschedule(op.timer);busy(false);}
 return {
  get busy(){return !!pending;},
  get keepOpen(){return !!pending?.keepOpen;},
  cancel(){clear();},
  async start(id,kind,wait=false,{keepOpen=false}={}){
   if(pending||!owned(id))return false;
   const op={id,kind,wait,keepOpen,waiting:false};pending=op;busy(true);
   try{
    await animate(id,kind);
    if(pending!==op)return false;
    if(!owned(id)){clear();feedback('That item is no longer in your backpack.');return false;}
    if(wait){op.waiting=true;op.timer=schedule(()=>{if(pending===op){clear();feedback('Still waiting for the expedition. Check your connection before trying again.');}},8000);}
    else clear();
    dispatch(id,kind);return true;
   }catch{if(pending===op){clear();feedback('Couldn’t use that item. Please try again.');}return false;}
  },
  result(result){
   const op=pending;if(!op?.waiting)return false;
   if(result?.kind&&result.kind!==op.kind)return false;
   if(result?.entityId&&result.entityId!==op.id)return false;
   clear();
   if(result?.ok){if(!op.keepOpen&&(op.kind==='equip'||op.kind==='tool'&&['lantern','charm','camp'].includes(op.id)))close();}
   else feedback(result?.message||'This item cannot be used here.');
   return true;
  }
 };
}
