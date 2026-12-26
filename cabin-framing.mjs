// Reserve the lower instrument strip without tilting the player's aim or
// moving the collision ray. Shift the optical centre only when needed.
export function cabinFraming(camera){
 let w=0,h=0,applied=-1;
 return {
  resize(width,height){
   w=Math.max(1,width);h=Math.max(1,height);applied=-1;
  },
  update(flying,aven=false){
   const portrait=w<h;
   const extra=portrait?Math.max(0,740-h)*.33:Math.max(0,510-h)*.12;
   const shift=flying?Math.round(Math.min(h*.16,extra+(aven?h*.053:h*.013))):0;
   if(shift===applied)return;
   applied=shift;
   if(shift)camera.setViewOffset(w,h,0,shift,w,h);
   else if(camera.view?.enabled)camera.clearViewOffset();
  }
 };
}
