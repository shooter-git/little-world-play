import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {ShaderLib,Texture} from '../vendor/three.module.min.js';
import {GARDEN} from '../src/art/garden-art.mjs';
import {finishGarden,gardenDistance} from '../src/story/chapter-one/fernwood/heartwood.mjs';
const read=name=>readFile(new URL('../assets/'+name,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function open(name){
 const b=name.startsWith('stream/')?gunzipSync(await read(name)):await read(name);
 return (await loader.parseAsync(Uint8Array.from(b).buffer,'')).scene;
}

test('The cloth stays inside the reserved UV strip on both transports',async()=>{
 const sheet=await read('stream/'+GARDEN.neroli+'.webp');
 assert.equal(createHash('sha256').update(sheet).digest('hex').slice(0,16),GARDEN.neroli);
 assert.ok(sheet.length<29000);
 for(const path of ['crowns.task','stream/'+GARDEN.crowns+'.task']){
  const crown=(await open(path)).getObjectByName('crown-fernwood');
  const {index,attributes:{position:p,uv}}=crown.geometry;
  let sleeve=0,cloth=0;
  for(let i=0;i<p.count;i++){
   if(uv.getX(i)<=.9815)continue;
   cloth++;
   const reach=Math.max(0,(uv.getX(i)-.982)/.017);
   if(!reach){
    sleeve++;
    assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=.03);
   }
   assert.ok(Math.abs(p.getX(i)-(.029+1.702*reach))<.001);
   assert.ok(p.getY(i)>7.3&&p.getY(i)<8.56);
  }
  assert.equal(sleeve,7);
  assert.equal(cloth,119);
  assert.ok(index.count/3<=960);
  for(let i=0;i<index.count;i+=3){
   const n=[0,1,2].filter(j=>uv.getX(index.getX(i+j))>.9815).length;
   assert.ok(n===0||n===3);
  }
 }
});

test('Both wind passes keep the same sleeve fixed. Missing embroidery uses the authored colours',async()=>{
 const model=(await open('landmarks.task')).getObjectByName('conservatory');
 const crown=(await open('crowns.task')).getObjectByName('crown-fernwood');
 model.add(crown);
 const atlas=new Texture();
 for(const cloth of [null,new Texture()]){
  finishGarden(model,atlas,atlas,atlas,cloth);
  gardenDistance(model)(12,'balanced',0);
  const surface={...ShaderLib.standard,uniforms:{}},shadow={...ShaderLib.depth,uniforms:{}};
  crown.material.onBeforeCompile(surface);
  crown.customDepthMaterial.onBeforeCompile(shadow);
  assert.equal(surface.uniforms.natureTime,shadow.uniforms.natureTime);
  assert.equal(surface.uniforms.natureWind,shadow.uniforms.natureWind);
  const motion=s=>s.vertexShader.split('vOrchard=uv;')[1].split('#include')[0];
  assert.equal(motion(surface),motion(shadow));
  assert.match(motion(surface),/transformed.z\+=reach/);
  assert.equal(surface.fragmentShader.includes('texture2D(pennant'),!!cloth);
  if(cloth)assert.equal(surface.uniforms.pennant.value,cloth);
  assert.match(surface.fragmentShader,/vMapUv.x<.9815/);
  assert.ok(!shadow.fragmentShader.includes('texture2D(pennant'));
 }
});
