import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {flightCases} from '../src/flight/quiver.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three.module.min.js';
import {kit,wardrobe} from './atelier-kit.mjs';
import {installFlightVisual,updateFlightVisual} from '../src/flight/flight-visual.mjs';
import {installExplorerSkin,installPartySkin} from '../src/characters/explorer-skin.mjs';
import {installExplorerRoll,applyExplorerRoll} from '../src/characters/explorer-roll.mjs';
import {animateExplorer} from '../src/characters/explorer-animation.mjs';

function make(){
 const root=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root,glider:root.getObjectByName('explorer-glider'),paraglider:root.getObjectByName('explorer-paraglider'),motor:root.getObjectByName('explorer-paramotor')});
 installExplorerRoll(actor);installFlightVisual(actor);installPartySkin(actor,wardrobe);
 root.position.set(80,-230,52);
 root.quaternion.setFromUnitVectors(new Vector3(0,1,0),root.position.clone().normalize());
 for(const l of actor.rig.sides){
  // Inspect each finger on the near glove independently.
  const skin=actor.trim,ids=skin.geometry.attributes.skinIndex,joint=skin.skeleton.bones.indexOf(l.hand);
  let start=0;
  while(start<ids.count&&ids.getX(start)!==joint)start++;
  assert(start<ids.count);
  const name='glove-'+(l.arm.position.x>0?'R':'L');
  const knuckle=start+wardrobe.getObjectByName(name).userData.regions.knuckle;
  l.digits={skin,knuckle};
 }
 return actor;
}

function replay(hz,gait,props={},interrupt=false){
 const a=make(),dt=1/hz,rows=[];
 a.root.quaternion.identity();
 let strikes=0;
 for(let j=-hz;j<=hz;j++){
  if(j===-Math.floor(hz/2))a.gait=gait;
  const mode=j< -hz/2?'glide':j<0?'jump':interrupt&&j>=hz*.28?'glide':'walk';
  const m={mode,speed:5,gear:0,clearance:j<0?-j*24*dt:0,verticalVelocity:j<0?-24:0,
   jumpAge:.5+j*dt,onLandingRoll:()=>strikes++,...props};
  a.root.position.set(0,0,0);
  updateFlightVisual(a,m,dt);
  animateExplorer(a,1+j*dt,m.speed,mode,dt,0,1,m);
  applyExplorerRoll(a);
  a.root.position.y=a.bodyOffset;
  a.root.updateMatrixWorld(true);
  const phase=a.rollRemaining>0?1-a.rollRemaining/a.rollDuration:0;
  const row={pitch:a.dropPitch,bank:a.dropBank,travel:a.rollPivot.position.z,legs:a.rig.sides.map(l=>l.knee.rotation.x),j,mode,phase,y:a.bodyOffset,angle:a.rollAngle,side:a.rollSide,age:a.dropAge,
   spread:a.rig.sides.map(l=>Math.abs(l.arm.rotation.z)),head:a.rig.head.rotation.x};
  if(phase>0&&phase<.43){
   const v=new Vector3();
   function low(mesh,start,count){
    let h=Infinity;
    for(let i=start;i<start+count;i++)h=Math.min(h,mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y);
    return h;
   }
   row.brim=low(a.rig.face,0,a.rig.face.geometry.attributes.position.count);
   row.hands=a.rig.sides.map(l=>{
    const {skin,knuckle}=l.digits;
    // Four separate sculpted tubes, 9 rings of 7, and the thumb pad.
    return [low(skin,knuckle-35,7),...[0,1,2,3].map(i=>low(skin,knuckle+63*i,63))];
   });
  }
  rows.push(row);
 }
 assert.equal(strikes,1);
 return rows;
}
for(const hz of [30,60,120])for(const gait of [0,1.6]){
 test('Folded wing, glove contact, head clearance and stride at '+hz+' Hz, gait '+gait,()=>{
  const rows=replay(hz,gait);
  const turn=rows.filter(r=>r.phase);
  assert.equal(turn[0].side,gait?-1:1);
  assert.ok(turn.every(r=>r.y<.10&&r.y>-.65));
  const plant=turn.filter(r=>r.phase>=.175&&r.phase<=.215);
  assert.ok(plant.length);
  for(const r of turn.filter(r=>r.hands)){
   assert.ok(r.brim>.045,'head clearance '+r.brim+' at '+r.phase);
   for(const [h,pads] of r.hands.entries())for(const [finger,y] of pads.entries()){
    const note='hand '+h+' digit '+finger+' at '+r.phase+' is '+y;
    assert.ok(y>-.001,note);
    if(plant.includes(r))assert.ok(y<.045,note);
    if(r.phase>=.38)assert.ok(y>.1,note);
   }
  }
  assert.equal(rows.at(-1).angle,0);
 });
}
test('Long drop responds to air, folds before contact, cancels on redeployment',()=>{
 const rows=replay(60,0,{},true),thin=replay(60,0,{lowGravity:true,airDensity:.15},true);
 const at=j=>rows.find(r=>r.j===j);
 assert.ok(at(-15).spread.every(z=>z>.85));
 assert.ok(thin.find(r=>r.j===-15).spread.every(z=>z<.75));
 assert.ok(at(-1).spread.every(z=>z<.65));
 assert.ok(rows.filter(r=>r.j>=17).every(r=>!r.angle&&!r.phase&&!r.age));
});
test('Reduced motion absorbs a hard landing once without inverting',()=>{
 const rows=replay(60,1.6,{reducedMotion:true});
 assert.ok(rows.every(r=>!r.angle&&!r.phase));
 const bottom=Math.min(...rows.filter(r=>r.j>=0).map(r=>r.y));
 assert.ok(bottom<-.13&&bottom>-.20&&rows.at(-1).y>bottom+.075);
});
for(const hz of [30,60,120])test('Hands-off descent balances in dense air and gathers before the plant at '+hz+' Hz',()=>{
 const still={speed:0,verticalVelocity:-33};
 const rows=replay(hz,0,still),thin=replay(hz,0,{...still,lowGravity:true,airDensity:.15});
 const at=Math.round(hz*.25),wide=rows.find(r=>r.j===-at),narrow=thin.find(r=>r.j===-at);
 assert.ok(Math.max(...wide.spread)>1.1&&Math.min(...wide.spread)>.53);
 assert.ok(Math.max(...narrow.spread)<.65);
 assert.ok(rows.find(r=>r.j===-1).spread.every(v=>v<.87));
 const plant=rows.filter(r=>r.phase>=.175&&r.phase<=.215);
 assert.ok(plant.length>0);
 for(const row of plant){
  assert.ok(row.brim>.045);
  assert.ok(row.hands.flat().every(y=>y>-.001&&y<.045));
 }
 assert.ok(rows.filter(r=>r.hands&&r.phase>=.38).every(r=>r.hands.flat().every(y=>y>.1)));
});

