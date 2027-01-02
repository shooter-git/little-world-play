import assert from 'node:assert/strict';
import {test} from 'node:test';
import {kit,wardrobe} from './atelier-kit.mjs';
import {installFlightVisual,updateFlightVisual} from '../src/flight/flight-visual.mjs';
import {installExplorerSkin,installPartySkin,updatePartySkin} from '../src/characters/explorer-skin.mjs';
import {installExplorerRoll,applyExplorerRoll} from '../src/characters/explorer-roll.mjs';
import {animateExplorer} from '../src/characters/explorer-animation.mjs';
import {Vector3,Matrix4} from '../vendor/three.module.min.js';
import {BIOMES,offsetNormal} from '../src/world/world-data.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';

function make(){
 const root=kit.getObjectByName('explorer').clone(true);
 const actor=installExplorerSkin({root,glider:root.getObjectByName('explorer-glider'),paraglider:root.getObjectByName('explorer-paraglider'),motor:root.getObjectByName('explorer-paramotor')});
 installExplorerRoll(actor);installFlightVisual(actor);installPartySkin(actor,wardrobe);
 for(const l of actor.rig.sides){
  const skin=actor.trim,joint=skin.skeleton.bones.indexOf(l.hand),ids=skin.geometry.attributes.skinIndex;
  let start=0;
  while(start<ids.count&&ids.getX(start)!==joint)start++;
  assert.ok(start<ids.count);
  const glove=wardrobe.getObjectByName('glove-'+(l.arm.position.x>0?'R':'L'));
  const first=start+glove.userData.regions.knuckle;
  l.thumbRings=[{skin,start:first-35,count:7,base:Array.from({length:28},(_,k)=>first+Math.floor(k/7)*63+7+k%7)}];
 }
 return actor;
}

const geometry=createTerrainGeometry();
geometry.computeBoundingSphere();
const ground=createTerrainContact(geometry);
const v=new Vector3();
for(const [index,x,y] of [[1,51,45],[5,45,27]]){
 const n=offsetNormal(BIOMES[index].normal,x,y),hit=ground.sample(n);
 const axis=new Vector3(...hit.normal),up=new Vector3(...n),at=new Vector3(...hit.position);
 const clearance=(mesh,i)=>mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).sub(at).dot(axis);
 const low=(mesh,start,count)=>{
  let h=Infinity;
  for(let i=start;i<start+count;i++)h=Math.min(h,clearance(mesh,i));
  return h;
 };
 for(const [yaw,hz,far] of [[0,60,false],[Math.PI,30,false],[Math.PI/2,120,false],[-Math.PI/2,60,true]]){
  test('Roll on '+BIOMES[index].id+' at '+hz+' Hz facing '+yaw+' with distant skin '+far,()=>{
   const a=make(),dt=1/hz;
   const forward=axis.clone().projectOnPlane(up).normalize().applyAxisAngle(up,yaw);
   const right=up.clone().cross(forward);
   a.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward));
   if(far)updatePartySkin(a,65,'performance',65);
   assert.equal(a.partySuit.low.visible,far);
   let plants=0,releases=0,rolls=0;
   for(let j=-hz/2;j<=hz;j++){
    const mode=j<-hz/3?'glide':j<0?'jump':'walk';
    const m={mode,speed:0,gear:0,verticalVelocity:j<0?-28:0,clearance:Math.max(0,-28*j*dt),jumpAge:.55+j*dt,ground,normal:n,heading:forward.toArray()};
    a.root.position.copy(at);
    if(j===-5)a.gait=yaw?1.6:0;
    updateFlightVisual(a,m,dt);
    animateExplorer(a,1+j*dt,0,mode,dt,0,1,m);
    applyExplorerRoll(a,ground);
    if(!a.rollRemaining)continue;
    a.root.position.addScaledVector(up,a.bodyOffset);
    a.root.updateMatrixWorld(true);
    const phase=1-a.rollRemaining/a.rollDuration;
    if(!far&&phase<.43){
     const plant=phase>=.175&&phase<=.215,release=phase>=.38;
     if(plant)plants++;
     if(release)releases++;
     for(const limb of a.rig.sides){
      const {skin,start,count,base}=limb.thumbRings[0];
      const pads=[low(skin,start,count),...[0,1,2,3].map(i=>low(skin,base[7*i]-7,63))];
      for(const [finger,h] of pads.entries()){
       const note='digit '+finger+' at '+phase+' clearance '+h;
       assert.ok(h>-.001,note);
       if(plant)assert.ok(h<.045,note);
       if(release)assert.ok(h>.1,note);
      }
     }
     const face=a.rig.face;
     assert.ok(low(face,0,face.geometry.attributes.position.count)>.045,'head '+phase);
    }
    if(j%Math.max(1,Math.round(hz/30)))continue;
    let lowest=Infinity;
    a.root.traverseVisible(mesh=>{
     const g=mesh.geometry;if(!mesh.isMesh||!g.attributes.position)return;
     const start=g.drawRange.start,end=Math.min(g.index?.count??g.attributes.position.count,start+g.drawRange.count);
     for(let i=start;i<end;i++)lowest=Math.min(lowest,clearance(mesh,g.index?g.index.getX(i):i));
    });
    assert.ok(Math.abs(lowest)<.004,'support at '+phase+' is '+lowest);
    rolls++;
   }
   assert.ok(rolls>24&&(far||plants&&releases));
   assert.equal(a.rollRemaining,0);
  });
 }
}
