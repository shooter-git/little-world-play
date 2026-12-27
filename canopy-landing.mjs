// Local shape of the Canopywing after a controlled landing. The pilot can
// walk out, fold early or take off again without a scripted player or camera.
const ease=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};

export function canopyApproach(actor,mode,gear,speed,dt,motion){
 const stopped=motion.teleported||!actor.canopyRig||gear!==1;
 const pull=!stopped&&mode==='glide'&&motion.braking;
 const caught=!stopped&&actor.poseMode==='glide'&&actor.brakePull>.55&&actor.deployment>.97&&actor.airFallSpeed<5;
 const feet=mode==='walk'||mode==='run';
 if(stopped||!feet||motion.reducedMotion)actor.layTime=0;
 else if(caught)actor.layTime=.001;
 else if(actor.layTime>0){
  actor.layTime+=dt*(1+ease(1,5,speed)*2);
  if(actor.layTime>=1.8)actor.layTime=0;
 }
 const old=actor.brakePull||0;
 actor.brakePull=stopped||mode!=='glide'?0:old+(Number(!!pull)-old)*(1-Math.exp(-dt*11));
 if(actor.brakePull<.001)actor.brakePull=0;
}
export function reel(t){
 // The toggles slip free first. Lines stay taut until the cells have emptied.
 return 1-.41*ease(.17,.45,t)-.59*ease(1.02,1.8,t);
}

// Sample a small patch of the actual rendered ground in wing space. The
// cells span several triangles even at rest. Only needed during the spill.
function patch(wing,ground,rig){
 const a=rig.patch||=new Float32Array(15),p=rig.probe||=wing.position.clone(),n=rig.axis||=[0,0,0];
 wing.updateWorldMatrix(true,false);
 for(let row=0;row<3;row++)for(let col=0;col<5;col++){
  p.set(col*2-4,0,-row*2).applyMatrix4(wing.matrixWorld);
  const r=p.length();
  a[row*5+col]=ground.radiusAt(p.multiplyScalar(1/r).toArray(n))-r;
 }
 return a;
}
function height(a,x,z){
 if(!a)return 0;
 const u=Math.min(4,Math.max(0,2+x*.5)),v=Math.min(2,Math.max(0,-z*.5));
 const i=Math.min(3,u|0),j=Math.min(1,v|0),k=i+5*j;
 return (a[k]+(a[k+1]-a[k])*(u-i))*(1-v+j)+(a[k+5]+(a[k+6]-a[k+5])*(u-i))*(v-j);
}

export function spillCanopy(actor,ground){
 const t=actor.layTime;
 if(!t||!actor.paraglider.visible)return;
 const wing=actor.paraglider;
 const floor=t>.42&&ground?.radiusAt?patch(wing,ground,actor.canopyRig):null;
 const trail=ease(.16,.86,t),gather=ease(1.05,1.76,t),span=1-.35*trail-.64*gather;
 // Ease the loose risers aft once the toggles are out of both gloves.
 const slack=ease(.36,.92,t);
 const pocket=1.24+.31*ease(0,.27,actor.deployment);
 for(const surface of actor.flightSurfaces){
  const {kind,mesh,track,original:base}=surface;
  if(kind!=='canopy'||!mesh.visible)continue;
  // The loops and lower straps are owned by holdBrakes. Match every
  // attachment at the crown to the exact same fold as the adjacent silk.
  mesh.scale.set(1,1,1);mesh.position.set(0,0,0);
  const p=mesh.geometry.attributes.position;
  for(let k=0,n=track?track.upper.length:p.count;k<n;k++){
   const i=track?track.upper[k]:k,j=i*3,b=base[j],h=base[j+1],w=base[j+2];
   const tip=Math.abs(b)*.26;
   const fall=ease(.28-.05*tip,1.03-.19*tip+.07*w,t);
   const x=b*span+trail*(1-gather)*.83;
   const z=(w*(1-.35*trail)-trail*(2.34-.46*tip))*(1-gather)-.43*gather;
   const crease=.066*Math.sin(b*9+w*2)+.038*Math.sin(17*b);
   const bed=height(floor,x,z)+.014+Math.max(0,crease+.115*(h-3.28));
   const y=h+(bed-h)*fall;
   p.setXYZ(i,x,y+(pocket-y)*gather,z);
  }
  if(track&&slack)for(const i of track.lower){
   const h=Math.max(0,p.getY(i)-1.18),back=h*slack;
   p.setXYZ(i,p.getX(i),p.getY(i)-1.36*back,p.getZ(i)-1.04*back);
  }
  p.needsUpdate=true;
  // updateFlightVisual restores rest positions before the next animation,
  // including teleports, early exits, and a switch to the distant kit.
  surface.changed=true;
 }
 actor.flightDeformed=true;
}
