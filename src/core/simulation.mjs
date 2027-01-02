import {currentSurvey} from './aven-migration.mjs';
import {recoverBerths} from '../story/chapter-three/flight/departure-flight.mjs';
import {bedrock,rockBlocks,stoneFloor,stoneWall} from '../world/terrain/bedrock.mjs';
import {tickRidge,newDeparture,validDeparture,departureAction,departureTick,departureActive,departureCollision,departureNpc} from '../story/chapter-three/departure.mjs';
import {cavernRoof,cavernBlocked,livingLift} from '../world/terrain/living-landscape.mjs';
import {samplePreDepartureSurface,samplePreLandscapeSurface} from '../world/world-data.mjs';
import {surfaceGravity} from '../world/planet-physics.mjs';
import {newObservatory,validObservatory,observatorySite,observatorySites,observatoryNpc,observatoryAction} from '../story/chapter-two/observatory/observatory.mjs';
import {newHeights,validHeights,heightsTick,heightsNpc,heightsAction,heightsContext,heightsFloor,mountainRoof,heightsCollision} from '../story/chapter-two/heights/heights.mjs';
import {newCoastalInvestigation,validCoastal,coastalContext,coastalAction,coastalNpc,coastalCurrent} from '../story/chapter-two/coast/coastal-investigation.mjs';
import {newInvestigation,migrateInvestigation,validInvestigation,whisperCollision,whisperRoof,investigationInvitation,acceptSketch,investigationContext,investigationAction} from '../story/chapter-two/investigation.mjs';
import {newSail,validSail,hasSailboard,boardAction,packBoard,sailStep,boardContext,chapterActivity,activityContext,flightLesson,returnGreeting,dismountBoard} from '../movement/sailboard.mjs';
import {newChapterOne,validChapterOne,chapterOneComplete} from '../story/chapter-one/chapter-one.mjs';
import {campContext,updateCampRest,validCampRest} from '../backpack/campsite.mjs';
import {SWIM_SPEED,SWIM_SPRINT_SPEED} from '../movement/swimming-motion.mjs';
import {advanceFlight} from '../flight/flight-aerodynamics.mjs';
import {TOOLS,STORY,SECRET_TEXT,ownsTool,newSecrets,secretRequirement,expeditionAction,validSecrets} from '../story/secrets.mjs';
import {traceStar,skyAvailable} from '../story/chapter-one/astronomy.mjs';
import {TRANSPORTS,hasPack,ownsTransport,equippedTransport} from '../backpack/backpack.mjs';
import {WINGS,upgradeStatus,validWingTier} from '../flight/wing-upgrades.mjs';
import {FLIGHT,newFlight,validFlight,motorState,prepareFlight,endFlight} from '../flight/flight.mjs';
import {nearbyScenery,createWildlife,stepWildlife,validWildlife,wildlifePosition,SPECIES} from '../wildlife/wildlife.mjs';
import {WORLD_RADIUS,WATER_LEVEL,FLIGHT_CLIFF,BIOMES,WORK_RECIPES,add,sub,scale,dot,cross,length,normalize,tangentBasis,sampleSurface,samplePreviousSurface,samplePreObservatorySurface,sampleBaseSurface,positionAt,offsetNormal} from '../world/world-data.mjs';
export const FIXED_STEP=1/60, INTERACTION_RANGE=8, PLAYER_HEIGHT=1, MAX_PLAYERS=4;
const finiteVec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clone=v=>JSON.parse(JSON.stringify(v));
const hasPlayer=(sim,id)=>Object.hasOwn(sim.players,id);
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function createSimulation(world,{epoch=`expedition-${Date.now()}`}={}) {return {world,departure:newDeparture(),landscapeVersion:1,observatory:newObservatory(),heights:newHeights(),coastal:newCoastalInvestigation(),investigation:newInvestigation(),chapterOne:newChapterOne(),epoch:String(epoch),time:0,wingTier:0,wildlife:createWildlife(world),_wildlifeTick:0,players:Object.create(null),quests:Object.fromEntries(BIOMES.map(b=>[b.id,0])),inventory:{},secrets:newSecrets(),workProgress:Object.fromEntries(world.resources.map(r=>[r.id,{phase:0,setting:0,complete:false}])),restored:[],unlocked:[],discovered:[],collected:[],observed:[],completed:false,gliderLevel:1,_accumulator:0,_inputs:new Map(),_actions:new Map()};}
export function addPlayer(sim,id) {if(typeof id!=='string'||!id||id.length>128||['__proto__','constructor','prototype'].includes(id))return null;if(hasPlayer(sim,id))return sim.players[id];if(Object.keys(sim.players).length>=MAX_PLAYERS)return null;const normal=normalize(sim.world.spawn);const p={id,sail:newSail(),normal,position:positionAt(normal,PLAYER_HEIGHT),velocity:[0,0,0],heading:tangentBasis(normal).forward,grounded:true,mode:'walk',flight:newFlight(),jumpAt:0,lanternOn:false,diving:false,scoping:false,camp:null,flightVisits:0,equippedTransport:hasPack(sim)?TRANSPORTS[sim.wingTier||0].id:'none'};sim.players[id]=p;return p;}
export function removePlayer(sim,id) {delete sim.players[id];if(sim.secrets)delete sim.secrets.traces[id];sim._inputs.delete(id);sim._actions.delete(id);}
export function setInput(sim,id,input,seq) {
 if(!hasPlayer(sim,id)||!input||typeof input!=='object'||!finiteVec(input.forward)||length(input.forward)<.01||length(input.forward)>2)return false;
 if(!Number.isFinite(input.moveX)||!Number.isFinite(input.moveY)||Math.abs(input.moveX)>1.001||Math.abs(input.moveY)>1.001)return false;
 if(input.vertical!==undefined&&(!Number.isFinite(input.vertical)||Math.abs(input.vertical)>1))return false;const previous=sim._inputs.get(id);const sequence=seq??((previous?.seq??-1)+1);if(!Number.isSafeInteger(sequence)||sequence<0||sequence<=(previous?.seq??-1))return false;
 for(const k of ['jump','glide','sprint','motorOff'])if(input[k]!==undefined&&typeof input[k]!=='boolean')return false;
 sim._inputs.set(id,{...input,glide:!!input.glide&&hasPack(sim)&&sim.players[id].equippedTransport!=='none',forward:normalize(input.forward),seq:sequence,at:sim.time,jumpPending:!!previous?.jumpPending||(!!input.jump&&!previous?.jump),jump:!!input.jump});return true;
}
// Same chord metric as length(sub(a,b)), without allocating a vector per obstacle.
const chordDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function collision(sim,oldNormal,nextNormal,height,clearance=.48,scenery=null,ignoreAnimal=null) {
 if(ignoreAnimal&&stoneWall(oldNormal,nextNormal,height,clearance,1,.15))return oldNormal;
 if(departureCollision(sim,oldNormal,nextNormal,height,clearance)===oldNormal)return oldNormal;
 for(const q of observatorySites(sim.world)){if(height>length(q.position)-WORLD_RADIUS+2.6)continue;const basis=tangentBasis(q.normal),blocked=n=>{const d=scale(sub(n,q.normal),WORLD_RADIUS),x=dot(d,basis.right),z=dot(d,basis.forward);return q.id==='sunstone-secret'?Math.abs(x)<1.5+clearance&&Math.abs(z)<.75+clearance:Math.hypot(x,z)<.55+clearance||Math.abs(x)<1.3+clearance&&Math.abs(z+1)<.45+clearance;};if(blocked(nextNormal)&&!blocked(oldNormal))return oldNormal;}
 if(heightsCollision(sim,oldNormal,nextNormal,height)===oldNormal)return oldNormal;
 if(whisperCollision(sim,oldNormal,nextNormal,height)===oldNormal)return oldNormal;
 for(const obstacle of scenery??nearbyScenery(sim.world,scale(nextNormal,WORLD_RADIUS+height))){const nextDistance=chordDistance(nextNormal,obstacle.normal)*WORLD_RADIUS;if(nextDistance>=obstacle.radius+clearance)continue;const ground=length(obstacle.position)-WORLD_RADIUS;if(height>ground+obstacle.height)continue;const oldDistance=chordDistance(oldNormal,obstacle.normal)*WORLD_RADIUS;if(oldDistance>=obstacle.radius+clearance)return oldNormal;}

 for(const poi of sim.world.pois){if(!['npc','cache'].includes(poi.kind)&&!(poi.kind==='resource'&&poi.model==='chest'))continue;const radius=poi.kind==='npc'?.35:.8;const nextDistance=chordDistance(nextNormal,poi.normal)*WORLD_RADIUS;if(nextDistance>=radius+clearance)continue;if(height>sampleSurface(poi.normal)+2)continue;const oldDistance=chordDistance(oldNormal,poi.normal)*WORLD_RADIUS;if(oldDistance>=radius+clearance)return oldNormal;}
 for(const a of sim.world.animals){if(a.id===ignoreAnimal)continue;const state=sim.wildlife?.[a.id];if(!state)continue;const radius=SPECIES[a.kind].radius+clearance,nextDistance=chordDistance(nextNormal,state.normal)*WORLD_RADIUS;if(nextDistance>=radius)continue;if(height>length(state.position)-WORLD_RADIUS+2.5)continue;const oldDistance=chordDistance(oldNormal,state.normal)*WORLD_RADIUS;if(oldDistance>=radius)return oldNormal;}
 for(const s of sim.world.structures){if(chordDistance(nextNormal,s.normal)*WORLD_RADIUS>(s.kind==='mountain-service'?30:s.kind==='whisper-wall'?18:14))continue;const basis=tangentBasis(s.normal,s.forward);const localHeight=height-(s.baseHeight??sampleSurface(s.normal));if(localHeight>(s.height??3.3)+.5)continue;
  const blocked=n=>{const delta=scale(sub(n,s.normal),WORLD_RADIUS),x=dot(delta,basis.right),z=dot(delta,basis.forward);
   if((s.kind==='shrine'||s.kind==='workstation')&&Math.hypot(x,z)<s.radius+clearance)return true;
   if((s.kind==='pavilion'||s.kind==='conservatory')&&s.columns.some(c=>localHeight<(c.height??s.height)&&Math.hypot(x-c.x,z-c.z)<c.radius+clearance))return true;
   if(s.kind==='lighthouse'||s.kind==='windmill'){const radius=2-Math.max(0,localHeight)*(s.kind==='windmill'?.6/5.6:1/16);const inDoor=z>0&&Math.abs(x)<1.25-clearance&&localHeight+1.8<2.76;if(!inDoor&&Math.abs(Math.hypot(x,z)-radius)<.22+clearance)return true;}
   return s.walls.some(w=>Math.abs(x-w.x)<w.hx+clearance&&Math.abs(z-w.z)<w.hz+clearance);
  };
  // A player descending onto geometry must be able to step out of overlap.
  if(blocked(nextNormal)&&!blocked(oldNormal))return oldNormal;
 }return nextNormal;
}

