// The same visible vault piers constrain the hauled condenser, not just the swimmer.
export function cargoBlocked(x,z){return [-6,6].some(px=>[-10,-5,0,5,10].some(pz=>Math.abs(x-px)<2.05&&Math.abs(z-pz)<1.65));}
export function cargoExit(route,x,z){return route==='shelter'?x>=9&&z>-4.2&&z<-.8:z<=-13;}
export function cargoProgress(route,x,z){return Math.max(0,Math.min(1,route==='shelter'?(Math.min(9,Math.max(0,7-z))+Math.max(0,x))/18:(7-z)/20));}
export function moveCargo(machine,route,x,z,dt){
 const dx=x-machine.cargoX,dz=z-machine.cargoZ;if(Math.hypot(dx,dz)>5)return;
 const rate=dt*(route==='current'?.7:.95),nextX=Math.max(-4,Math.min(11,machine.cargoX+dx*rate)),nextZ=Math.max(-15,Math.min(8,machine.cargoZ+dz*rate));
 if(!cargoBlocked(nextX,nextZ)){machine.cargoX=nextX;machine.cargoZ=nextZ;}
 machine.cargo=cargoProgress(route,machine.cargoX,machine.cargoZ);
}