for(const hz of [30,60,120])test('Feet reach first, load builds on the ground, then momentum carries a single roll at '+hz+' Hz',()=>{
 const rows=replay(hz,0,{speed:0});
 const at=j=>rows.find(r=>r.j===j);
 const early=at(-Math.round(.35*hz));
 assert.ok(early.pitch>.17&&Math.abs(early.bank)>.02);
 const strike=at(0),loaded=at(Math.round(.085*hz));
 assert.ok(at(-1).legs.every(k=>k<1.2));
 assert.ok(loaded.y<strike.y-.2,'absorb impact after touchdown');
 assert.ok(loaded.legs.every(k=>k>2));
 assert.ok(rows.filter(r=>r.phase).every(r=>r.bank===0&&r.pitch===0));
 assert.ok(strike.travel<-.1&&at(Math.round(.45*hz)).travel>.1);
 assert.equal(rows.at(-1).travel,0);
});

test('Dropping past a ledge animates both legs and the torso without requiring a wing',()=>{
 const a=make(),dt=1/60;
 const track=[[],[]];
 for(let i=0;i<105;i++){
  const mode=i?'jump':'walk',m={mode,speed:3,gear:0,verticalVelocity:-27*i*dt,clearance:60-13.5*(i*dt)**2,jumpAge:2+i*dt};
  updateFlightVisual(a,m,dt);animateExplorer(a,i*dt,3,mode,dt,0,1,m);applyExplorerRoll(a);
  if(i>48)for(let k=0;k<2;k++)track[k].push(a.rig.sides[k].knee.rotation.x);
 }
 assert.ok(a.dropPitch>.08);
 for(const leg of track)assert.ok(Math.max(...leg)-Math.min(...leg)>.2);
 assert.equal(a.flightFall,false);
 for(const mode of ['swim','walk']){
  const m={mode,teleported:true};
  updateFlightVisual(a,m,dt);animateExplorer(a,2,0,mode,dt,0,1,m);applyExplorerRoll(a);
  assert.equal(a.dropPitch,0);assert.equal(a.dropBank,0);assert.equal(a.rollPivot.position.z,0);
 }
});

