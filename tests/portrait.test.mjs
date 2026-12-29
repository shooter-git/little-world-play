import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Texture,Vector3} from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {installActorArt} from '../src/characters/actor-art.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';

test('Each portrait closes both eyelids on the authored arc',async()=>{
 const load=async name=>{
  const bytes=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
  return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
 };
 const kit=new Group();
 installActorArt(kit,await load('actor-kit'),new Texture());
 dressCast(kit,await load('expedition'));
 const guides=kit.children.filter(o=>o.name.startsWith('npc-')&&o.getObjectByName('keeper-pivot'));
 assert.equal(guides.length,7);
 const v=new Vector3();
 for(const model of guides){
  const eyes=model.getObjectByName('blink').clone(),r=eyes.userData.regions;
  const p=eyes.geometry.attributes.position;
  const width=r.hazel===0?.035:.034;
  for(const side of [-1,1]){
   const mid=r['lash'+side]+17;
   for(let j=0;j<17;j++){
    const k=mid+j,u=(Math.abs(p.getX(k))-.055)/width;
    const y=-.003-.0035*Math.max(0,1-u*u)+.001*u;
    for(const t of [0,.25,.5,.75,1]){
     eyes.morphTargetInfluences[1]=t;
     eyes.getVertexPosition(k,v);
     assert(Math.abs(v.y-((1-t)*p.getY(k)+t*y))<1e-6);
    }
   }
  }
 }
});
