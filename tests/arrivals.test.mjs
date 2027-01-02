import test from 'node:test';
import assert from 'node:assert/strict';
import {createGroundCover} from '../src/world/terrain/ground-cover.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import {scatterHabitat} from '../src/world/aven-habitat.mjs';
import {createSimulation,addPlayer,travel,returnHome} from '../src/core/simulation.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
const buf=await readFile(new URL('../assets/herbarium.task',import.meta.url));
const kit=(await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene;
const world=createWorldData();scatterHabitat(world);
const s=createSimulation(world);addPlayer(s,'a');
const geometry=createTerrainGeometry();geometry.computeBoundingSphere();
const ground=createTerrainContact(geometry);
const make=()=>createGroundCover(new T.Scene(),world,new T.Texture(),ground,null,{kit,sheet:new T.Texture()},undefined,true);
const camp=new T.Vector3().fromArray(s.players.a.position);
const stops=[];
for(const name of ['clover','fernwood','northlight','tideglass','sunstone','shell','ember','home']){
 const id=name+'-shrine';
 if(name!=='home'&&!s.unlocked.includes(id))s.unlocked.push(id);
 const action=name==='home'?returnHome(s,'a','home'):travel(s,'a',id,'visit-'+name);
 assert.ok(action.ok,action.message);
 stops.push([name,new T.Vector3().fromArray(s.players.a.position)]);
}

function snapshot(cover,eye){
 const rows=[],tmp=new T.Vector3();
 cover.group.traverseVisible(mesh=>{
  if(!mesh.isInstancedMesh)return;
  for(let n=0;n<mesh.count;n++){
   const a=mesh.instanceMatrix.array;
   if(eye&&tmp.fromArray(a,n*16+12).distanceTo(eye)>=12)continue;
   rows.push(mesh.name+' '+a.subarray(n*16,n*16+16).join(','));
  }
 });
 return rows.sort();
}
function checkSame(cover,reference,where){
 const rows=snapshot(cover),expected=snapshot(reference);
 assert.equal(rows.length,expected.length,where);
 for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],where+' instance '+i);
}

test('Travel grows from the landing site and converges to the full deterministic window',()=>{
 const cover=make(),reference=make();
 for(const c of [cover,reference])c.setDensity(.4);
 cover.prepare(camp);
 for(const [name,eye] of stops){
  reference.prepare(eye);
  for(let tick=1;tick<=65;tick++){
   cover.update(eye,tick/30,.27,0);
   reference.update(eye,tick/30,.27,0);
   if(tick===3){
    const nearby=snapshot(cover,eye);
    assert.ok(nearby.length>0,name+' still bare');
    const target=new Set(snapshot(reference,eye));
    for(const instance of nearby)assert.ok(target.has(instance),name+' misplaced instance');
   }
  }
  checkSame(cover,reference,name);
 }
});

test('Returning to a partial patch finishes the window after a one-update detour',()=>{
 const cover=make(),reference=make();
 const first=stops[1][1],second=stops[4][1];
 cover.prepare(camp);
 reference.prepare(first);
 for(let tick=1;tick<=75;tick++){
  cover.update(tick===5?second:first,tick/30,.27,0);
  reference.update(first,tick/30,.27,0);
 }
 checkSame(cover,reference,'interrupted arrival');
});