const ledge={};
function tick(sim,dt,localOnly=null) {
 sim.time+=dt;tickRidge(sim.departure,dt);if(localOnly===null)heightsTick(sim);const wildlifeTick=Math.floor((sim.time+1e-7)*10);if(wildlifeTick>sim._wildlifeTick){stepWildlife(sim,.1,(...args)=>collision(sim,...args));sim._wildlifeTick=wildlifeTick;}
 for(const p of Object.values(sim.players)){
  if(localOnly&&p.id!==localOnly)continue;
  let input=sim._inputs.get(p.id);if(!input||sim.time-input.at>.6)input={moveX:0,moveY:0,forward:p.heading,glide:p.flight?.phase==='glide'||p.flight?.phase==='launch',jump:false,sprint:false,vertical:0}; // A missing packet releases steering, not the deployed wing.
  if(departureTick(sim,p,input,dt,localOnly!==null))continue;
  if(sailStep(sim,p,input,dt,collision)){for(const poi of sim.world.pois)if(!sim.discovered.includes(poi.id)&&length(sub(p.position,poi.position))<24)sim.discovered.push(poi.id);continue;}
  // A frame can contain several fixed steps. While the last deployed
  // packet is still in force after contact, its axes are bank and pitch.
  if(p.flight?.held&&((input.glide&&p.flight.phase==='idle'&&p.flight.reason==='landed')||
     (!input.glide&&p.flight.phase==='glide'))){
   input.moveX=input.moveY=0;input.sprint=false;
  }
  if(p.scoping&&Math.hypot(input.moveX,input.moveY)>.04)p.scoping=false;const wasGrounded=p.grounded;let jumped=false;
  const up=normalize(p.position);const basis=tangentBasis(up,Math.abs(dot(up,input.forward))>.95?p.heading:input.forward);const inputLength=Math.hypot(input.moveX,input.moveY);const factor=inputLength>1?1/inputLength:1;
  let desiredDirection=add(scale(basis.right,input.moveX*factor),scale(basis.forward,input.moveY*factor));
  let radialVelocity=dot(p.velocity,up);let tangentVelocity=sub(p.velocity,scale(up,radialVelocity));
  const altitude=length(p.position)-WORLD_RADIUS-PLAYER_HEIGHT,surface=sampleSurface(up),support=Math.max(surface,stoneFloor(up,altitude));const underwater=support<WATER_LEVEL-1.2&&altitude<=WATER_LEVEL+.15;
  const flight=prepareFlight(p,input,up,desiredDirection,underwater,dt,()=>{
   if(sim.world.structures.some(s=>length(sub(up,s.normal))*WORLD_RADIUS<8))return false;
   let old=up;const heading=length(desiredDirection)>.08?normalize(desiredDirection):tangentBasis(up,p.heading).forward;
   for(let d=1;d<=7;d++){const next=normalize(add(scale(up,WORLD_RADIUS),scale(heading,d))),ground=Math.max(sampleSurface(next),stoneFloor(next,altitude,d*.5+.3));if(rockBlocks(next,ground)||ground<-.1||Math.abs(ground-altitude)>d*.5+.3||collision(sim,old,next,ground)!==next)return false;old=next;}return true;
  },equippedTransport(sim,p.id).tier);
  desiredDirection=flight.direction;const gliding=flight.gliding&&!underwater;
  const wing=WINGS[p.flight.gear||0];const speed=underwater?(input.sprint?SWIM_SPRINT_SPEED:SWIM_SPEED):gliding?Math.min(25,wing.cruise+sim.gliderLevel*.5):flight.active?FLIGHT.runSpeed:input.sprint?9:5;
  if(!gliding){const desired=scale(desiredDirection,speed),delta=sub(desired,tangentVelocity),maxChange=(flight.running?FLIGHT.runAcceleration:p.grounded||underwater?22:10)*dt;tangentVelocity=add(tangentVelocity,scale(delta,Math.min(1,maxChange/(length(delta)||1))));}
  if(flight.jump){radialVelocity=FLIGHT.jumpSpeed;p.grounded=false;jumped=true;p.jumpAt=sim.time;}
  if(input.jumpPending){if(!p.diving&&(p.grounded||underwater)&&!flight.active){radialVelocity=underwater?7:9.2;p.grounded=false;jumped=true;p.jumpAt=sim.time;}input.jumpPending=false;}
  if(gliding){
   if(p.flight.gear===1&&input.vertical>0)p.flight.braking=true;
   else if(p.flight.braking)delete p.flight.braking;
   const response=advanceFlight({gear:motorState(p.flight)==='on'?2:Math.min(p.flight.gear||0,1),speed:length(tangentVelocity),vertical:radialVelocity,altitude,normal:up,time:sim.time,pitch:input.moveY,bank:input.moveX,
    brake:p.flight.braking,clearance:altitude-Math.max(WATER_LEVEL,support),energy:p.flight.energy,level:sim.gliderLevel},dt);
   tangentVelocity=scale(desiredDirection,response.speed);radialVelocity=response.vertical;p.flight.energy=response.energy;
  }else radialVelocity-=surfaceGravity('little-world')*dt;
  const current=coastalCurrent(sim,p);
  let normal=normalize(add(p.position,scale(current?add(tangentVelocity,current):tangentVelocity,dt)));
  const rise=sampleSurface(normal)-altitude,stepDistance=length(sub(normal,up))*WORLD_RADIUS;if(!underwater&&rise>.45+stepDistance*.9)normal=up;if(normal!==up&&stoneWall(up,normal,altitude,.38,1.88,underwater?.08:p.grounded?.38:.08))normal=up;
  normal=collision(sim,up,normal,altitude);if(cavernBlocked(normal,altitude)&&!cavernBlocked(up,altitude))normal=up;if(normal===up){tangentVelocity=[0,0,0];if(flight.active)endFlight(p,'clearance');}
  const rock=bedrock(normal,altitude,ledge,underwater?.08:p.grounded?.38:.08);
  const groundHeight=Math.max(sampleSurface(normal),rock.floor);
  const diving=p.diving&&ownsTool(sim,'charm')&&groundHeight<-1.2;
  if(diving){if((input.vertical||0)<0)p.surfacing=false;const vertical=p.surfacing?1:input.vertical||0;radialVelocity=vertical*3.2+livingLift(normal,altitude);if(altitude>-.9&&vertical<=0)radialVelocity=-2;}
  let floor=diving?groundHeight:Math.max(groundHeight,WATER_LEVEL-0.12);let nextAltitude=altitude+radialVelocity*dt;const bridgeFloor=heightsFloor(sim,normal);if(bridgeFloor!==null&&altitude>=bridgeFloor-.5)floor=Math.max(floor,bridgeFloor);
  if(diving&&nextAltitude>=-.12&&(p.surfacing||(input.vertical||0)>0)){p.diving=false;nextAltitude=-.12;radialVelocity=0;}else if(diving)nextAltitude=Math.min(-.12,nextAltitude);else p.diving=false;if(!p.diving)p.surfacing=false;
  if(p.flight?.phase==='glide'&&!p.grounded&&dot(up,FLIGHT_CLIFF)>Math.cos(45/WORLD_RADIUS))p.flightVisits=1;
  if(radialVelocity>0&&nextAltitude>rock.ceiling-1.88&&altitude<=rock.ceiling-1.88+.0001){
   nextAltitude=rock.ceiling-1.88;radialVelocity=0;
  }
  const roof=whisperRoof(sim.world,normal)||mountainRoof(sim.world,normal)||cavernRoof(normal);if(roof){if(altitude>=roof.top-.1)floor=Math.max(floor,roof.top);if(radialVelocity>0&&altitude<=roof.bottom-2+.0001&&nextAltitude>roof.bottom-2){nextAltitude=roof.bottom-2;radialVelocity=0;}}
  const cave=sim.world.structures.find(s=>{if(s.kind!=='grotto')return false;const delta=scale(sub(normal,s.normal),WORLD_RADIUS),basis=tangentBasis(s.normal);return Math.abs(dot(delta,basis.right))<(s.height<6?2.1:3.5)&&Math.abs(dot(delta,basis.forward))<(s.height<6?1.1:1.9);});if(cave&&altitude>=sampleSurface(cave.normal)+cave.height*1.125-.1)floor=Math.max(floor,sampleSurface(cave.normal)+cave.height*1.125);if(cave&&radialVelocity>0&&altitude<=sampleSurface(cave.normal)+cave.height*.75-2+.0001&&nextAltitude>sampleSurface(cave.normal)+cave.height*.75-2){nextAltitude=sampleSurface(cave.normal)+cave.height*.75-2;radialVelocity=0;}
  if(wasGrounded&&!jumped&&radialVelocity<=0&&floor-nextAltitude>-.45)nextAltitude=floor;
  if(nextAltitude<=floor){if(p.flight?.phase==='glide'||p.flight?.phase==='launch')endFlight(p,'landed');nextAltitude=floor;radialVelocity=0;p.grounded=groundHeight>=WATER_LEVEL-1.2;}else p.grounded=false;
  p.normal=normal;p.position=scale(normal,WORLD_RADIUS+PLAYER_HEIGHT+nextAltitude);
  // Parallel transport the tangent velocity to the new surface plane.
  tangentVelocity=sub(tangentVelocity,scale(normal,dot(tangentVelocity,normal)));p.velocity=add(tangentVelocity,scale(normal,radialVelocity));
  // Folding a wing releases translation control without rotating the falling body.
  // Transport the existing heading around the sphere; ground/water/redeployment restores steering.
  const detachedFall=!p.grounded&&!underwater&&p.flight?.phase==='idle'&&p.flight?.reason==='cancelled';
  const facingDirection=detachedFall||length(desiredDirection)<=.03?p.heading:desiredDirection;
  p.heading=tangentBasis(normal,facingDirection).forward;
  p.mode=groundHeight<WATER_LEVEL-1.2&&nextAltitude<=.15?(p.diving?'dive':'swim'):p.grounded?(p.flight?.phase==='runup'||input.sprint?'run':'walk'):p.flight?.phase==='glide'?'glide':'jump';
  if(localOnly===null)flightLesson(sim,p);
  if(p.flight?.reason==='cancelled'&&(p.grounded||p.mode==='swim'||p.mode==='dive'))p.flight.reason='landed';
  for(const poi of sim.world.pois)if(!sim.discovered.includes(poi.id)&&length(sub(p.position,poi.position))<24)sim.discovered.push(poi.id);
 }
}
export function stepSimulation(sim,elapsed,localOnly=null) {if(!Number.isFinite(elapsed)||elapsed<0)return false;if(localOnly===null)updateCampRest(sim);sim._accumulator+=Math.min(elapsed,.25);while(sim._accumulator>=FIXED_STEP){tick(sim,FIXED_STEP,localOnly);sim._accumulator-=FIXED_STEP;}return true;}
export function questInfo(sim,region) {const b=BIOMES.find(b=>b.id===region);if(!b)return null;const stage=sim.quests[region];const sites=sim.world.resources.filter(r=>r.region===region);const done=sites.filter(r=>sim.workProgress[r.id].complete).length;const next=sites.find(r=>!sim.workProgress[r.id].complete);const steps=[{text:`Meet ${b.npc}, the ${b.role.toLowerCase()}, to learn what ${b.name} needs.`,targetId:`${region}-npc`},{text:`Help all three ${WORK_RECIPES[region].noun} sites (${done}/3 complete). Next: ${next?.name??'return to the landmark'}.`,targetId:next?.id??`${region}-landmark`},{text:region==='shell'?'Take the lenses and oil to Shellsong Lighthouse. Use the hoist to raise the crates and light the lamp.':`Restore the ${b.landmark} with your ${b.resource.toLowerCase()}.`,targetId:`${region}-landmark`},{text:`Return to ${b.npc} and celebrate the restoration.`,targetId:`${region}-npc`},{text:`${b.landmark} is alive again. The waystone is yours to use.`,targetId:`${region}-shrine`}];return {region,title:b.landmark,stage,progress:stage/4,...steps[stage]};}
function actionFor(sim,p,poi){if(poi.kind==='npc'&&departureNpc(sim,poi))return {id:poi.id,kind:'npc',label:'Talk with '+poi.name,description:'Share what the latest test showed.',distance:length(sub(p.position,poi.position))};if(poi.kind==='departure')return {id:poi.id,entityId:poi.id,kind:'departure',label:'Explore '+poi.name,description:'Work with the equipment and follow the next flight question.',distance:length(sub(p.position,poi.position))};const stage=sim.quests[poi.region],b=BIOMES.find(b=>b.id===poi.region);let label,description;
 if(observatorySite(poi.id)||observatoryNpc(sim,poi.id))return {id:poi.id,entityId:poi.id,kind:'observatory',label:poi.kind==='npc'?'Talk with '+b.npc:'Examine '+poi.name,description:sim.heights?.reported?'Compare the instruments and your recorded observations.':'An old instrument beside the open sky.',distance:length(sub(p.position,poi.position))};
 switch(poi.kind){
 case 'landscape':label=sim.observed.includes(poi.id)?'Pause at '+poi.name:'Notice '+poi.name;description=poi.model==='lanternfish'?'Lower your lantern and watch the lights.':poi.model==='echo'?'Listen across the cleft.':'Take a closer look; there is no hurry.';break;
 case 'heights':{const context=heightsContext(sim,poi);if(!context)return null;({label,description}=context);break;}
 case 'coastal':{const context=coastalContext(sim,poi);if(!context)return null;({label,description}=context);break;}
 case 'investigation':{const context=investigationContext(sim,poi);if(!context)return null;({label,description}=context);break;}
 case 'flight-trail':case 'board-work':case 'channel-marker':case 'coast-watch':({label,description}=activityContext(sim,p,poi));break;
 case 'npc': if(heightsNpc(sim,poi.id)){label=poi.id==='clover-npc'?'Ask Jun about the ridge':'Compare the records with Rook';description='Follow the investigation in your journal.';break;}if(coastalNpc(sim,poi.id)){label=poi.id==='shell-npc'?'Talk with Nori about the crossing':poi.id==='clover-npc'?'Ask Jun about Rowan’s journey':'Talk with Iona about the reef';description='Compare your field notes together.';break;}if(poi.id==='fernwood-npc'&&investigationInvitation(sim)){label='Ask Mira about Rowan’s sketch';description='Mira has found something among the potting notes.';break;}if(poi.id==='fernwood-npc'&&sim.investigation?.rubbing){label='Compare the sheets with Mira';description='Lay your field notes on the potting table.';break;}label=stage===0?`Speak to ${poi.name}`:stage===3?`Celebrate with ${poi.name}`:`Ask ${poi.name}`;description=questInfo(sim,poi.region).text;{const u=upgradeStatus(sim);if(u?.npc===poi.id)description+=' '+u.story+' '+(u.ready?'Your flight upgrade is ready.':'Restore '+u.regions.map(r=>BIOMES.find(b=>b.id===r).name).join(' and ')+', then celebrate with both keepers.');}break;
 case 'resource':{const recipe=WORK_RECIPES[poi.region],w=sim.workProgress[poi.id];label=w.complete?'Inspect completed work':stage!==1?`Inspect ${poi.name}`:recipe.target?`Lock ${recipe.noun} alignment`:recipe.phases[w.phase];description=stage===0?`Speak to ${b.npc} first.`:w.complete?'This site is restored.':recipe.target?`Clue: set this ${recipe.noun} to ${recipe.settings[recipe.target[poi.workIndex]]}. Current: ${recipe.settings[w.setting]}.`:`${poi.name}: step ${w.phase+1} of ${recipe.phases.length}.`;break;}
 case 'landmark':label=stage===2?`Restore ${poi.name}`:stage>=3?`Visit ${poi.name}`:`Inspect ${poi.name}`;description=questInfo(sim,poi.region).text;break;
 case 'shrine':label=sim.unlocked.includes(poi.id)?'Open waystone map':'Inspect sleeping waystone';description=sim.unlocked.includes(poi.id)?'Travel to any restored waystone from the map.':`Restore ${b.landmark} to awaken this waystone.`;break;
 case 'building':label=`Visit ${poi.name}`;description=`A sheltered field station with an open doorway. ${b.npc} keeps regional expedition notes here.`;break;
 case 'cache':label=sim.collected.includes(poi.id)?'Read explorer inscription':poi.waterFeature?'Recover drifting supplies':'Open explorer cache';description=poi.waterFeature?'Swim to the floating crate and recover its supplies.':'An optional cache of expedition supplies.';break;
 case 'specimen':label=sim.observed.includes(poi.id)?`Read ${poi.name} notes`:`Identify ${poi.name}`;description=ownsTool(sim,'journal')?poi.description:'Meet Mira to awaken your living field journal.';break;
 case 'secret':if(sim.investigation&&!sim.investigation.legacyFinale&&!sim.secrets?.echoes?.includes(poi.region))return null;label=sim.secrets?.echoes.includes(poi.region)?'Read Rowan’s record':'Reveal Rowan’s record';description=secretRequirement(sim,p,poi)||`${poi.name} · ${sim.secrets?.echoes.length||0}/7 records`;break;
 case 'observation':{const species=poi.waterFeature?'reef fish':b.animal==='deer'?'deer':b.animal==='fox'?'foxes':`${b.animal}s`;label=sim.observed.includes(poi.id)?`Watch ${species} again`:`Record ${species}`;description=`${poi.waterFeature?'Reef buoy':'Binocular post'} · ${b.name} · ${Math.ceil(length(sub(p.position,poi.position)))} m away`;break;}
 default:return null;
 }const recipe=WORK_RECIPES[poi.region];const upgrade=upgradeStatus(sim);const secondary=poi.kind==='npc'&&upgrade?.npc===poi.id&&upgrade.ready?{id:`${poi.id}:upgrade`,label:upgrade.title}:poi.kind==='resource'&&stage===1&&recipe.target&&!sim.workProgress[poi.id].complete?{id:`${poi.id}:adjust`,label:`Turn ${recipe.noun}`} :null;return {id:poi.id,entityId:poi.id,label,description,secondary,kind:poi.kind,distance:length(sub(p.position,poi.position)),region:poi.region};}
