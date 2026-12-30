// Seven souvenirs, gathered into one draw at each tent. All coordinates are
// tent-local so the small strings and leaves keep their precision around Aven.
import * as T from '../../vendor/three.module.min.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
import {BIOMES,offsetNormal,tangentBasis} from '../world/world-data.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {RELIC} from './relic-art.mjs';

export async function loadCollection(loader,ground){
 return collection(await loadSculpture(loader,RELIC,'relic.task'),ground);
}
const vec=a=>new T.Vector3().fromArray(a);
export function collection(model,ground){
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
 const wind={value:0},light={value:0};
 paint.customProgramCacheKey=()=>'camp-glass-1';
 paint.onBeforeCompile=s=>{
  s.uniforms.campWind=wind;s.uniforms.campLight=light;
  s.vertexShader='attribute vec3 flutter;uniform float campWind;varying float channel;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   channel=floor(uv.y*5.);
   transformed+=flutter*campWind;
  `);
  s.fragmentShader='uniform float campLight;varying float channel;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   if(channel>3.5){
    // Leave the centre clear. Only the silhouette and painted glints
    // catch the light, without sorting transparent bottles against water.
    float rim=abs(dot(normal,normalize(vViewPosition)));
    if(gl_FrontFacing&&rim>.31)discard;
    float sheen=1.-smoothstep(.05,.5,rim);
    diffuseColor.rgb*=.25+.63*sheen;
    totalEmissiveRadiance+=diffuseColor.rgb*(.45+sheen*.72);
   }else if(channel>2.5){
    totalEmissiveRadiance+=diffuseColor.rgb*campLight;
   }
  `);
 };
 function assemble(c,mask,lift){
  const site=c.normal.toArray(),near=[],far=[];
  for(let i=0;i<BIOMES.length;i++){
   if(!(mask&(1<<i)))continue;
   const key=BIOMES[i].id,n=offsetNormal(site,2.5+Math.sin(i)*.4,-2+i*.6);
   const hit=ground.sample(n),stone=lift(hit.position),vertical=vec(n);
   const point=vec(hit.position).addScaledVector(vertical,stone);
   // Keep the post plumb. Let the plinth follow a gentle slope. The
   // buried skirt extends a further 8.45 cm past the contact plane.
   const hanging=i>=1&&i<=3;
   const tilt=new T.Quaternion().setFromUnitVectors(vertical,vec(hit.normal));
   if(!stone&&!hanging)vertical.applyQuaternion(new T.Quaternion().rotateTowards(tilt,.38));
   const z=vec(tangentBasis(n).forward).projectOnPlane(vertical).normalize().applyAxisAngle(vertical,i);
   const frame=new T.Matrix4().makeBasis(new T.Vector3().crossVectors(vertical,z),vertical,z)
    .scale(new T.Vector3().setScalar(.65)).setPosition(point).premultiply(c.inverse);
   const axis=new T.Vector3().setFromMatrixColumn(frame,2);
   for(const distant of [false,true]){
    const g=model.getObjectByName(key+(distant?'-hill':'')).geometry.clone();
    const {position:p,uv}=g.attributes;
    const flutter=new T.BufferAttribute(new Float32Array(p.count*3),3);
    if(hanging)for(let j=0;j<p.count;j++){
     if(Math.floor(uv.getY(j)*5)!==2)continue;
     const a=i===1?.12*Math.abs(p.getX(j)):.055*((i===2?1.249:1.044)-p.getY(j));
     flutter.setXYZ(j,a*axis.x,a*axis.y,a*axis.z);
    }
    g.setAttribute('flutter',flutter);g.applyMatrix4(frame);
    (distant?far:near).push(g);
   }
  }
  const levels=[mergeGeometries(near),mergeGeometries(far)];
  for(const g of levels){g.computeBoundingSphere();g.boundingSphere.radius+=.06}
  const mesh=new T.Mesh(levels[0],paint);
  mesh.name='Camp collection';mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
  c.g.add(mesh);
  c.display={mesh,mask,levels};
 }
 function clear(c){
  if(!c.display)return;
  c.display.mesh.removeFromParent();
  for(const g of c.display.levels)g.dispose();
  c.display=null;
 }
 function prepare(echoes,clock,quiet,day){
  wind.value=quiet?0:.69*Math.sin(clock*2.12)+.31*Math.sin(clock*3.71);
  light.value=(.83-.37*day)*(quiet?1:1+.04*Math.sin(clock*4.5));
  let mask=0;
  for(let i=0;i<BIOMES.length;i++)if(echoes?.includes(BIOMES[i].id))mask|=1<<i;
  return mask;
 }
 function show(c,mask,lift,d,open){
  if(!mask){clear(c);return}
  if(!c.g.visible||!open){if(c.display)c.display.mesh.visible=false;return}
  if(c.display?.mask!==mask){clear(c);assemble(c,mask,lift)}
  const {mesh,levels}=c.display;
  mesh.visible=true;
  if(d>12**2)mesh.geometry=levels[1];
  else if(d<10**2)mesh.geometry=levels[0];
 }
 function dispose(){
  paint.dispose();
  for(const p of model.children){p.geometry.dispose();p.material.dispose()}
 }
 return {prepare,clear,show,dispose};
}
