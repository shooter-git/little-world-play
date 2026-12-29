import {WEAVE} from '../art/kerchief-art.mjs';
import {BufferGeometry,Color,Float32BufferAttribute,Group,Mesh} from '../../vendor/three.module.min.js';

const limit=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const follow=(x,y,w)=>x+(y-x)*w;
const sin=Math.sin;
// Two stitched ends tied into the left pack strap. The major folds
// share bones with their neighbour and draw with the gloves and buckles.
export function tieKerchief(rig,parts){
 const palette=WEAVE.palette.map(v=>new Color('#'+v));
 function ribbon(parent,points,tri,chain){
  const g=new BufferGeometry(),p=[],c=[];
  for(const [x,y,z,k] of points){
   p.push(x*.001,y*.001,z*.001);c.push(...palette[k].toArray());
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(c,3));
  g.setIndex(tri);g.computeVertexNormals();
  const silk=new Mesh(g,parts[0].material);
  silk.weave=chain;parent.add(silk);parts.push(silk);
 }
 rig.ties=WEAVE.silk.map((pattern,i)=>{
  const chain=[];
  for(let j=0;j<7;j++){
   const joint=new Group();
   joint.name='Kerchief-'+i+'-'+j;
   if(j)joint.position.y=i?-.069:-.098;
   else{
    joint.position.set(-.144+(i?.013:-.013),.241,-.411);
    joint.keeper=joint.position.clone();
    joint.collar=()=>joint.position.set(-.159+(i?.018:-.018),.377,-.135);
   }
   (j?chain[j-1]:rig.chest).add(joint);
   chain.push(joint);
  }
  ribbon(chain[0],pattern,WEAVE.tri,chain);
  if(i)ribbon(chain[0],WEAVE.knot,WEAVE.loop);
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
  s.lead=actor.boundAgain?-s.lead:actor.gait!==undefined&&speed>1?(sin(actor.gait-.51)>0?-1:1):1;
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
 s.boost=follow(s.boost,grounded?limit((speed-4)/5):0,fresh?1:accel);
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
 s.phase=(s.phase+dt*follow(3.5+6*s.flow,2.5+2*s.flow,s.wet))%(2*Math.PI);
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
 // The bedroll is the contact surface. The first fold clears it, then
 // each span falls towards gravity, independently of the chest's pitch.
 // Integrate absolute directions, subtract the parent only for skinning.
 const tuckIn=fold?1:limit(tuck*1.2);
 const pitch=rig.chest.rotation.x,roll=rig.chest.rotation.z;
 const gliding=mode==='glide';
 // Lag the cloth through a turn or a transition into water. The slipstream
 // follows the direction of travel, even when the torso leans into it.
 const stream=gliding?1:0;
 s.glide=follow(s.glide||0,stream,fresh?1:1-Math.exp(-dt*9));
 const force=reduced?0:limit(flow+.19*s.drive-.28*s.stop-.13*impact,0,1);
 const gust=follow(s.density*(.65+s.gust*.78),.49,wet);
 const settled=fresh||reduced;
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
 for(let i=0;i<2;i++){
  const chain=rig.ties[i],sign=i?1:-1;
  const root=chain[0];
  root.scale.setScalar(follow(root.scale.x,1-.83*tuckIn,settled?1:1-Math.exp(-dt*22)));
  let ax=0,az=0,ay=0;
  for(let j=0;j<chain.length;j++){
   const q=chain[j],f=j/(chain.length-1);
   const m=q.drape||={x:0,z:0,y:0,vx:0,vz:0};
   // A broad fold moves outwards first. A smaller ripple runs over it.
   const wave=s.phase*(i?2:1)-f*(i?5.7:6.8)+1.62*i;
   const flutter=reduced?0:gust*(.042+.31*force)*(.11+f)*sin(wave+.34*sin(s.phase*2-f));
   const travel=force*(i?.86:1);
   const arch=.42*(1-f)**3;
   const trail=arch+travel*(1.15-.54*f)+s.tip*(.22+.34*f)
    +s.glide*(.39+.15*f)-pitch*.34;
   const swim=.28+force*.44+.29*s.tip-.42*f+(reduced?0:.21*sin(wave));
   const x=limit(follow(trail,swim,wet)+flutter,.03,1.42);
   const z=sign*(.032+(.13+s.glide*.19)*(1-f)**2)+side*(sail?.72:.49)*(1.18-.74*f)
    -.45*roll*(1-wet)+.51*flutter+(reduced?0:.084*sin(wave+1.6)*gust);
   const y=sign*(.16-.28*f)+side*.24+flutter*.94;
   const w=(i?35:31)/(1+f*.91+wet*.65);
   if(settled){m.x=x;m.z=z;m.y=y;m.vx=m.vz=0;}
   else{
    // Substeps keep the damped springs stable on a missed mobile frame.
    for(let k=0;k<steps;k++){
     m.vx+=h*w*(w*(x-m.x)-(1.33+.55*wet)*m.vx);
     m.vz+=h*w*(w*(z-m.z)-(1.25+.56*wet)*m.vz);
     m.x+=h*m.vx;m.z+=h*m.vz;
    }
    m.y=follow(m.y,y,1-Math.exp(-dt*w*.62));
   }
   // The strap and roll occupy the first two spans. Leave a standoff
   // there, then let the trailing edge curl back toward the coat.
   const low=j===0?.63:j===1?.42:-.22;
   // Clear the two short hang straps before the ends stream out.
   const high=j===0?.89:j===1?1.25:1.49;
   const bend=limit(m.x,low,high);
   q.rotation.set(bend-ax,m.y-ay,m.z-az);
   ax=bend;ay=m.y;az=m.z;
  }
 }
}

// A companion's scarf still blows in the same wind. Trace both selvages
// and the fork from the close pattern and bind to the same seven joints.
// Reverse the lining separately so the normals don't cancel at the edge.
export function distantKerchief(rig,parts){
 if(!rig.ties)return;
 const palette=WEAVE.palette.map(v=>new Color('#'+v));
 for(const [i,chain] of rig.ties.entries()){
  const pattern=WEAVE.silk[i],g=new BufferGeometry(),p=[],c=[],tri=[];
  for(const back of [false,true]){
   const base=p.length/3;
   function point(row,col,dye){
    const [x,y,z]=pattern[row*12+col];
    p.push(x*.001,y*.001,z*.001);c.push(...palette[dye].toArray());
   }
   function face(a,b,d){tri.push(base+a,base+(back?d:b),base+(back?b:d));}
   for(const row of [0,5,12,15,18,24]){
    const dye=row===12||row===18?4:1;
    point(row,0,dye);point(row,6,dye);
   }
   for(let j=0;j<8;j+=2){face(j,j+1,j+2);face(j+2,j+1,j+3);}
   point(24,3,5);
   face(8,9,12);face(8,12,10);face(12,9,11);
  }
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(c,3));
  g.setIndex(tri);g.computeVertexNormals();
  const silk=new Mesh(g,parts[0].material);
  silk.weave=chain;chain[0].add(silk);parts.push(silk);
 }
}
