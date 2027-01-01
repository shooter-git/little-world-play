// One mesh, one draw for each near reef. Place the limestone feet against
// the actual rendered triangle, including sloping and refined shoreline cells.
import * as T from '../../vendor/three.module.min.js';
import {offsetNormal,tangentBasis,WORLD_RADIUS} from '../world/world-data.mjs';
import {STRAND} from './cockle-art.mjs';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../../vendor/GLTFLoader.mjs';

export async function loadStrand(){
 const response=await fetch('./assets/stream/'+STRAND+'.task');
 if(!response.ok)throw Error('Missing shallows stream');
 const body=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(body,'');
 const model=scene.getObjectByName('Foam_garden')||scene.children[0];
 model.material.dispose();
 return model.geometry;
}

export function settle(geometry,material,site,ground){
 const patch=new T.InstancedMesh(geometry,material,23);
 patch.name='Cockles and sea cups';
 const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),p=new T.Vector3(),tint=new T.Color();
 const frame=new T.Matrix4();
 patch.count=0;
 for(let i=0;i<23;i++){
  const j=i%14,a=j*2.399,r=1+j%4;
  const turn=a+.77+i*4.14,step=.36+.27*(1+Math.sin(i*5.63));
  const n=offsetNormal(site.normal,r*Math.sin(a)+step*Math.sin(turn),r*Math.cos(a)+step*Math.cos(turn));
  const hit=ground.sample(n);
  y.fromArray(hit.normal);p.fromArray(hit.position);
  if(y.dot(x.fromArray(n))<.76||p.length()>WORLD_RADIUS-1.1)continue;
  z.fromArray(tangentBasis(n).forward).projectOnPlane(y).normalize().applyAxisAngle(y,turn);
  x.crossVectors(y,z).normalize();
  const size=.54+.49*(1+Math.sin(i*3.49+2.73));
  frame.makeBasis(x,y,z).scale(x.setScalar(size)).setPosition(p.addScaledVector(y,-.012*size));
  patch.setMatrixAt(patch.count,frame);
  patch.setColorAt(patch.count++,tint.setRGB(.87+.18*Math.sin(a),.86+.12*Math.cos(turn),1));
 }
 patch.computeBoundingSphere();
 return patch;
}
