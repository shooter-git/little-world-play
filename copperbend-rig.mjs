// A free span on two rollers. Rotate the complete polyline until its endpoint
// chord is horizontal, then centre it. Each pivot is the previous tip.
export function poseRib(stock,w){
 const parts=stock.links??= ['leader','rib-bend-0','rib-bend-1','rib-bend-2','jaw'].map(n=>stock.getObjectByName(n));
 let x=0,y=0,a=0;
 for(let i=0;i<4;i++){
  if(i)a-=w.bends[i-1]*Math.PI/180;
  x+=Math.cos(a);y+=Math.sin(a);
 }
 a=-Math.atan2(y,x);x=-.275*Math.hypot(x,y);y=0;
 for(let i=0;i<4;i++){
  if(i)a-=w.bends[i-1]*Math.PI/180;
  parts[i].position.set(x,y,0);parts[i].rotation.z=a;
  x+=.55*Math.cos(a);y+=.55*Math.sin(a);
 }
 if(!stock.shoes){
  const shoe=stock.getObjectByName('shoe'),copy=shoe.clone();
  shoe.parent.add(copy);stock.shoes=[shoe,copy];
 }
 stock.shoes[0].position.x=-x;stock.shoes[1].position.x=x;
 const jaw=parts[4];
 jaw.position.copy(parts[w.jaw+1].position);jaw.position.z=.155;
}
export function rollWheels(cart,c){
 if(!cart.tyres){
  const first=cart.getObjectByName('tyre');
  cart.tyres=[first];
  for(let i=1;i<4;i++){const copy=first.clone();first.parent.add(copy);cart.tyres.push(copy)}
  cart.track={...c,spin:0};
 }
 const prev=cart.track;
 prev.spin-=((c.x-prev.x)*Math.sin(c.yaw)-(c.z-prev.z)*Math.cos(c.yaw))/.31;
 for(let i=0;i<4;i++){
  const wheel=cart.tyres[i];
  wheel.position.set(i&1?1.12:-1.12,.51,i<2?-1.59:1.59);
  wheel.rotation.x=prev.spin+(i&1?-1:1)*c.yaw*1.12/.31;
 }
 Object.assign(prev,c);
}
