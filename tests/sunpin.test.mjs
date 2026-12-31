import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GARDEN} from '../src/art/garden-art.mjs';
import {createWorldData} from '../src/world/world-data.mjs';
import * as T from '../vendor/three.module.min.js';
const data=gunzipSync(await readFile(new URL('../assets/stream/'+GARDEN.landmarks+'.task',import.meta.url)));
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(data).buffer,'');
const shape=createWorldData().structures.find(v=>v.id==='sunstone-landmark-collision');
const column=shape.columns.find(v=>v.x>2&&v.z< -2);
const up=new T.Vector3(0,1,0),out=new T.Vector3(Math.sin(7*Math.PI/8),0,Math.cos(7*Math.PI/8));
const centre=new T.Vector3(column.x,1.44,column.z);
const side=up.clone().cross(out);
for(const far of [false,true])test('Dawnwell receiver stays within the column and the stone clears the bore · '+(far?'far':'near'),()=>{
 const object=scene.getObjectByName(far?'dawnwell-far':'dawnwell-court');
 object.material=new T.MeshBasicMaterial({side:T.DoubleSide});
 const {position,color}=object.geometry.attributes;
 let red=0,hardware=0;
 for(let n=0;n<position.count;n++){
  const v=new T.Vector3().fromBufferAttribute(position,n).sub(centre);
  if(Math.abs(v.y)>.27||Math.hypot(v.x,v.z)>.7)continue;
  assert(Math.hypot(v.x,v.z)<=column.radius);
  if(v.dot(out)<.216)continue;
  if(color.getX(n)>.6&&color.getY(n)<.05&&v.y>.14)red++;
  hardware++;
 }
 assert(hardware>30&&red>=4,[hardware,red].join(' '));
 object.updateMatrixWorld();
 for(const dx of [-.04,0,.04])for(const dy of [-.03,.012,.027]){
  const ray=new T.Raycaster(centre.clone().addScaledVector(out,1).addScaledVector(side,dx).addScaledVector(up,dy),out.clone().negate());
  const hit=ray.intersectObject(object,false)[0];
  assert(hit&&hit.distance<.781&&hit.distance>.754,'socket depth '+hit?.distance);
  assert(color.getX(hit.face.a)<.12,'stone showing in bore');
 }
 if(!far)for(let i=0;i<6;i++){
  const a=Math.PI/2+i*Math.PI/3;
  const ray=new T.Raycaster(centre.clone().addScaledVector(out,1).addScaledVector(side,.122*Math.cos(a)).addScaledVector(up,.122*Math.sin(a)),out.clone().negate());
  const hit=ray.intersectObject(object,false)[0];
  assert.equal(hit.distance<.766,!!(i%2),'alternating bayonet gaps');
 }
});
