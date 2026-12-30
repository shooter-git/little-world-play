import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Texture} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';
import {installExplorerSkin,installPartySkin} from '../src/characters/explorer-skin.mjs';

async function load(name){
 const bytes=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
}

test('Shoulder lining follows the collar on both sides without lifting the outer stitching',async()=>{
 const kit=new Group(),wardrobe=await load('expedition');
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,wardrobe);
 const actor=installExplorerSkin({root:kit.getObjectByName('explorer').clone(true)});
 installPartySkin(actor,wardrobe);
 for(const side of ['L','R'])for(const mesh of [actor.trim,actor.partySuit.low]){
  const close=mesh===actor.trim;
  const shape=(close?kit:wardrobe).getObjectByName(close?'mantle-'+side:'party-shoulder');
  const bones=mesh.skeleton.bones;
  const {skinIndex:id,skinWeight:w}=mesh.geometry.attributes;
  const arm=actor.root.getObjectByName('explorer-arm-'+side);
  const start=id.array.findIndex((k,i)=>i%4===0&&bones[k]===arm)/4;
  assert(start>=0);
  let peak=0;
  for(let j=0;j<shape.geometry.attributes.position.count;j++){
   const i=start+j;
   assert.equal(bones[id.getX(i)],arm);
   assert.equal(bones[id.getY(i)],actor.rig.chest);
   assert(Math.abs(w.getX(i)+w.getY(i)-1)<1e-6);
   if(close&&j>=shape.userData.regions.backstitch)assert.equal(w.getY(i),0);
   peak=Math.max(peak,w.getY(i));
  }
  assert(peak>.028&&peak<=.083);
 }
});

test('Forest and travel models retain their detail budgets in the offline archive',async()=>{
 const trees=await load('loam'),gear=await load('quiver');
 const tris=(root,name)=>root.getObjectByName(name).geometry.index.count/3;
 assert(tris(trees,'stump')+tris(trees,'splinter')<=8200);
 assert(tris(gear,'trailwing')<=3100);
 assert(tris(gear,'trailwing-far')<=800);
});