// Use the dressed arm, glove and stowed case. Checking only the lowest
// point anywhere on the model misses an entire turn on the fingertips.
test('Weight passes from palm to upper arm, then the folded case and boot',async()=>{
 const bytes=await readFile(new URL('../assets/quiver.task',import.meta.url));
 const model=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 const cases=flightCases({loadAsync:async()=>model});
 try{
  await cases.request();
  for(const [gear,id] of ['trailwing','canopywing','sunspindle'].entries()){
   const sim={quests:{fernwood:1},wingTier:2,players:[{equippedTransport:id}]};
   for(const gait of [0,1.6]){
    const a=make(),v=new Vector3(),dt=1/60;
    a.root.quaternion.identity();
    const index=gait?0:1;
    const l=a.rig.sides[index];
    const sleeve=a.rollSupport.find(o=>o.mesh.skeleton?.bones[0]===l.arm).mesh;
    const glove=a.trim;
    const knuckle=glove.skeleton.bones.indexOf(l.knuckle);
    const boot=glove.skeleton.bones.indexOf(l.ankle);
    const floor=(mesh,joint)=>{
     const {skinIndex,position}=mesh.geometry.attributes;
     let y=Infinity;
     for(let i=0;i<position.count;i++){
      if(joint!==undefined&&skinIndex.getX(i)!==joint)continue;
      y=Math.min(y,mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y);
     }
     return y;
    };
    let shoulder=0,seat=0,step=0,peak=-1;
    for(let j=-45;j<=29;j++){
     if(j===-30)a.gait=gait;
     const mode=j< -30?'glide':j<0?'jump':'walk';
     const m={mode,gear,speed:5,clearance:Math.max(0,-j*dt*30),verticalVelocity:j<0?-30:0,jumpAge:.5+j*dt};
     a.root.position.set(0,0,0);
     updateFlightVisual(a,m,dt);animateExplorer(a,1+j*dt,5,mode,dt,gear,1,m);
     cases.update(a,sim,0,false);applyExplorerRoll(a);
     if(j<11)continue;
     assert(a.flightCase?.visible&&a.flightCase.caseId===id);
     a.root.position.y=a.bodyOffset;a.root.updateMatrixWorld(true);
     if(j<=17){
      peak=Math.max(peak,a.bodyOffset);
      if(floor(sleeve,0)<.005&&floor(glove,knuckle)>.03)shoulder++;
     }
     if(j>=17&&j<=23&&Math.abs(floor(a.flightCase))<.003)seat++;
     if(j>=23&&j<=27&&Math.abs(floor(glove,boot))<.003)step++;
    }
    const note=id+' lead '+gait+' shoulder '+shoulder+' case '+seat+' boot '+step+' peak '+peak;
    assert.ok(shoulder>=2&&seat>=3&&step>=3&&peak<-.015,note);
   }
  }
 }finally{cases.dispose()}
});

// The air check should follow the leading foot on both sides of the rig.
// At the edge the arms used to return to rest before drag took over.
for(const hz of [30,60,120])test('The explorer catches his balance through the whole descent at '+hz+' Hz',()=>{
 const dt=1/hz;
 for(const wing of [false,true])for(const gait of [0,1.6]){
  const a=make(),speed=wing?0:5;
  const rows=[];
  for(let i=-Math.ceil(hz/4);i<=hz*.62;i++){
   const t=i*dt,mode=i<=0?(wing?'glide':'walk'):'jump';
   const m={mode,speed,gear:0,jumpAge:.4+t,verticalVelocity:i<=0?0:-(wing?3:0)-27*t,
    clearance:(wing?42-3*t:16)-13.5*t*t};
   if(i===1)a.gait=gait;
   updateFlightVisual(a,m,dt);animateExplorer(a,t+2,speed,mode,dt,0,1,m);applyExplorerRoll(a);
   if(t<.18)continue;
   const [l,r]=a.rig.sides,extent=Math.max(Math.abs(l.arm.rotation.z),Math.abs(r.arm.rotation.z));
   rows.push({t,extent,chin:a.rig.head.rotation.x,legs:[l.knee.rotation.x,r.knee.rotation.x]});
  }
  assert.ok(rows.every(r=>r.extent>.68),'do not drop both hands between recoil and the catch');
  for(let side=0;side<2;side++){
   const bend=rows.map(r=>r.legs[side]);
   assert.ok(Math.max(...bend)-Math.min(...bend)>.22,'each knee changes shape');
  }
  if(!wing)assert.ok(Math.max(...rows.map(r=>r.chin))>.36,'look down before reaching with a boot');
 }
});

