// A sheet on the worktop. Its UVs are also the coordinates of the pencil.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {PRESSMARK,TIDELOG} from './pressmark-art.mjs';
import {ROUTE_DATE} from './coastal-investigation-layout.mjs';

export function paper(image){
 const page=document.createElement('canvas');
 page.width=1152;page.height=768;
 const c=page.getContext('2d');
 c.fillStyle='#ffe9bc';c.fillRect(0,0,1152,768);
 if(image)c.drawImage(image,0,0,1152,768);
 const text=(str,x,y,font,ink='#37242c')=>{
  c.fillStyle=ink;c.font=font+' Georgia,serif';c.fillText(str,x,y,472);
 };
 const rule=(x,y,w)=>{c.fillStyle='#77461e70';c.fillRect(x,y,w,2)};
 c.textAlign='center';
 text('F A R   L A N D I N G',300,134,'bold 39px','#21515a');
 rule(124,160,354);
 text('Visitor book',300,244,'italic 69px');
 text('Shell Cove',300,313,'italic 43px','#a24e30');
 c.textAlign='left';
 text(ROUTE_DATE+'   ·   09:40',639,105,'bold 46px','#974125');
 rule(631,134,458);
 for(const [i,str] of ['Crossed via lower','siphon channel.','Harbour bell sounding','through the foundation:','two beats, three beats,','two beats. Check resonance','below Tideglass reef.'].entries()){
  text(str,636,211+63*i,'italic 48px','#163b4e');
 }
 text('Rowan',882,683,'italic bold 60px','#163b4e');
 const shadow=c.createLinearGradient(0,0,1152,0);
 for(const [stop,a] of [[0,.18],[.09,0],[.43,0],[.5,.45],[.57,0],[.91,0],[1,.18]])shadow.addColorStop(stop,'rgba(111,52,18,'+a+')');
 c.fillStyle=shadow;c.fillRect(0,0,1152,768);
 return page;
}

export async function landing(loader){
 const [root,image]=await Promise.all([loadSculpture(loader,PRESSMARK,'pressmark.task'),
  new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src='./assets/stream/'+TIDELOG+'.webp'})]);
 const paint=new T.CanvasTexture(paper(image));
 paint.flipY=false;paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=2;
 const leaves=root.getObjectByName('landing-leaves');
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide,emissive:0xffffff});
 wood.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 const amber=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 const ink=new T.MeshBasicMaterial({vertexColors:true,map:paint,toneMapped:false,side:T.DoubleSide});
 root.traverse(o=>{if(o.isMesh)o.material=o===leaves?ink:o.name==='landing-glass'?amber:wood});
 root.visible=false;
 return {root,leaves,paint,update(distance,day){
  root.visible=distance<(root.visible?24:20);
  wood.emissiveIntensity=.09+.16*(1-day);
 },dispose(){
  root.removeFromParent();
  root.traverse(o=>o.geometry?.dispose());
  for(const r of [paint,ink,wood,amber])r.dispose();
 }};
}