export function contextAction(sim,id) {const p=hasPlayer(sim,id)?sim.players[id]:null;if(!p)return null;const ship=sim.departure?.flight.players[id];if(ship&&!departureActive(sim,id)&&ship.world==='little-world'&&length(sub(p.position,ship.position))<7)return {id:'departure-ship',kind:'departure',label:'Board Wayfarer',description:'Your craft is waiting where you landed.',distance:0};return [campContext(sim,id),boardContext(sim,id),...(p.sail?.active?[{id:'tool:sailboard',entityId:'tool:sailboard',kind:'board',label:'Leave board and swim',description:'You can climb back on, or pack it away from your backpack.',distance:100}]:[]),...sim.world.pois.filter(poi=>(poi.kind!=='secret'||chapterOneComplete(sim)||sim.secrets?.echoes?.includes(poi.region))&&length(sub(p.position,poi.position))<=INTERACTION_RANGE).map(poi=>actionFor(sim,p,poi))].filter(Boolean).sort((a,b)=>a.distance-b.distance)[0]??null;}
function checkAction(sim,id,actionId){if(!hasPlayer(sim,id))return {ok:false,message:'Explorer not in this expedition.'};if(typeof actionId!=='string'||!actionId||actionId.length>160)return {ok:false,message:'Invalid action.'};let actions=sim._actions.get(id);if(!actions){actions=new Set();sim._actions.set(id,actions);}if(actions.has(actionId))return {ok:false,message:'Action already received.',duplicate:true};actions.add(actionId);if(actions.size>1024)actions.delete(actions.values().next().value);return null;}
export function interact(sim,id,entityId,actionId) {const invalid=checkAction(sim,id,actionId);if(invalid)return invalid;if(typeof entityId==='string'&&entityId.startsWith('departure:'))return departureAction(sim,id,entityId);if(departureActive(sim,id))return {ok:false,message:'Use the cabin controls while travelling.'};if(typeof entityId==='string'&&(entityId.startsWith('tool:')||entityId.startsWith('camp:')||entityId.startsWith('sky:'))){const p=sim.players[id];if(entityId==='tool:sailboard')return boardAction(sim,p);if(entityId==='tool:sailboard-pack')return packBoard(sim,p);if(entityId==='tool:charm'&&p.sail?.active&&ownsTool(sim,'charm'))dismountBoard(p);if(entityId==='tool:stow'){p.scoping=false;return {ok:true,changed:true,kind:'tool',entityId:'stow'};}if(entityId==='tool:telescope'){if(!skyAvailable(sim,p))return {ok:false,message:'Earn the telescope, then use it on dry ground at night.'};p.scoping=true;}return entityId.startsWith('sky:')?traceStar(sim,p,entityId):expeditionAction(sim,p,entityId);}
 const journeyPerson=sim.world.pois.find(q=>q.id===entityId&&q.kind==='npc'),journeyDialogue=journeyPerson&&departureNpc(sim,journeyPerson);if(journeyDialogue){if(length(sub(sim.players[id].position,journeyPerson.position))>INTERACTION_RANGE)return {ok:false,message:'Move closer to talk.'};return {ok:true,changed:false,kind:'npc',entityId,message:journeyDialogue};}
 const observatoryId=typeof entityId==='string'?entityId.split(':')[0]:null,observatoryPoi=sim.world.pois.find(q=>q.id===observatoryId&&(observatorySite(q.id)||observatoryNpc(sim,q.id)));if(observatoryPoi)return observatoryAction(sim,sim.players[id],observatoryPoi,entityId.slice(observatoryId.length+1)||undefined);
 const heightId=typeof entityId==='string'?entityId.split(':')[0]:null,heightPoi=sim.world.pois.find(q=>q.id===heightId&&(q.kind==='heights'||heightsNpc(sim,q.id)));if(heightPoi)return heightsAction(sim,sim.players[id],heightPoi,entityId.split(':')[1]);
 const coastId=typeof entityId==='string'?entityId.split(':')[0]:null,coastPoi=sim.world.pois.find(q=>q.id===coastId&&(q.kind==='coastal'||coastalNpc(sim,q.id)));if(coastPoi)return coastalAction(sim,sim.players[id],coastPoi,entityId.split(':')[1]);
 const investigationId=typeof entityId==='string'?entityId.split(':')[0]:null;const investigationPoi=sim.world.pois.find(p=>p.kind==='investigation'&&p.id===investigationId);if(investigationPoi)return investigationAction(sim,sim.players[id],investigationPoi,entityId.split(':')[1]);
 const adjusting=typeof entityId==='string'&&entityId.endsWith(':adjust');const upgrading=typeof entityId==='string'&&entityId.endsWith(':upgrade');const baseId=upgrading?entityId.slice(0,-8):adjusting?entityId.slice(0,-7):entityId;const poi=sim.world.pois.find(p=>p.id===baseId);if(!poi||adjusting&&(poi.kind!=='resource'||!WORK_RECIPES[poi.region].target))return {ok:false,message:'Unknown place.'};const p=sim.players[id];if(length(sub(p.position,poi.position))>INTERACTION_RANGE)return {ok:false,message:'Move closer to interact.'};if(upgrading){const u=upgradeStatus(sim);if(!u||u.npc!==poi.id||!u.ready)return {ok:false,message:'Finish the keepers’ restoration work before building this wing.'};sim.wingTier=u.tier;return {ok:true,changed:true,kind:'upgrade',message:`${u.keeper}: ${u.tier===2?'Don’t lean back when the prop bites. Let the wing lift first. ':''}${WINGS[u.tier].name} is packed for everyone. Equip it from your backpack. ${u.benefit}`,entityId};}const b=BIOMES.find(b=>b.id===poi.region);let stage=sim.quests[poi.region],message='',changed=false;
 switch(poi.kind){
 case 'landscape':{if(!ownsTool(sim,'journal'))return {ok:false,message:'Meet Mira to begin your field journal.'};if(poi.region==='tideglass'&&!p.diving)return {ok:false,message:'Dive closer to see what lives here.'};if(poi.model==='lanternfish'&&p.lanternOn)return {ok:false,message:'Lower your lantern from the backpack. Watch how the little lights gather in the dark.'};if(!sim.observed.includes(poi.id)){sim.observed.push(poi.id);changed=true;}message=poi.description;break;}
 case 'flight-trail':case 'board-work':case 'channel-marker':case 'coast-watch':{const result=chapterActivity(sim,p,poi);return {...result,entityId:poi.id};}
 case 'npc':if(poi.id==='fernwood-npc'&&investigationInvitation(sim))return acceptSketch(sim);if(poi.id==='fernwood-npc'&&sim.investigation?.rubbing)return {ok:true,changed:false,kind:'investigation',entityId:'mira-sketch',evidence:'route-rubbing',message:"Mira: That cedar’s swallowed half that railing over forty years, and Rowan drew the bark exact. He didn’t copy this out of some old archive—he stood right there and mapped it fresh. Keep both sheets together. Show Nori—nobody knows that stretch of coast better."};if(stage===0){
  sim.quests[b.id]=1;
  if(b.id==='fernwood')for(const member of Object.values(sim.players))member.equippedTransport=TRANSPORTS[0].id;
  changed=true;message=STORY[b.id][0];}else if(stage===3){sim.quests[b.id]=4;changed=true;message=STORY[b.id][1];}else message=(b.id==='shell'&&stage===4?returnGreeting(sim,p):null)||`${b.npc}: ${questInfo(sim,b.id).text}`;break;
 case 'resource':{const recipe=WORK_RECIPES[b.id],w=sim.workProgress[poi.id];if(stage!==1||w.complete){message=stage===0?`Speak to ${b.npc} first.`:'This site is already restored.';break;}if(recipe.target){if(adjusting){w.setting=(w.setting+1)%4;changed=true;message=`${poi.name}: ${recipe.settings[w.setting]}. Clue: ${recipe.settings[recipe.target[poi.workIndex]]}.`;}else if(w.setting!==recipe.target[poi.workIndex])message=`The ${recipe.noun} will not lock. Turn it to ${recipe.settings[recipe.target[poi.workIndex]]}; it is currently ${recipe.settings[w.setting]}.`;else {w.complete=true;w.phase=1;changed=true;message=`${poi.name} aligned and locked.`;}}else{message=recipe.messages[w.phase];w.phase++;w.complete=w.phase===recipe.phases.length;changed=true;}
 if(w.complete){sim.collected.push(poi.id);sim.inventory[b.resource]=(sim.inventory[b.resource]||0)+1;const count=sim.world.resources.filter(r=>r.region===b.id&&sim.workProgress[r.id].complete).length;message+=` ${count}/3 sites restored.`;if(count===3){sim.quests[b.id]=2;message+=` Now restore ${b.landmark}.`;}}break;}
 case 'landmark':if(stage===2&&(sim.inventory[b.resource]||0)>=3){sim.inventory[b.resource]-=3;sim.quests[b.id]=3;sim.restored.push(poi.id);sim.unlocked.push(`${b.id}-shrine`);sim.gliderLevel=1+sim.restored.length;changed=true;message=`${b.landmark} restored! Waystone unlocked. Return to ${b.npc}.`;}else message=stage>=3?`${b.landmark} hums with new life.`:questInfo(sim,b.id).text;break;
 case 'shrine':message=sim.unlocked.includes(poi.id)?'Waystone awakened. Choose a restored destination on your map.':`This waystone will awaken when ${b.landmark} is restored.`;break;
 case 'building':message=`Field notes: ${questInfo(sim,b.id).text} The door remains open to all explorers.`;break;
 case 'cache':if(!hasPack(sim))return {ok:false,message:'Meet Mira in Fernwood before collecting supplies.'};if(!sim.collected.includes(poi.id)){sim.collected.push(poi.id);sim.inventory['Trail provisions']=(sim.inventory['Trail provisions']||0)+1;changed=true;message=poi.waterFeature?'Recovered trail provisions from the drifting crate. They are in your backpack.':'Found trail provisions. Wildlife will approach a well-stocked explorer.';}else message='The inscription reads: Every horizon is another beginning.';break;
 case 'specimen':{if(!ownsTool(sim,'journal'))return {ok:false,message:'Awaken the living field journal with Mira first.'};if(length(sub(p.position,poi.position))>3.2||poi.region==='tideglass'&&!p.diving)return {ok:false,message:'Approach the specimen to study it; reef colonies require diving.'};if(!sim.observed.includes(poi.id)){sim.observed.push(poi.id);changed=true;}message=`Field journal: ${poi.name}. ${poi.description}`;break;}
 case 'secret':{if(sim.investigation&&!sim.investigation.legacyFinale&&!sim.secrets?.echoes?.includes(poi.region))return {ok:false,message:'Follow the investigation in your journal to uncover this record.'};const reason=secretRequirement(sim,p,poi);if(reason)return {ok:false,message:reason};if(!sim.secrets.echoes.includes(b.id)){sim.secrets.echoes.push(b.id);changed=true;}message=SECRET_TEXT[b.id];if(b.id==='northlight'&&sim.secrets.echoes.length===7&&sim.secrets.constellations.length===3&&sim.investigation?.legacyFinale){changed=changed||!sim.secrets.planet;sim.secrets.planet=true;message+=' Your atlas resolves ASTER: an ocean planet beyond the pale moon. Coordinates preserved for a future expedition.';}else if(b.id==='northlight')message+=` Signal incomplete: ${sim.secrets.echoes.length}/7 records, ${sim.secrets.constellations.length}/3 constellations.`;break;}
 case 'observation':if(!sim.observed.includes(poi.id)){sim.observed.push(poi.id);changed=true;}message=poi.waterFeature?`Journal: reef fish recorded in ${b.name}. Watch the shoal weave above the seagrass.`:`Journal: ${b.animal} families recorded in ${b.name}. Keep a gentle distance and watch their paths.`;break;
 }
 if(!sim.discovered.includes(poi.id))sim.discovered.push(poi.id);sim.completed=chapterOneComplete(sim);return {ok:true,changed,message,description:message,entityId,kind:poi.kind,completed:sim.completed};
}
export function travel(sim,id,shrineId,actionId) {if(departureActive(sim,id))return {ok:false,message:'Return in your craft before using an Aven waystone.'};const invalid=checkAction(sim,id,actionId);if(invalid)return invalid;if(!sim.unlocked.includes(shrineId))return {ok:false,message:'Restore this waystone before travelling.'};const poi=sim.world.pois.find(p=>p.id===shrineId&&p.kind==='shrine');if(!poi)return {ok:false,message:'Unknown waystone.'};const p=sim.players[id];p.normal=offsetNormal(poi.normal,0,4);p.position=positionAt(p.normal,PLAYER_HEIGHT);p.heading=tangentBasis(p.normal).forward;p.velocity=[0,0,0];p.grounded=true;p.mode='walk';p.flight=newFlight();p.sail=newSail();p.diving=false;p.surfacing=false;sim._inputs.delete(id);return {ok:true,message:`Arrived at ${poi.name}.`};}
export function returnHome(sim,id,actionId) {if(departureActive(sim,id))return departureAction(sim,id,'departure:flight:return-to-berth');const invalid=checkAction(sim,id,actionId);if(invalid)return invalid;const p=sim.players[id];p.normal=normalize(sim.world.spawn);p.position=positionAt(p.normal,PLAYER_HEIGHT);p.velocity=[0,0,0];p.heading=tangentBasis(p.normal).forward;p.grounded=true;p.mode='walk';p.flight=newFlight();p.sail=newSail();p.diving=false;p.surfacing=false;sim._inputs.delete(id);return {ok:true,message:'Returned to Fernwood camp.'};}
export function getSnapshot(sim) {return clone({version:1,avenRadius:WORLD_RADIUS,departure:sim.departure||newDeparture(),landscapeVersion:1,epoch:sim.epoch,seed:sim.world.seed,time:sim.time,observatory:sim.observatory||newObservatory(),heights:sim.heights||newHeights(),coastal:sim.coastal||newCoastalInvestigation(),investigation:sim.investigation||newInvestigation(),chapterOne:sim.chapterOne||newChapterOne(),campRest:sim.campRest||null,secrets:sim.secrets,wingTier:sim.wingTier||0,wildlife:sim.wildlife,players:sim.players,quests:sim.quests,inventory:sim.inventory,workProgress:sim.workProgress,restored:sim.restored,unlocked:sim.unlocked,discovered:sim.discovered,collected:sim.collected,observed:sim.observed,completed:sim.completed,gliderLevel:sim.gliderLevel});}
export function validateSnapshot(s,world) {try{
 s=currentSurvey(s,world);
 if(s.landscapeVersion!==undefined&&s.landscapeVersion!==1)return false;
 if(!s||typeof s!=='object'||s.version!==1||typeof s.epoch!=='string'||s.epoch.length<1||s.epoch.length>160||s.seed!==world.seed||!Number.isFinite(s.time)||s.time<0||s.time>1e9)return false;
 if(!validDeparture(s.departure))return false;
 if(!validObservatory(s.observatory,s)||!validHeights(s.heights,s)||!validCoastal(s.coastal,s)||!validInvestigation(s.investigation,s)||!validCampRest(s.campRest)||!validChapterOne(s.chapterOne,s.quests))return false;
 if(!validSecrets(s.secrets,s.quests))return false;
 if(!record(s.players)||Object.keys(s.players).length>4)return false;
 for(const [id,p] of Object.entries(s.players)){if(!validSail(p.sail)||p.sail?.active&&(!hasSailboard(s)||p.mode!=='sail'||p.grounded||p.diving)||p.mode==='sail'&&!p.sail?.active)return false;if(['lanternOn','diving','scoping','surfacing'].some(k=>p[k]!==undefined&&typeof p[k]!=='boolean')||p.lanternOn&&!ownsTool(s,'lantern')||p.diving&&!ownsTool(s,'charm')||p.scoping&&!ownsTool(s,'telescope')||p.flightVisits!==undefined&&![0,1].includes(p.flightVisits)||p.camp!=null&&(!finiteVec(p.camp)||Math.abs(length(p.camp)-1)>.001||!ownsTool(s,'camp')))return false;if(p.equippedTransport!==undefined&&p.equippedTransport!=='trailwing'&&!ownsTransport(s,p.equippedTransport))return false;if(p.flight!==undefined&&(!validFlight(p.flight)||(p.flight.gear||0)>(s.wingTier||0)))return false;if(p.jumpAt!==undefined&&(!Number.isFinite(p.jumpAt)||p.jumpAt<0||p.jumpAt>s.time))return false;if(!id||id.length>128||['__proto__','constructor','prototype'].includes(id)||p.id!==id||!finiteVec(p.position)||!finiteVec(p.normal)||!finiteVec(p.velocity)||!finiteVec(p.heading)||length(p.position)<WORLD_RADIUS-70||length(p.position)>WORLD_RADIUS+300||Math.abs(length(p.normal)-1)>.01||Math.abs(length(p.heading)-1)>.02||Math.abs(dot(p.heading,p.normal))>.05||length(p.velocity)>100||dot(normalize(p.position),p.normal)<.999||typeof p.grounded!=='boolean'||!['walk','run','jump','swim','dive','glide','sail'].includes(p.mode))return false;}
 if(!record(s.quests)||Object.keys(s.quests).length!==7||BIOMES.some(b=>!Number.isInteger(s.quests[b.id])||s.quests[b.id]<0||s.quests[b.id]>4))return false;
 if(!validWingTier(s.wingTier??0,s.quests))return false;
 if(s.wildlife!==undefined&&!validWildlife(s.wildlife,world,s.time)){if(!(s.departure===undefined&&validWildlife(s.wildlife,world,s.time,samplePreDepartureSurface))&&!(s.landscapeVersion===undefined&&validWildlife(s.wildlife,world,s.time,samplePreLandscapeSurface))&&!(s.observatory===undefined&&validWildlife(s.wildlife,world,s.time,samplePreObservatorySurface))&&(s.chapterOne!==undefined||!validWildlife(s.wildlife,world,s.time,samplePreviousSurface)&&!(s.secrets===undefined&&validLegacyWildlife(s.wildlife,world,s.time))))return false;}
 const ids=new Set(world.pois.map(p=>p.id));for(const k of ['restored','unlocked','discovered','collected','observed']){if(!Array.isArray(s[k])||s[k].length>world.pois.length||new Set(s[k]).size!==s[k].length||s[k].some(id=>!ids.has(id)))return false;}
 if(s.restored.some(id=>!id.endsWith('-landmark'))||s.unlocked.some(id=>!id.endsWith('-shrine'))||s.collected.some(id=>!world.resources.some(r=>r.id===id)&&!id.endsWith('-cache'))||s.observed.some(id=>id!=='ridge-nest'&&!id.endsWith('-observation')&&!id.endsWith('-coast-watch')))return false;
 if(!record(s.inventory))return false;const inventoryNames=new Set([...BIOMES.map(b=>b.resource),'Trail provisions']);if(Object.entries(s.inventory).some(([k,v])=>!inventoryNames.has(k)||!Number.isInteger(v)||v<0||v>21))return false;
 if(!record(s.workProgress)||Object.keys(s.workProgress).length!==world.resources.length)return false;
 for(const r of world.resources){const w=s.workProgress[r.id],recipe=WORK_RECIPES[r.region],maxPhase=recipe.target?1:recipe.phases.length;if(!w||!Number.isInteger(w.phase)||w.phase<0||w.phase>maxPhase||!Number.isInteger(w.setting)||w.setting<0||w.setting>3||typeof w.complete!=='boolean'||w.complete!==(w.phase===maxPhase)||w.complete!==s.collected.includes(r.id)||(recipe.target&&w.complete&&w.setting!==recipe.target[r.workIndex]))return false;}
 for(const b of BIOMES){const stage=s.quests[b.id],sites=world.resources.filter(r=>r.region===b.id),done=sites.filter(r=>s.workProgress[r.id].complete).length;if(s.restored.includes(`${b.id}-landmark`)!==(stage>=3)||s.unlocked.includes(`${b.id}-shrine`)!==(stage>=3)||(stage>=2&&done!==3)||(stage===0&&sites.some(r=>s.workProgress[r.id].phase!==0||s.workProgress[r.id].setting!==0))||(stage===1&&done===3)||(s.inventory[b.resource]||0)!==(stage>=3?0:done))return false;}
 if((s.inventory['Trail provisions']||0)!==s.collected.filter(id=>id.endsWith('-cache')).length)return false;
 return s.completed===(s.chapterOne?chapterOneComplete(s):s.restored.length===7)&&s.gliderLevel===s.restored.length+1;
 }catch{return false;}}
