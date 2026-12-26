import {WEAVE} from './kerchief-art.mjs';
import {BufferGeometry,Color,Float32BufferAttribute,Group,Mesh} from './vendor/three.module.min.js';

const limit=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const follow=(x,y,w)=>x+(y-x)*w;
const sin=Math.sin;
// Two stitched ends tied into the left bedroll keeper. The major folds
// share bones with their neighbour and draw with the gloves and buckles.
export function tieKerchief(rig,parts){
 const palette=WEAVE.palette.map(v=>new Color('#'+v));
 rig.ties=WEAVE.silk.map((pattern,i)=>{
  const chain=[];
  for(let j=0;j<4;j++){
   const joint=new Group();
   joint.name='Kerchief-'+i+'-'+j;
   if(j)joint.position.y=i?-.097:-.139;
   else joint.position.set(-.159+(i?.018:-.018),.377,-.373);
   (j?chain[j-1]:rig.chest).add(joint);
   chain.push(joint);
  }
  const g=new BufferGeometry(),p=[],c=[];
  for(const [x,y,z,k]of pattern){
   p.push(x*.001,y*.001,z*.001);c.push(...palette[k].toArray());
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(c,3));
  g.setIndex(WEAVE.tri);g.computeVertexNormals();
  const silk=new Mesh(g,parts[0].material);
  silk.weave=chain;chain[0].add(silk);parts.push(silk);
  return chain;
 });
}

