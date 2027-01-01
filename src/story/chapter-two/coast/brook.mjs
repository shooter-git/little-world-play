// Hand-painted near kits for the two weirs, plus the current test at the garden.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {BROOK} from './brook-art.mjs';

export async function loadBrook(loader){
 return loadSculpture(loader,BROOK,'brook.task');
}
const {sin,cos,PI}=Math;
const glints=48;
const cold=new T.Color('#74dfeb'),ivory=new T.Color('#fff4cf'),foam=new T.Color('#bafff8'),mud=new T.Color('#dda671');

// Integrate a unit tangent along the warp. The short fork at the end follows
// the same path as the cloth. Meshopt can reorder vertices during export.
function makeSilk(geometry){
 const surface=geometry.clone(),a=surface.attributes.position;
 const points=new Float32Array(a.array),order=Array.from({length:a.count},(_,i)=>i).sort((i,j)=>a.getX(i)-a.getX(j));
 a.setUsage(T.DynamicDrawUsage);
 function sew(t,f,garden){
  let x=garden?.397:-.49,y=garden?1.22:.43,z=garden?.35:.743,u=0,dx,dy,dz;
  for(const i of order){
   const k=3*i,v=points[k],d=v-u;
   if(d||!v){
    const wave=sin(8.6*v-3.5*t);
    const angle=garden?-1.38+.41*wave:1.02*(2*f-1)+.68*sin(8.1*v+.46)+.34*v*wave;
    const tilt=garden?.13*wave:.17-.34*f-.21*cos(v*6-t);
    dx=sin(angle)*cos(tilt);dy=cos(angle)*cos(tilt);dz=sin(tilt);
    const step=d*(garden?.62:.755);
    x+=dx*step;y+=dy*step;z+=dz*step;u=v;
   }
   const edge=points[k+1],width=edge*(garden?.042:.054)*(.5+.5*Math.min(1,u*6));
   const roll=.64*sin(10*u-3*t);
   a.setXYZ(i,x+dy*width*cos(roll),y-dx*width*cos(roll),z+width*sin(roll)+.011*(1-edge*edge));
  }
  a.needsUpdate=true;
 }
 return {surface,sew};
}
function drift(mesh){
 const m=new T.Matrix4(),scale=new T.Vector3();
 return function sweep(t,f,gate){
  const stream=gate?f:1-f;
  for(let i=0;i<glints;i++){
   const u=(i*.618034+t*(i<33?.65:.41))%1;
   const b=sin(23*i),v=sin(u*PI),s=(.46+.54*v)*(i<40?.008:.014);
   // Flow curls around the branch tips or down the throat of the trough.
   const side=i%6===0?1:-1;
   const x=side*((1-stream)*(.32+.67*u+.13*sin(u*6.28))+.05)+.13*b+.082*sin(u*7+i*.12);
   const y=.26+u*(.22+(1-stream)*.5)+.062*b+.055*v*cos(8*u+i);
   const z=.75-u*(.22+.97*stream)+.043*cos(7*i);
   const streak=i<40?3.3:1;
   m.makeRotationZ(-side*(1-stream)*(.52+.67*cos(u*6.28)));
   m.multiply(turn.makeRotationX(-stream*.95));
   m.scale(scale.set(s,s*streak,s));m.setPosition(x,y,z);
   mesh.setMatrixAt(i,m);
   if(!gate)mesh.setColorAt(i,tint.copy(i%3?cold:foam).lerp(mud,.92*stream));
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(!gate)mesh.instanceColor.needsUpdate=true;
 };
}
const turn=new T.Matrix4(),tint=new T.Color();
export function mountBrook(scene,stations,atlas){
 const originals=new Set(),geometries=new Set(),extra=[];
 const stone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86,emissive:0xffffff,emissiveIntensity:.21});
 // Borrow the resident mineral atlas. Project across the masonry in local
 // coordinates so each chipped edge keeps its grain, including the back.
 if(atlas)stone.onBeforeCompile=shader=>{
  shader.uniforms.reefGrain={value:atlas};
  shader.vertexShader='varying vec3 cutFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cutFace=position;');
  shader.fragmentShader='varying vec3 cutFace; uniform sampler2D reefGrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 slab=cutFace.xy+cutFace.z*vec2(.47,-.74);
   vec3 mineral=texture2D(reefGrain,vec2(.51,.01)+.48*abs(fract(slab*.48)*2.-1.)).rgb;
   diffuseColor.rgb*=clamp(.53+mineral*1.43,.57,1.54);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
 };
 const silk=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 scene.traverse(o=>{if(o.isMesh){originals.add(o.material);geometries.add(o.geometry)}});
 originals.forEach(m=>m.dispose());
 const find=name=>scene.getObjectByName('brook-'+name);
 for(const id of ['reef-bypass','reef-baffle','reef-vane-b']){
  const site=stations.get(id);
  if(!site)continue;
  const group=new T.Group(),garden=!site.gate,gate=site.bypass;
  const {surface,sew}=makeSilk(find('silk').geometry);
  geometries.add(surface);
  const cloth=new T.Mesh(surface,silk);cloth.name='Nori’s current ribbon';cloth.frustumCulled=false;
  const old=[];
  let hatch,drop,fall,haul,bank;
  let water,swirl;
  if(!garden){
   const part=name=>{
    const mesh=find(name).clone();
    mesh.material=stone;group.add(mesh);return mesh;
   };
   bank=find('bank').clone();bank.material=stone;bank.visible=false;site.root.add(bank);
   part(gate?'lip':'sill');part('recess');
   hatch=part('hatch');drop=part('drop');
   fall=part('run');haul=part('run');haul.name='Hauling rope';
   old.push(site.plate,site.slide,site.weight,site.line);
   for(const key of gate?['coast-bypass-coast-coral','coast-bypass-coast-stone']:['gallery-fan','baffle-base'])old.push(site.root.getObjectByName(key));
   water=new T.InstancedMesh(find('glint').geometry,light,glints);
   water.name='Sluice current';water.boundingSphere=new T.Sphere(new T.Vector3(0,.8,.15),1.89);
   for(let i=0;i<glints;i++)water.setColorAt(i,i%5?i%2?cold:foam:ivory);
   swirl=drift(water);group.add(water);
  }else{
   const eye=find('keeper');eye.material=stone;group.add(eye);
  }
  group.visible=false;
  group.add(cloth);site.root.add(group);
  let last=-1,previous=-1,show=false,lit=false,moving=false;
  site.current={range(distance,active,owned){
   group.visible=active||distance<(group.visible?16:13);
   if(bank)bank.visible=!group.visible;

   for(const item of old)item.visible=false;
   show=!!active&&!!owned;
   if(water)water.visible=group.visible&&(active||distance<8);
  },draw(value,now,quiet,open){
   if(group.visible&&hatch){
    hatch.position.copy(site.slide.position);
    drop.position.copy(site.weight.position);
    haul.position.set(0,hatch.position.y+.086,.30);
    fall.position.set(1.014,drop.position.y+.23,.30);
    haul.scale.y=2.215-haul.position.y;
    fall.scale.y=2.215-fall.position.y;
   }
   if(!group.visible||!show&&!water?.visible){cloth.visible=false;return}
   cloth.visible=show&&(!garden||open);
   const t=quiet?0:Math.floor(now*.03)/30;
   if(last===t&&previous===value&&lit===cloth.visible&&moving===water?.visible)return;
   lit=cloth.visible;moving=water?.visible;
   last=t;previous=value;
   if(cloth.visible)sew(t,garden?0:value,garden);
   if(water?.visible)swirl(t,value,gate);
  }};
  extra.push({group,site,water,bank,old});
 }
 // The same silk flies from the lantern in free swim. Test the nearest
 // fitting in its own tangent frame, including before the first gate opens.
 const near=new T.Vector3(),bearing=new T.Vector3(),direction=[0,0,0];
 return {bearing(pos,c){
  for(const {site} of extra){
   const frame=site.root.matrix;
   if(near.setFromMatrixPosition(frame).distanceToSquared(pos)>5.6**2)continue;
   if(!site.gate&&!c.bypass)return null;
   if(!site.gate)bearing.set(-1,0,0);
   else if(site.bypass?c.bypass:c.baffle)bearing.set(.67,0,-1);
   else bearing.set(-1,0,-.07);
   return bearing.transformDirection(frame).toArray(direction);
  }
  return null;
 },dispose(){
  for(const {group,site,water,bank,old} of extra){
   for(const item of old)item.visible=true;
   delete site.current;
   bank?.removeFromParent();group.removeFromParent();water?.dispose();
  }
  for(const g of geometries)g.dispose();
  for(const m of [stone,light,silk])m.dispose();
 }};
}
