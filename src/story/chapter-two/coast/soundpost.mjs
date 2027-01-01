// Iona's timber and removable receiver. Local coordinates are in metres.
import * as T from '../../../../vendor/three.module.min.js';
import {SOUNDPOST} from './soundpost-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
const V=T.Vector3;
const rest=new V(1.211,.94,.359),nest=new V(1.084,.969,.118);
const leather=new V(1.466,.942,.159),socket=new V(1.084,1.271,.118);
const smooth=t=>t*t*(3-2*t);
function lift(o,a,b,t,h){
 o.position.lerpVectors(a,b,smooth(t));
 o.position.y+=h*4*t*(1-t);
}
export async function fitPost(loader,guide){
 const scene=await loadSculpture(loader,SOUNDPOST,'soundpost.task');
 return mountPost(scene,guide);
}
export function mountPost(scene,guide){
 const find=name=>scene.getObjectByName('pier-'+name);
 const bench=find('bench'),shell=find('shell'),cell=find('cell'),cup=find('cup'),heart=find('heart');
 const pearl=find('pearl'),distant=find('distant'),small=find('small'),horn=find('horn');
 const wood=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.64,metalness:.09,emissive:0xffffff});
 wood.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 const brass=wood.clone();brass.onBeforeCompile=wood.onBeforeCompile;
 brass.metalness=.37;brass.roughness=.34;
 const light=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false});
 const shine=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
 const studs=new T.InstancedMesh(pearl.geometry,shine,7);
 const m=new T.Matrix4(),cold=new T.Color('#8aaaba'),warm=new T.Color('#ffda71'),white=new T.Color('#fff5d7');
 let k=0;
 for(let row=0;row<3;row++){
  const n=row===1?3:2;
  for(let j=0;j<n;j++){
   studs.setMatrixAt(k,m.makeTranslation(.813+.045*(j-(n-1)/2),1.339+(1-row)*.061,.277));
   studs.setColorAt(k++,cold);
  }
 }
 scene.traverse(o=>{if(o.isMesh){o.material.dispose();o.material=wood}});
 pearl.removeFromParent();scene.add(studs);
 shell.material=cell.material=cup.material=brass;heart.material=light;
 scene.name='Tideglass bench';scene.matrix.copy(guide.matrix);
 scene.matrixAutoUpdate=false;scene.matrixWorldNeedsUpdate=true;
 let last=-1,near=true;
 function draw(range,owned,state,day){
  const active=!!state;
  scene.visible=active||range<26;
  if(!scene.visible)return;
  near=active||range<(near?8:7);
  bench.visible=shell.visible=studs.visible=near;
  distant.visible=!near;
  const gear=!owned||active;
  const show=near&&gear;
  cell.visible=heart.visible=cup.visible=show;
  small.visible=horn.visible=!near&&gear;
  brass.emissiveIntensity=.25+.29*(1-day);wood.emissiveIntensity=.19+.25*(1-day);
  if(!near){small.position.copy(rest);horn.position.copy(leather);horn.rotation.y=-.54;return}
  const t=state?.seat||0,u=state?.fit||0,bounce=state?.pulse||0;
  lift(cell,rest,nest,t,.145);heart.position.copy(cell.position);
  lift(cup,leather,socket,u,.151);
  cup.rotation.y=-.54*(1-smooth(u))+.29*smooth(u);
  shell.position.z=-bounce*.012;light.color.setScalar(.84+.86*bounce+u*.27);
  const count=state?.count||0,key=count*2+(bounce>.45?1:0);
  if(last!==key){
   for(let j=0;j<7;j++)studs.setColorAt(j,j<count?j===count-1&&bounce>.45?white:warm:cold);
   studs.instanceColor.needsUpdate=true;last=key;
  }
 }
 draw(1,false,null,1);
 return {scene,cell,cup,shell,draw,dispose(){
  scene.removeFromParent();studs.dispose();
  scene.traverse(o=>o.geometry?.dispose());
  for(const mat of [wood,brass,light,shine])mat.dispose();
 }};
}