export function applySnapshot(sim,snapshot) {try{snapshot=currentSurvey(snapshot,sim.world);}catch{return false;}if(!validateSnapshot(snapshot,sim.world))return false;const s=clone(snapshot);for(const k of ['epoch','time','players','quests','inventory','workProgress','restored','unlocked','discovered','collected','observed','completed','gliderLevel'])sim[k]=s[k];sim.departure=s.departure||newDeparture();recoverBerths(sim.departure.flight);sim.observatory=s.observatory||newObservatory();sim.heights=s.heights||newHeights();sim.coastal=s.coastal||newCoastalInvestigation();sim.investigation=migrateInvestigation(s);sim.chapterOne=s.chapterOne||newChapterOne();sim.completed=chapterOneComplete(sim);sim.campRest=s.campRest||null;sim.secrets=s.secrets||newSecrets();sim.wingTier=s.wingTier||0;sim.wildlife=s.wildlife||createWildlife(sim.world,s.time);if(s.secrets===undefined){for(const a of sim.world.animals)sim.wildlife[a.id].position=wildlifePosition(sim.wildlife[a.id].normal,a.kind);for(const p of Object.values(sim.players)){const floor=sampleSurface(p.normal);if(floor>sampleBaseSurface(p.normal)&&length(p.position)<WORLD_RADIUS+floor+PLAYER_HEIGHT)p.position=scale(p.normal,WORLD_RADIUS+floor+PLAYER_HEIGHT);}}if(s.chapterOne===undefined){for(const a of sim.world.animals){const w=sim.wildlife[a.id];w.position=wildlifePosition(w.normal,a.kind);}for(const p of Object.values(sim.players))restoreCoastalExplorer(p);}// Earlier builds equipped new arrivals with the starter wing. Keep the
 // position, but end any unearned flight and discard that default loadout.
 for(const p of Object.values(sim.players)){
  p.sail??=newSail();
  restoreBedrock(p);
  if(!hasPack(sim)){
   p.equippedTransport='none';
   if(p.mode==='glide')p.mode=p.grounded?'walk':'jump';
   p.flight=newFlight();
  }
 }
 if(s.departure===undefined||s.observatory===undefined||s.landscapeVersion===undefined){for(const a of sim.world.animals){const w=sim.wildlife[a.id];w.position=wildlifePosition(w.normal,a.kind);}for(const p of Object.values(sim.players))restoreCoastalExplorer(p);}sim.landscapeVersion=1;sim._wildlifeTick=Math.floor((s.time+1e-7)*10);sim._inputs.clear();sim._actions.clear();sim._accumulator=0;return true;}

