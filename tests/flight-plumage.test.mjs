import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {ALPENGLOW} from '../src/story/chapter-two/heights/alpenglow-art.mjs';
import {createTerrainGeometry} from '../src/world/terrain/terrain-geometry.mjs';
import {createTerrainContact} from '../src/world/terrain/terrain-contact.mjs';
import {LANDSCAPE_SITES} from '../src/world/terrain/living-landscape.mjs';
import {cloudpetrels} from '../src/world/terrain/cloudpetrel.mjs';

test('Highland birds tuck their primaries, perch, and break away from approaching visitors',async()=>{
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const file=key=>readFile(new URL('../assets/'+key+'.task',import.meta.url));
 const raw=await file('living-high-mountain-v3'),stream=gunzipSync(await file('stream/'+ALPENGLOW));
 const parse=async b=>(await loader.parseAsync(Uint8Array.from(b).buffer,'')).scene;
 const a=await parse(raw),c=await parse(stream);
 const terrain=createTerrainGeometry();terrain.computeBoundingSphere();
 const g=createTerrainContact(terrain),n=LANDSCAPE_SITES.find(s=>s.model==='petrel').normal;
 const pl={position:g.sample(n).position,velocity:[0,0,0]},guest={...pl,velocity:[3,0,0]};
 const flock=cloudpetrels(n,g),three=flock.birds.slice(0,3);
 const clearance=v=>v.length()-g.radiusAt(v.clone().normalize().toArray());
 for(let j=0;j<=240;j++)flock.update(477+j/30,pl,{pl},false);
 // Run beyond the slowest bird's full circuit, including the seam.
 const circuit=cloudpetrels(n,g);
 for(let j=0;j<=600;j++){
  const last=circuit.birds.map(r=>r.pos.clone());
  circuit.update(j/30,guest,{guest},false);
  if(j)for(const bird of circuit.birds){
   const travel=bird.pos.clone().sub(last[bird.i]);
   assert.ok(bird.axis.dot(travel.normalize())>.985,'Nose must follow the curve through the bottom turn');
  }
 }
 const toes=new T.Vector3();
 for(const suffix of ['','-outer']){
  for(const part of ['','-wing-1','-wing--1']){
   const key='summit-petrel'+part+suffix;
   const full=a.getObjectByName(key).geometry,compressed=c.getObjectByName(key).geometry;
   for(const attr of ['position','color',...(part?['_roost']:[])])
    assert.deepEqual(compressed.attributes[attr].array,full.attributes[attr].array);
   if(!suffix)assert.ok(full.index.count>a.getObjectByName(key+'-outer').geometry.index.count);
   const {position,color,_roost}=compressed.attributes;
   for(const bird of three){
    assert.equal(bird.phase,'rest');
    const contact=new Set();
    for(let j=0;j<position.count;j++){
     toes.fromBufferAttribute(position,j);
     if(part)toes.set(Math.sign(toes.x)*_roost.getX(j)*.34,_roost.getY(j)*.54-.24,_roost.getZ(j)*1.02-.7);
     const {x,z}=toes,h=clearance(toes.applyMatrix4(bird.matrix));
     assert.ok(h>=(part?.04:-.003),key+' clearance '+h);
     if(!part&&color.getW(j)>.55&&h<.003){
      const toe=z<-.057?'rear':z>.084?'middle':z>.06?(Math.abs(x)<.085?'inside':'outside'):null;
      if(toe)contact.add((x<0?'left':'right')+toe);
     }
    }
    if(!part)assert.equal(contact.size,suffix?6:8,[...contact].join(','));
   }
  }
 }
 for(let i=0;i<24;i++){
  const F=cloudpetrels(n,g);
  const start=470+i*.67,alarm=i%3?270:100;
  for(let j=0;j<440;j++){
   const axes=F.birds.map(r=>r.axis.clone());
   F.update(start+j/30,pl,j>=alarm?{pl,guest}:{pl},false);
   if(!j)continue;
   for(const bird of F.birds.slice(0,3)){
    if(j===alarm&&alarm===270)assert.equal(bird.phase,'rise');
    assert.ok(axes[bird.i].dot(bird.axis)>.988);
    assert.ok(clearance(bird.pos)>.12);
    const angle=bird.beat*(Math.sin(bird.clock-.91)+.22)+bird.clear*.552;
    for(const side of [-1,1]){
     const tip=new T.Vector3(side*(.12+1.01*Math.cos(angle)),.03+Math.sin(angle),-.36);
     tip.lerp(new T.Vector3(.05*side,.12,-.58),bird.fold);
     assert.ok(clearance(tip.applyMatrix4(bird.matrix))>.01);
    }
   }
  }
 }
 flock.update(486,pl,{pl},true);
 const still=flock.birds.map(r=>r.matrix.clone());
 flock.update(488,pl,{pl,guest},true);
 flock.birds.forEach((r,i)=>{assert.ok(r.matrix.elements.every((v,k)=>Math.abs(v-still[i].elements[k])<1e-10));assert.equal(r.beat,0)});
 terrain.dispose();
});
