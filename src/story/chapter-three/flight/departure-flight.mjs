import {AVEN_RADIUS as R} from '../../../world/planet-physics.mjs';
import {bedrock,stoneFloor,stoneWall,rockBlocks} from '../../../world/terrain/bedrock.mjs';
import {shoreBlocked,shoreCraftBlocked} from './departure-obstacles.mjs';
// Chapter Three flight dynamics. All mutation stays in the supplied expedition state.
import {departureGround,departureTerrain} from '../aster/departure-ground.mjs';
// Deliberately compressed game distances; gravity and atmosphere are scoped per body.
export const BODIES = Object.freeze([
  Object.freeze({id:'little-world', name:'Aven', centre:[0,0,0], radius:R, gravity:27, atmosphere:180, density:1, breathable:true}),
  Object.freeze({id:'aster', name:'Aster', centre:[1600,0,0], radius:140, gravity:16.2, atmosphere:50, density:.15, breathable:false}),
]);
const add=(a,b)=>a.map((n,i)=>n+b[i]), mul=(a,s)=>a.map(n=>n*s), sub=(a,b)=>add(a,mul(b,-1));
export const length=v=>Math.hypot(...v);
const unit=v=>length(v)>1e-9?mul(v,1/length(v)):[0,1,0];
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
const number=n=>typeof n==='number'&&Number.isFinite(n);
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(n=>number(n)&&Math.abs(n)<1e7);
const clone=v=>structuredClone(v);
const validId=id=>typeof id==='string'&&!['__proto__','constructor','prototype'].includes(id)&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
export function environment(position){
  const body=BODIES.reduce((a,b)=>length(sub(position,a.centre))-a.radius<length(sub(position,b.centre))-b.radius?a:b);
  const radial=sub(position,body.centre), altitude=length(radial)-body.radius,up=unit(radial),base=departureGround(body.id,up);
  const floor=body.id==='little-world'?Math.max(base,stoneFloor(up,altitude,.04)):base;
  return {body,up,altitude,floor,clearance:altitude-floor,world:altitude<=body.atmosphere?body.id:'space',density:body.density*bound(1-altitude/body.atmosphere,0,1)};
}
export function gravityAt(position){
  return BODIES.reduce((total,b)=>{const d=sub(b.centre,position),r=Math.max(b.radius,length(d));return add(total,mul(unit(d),b.gravity*(b.radius/r)**2));},[0,0,0]);
}
export function newFlightSession(legacySave={}){return {schema:1,legacy:clone(legacySave),time:0,players:{}};}
export function join(session,id){
  if(!validId(id))throw Error('Invalid explorer ID');
  if(Object.hasOwn(session.players,id))return session.players[id];
  const berthAngle=Object.keys(session.players).length*.08;
  const up=[Math.sin(berthAngle),Math.cos(berthAngle),0];
  const position=mul(up,R+departureGround('little-world',up)+2);
  return session.players[id]={id,craftId:'wayfarer-'+id,position,velocity:[0,0,0],heading:unit(position),world:'little-world',mode:'landed',heat:0,reserve:100,air:100,pack:100,stage:'attached',separations:0,parts:[],checkpoint:{world:'little-world',position:[...position]},records:[],firingSeconds:0,maxAltitude:0,trip:0,qualifiedPack:false,qualifiedAir:false,packFolded:true,lastMessage:'Aven berth. Wayfarer is on its feet.'};
}
export const EXPLORER_CLEARANCE=.95;
const tangent=(v,up)=>sub(v,mul(up,dot(v,up)));
export function surfaceFrame(position){
 const up=environment(position).up,forward=unit(tangent(Math.abs(up[2])<.9?[0,0,1]:[1,0,0],up));
 const right=[up[1]*forward[2]-up[2]*forward[1],up[2]*forward[0]-up[0]*forward[2],up[0]*forward[1]-up[1]*forward[0]];
 return {up,forward,right};
}
export function excursionStatus(p){
 const e=environment(p.position),distance=p.parkedPosition?length(sub(p.position,p.parkedPosition)):0;
 return {grounded:p.mode==='excursion'&&e.clearance<=EXPLORER_CLEARANCE+.025&&dot(p.velocity,e.up)<=.2,cabinDistance:distance,canBoard:p.mode==='excursion'&&distance<3.5&&length(p.velocity)<4&&environment(p.parkedPosition).body.id===e.body.id};
}
// The drive and recovery yoke start on their own rails. Use a spring impulse
// along the launch axis, then a brief autonomous return burn to drop below
// escape speed. Passive fabric cannot slow a vehicle outside the atmosphere.
export function recoverStage(part,dt){
 if(part.rested)return;
 const e=environment(part.position),age=part.age=(part.age??0)+dt;
 let v=add(part.velocity,mul(gravityAt(part.position),dt));
 const down=-dot(v,e.up);
 const returning=part.returning&&e.body.id==='little-world';
 if(returning&&age>.8&&e.altitude>152){
  const descent=Math.min(110,24+(e.altitude-152)*.5);
  const correction=sub(mul(e.up,-descent),v);
  v=add(v,mul(unit(correction),Math.min(length(correction),61*dt)));
 }
 // Wind the risers out only after both hull and lines have separated.
 const open=returning&&age>.9&&down>0&&e.density>.035;
 part.fill=bound((part.fill??0)+(open?1.25:-2)*dt,0,1);
 if(part.fill>0){
  const drag=e.density*part.fill*length(v)*.49;
  v=mul(v,1/(1+dt*drag));
 }
 part.velocity=v;part.position=add(part.position,mul(v,dt));
 const ground=environment(part.position);
 if(ground.clearance<1){
  part.position=add(ground.body.centre,mul(ground.up,ground.body.radius+ground.floor+1));
  part.velocity=[0,0,0];part.rested=true;part.fill=0;
 }
}
function record(p,id){if(!p.records.includes(id))p.records.push(id);}
function finishFlight(p,outcome){
  p.jetBrake=false;p.thrust=0;
  if(p.maxAltitude>5)record(p,'low-hop-observed');
  if(p.heat>=55)record(p,'heat-limit-observed');
  if(p.maxAltitude>5&&p.heat<55)record(p,'early-landing-recorded');
  if(outcome==='recovered')record(p,'safe-recovery-proved');
  p.lastMessage=outcome==='recovered'?'Sealed pod recovered safely. Craft and parts retained.':'Landed. Your test observations are in the log.';
  delete p.parkedPosition;
  p.mode='landed';p.velocity=[0,0,0];p.heading=environment(p.position).up;p.stage='attached';p.parts=[];p.heat=0;p.reserve=100;p.air=100;p.pack=100;
  p.checkpoint={world:environment(p.position).body.id,position:[...p.position]};
}
function restoreBerth(p){p.position=[...p.checkpoint.position];p.world=p.checkpoint.world;finishFlight(p,'recovered');}
export function command(session,id,action){
  const p=Object.hasOwn(session.players,id)?session.players[id]:null;if(!p)return false;
  const env=environment(p.position),speed=length(p.velocity);
  if(action==='launch'&&p.mode==='landed'){p.mode='armed';p.heading=env.up;p.maxAltitude=0;p.trip++;p.stage='attached';p.lastMessage='You have control. Thrust, coast and brake.';return true;}
  if(action==='separate'&&p.mode==='flight'&&p.stage==='attached'){
    p.stage='separated';p.separations++;p.parts.push({id:p.craftId+'-stage-'+p.trip,position:[...p.position],
      velocity:sub(p.velocity,mul(unit(p.heading),6)),axis:unit(p.heading),age:0,fill:0,
      returning:env.body.id==='little-world'&&env.altitude>45});
    record(p,'stage-separated');p.lastMessage='Stage clear.';return true;
  }
  if(action==='abort'&&p.mode==='flight'){p.mode='pod';p.lastMessage='Cabin sealed. Recovery descent engaged; stay aboard.';record(p,'abort-requested');return true;}
  if(action==='return-to-berth'&&['armed','flight','pod','excursion'].includes(p.mode)){restoreBerth(p);return true;}
  if(action==='leave-cabin'&&p.mode==='landed'&&env.floor>0&&(env.body.breathable||p.qualifiedAir)){
    const {right,forward}=surfaceFrame(p.position);
    let landing=null;
    for(let i=0;i<12&&!landing;i++){
      const a=i*Math.PI/6,n=unit(add(env.up,mul(add(mul(right,Math.cos(a)),mul(forward,Math.sin(a))),5/env.body.radius)));
      let height=departureTerrain(env.body.id,n);
      if(env.body.id==='little-world'){
        const rock=bedrock(n,env.floor,{},.7);
        height=Math.max(height,rock.floor);
        if(rock.blocked||height<env.floor-1.5||stoneWall(env.up,n,env.floor))continue;
      }
      if(height>0)landing=add(env.body.centre,mul(n,env.body.radius+height+EXPLORER_CLEARANCE));
      if(env.body.id==='aster')break;
    }
    if(!landing)return false;
    p.parkedPosition=[...p.position];p.position=landing;p.velocity=[0,0,0];p.heading=surfaceFrame(p.position).forward;p.mode='excursion';
    p.lastMessage='Outside the cabin. Walk and jump with local gravity; air and pack power are separate. Return beside the cabin to board.';return true;
  }
  if(action==='board'&&excursionStatus(p).canBoard){if(env.body.id==='aster'&&['aster-walk-tested','aster-jump-tested','aster-personal-thrust-tested','aster-brake-tested','aster-marker-placed'].every(id=>p.records.includes(id)))record(p,'aster-excursion-returned');p.position=[...p.parkedPosition];delete p.parkedPosition;finishFlight(p,'landed');return true;}
  if(action==='fold-pack'&&p.mode==='excursion'){p.packFolded=!p.packFolded;p.jetBrake=false;p.thrust=0;record(p,p.packFolded?'pack-folded':'pack-unfolded');p.lastMessage=p.packFolded?'Trailjet folded close for the narrow way.':'Trailjet opened. Power and air remain separate.';return true;}
  if(action==='jump'&&excursionStatus(p).grounded){p.velocity=add(p.velocity,mul(env.up,6.5));record(p,env.body.id==='aster'?'aster-jump-tested':'aven-jump-tested');return true;}
  if(action==='bailout'&&p.mode==='pod'&&env.world!=='space'&&env.altitude<50&&speed<12&&p.qualifiedPack&&p.qualifiedAir&&p.air>20&&p.pack>20){
    p.mode='excursion';p.parkedPosition=[...p.checkpoint.position];record(p,'safe-bailout-proved');return true;
  }
  return false;
}
export function step(session,id,input={},dt=1/60){
  if(!number(dt)||dt<=0||dt>.1)throw Error('Use bounded steps of at most 100ms');
  const p=Object.hasOwn(session.players,id)?session.players[id]:null;if(!p)return;
  // Advance one explorer only. Session time is diagnostic, not an authority clock.
  session.time+=dt;
  const env=environment(p.position),throttle=number(input.throttle)?bound(input.throttle,0,1):0;
  if(vector(input.heading)&&length(input.heading)>.001)p.heading=unit(input.heading);
  const braking=input.brake===true;p.thrust=0;p.jetBrake=false;
  // With a proved loop, continuous full thrust settles near 24 on the heat dial.
  // Coasting still sheds heat. The unmodified first hop keeps its original limits.
  const rejection=p.coolingReady?9+Math.min(6,p.heat*.125):9;
  p.heat=Math.max(0,p.heat-dt*rejection);
  if(p.mode==='landed'){
    if(input.fire===true){p.thrust=1;p.firingSeconds+=dt;p.heat=Math.min(100,p.heat+dt*15);if(p.firingSeconds>=3)record(p,'ground-fire-observed');p.lastMessage='Restrained firing. The receiver repeats a pulse under drive noise.';}
    p.air=p.pack=p.reserve=100;return;
  }
  if(p.mode==='armed'){if(!throttle)return;p.mode='flight';}
  let acceleration=gravityAt(p.position);
  if(p.mode==='pod'){
    // Emergency controller only; normal flight has no corridor or automatic steering.
    const descent=-Math.min(9,Math.max(1,env.altitude*.2)),desired=mul(env.up,descent);
    acceleration=mul(sub(desired,p.velocity),2);
  }else{
    const outside=p.mode==='excursion';
    if(outside){
      // Radial support cancels remote-body gravity on the ground. Surface controls
      // target a tangent speed; they never overwrite position or spend pack fuel.
      const grounded=excursionStatus(p).grounded,walk=vector(input.walk)?tangent(input.walk,env.up):[0,0,0],amount=Math.min(1,length(walk)),desired=mul(unit(walk),amount*5),lateral=tangent(p.velocity,env.up),change=sub(desired,lateral),limit=grounded?24:4;
      if(grounded||amount){acceleration=add(acceleration,mul(unit(change),Math.min(limit,length(change)/dt)));}
      if(grounded&&!amount&&length(lateral)<.05)acceleration=sub(acceleration,tangent(acceleration,env.up));
      if(amount&&grounded)record(p,env.body.id==='aster'?'aster-walk-tested':'aven-walk-tested');
    }
    const canThrust=outside?p.qualifiedPack&&!p.packFolded&&p.pack>0:p.reserve>0&&p.heat<85;
    const thrust=canThrust?throttle*(outside?30:p.stage==='separated'?34:p.arrangement==='supplies'?50:55):0;
    acceleration=add(acceleration,mul(p.heading,thrust));
    p.thrust=thrust?throttle:0;
    if(thrust&&outside){p.pack=Math.max(0,p.pack-dt*3*throttle);record(p,env.body.id==='aster'?'aster-personal-thrust-tested':'aven-personal-thrust-tested');}else if(thrust){
      const vent=input.flowReturn===true&&p.coolingReady&&p.mode==='flight'&&env.world==='space';
      p.reserve=Math.max(0,p.reserve-dt*(vent?.31:.25)*throttle);
      p.heat+=dt*(vent?10:12)*throttle;
    }
    // Presentation only. A held brake is distinct from a coasting pack.
    p.jetBrake=braking&&outside&&p.qualifiedPack&&!p.packFolded&&env.clearance>EXPLORER_CLEARANCE+.025&&
      (env.body.id==='little-world'||length(p.velocity)>0);
    if(braking&&outside&&length(p.velocity)>1)record(p,env.body.id==='aster'?'aster-brake-tested':'aven-brake-tested');
    if(braking&&outside&&env.body.id==='little-world'&&!excursionStatus(p).grounded&&p.qualifiedPack&&!p.packFolded){
     // Bring horizontal motion to rest, then sink at walking speed while held.
     const change=sub(mul(env.up,-2.7),p.velocity);
     acceleration=add(acceleration,mul(unit(change),Math.min(40,length(change)/dt)));
    }else if(braking&&length(p.velocity)>0)acceleration=add(acceleration,mul(unit(p.velocity),-Math.min(40,length(p.velocity)/dt)));
    acceleration=add(acceleration,mul(p.velocity,-env.density*.12));
    if(outside){
      if(env.world==='space'||!env.body.breathable)p.air=Math.max(0,p.air-dt*.12);
      if(env.clearance>45||env.world==='space'){restoreBerth(p);p.lastMessage='Beyond the personal pack envelope. Recovered to the cabin; use the rocket for spaceflight.';return;}
      if(p.air<=15){restoreBerth(p);p.lastMessage='Air reserve reached its recovery limit. Returned safely to the sealed cabin.';return;}
      if(p.air<=30)p.lastMessage='Air reserve low. Return to your cabin; the pack still has its own power supply.';
      else if(p.pack<=10)p.lastMessage='Pack power low. You can still walk back to the cabin; braking remains available.';
    }
  }
  const oldPosition=[...p.position];p.velocity=add(p.velocity,mul(acceleration,dt));p.position=add(p.position,mul(p.velocity,dt));
  // Sweep the approach in short steps, including the underside of a span.
  // A descending craft crosses its support plane before it can enter the mesh.
  if(env.body.id==='little-world'&&env.altitude<80){
    const outside=p.mode==='excursion',base=outside?EXPLORER_CLEARANCE:2,height=outside?1.9:5;
    let up=env.up,feet=env.altitude-base;
    const delta=sub(p.position,oldPosition),steps=bound(Math.ceil(length(delta)/.45),1,96);
    for(let i=1;i<=steps;i++){
      const point=add(oldPosition,mul(delta,i/steps)),axis=unit(point),y=length(point)-R-base;
      if(stoneWall(up,axis,feet,outside?.38:1.6,height,.35)){
        p.position=mul(up,R+feet+base);p.velocity=mul(up,dot(p.velocity,up));break;
      }
      const rock=bedrock(axis,feet,{},.35,height);
      if(y<rock.floor){
        p.position=mul(axis,R+base+rock.floor-.00001);break;
      }
      if(y+height>rock.ceiling&&y>feet){
        p.position=mul(up,R+feet+base);p.velocity=tangent(p.velocity,up);break;
      }
      up=axis;feet=y;
    }
  }
  if(p.mode==='excursion'&&env.body.id==='aster'&&shoreBlocked(p.position)&&!shoreBlocked(oldPosition)){p.position=oldPosition;p.velocity=[0,0,0];}
  if(['flight','pod'].includes(p.mode)&&env.body.id==='aster'&&shoreCraftBlocked(oldPosition,p.position)){p.position=oldPosition;p.velocity=[0,0,0];p.lastMessage='Stone ahead. The proximity stop caught the hull; lift clear or approach the open shore.';}
  let next=environment(p.position);p.world=next.world;p.maxAltitude=Math.max(p.maxAltitude,next.altitude);
  if(p.heat>=55)record(p,'heat-limit-observed');
  // Observable quiet sample is tied to position and drive state, not an NPC flag.
  if(p.mode==='flight'&&next.altitude>70&&throttle===0&&!braking){record(p,'quiet-return-recorded');p.lastMessage='With the drive quiet, the pulse remains. A distant source is still a possibility, not a conclusion.';}
  const clearance=p.mode==='excursion'?EXPLORER_CLEARANCE:2;
  if(p.mode==='excursion'&&next.clearance<EXPLORER_CLEARANCE&&next.floor<0&&departureTerrain(next.body.id,next.up)<-.25){restoreBerth(p);p.lastMessage='The shore gave way to water. Your sealed recovery tether brought you back to the cabin.';return;}
  if(next.clearance<clearance){
    p.position=add(next.body.centre,mul(next.up,next.body.radius+next.floor+clearance));
    if(p.mode==='excursion')p.velocity=sub(p.velocity,mul(next.up,Math.min(0,dot(p.velocity,next.up))));
    else if(length(p.velocity)<30||p.mode==='pod'){const recovered=p.mode==='pod';finishFlight(p,recovered?'recovered':'landed');if(next.body.id==='aster')record(p,'aster-landing');}
    else{restoreBerth(p);p.lastMessage='Hard approach. Safe berth recovery kept your craft, parts and observations.';}
    p.world=environment(p.position).world;
  }
  if(p.mode==='excursion'){
    // Keep the body outside the parked cabin's cylindrical footprint, including
    // while airborne beside its hull. Boarding is a separate deliberate action.
    const cabinEnv=environment(p.parkedPosition),offset=sub(p.position,p.parkedPosition),up=cabinEnv.up,side=tangent(offset,up),height=dot(offset,up),distance=length(side);
    if(cabinEnv.body.id===next.body.id&&height<2.95&&height>-3&&distance<1.45){
      const outward=distance>.001?unit(side):surfaceFrame(p.parkedPosition).right;
      p.position=add(p.position,mul(outward,1.45-distance));p.velocity=sub(p.velocity,mul(outward,Math.min(0,dot(p.velocity,outward))));
    }
  }
  for(const part of p.parts)recoverStage(part,dt);
  if(length(p.position)>10000){restoreBerth(p);p.lastMessage='Beyond the navigable chart. Recovered to your last berth.';}
}
export function snapshot(session){return clone(session);}
// Upgrade legacy berths only when their original position intersects rock.
// Never hoist a valid swimmer or a cabin with enough headroom under a vault.
export function recoverBerths(session){
  for(const p of Object.values(session.players)){
    for(const position of [p.checkpoint.position,p.parkedPosition,p.position]){
      if(!position)continue;
      const e=environment(position),outside=position===p.position&&p.mode==='excursion';
      const base=outside?EXPLORER_CLEARANCE:2;
      if(e.body.id!=='little-world'||e.altitude>80)continue;
      const feet=e.altitude-base,top=stoneFloor(e.up);
      if(top>feet+.0001&&(rockBlocks(e.up,feet,outside?1.9:5,0)||e.floor>feet+.0001)){
        for(let j=0;j<3;j++)position[j]=e.up[j]*(R+top+base);
      }
    }
  }
  return session;
}
function validBerth(e){
 const clearance=e.altitude-departureGround(e.body.id,e.up);
 return e.clearance>=1&&e.clearance<=3||e.body.id==='little-world'&&clearance>=1&&clearance<=3;
}
export function restore(value){
  if(!value||value.schema!==1||!number(value.time)||value.time<0||!value.players||typeof value.players!=='object'||Array.isArray(value.players))throw Error('Invalid flight save');
  for(const [id,p]of Object.entries(value.players)){
    if(!validId(id)||p.id!==id||p.craftId!=='wayfarer-'+id||!['landed','armed','flight','pod','excursion'].includes(p.mode)||!['attached','separated'].includes(p.stage)||!['little-world','aster','space'].includes(p.world))throw Error('Invalid explorer/craft identity');
    if(!vector(p.position)||!vector(p.velocity)||!vector(p.heading)||!p.checkpoint||!vector(p.checkpoint.position)||!BODIES.some(b=>b.id===p.checkpoint.world))throw Error('Invalid flight checkpoint');
    for(const k of ['heat','reserve','air','pack','firingSeconds','maxAltitude','trip','separations'])if(!number(p[k])||p[k]<0)throw Error('Invalid reserve or flight counter');
    if(!Array.isArray(p.parts)||p.parts.length>1||p.parts.some(part=>part.id!==p.craftId+'-stage-'+p.trip||!vector(part.position)||!vector(part.velocity)))throw Error('Invalid stage ownership');
    for(const part of p.parts){
      if(part.axis!==undefined&&(!vector(part.axis)||Math.abs(length(part.axis)-1)>.001)||
         part.age!==undefined&&(!number(part.age)||part.age<0||part.age>1e8)||
         part.fill!==undefined&&(!number(part.fill)||part.fill<0||part.fill>1)||
         ['rested','returning'].some(k=>part[k]!==undefined&&typeof part[k]!=='boolean'))throw Error('Invalid recovery rig');
    }
    if(!Array.isArray(p.records)||p.records.some(x=>typeof x!=='string')||new Set(p.records).size!==p.records.length)throw Error('Invalid flight log');
    if(p.jetBrake!==undefined&&typeof p.jetBrake!=='boolean')throw Error('Invalid pack brake');
    if(length(p.heading)<.001||typeof p.qualifiedPack!=='boolean'||typeof p.qualifiedAir!=='boolean'||typeof p.packFolded!=='boolean'||['heat','reserve','air','pack'].some(k=>p[k]>100))throw Error('Invalid equipment state');
    if(p.approach!==undefined&&!['outer','direct'].includes(p.approach))throw Error('Invalid approach');const berth=environment(p.checkpoint.position);if(berth.body.id!==p.checkpoint.world||!validBerth(berth))throw Error('Checkpoint must be on its stated world');
    if(p.mode==='excursion'){
      if(!vector(p.parkedPosition))throw Error('Missing return cabin');
      const cabin=environment(p.parkedPosition);if(cabin.body.id!==p.checkpoint.world||!validBerth(cabin)||length(sub(p.parkedPosition,p.checkpoint.position))>.01)throw Error('Invalid return cabin');
    }
    if(environment(p.position).world!==p.world)throw Error('World/position mismatch');
  }
  return recoverBerths(clone(value));
}