function validLegacyWildlife(states,world,time){if(!states||typeof states!=='object')return false;const projected={};for(const a of world.animals){const state=states[a.id];if(!state||!finiteVec(state.normal)||!finiteVec(state.position))return false;const floor=sampleBaseSurface(state.normal),height=a.kind==='turtle'?Math.max(floor,WATER_LEVEL-.3):floor,expected=scale(state.normal,WORLD_RADIUS+height);if(length(sub(expected,state.position))>.05)return false;projected[a.id]={...state,position:wildlifePosition(state.normal,a.kind)};}return Object.keys(states).length===world.animals.length&&validWildlife(projected,world,time);}
// Persistent authoritative states are read without changing their path at render time.
export function sampleAnimals(sim){return sim.wildlife;}

export function equipTransport(sim,id,itemId,actionId){const invalid=checkAction(sim,id,actionId);if(invalid)return {...invalid,kind:'equip'};if(!ownsTransport(sim,itemId))return {ok:false,kind:'equip',message:'Earn this flight design from its keeper first.'};const p=sim.players[id];if(!p.grounded||p.flight?.phase!=='idle'&&p.flight?.phase!==undefined)return {ok:false,kind:'equip',message:'Land before changing your flight gear.'};const item=TRANSPORTS.find(x=>x.id===itemId),changed=p.equippedTransport!==itemId;p.equippedTransport=itemId;return {ok:true,changed,kind:'equip',entityId:itemId,message:itemId==='none'?'Flight gear stowed in your backpack.':`${item.name} equipped. Use the wing button to take off.`};}

