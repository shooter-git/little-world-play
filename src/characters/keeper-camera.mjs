import {Vector3,MathUtils} from '../../vendor/three.module.min.js';

const smooth=MathUtils.smoothstep;

// Put the guide or planting bed and the explorer on either side of the centre line. The boom
// still passes through both terrain and architecture checks in render.mjs.
export function keeperCamera(pois){
 const sites=pois.filter(p=>p.kind==='npc'||(p.kind==='specimen'&&p.region!=='tideglass')||(p.kind==='resource'&&p.region==='fernwood'))
  .map(p=>({point:new Vector3().fromArray(p.position),mira:p.id==='fernwood-npc',bed:p.kind==='resource',garden:p.kind!=='npc',gate:p.model==='grotto-fern'}));
 const delta=new Vector3(),side=new Vector3(),boom=new Vector3();
 let manual=false,previousYaw,shoulder=0,angle=0,offset=0,lift=0,down=0,track=0;
 return function frameKeeper(target,eye,up,forward,pitch,distance,dt,enabled,reset,yawInput,opening=false){
  let yaw=0,reach=0,weight=0,groundFocus=0,centering=0;
  if(reset){shoulder=angle=offset=lift=down=track=0;manual=false;}
  const drag=previousYaw!=null&&yawInput!=null&&previousYaw!==yawInput;
  previousYaw=yawInput;
  let nearby=false;
  if(enabled&&distance<12&&pitch<.65){
   for(const {point,mira,garden,gate,bed} of sites){
    const kneeling=mira&&opening;
    if(point.distanceToSquared(target)>(bed?121:kneeling?100:49))continue;
    side.crossVectors(forward,up).normalize();
    nearby=true;
    // A deliberate orbit owns the camera until the player leaves this
    // encounter or turns Follow back on. Never pull against the thumb.
    if(yawInput==null)manual=false;
    else if(drag&&!reset)manual=true;
    if(manual)break;
    delta.subVectors(point,target);
    const depth=delta.dot(forward),across=delta.dot(side);
    const limit=bed?10.4:kneeling?9.5:6.4;
    if(depth<=0||depth>=limit||Math.abs(across)>1.25)continue;
    // Choose once. Crossing the centre line must not flip the shot.
    if(!shoulder)shoulder=across<-.1?-1:1;
    const approach=bed?.17*(1-smooth(depth,5.2,limit))*smooth(depth,3.4,5.2):0;
    weight=smooth(depth,0,.74)*(1-smooth(depth,.9,6.4)+approach)
     *(1-smooth(Math.abs(across),.22,1.25))*(1-smooth(distance,8,12))*(1-smooth(pitch,.34,.65));
    yaw=shoulder*weight*(.26+.48*(1-smooth(depth,.75,4.8)));
    // Mira tends her planting bed on her knees before the first handoff.
    // Ease toward one shoulder before her lower eye line meets the brim,
    // then blend into the existing close view without changing steering.
    if(kneeling){
     const shoulderView=.207*smooth(depth,1.8,4.2)*(1-smooth(depth,6.1,limit))
      *(1-smooth(Math.abs(across),.14,1.06))*(1-smooth(distance,8,12))*(1-smooth(pitch,.34,.65));
     yaw+=shoulder*shoulderView;
    }
    reach=Math.min(.78,depth*.5)*weight;
    // A seedling is below waist height. Let the player see into the bed
    // from the same shoulder without moving the direction used to steer.
    if(garden){
     groundFocus=weight;
     // Aim between the explorer and the whole willow ring on a diagonal
     // approach. Fade before leaving the bed or taking manual control.
     centering=across*.61*smooth(depth,0,.82)*(1-smooth(depth,3.1,6.4))
      *(1-smooth(Math.abs(across),.84,1.25))*(1-smooth(distance,8,12))*(1-smooth(pitch,.34,.65));
     yaw*=1.28;
     // At walking distance bring the bed clear of the hat before the close shot.
     if(bed)yaw+=shoulder*weight*.69*smooth(depth,3.4,5.2);
     reach=Math.min(1.12,depth*.49)*weight;
     // The fern is at the entrance to a narrow sluice. A normal
     // shoulder offset clips the boom against the stone doorpost.
     if(gate)yaw*=.37;
    }
    break;
   }
  }
  if(!nearby&&enabled)manual=false;
  // Limit the start and release independently of the update frequency.
  // This also prevents a hard cut on takeoff or when turning away.
  const step=1-Math.exp(-dt*9);
  angle+=MathUtils.clamp((yaw-angle)*step,-1.58*dt,1.58*dt);
  offset+=(reach-offset)*step;
  lift+=(weight-lift)*step;
  down+=(groundFocus-down)*step;
  track+=(centering-track)*step;
  if(lift<.001&&Math.abs(angle)<.001&&Math.abs(track)<.001){
   if(!weight)shoulder=0;
   angle=lift=offset=down=0;
   return false;
  }
  if(!weight)side.crossVectors(forward,up).normalize();
  const range=distance-Math.min(1.35,distance-4.5)*lift+.47*down;
  const elevation=pitch+lift*.08+down*.185;
  target.addScaledVector(side,track).addScaledVector(forward,offset).addScaledVector(up,-.68*down);
  boom.copy(forward).multiplyScalar(-Math.cos(angle)).addScaledVector(side,Math.sin(angle));
  eye.copy(target).addScaledVector(boom,range*Math.cos(elevation)).addScaledVector(up,range*Math.sin(elevation));
  return true;
 };
}
