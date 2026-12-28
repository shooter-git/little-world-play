// Rowan's four outdoor inscriptions. The simulation still owns every POI.
import {Vector3,MeshStandardMaterial,Mesh,TextureLoader,SRGBColorSpace,DoubleSide} from '../../vendor/three.module.min.js';
import {DIARY,INLAY} from './echo-art.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {crown} from '../world/terrain/stone-crown.mjs';

export async function readEchoKit(loader){
 const ink=await new TextureLoader().loadAsync('./assets/stream/'+INLAY+'.webp');
 ink.colorSpace=SRGBColorSpace;ink.flipY=false;
 try{
  const art=await loadSculpture(loader,DIARY,'diary.task');
  return {art,ink};
 }catch(error){ink.dispose();throw error;}
}
export function seatEchoes({art,ink},sites,ground){
 const rows=[],probe=new Vector3();
 for(const {obj,poi} of sites){
  const near=art.getObjectByName(poi.region),far=art.getObjectByName(poi.region+'-far');
  const material=new MeshStandardMaterial({map:ink,vertexColors:true,side:DoubleSide,roughness:.68});
  const uniforms={echoLit:{value:0},echoWave:{value:-1}};
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 stone;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    stone=position;
   `);
   s.fragmentShader='varying vec3 stone; uniform float echoLit,echoWave;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    if(vMapUv.x>0.001)diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float gem=smoothstep(.063,.075,stone.y);
    float d=length(stone.xz);
    float front=1.-smoothstep(.00,.06,abs(d-echoWave));
    float rim=smoothstep(.57,.59,d)*(1.-smoothstep(.606,.625,d));
    float glint=step(.049,stone.y)*front*(.07+.64*diffuseColor.r);
    totalEmissiveRadiance+=vec3(.26,.83,.79)*(gem*(.12+echoLit*1.6)+rim*.8*echoLit+glint);
   `);
  };
  const stone=new Mesh(near.geometry,material);
  stone.name='Echo '+poi.region;stone.receiveShadow=true;
  obj.matrix.copy(ground.matrix(poi.normal,poi.yaw,1,null,true,0));
  obj.matrixWorldNeedsUpdate=true;obj.add(stone);
  const position=new Vector3().setFromMatrixPosition(obj.matrix);
  rows.push({stone,region:poi.region,position,inv:obj.matrix.clone().invert(),surface:crown(near.geometry,16),uniforms,near:near.geometry,far:far.geometry});
 }
 const lift=point=>{
  let height=0;
  for(const r of rows){
   if(probe.fromArray(point).distanceToSquared(r.position)>1.1)continue;
   probe.applyMatrix4(r.inv);
   const u=16+20*probe.x,v=16+20*probe.z;
   if(u<0||v<0||u>=32||v>=32)continue;
   const x=u|0,y=v|0,k=33*y+x,f=u-x,g=v-y,t=r.surface;
   const h=(1-g)*((1-f)*t[k]+f*t[k+1])+g*((1-f)*t[k+33]+f*t[k+34]);
   if(h>0)height=Math.max(height,h-probe.y);
  }
  return height;
 };
 function update(pos,tier,recorded,time,reduced){
  const range=tier==='performance'?7:11;
  for(const r of rows){
   const d=pos.distanceToSquared(r.position),limit=range+(r.stone.geometry===r.near?1:0);
   r.stone.geometry=d<limit*limit?r.near:r.far;
   const read=recorded?.includes(r.region);
   r.uniforms.echoLit.value=read?.81:0;
   r.uniforms.echoWave.value=read&&!reduced&&d<144?(time*.54)%2-.1:-1;
  }
 }
 function dispose(){
  for(const r of rows){r.stone.removeFromParent();r.stone.material.dispose();}
  disposeEchoKit({art,ink});
 }
 return {lift,update,dispose};
}
export function disposeEchoKit({art,ink}){
 for(const mesh of art.children){mesh.geometry.dispose();mesh.material.dispose();}
 ink.dispose();
}
