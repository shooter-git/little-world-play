import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {ShaderLib,Texture} from '../vendor/three.module.min.js';
import {finishGarden,gardenDistance} from '../src/story/chapter-one/fernwood/heartwood.mjs';

const b=await readFile(new URL('../assets/landmarks.task',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const root=scene.getObjectByName('conservatory');
const texture=new Texture();
finishGarden(root,texture,texture,texture);
gardenDistance(root);

for(const name of ['heartwood-frame','heartwood-far']){
 test(name+' keeps all five hanging buds attached and the doorway clear',()=>{
  const {position:p,uv}=root.getObjectByName(name).geometry.attributes;
  const far=name==='heartwood-far';
  const arches=[3,5,6,8,11].map(i=>{
   const a=(i===11?12:i+.5)*Math.PI/6;
   const r=3.8*Math.cos(Math.PI/(i===11?6:12));
   return {x:r*Math.sin(a),z:r*Math.cos(a),size:i===11?1:.71,stem:false,glass:false,tip:false};
  });
  let sprigs=0;
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
   assert(Number.isFinite(x+y+z));
   if(Math.abs(x)<.71&&z>-2)assert(y<.1||y>2.1);
   if(uv.getX(k)<.016)sprigs++;
   for(const a of arches){
    const d=Math.hypot(x-a.x,z-a.z);
    const h=(3.02-y)/a.size;
    if(d<.028&&Math.abs(h)<.012)a.stem=true;
    if(Math.abs(d-.159*a.size)<.003&&Math.abs(h-.34)<.003&&uv.getX(k)>.5&&uv.getY(k)>.5)a.glass=true;
    if(d<.02&&Math.abs(h-(far?.604:.611))<.002)a.tip=true;
   }
  }
  for(const a of arches)assert(a.stem&&a.glass&&a.tip,JSON.stringify(a));
  assert(sprigs>300);
 });
}

test('The frame, hanging flowers and their shadows share wind and cutout coordinates',()=>{
 const mesh=root.getObjectByName('heartwood-frame');
 const lit={...ShaderLib.standard,uniforms:{}},shade={...ShaderLib.depth,uniforms:{}};
 mesh.material.onBeforeCompile(lit);
 mesh.customDepthMaterial.onBeforeCompile(shade);
 for(const key of ['orchard','natureWind','natureTime'])assert.equal(lit.uniforms[key].value,shade.uniforms[key].value);
 for(const s of [lit,shade]){
  assert.match(s.fragmentShader,/if\(ink.a<.39\)discard;/);
  assert.match(s.vertexShader,/mix\(along,1.-along,hanging\)/);
  assert.equal(s.vertexShader.match(/uniform float natureTime/g).length,1);
 }
 assert.equal(lit.vertexShader.split('vOrchard=uv;')[1].split('#include')[0],shade.vertexShader.split('vOrchard=uv;')[1].split('#include')[0]);
});