// On loading an earlier coast, retain location and progress but lift any buried explorer.
function restoreBedrock(p){
 const feet=length(p.position)-WORLD_RADIUS-PLAYER_HEIGHT;
 if(p.camp&&rockBlocks(p.camp,sampleSurface(p.camp),3))p.camp=null;
 if(p.sail?.parked&&rockBlocks(p.sail.parked,0,4))p.sail.parked=p.sail.parkedHeading=null;
 // Resolve old expeditions once. A clear arch, a valid ledge, or a pilot
 // passing over a summit must retain their original height and heading.
 if(!rockBlocks(p.normal,feet,p.sail?.active?4:1.88,.015))return;
 const top=Math.max(sampleSurface(p.normal),stoneFloor(p.normal));
 p.position=scale(p.normal,WORLD_RADIUS+PLAYER_HEIGHT+Math.max(top,-.12));
 p.velocity=[0,0,0];p.grounded=top>=-1.2;
 p.mode=p.grounded?'walk':'swim';p.diving=p.surfacing=false;
 if(p.sail?.active)p.sail=newSail();
 if(p.flight?.phase&&p.flight.phase!=='idle')endFlight(p,'landed');
}
export function restoreCoastalExplorer(p){restoreBedrock(p);const floor=Math.max(p.diving?sampleSurface(p.normal):WATER_LEVEL-.12,sampleSurface(p.normal));if(length(p.position)<WORLD_RADIUS+floor+PLAYER_HEIGHT){p.position=scale(p.normal,WORLD_RADIUS+floor+PLAYER_HEIGHT);p.velocity=[0,0,0];}if(p.camp&&sampleSurface(p.camp)<.1)p.camp=null;p.sail??=newSail();return p;}