// A long descent has time for a second balance correction. Exercise the
// actual rig at different frame rates, including stepping off with no wing.
for(const hz of [30,60,120])test('Long falls transfer the weight across the body at '+hz+' Hz',()=>{
 for(const wing of [true,false])for(const gait of [0,1.6])for(const airDensity of [1,.15]){
  const a=make(),dt=1/hz,samples=[];
  for(let i=-Math.ceil(hz/4);i<=hz*1.38;i++){
   const t=i*dt,mode=i<=0?(wing?'glide':'walk'):'jump';
   const m={mode,speed:wing?0:5,gear:0,jumpAge:.4+t,airDensity,
    verticalVelocity:i<=0?0:-(wing?3:0)-27*t,clearance:42-(wing?3:0)*t-13.5*t*t};
   if(i===1)a.gait=gait;
   updateFlightVisual(a,m,dt);
   animateExplorer(a,t+2,m.speed,mode,dt,0,1,m);applyExplorerRoll(a);
   if(t>=.68)samples.push([a.dropBank,...a.rig.sides.map(l=>l.knee.rotation.x),...a.rig.sides.map(l=>l.elbow.rotation.x)]);
  }
  const bank=samples.map(s=>s[0]);
  if(airDensity===1){
   assert.ok(Math.min(...bank)<-.15&&Math.max(...bank)>.15,'catch air with both sides');
   for(let j=1;j<5;j++){
    const angles=samples.map(s=>s[j]);
    assert.ok(Math.max(...angles)-Math.min(...angles)>.2,'knees and elbows follow the turn');
   }
  }else assert.ok(bank.every(v=>Math.abs(v)<.08),'thin air should barely move the shoulders');
 }
});

// A tall drop should have a distinct belly-down phase. It must unwind
// before ground contact even if the player only has time for a short fall.
for(const hz of [30,60,120])test('Diving posture and boot recovery at '+hz+' Hz',()=>{
 for(const [height,airDensity,reducedMotion] of [[42,1,false],[4,1,false],[42,.15,false],[42,1,true]]){
  const a=make(),dt=1/hz;
  let peak=0,finish=0,spotted=false;
  for(let i=-Math.ceil(hz/4);i<=2*hz;i++){
   const t=i*dt,mode=i<=0?'glide':'jump';
   const clearance=height-3*t-13.5*t*t;
   if(clearance<=0)break;
   const m={mode,speed:0,gear:0,jumpAge:.4+t,airDensity,reducedMotion,
    verticalVelocity:i<=0?0:-3-27*t,clearance};
   updateFlightVisual(a,m,dt);animateExplorer(a,t+2,0,mode,dt,0,1,m);applyExplorerRoll(a);
   peak=Math.max(peak,a.dropPitch);
   finish=a.dropPitch;
   if(clearance<4&&a.rig.sides.every(l=>l.knee.rotation.x<1.25))spotted=true;
  }
  if(reducedMotion)assert.equal(peak,0);
  else if(height===42&&airDensity===1){
   assert.ok(peak>1,'hips never tip into the fall');
   assert.ok(spotted,'boots never come down');
  }else assert.ok(peak<.35,'too little time or air for a dive');
  assert.ok(finish<.05,'still pitched at impact');
 }
});

test('Palm transfer stays low and the planted foot takes the weight before standing',()=>{
 for(const gait of [0,1.6]){
  const rows=replay(60,gait,{speed:0});
  const at=j=>rows.find(r=>r.j===j).y;
  assert.ok(at(12)-at(9)<.29,'vaulting on the hands');
  assert.ok(at(42)<-.20,'popped upright on the first step');
  assert.ok(at(55)>-.02,'failed to settle');
 }
});