// Exact critically damped step for each control. Each player has a separate
// state. Wet cloth sheds the load gradually on return to air.
function damp(o,k,v,target,omega,dt){
 const dx=o[k]-target,b=o[v]+omega*dx,a=Math.exp(-omega*dt);
 o[k]=target+(dx+b*dt)*a;o[v]=(o[v]-omega*b*dt)*a;
}
export function travelBeat(actor,t,speed,mode,dt,motion,fresh,grounded,turn,impact){
 const s=actor.characterMotion||={flow:0,df:0,side:0,ds:0,tip:0,dv:0,drive:0,wet:0,bank:0,
  dip:0,dd:0,gust:0,step:0,stop:0,pace:0,jet:0,boost:0,phase:0,lead:1,rest:0,touch:0,release:0};
 const wet=mode==='dive'||mode==='swim',sail=mode==='sail',glide=mode==='glide',jump=mode==='jump';
 const quiet=motion.reducedMotion;
 const y=motion.verticalVelocity||0;
 const wasMoving=actor.poseMode==='walk'||actor.poseMode==='run';
 const entering=jump&&actor.poseMode!=='jump';
 const low=motion.lowGravity;
 if(fresh){
  s.df=s.ds=s.dv=s.step=s.stop=s.drive=s.boost=s.bank=s.rest=s.touch=s.release=0;
  s.phase=(motion.phase||0)%(2*Math.PI);
  s.wet=+wet;s.pace=speed;s.side=s.tip=s.flow=0;
 }
 if(entering){
  s.lead=actor.gait!==undefined&&speed>1?(sin(actor.gait-.51)>0?-1:1):1;
 }
 const delta=grounded&&wasMoving&&!fresh&&dt>0?limit((speed-s.pace)/(dt*21),-1,1):0;
 const accel=1-Math.exp(-dt*13);
 s.drive=follow(s.drive,delta,accel);
 s.pace=speed;
 s.jet=follow(s.jet,jump?limit(motion.jetThrust||0):0,fresh?1:1-Math.exp(-dt*(motion.jetThrust?11:6)));
 // Forward roll for the plunge, chin up on ascent. Let the hips
 // settle back to neutral under the surface stroke without snapping.
 const dip=mode==='dive'?limit(.29*limit(speed/4)-.26*y,-.58,.88)*(quiet?.38:1):0;
 if(fresh||!wet){s.dip=dip;s.dd=0;}
 else damp(s,'dip','dd',dip,mode==='swim'?17:12,dt);
 // Wind catches the brim at the end of a run. Reach only after both
 // boots settle. Abort the gesture the instant a control is needed.
 const lastTouch=s.touch;
 if(fresh||!grounded||impact>0||quiet||actor.rollRemaining||actor.departureWearables?.packed){
  s.primed=false;s.gesture=-1;s.touch=0;
 }else{
  if(speed>6)s.primed=true;
  if(speed<.18&&s.primed){s.gesture=0;s.primed=false;}
  if(speed>.35)s.gesture=-1;
  if(s.gesture>=0)s.gesture+=dt;
  const beat=s.gesture>=0&&s.gesture<1.34?s.gesture:(s.rest+7)%15;
  const reach=limit((beat-.18)/.42),lower=limit((1.31-beat)/.44);
  s.touch=Math.min(reach,lower)**2*(3-2*Math.min(reach,lower));
 }
 s.release=lastTouch>.04&&!s.touch?.26:Math.max(0,s.release-dt);
 s.rest=grounded&&speed<.12&&!actor.rollRemaining?s.rest+dt:0;
 s.stop=follow(s.stop,Math.max(0,-s.drive),1-Math.exp(-dt*8));
 s.boost=follow(s.boost,mode==='run'?limit((speed-3)/5):0,fresh?1:accel);
 s.wet=follow(s.wet,+wet,1-Math.exp(-dt*(wet?6:2)));
 s.bank=follow(s.bank,quiet?0:sail?motion.sail?.bank||0:glide?actor.flightMotion?.bank||0:turn,accel);
 const air=limit(speed/(wet?5:glide?15:10)),pulse=sin((actor.gait||0)*2-.85);
 const step=grounded?air*pulse:0;
 s.step=follow(s.step,step,1-Math.exp(-dt*26));
 const stream=wet?.46+.45*air:jump?limit(.31+.5*air-y*.052):low?.11+.11*air:.085+.74*air;
 const density=limit(motion.airDensity??(low?.15:1));
 s.density=density;
 // Water damps the short ripples. A slower wave follows each pull.
 const ripple=wet?sin((actor.swimPhase||0)-.51):0;
 // Ground-level wind has a known direction at the ridge. The explorer
 // shelters the ties from a tailwind. Water and thin air attenuate drag.
 const weather=limit(motion.wind??.42);
 s.gust=follow(s.gust,weather,fresh?1:1-Math.exp(-dt*3.5));
 const gust=density*follow((.42+1.2*s.gust)*(sin(t*6.1+sin(t*2.3))+.37*sin(t*11.8)),.54*ripple,s.wet);
 const exposure=wet?0:(.45+.42*s.gust)*(1-.49*air)*density;
 s.cross=follow(s.cross||0,quiet?0:exposure*(motion.crosswind||0),fresh||quiet?1:accel);
 const flow=quiet?0:limit((stream+.14*(s.gust-.42)*(1-s.wet))*density+.11*s.step+.072*gust-.18*s.stop-.09*s.wet+.13*impact+.41*exposure*(motion.headwind||0));
 // On deck the rider faces across the board. The slipstream comes
 // over his forward shoulder and runs towards the stern.
 const side=quiet?0:limit(exposure*(motion.crosswind||0)-(sail?.57*air:0)-s.bank*.64+.09*gust+.1*air*density*sin(t*4),-.8,.8);
 const lift=quiet?0:limit((sail?-.081*y:0)+(wet?.42+limit(-y*.095,-.32,.32)+.08*ripple:0)-(jump?y*.071*density:0)-s.jet*.36+s.step*.34-.58*impact+gust*.085,-.76,1);
 if(fresh||quiet){
  s.flow=flow;s.side=side;s.tip=lift;s.df=s.ds=s.dv=0;
 }else{
  damp(s,'flow','df',flow,wet?10:17,dt);
  damp(s,'side','ds',side,wet?9:15,dt);
  damp(s,'tip','dv',lift,wet?11:24,dt);
 }
 // Integrate flutter so changes in speed never multiply the session clock.
 s.phase=(s.phase+dt*(wet?2.5+2*s.flow:3.5+4*s.flow))%(2*Math.PI);
 return s;
}
export function followThrough(actor,t,mode,dt,impact,tuck,reduced,fresh){
 const rig=actor.rig,s=actor.characterMotion;
 if(!rig.ties)return;
 const flow=s.flow,wet=s.wet,side=s.side;
 const jump=mode==='jump',sail=mode==='sail';
 const hair=rig.face?.morphTargetInfluences;
 const pulse=reduced?0:follow(sin(6*t+sin(t*2.6)),sin(s.phase)*.35,wet)*.09*s.density;
 const fold=actor.departureWearables?.packed||mode==='glide'&&actor.takeGear===2;
 if(hair){
  hair[0]=reduced?0:limit(.09+flow+.25*s.tip+pulse,-.17,1.18);
  hair[3]=reduced?0:side;
  hair[4]=reduced?0:s.tip;
  if(!reduced){
   hair[1]+=s.boost*.16-.18*s.drive;
   hair[2]+=jump?.33*(1-tuck):s.boost*.18;
  }
 }
 if(rig.scarf)rig.scarf.morphTargetInfluences[1]=reduced?0:flow+.16*s.tip;
 if(actor.coat?.morphTargetInfluences)actor.coat.morphTargetInfluences[0]=reduced?0:flow+.21*s.tip;
 // Stream behind the body, never behind the world Y axis. Tuck the
 // loose ends into the keeper for the powered pack or a shoulder roll.
 const tuckIn=fold?1:limit(tuck*1.2);
 for(let i=0;i<2;i++){
  const chain=rig.ties[i],sign=i?1:-1;
  for(let j=0;j<chain.length;j++){
   const q=chain[j],root=!j,shape=reduced?0:1;
   const flap=shape*s.density*(.04+.12*flow)*follow(.71+.69*s.gust,.53,wet)*sin(s.phase-1.21*j+1.65*i+sin(t*2)*.4);
   const aft=root?.39+flow*.94-wet*.63+.14*s.tip+tuckIn*.36:
    -.083+.16*flap-.04*wet+.045*s.tip;
   const lateral=root?-.21+.17*sign+side*(sail?.94:.38):sign*.019+side*.063;
   const gain=fresh||reduced?1:1-Math.exp(-dt*(33-17*wet)/(1+.54*j));
   q.rotation.x=follow(q.rotation.x,aft+flap*(root?.44:1.22),gain);
   q.rotation.y=follow(q.rotation.y,(root?-.19:.06)+.88*flap+side*.16-(root?(sail?.67*side:.39*(s.cross||0)):0),gain);
   q.rotation.z=follow(q.rotation.z,lateral+.52*flap,gain);
   if(root){
    // Loose material rolls down into the knot as the pack deploys.
    q.scale.setScalar(follow(q.scale.x,1-.83*tuckIn,gain));
   }
  }
 }
}
