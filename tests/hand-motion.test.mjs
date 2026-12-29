import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Texture,Vector3} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {animateGuide,installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';
import {wristCount} from '../src/characters/atelier-motion.mjs';

test('Greetings keep both hands attached and reset each finger independently',async()=>{
 const load=async name=>{
  const bytes=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
  return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
 };
 const kit=new Group(),view=new Vector3(0,1,3);
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,await load('expedition'));
 const guides=kit.children.filter(o=>o.name.startsWith('npc-')&&o.getObjectByName('keeper-pivot'));
 assert.equal(guides.length,7);
 for(const model of guides){
  const root=model.clone(true);
  const hand=root.getObjectByProperty('name',model.name+'-elbow-R').children.find(o=>o.userData.regions?.finger0);
  const r=hand.userData.regions;
  // Start a greeting, then remain inside greeting hysteresis but outside
  // the close resting gesture range so we can inspect its release alone.
  const waiting=view.clone().setLength(9.5);
  const last=[];
  for(let i=0;i<60;i++){
   animateGuide(root,i/30,i?waiting:view,1/30);
   root.updateMatrixWorld(true);
   const {right,left}=root.userData.guideRig;
   assert.equal(right.length,wristCount);
   assert(left.slice(3).every(x=>x===0));
   if(i===20)assert(new Set(right.slice(3)).size>=4);
   for(let d=0;d<5;d++){
    const point=hand.getVertexPosition(d===4?r.thumb+35:r.finger0+24*d+18,new Vector3()).applyMatrix4(hand.matrixWorld);
    if(last[d])assert(point.distanceTo(last[d])<.19);
    last[d]=point;
   }
  }
  const g=root.userData.guideRig;
  assert(g.right.slice(1).every(x=>x===0));
  assert.equal(g.wave,0);
  let flex=0;
  for(let i=0;i<210;i++){
   animateGuide(root,2+i/30,view,1/30);
   assert.equal(g.wave,0);
   for(const fingers of [g.left,g.right]){
    assert(fingers.every(Number.isFinite));
    flex=Math.max(flex,...fingers.slice(3).map(Math.abs));
   }
  }
  if(g.tie!==undefined)assert(flex>.01,model.name);
  animateGuide(root,9,waiting,1/30);
  for(const fingers of [g.left,g.right])assert(fingers.slice(1).every(x=>x===0));
  g.wave=.9;
  animateGuide(root,9.1,view,1/30,true);
  assert(g.right.slice(1).every(x=>x===0));
 }
});
