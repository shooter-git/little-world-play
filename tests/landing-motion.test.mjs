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
