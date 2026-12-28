import {Vector3,Matrix4,MeshStandardMaterial,DoubleSide} from '../../../../vendor/three.module.min.js';
import {WORLD_RADIUS} from '../../../world/world-data.mjs';
import {waveHeight} from '../../../world/terrain/ocean.mjs';

// Bake the Aven tangent frames once. Only the case, marker and cork rise on
// the swell. The anchor is in a separate, stationary frame on the actual bed.
export function prepareMoorings(floating,scene,kit,ground){
 const wet=new MeshStandardMaterial({name:'Sunbleached cork and braid',vertexColors:true,roughness:.76,side:DoubleSide});
 const signal=wet.clone(),clock={value:0},gust={value:0},dusk={value:0};
 // A pale weave on the binding catches the last light. No point lights.
 function glint(s){
  s.uniforms.tideDusk=dusk;
  s.fragmentShader='uniform float tideDusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float fibre=smoothstep(.20,.76,vColor.g)*smoothstep(.42,.9,vColor.r);
   outgoingLight+=tideDusk*(.028+.26*fibre)*vColor.rgb;
   #include <opaque_fragment>
  `);
 }
 wet.onBeforeCompile=glint;
 signal.name='Signal silk and spun brass';
 signal.onBeforeCompile=s=>{
  glint(s);s.uniforms.tideTime=clock;s.uniforms.tideGust=gust;
  s.vertexShader='uniform float tideTime, tideGust;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(position.y>.636 && position.x>.038){
    float u=max(0.,position.x-.038);
    float ripple=sin(tideTime*3.7-u*14.+position.y*1.45+modelMatrix[3].x);
    transformed.z+=tideGust*u*(.15*ripple+.05*cos(tideTime*6.-u*18.));
    transformed.y+=tideGust*u*.045*ripple;
   }
  `);
 };
 const tilt=new Matrix4(),down=new Vector3(),up=new Vector3(0,1,0);
 const rows=[];
 for(const {obj,poi} of floating){
  const base=obj.matrix.clone(),normal=new Vector3(...poi.normal),origin=new Vector3(...poi.position);
  const water=normal.clone().multiplyScalar(WORLD_RADIUS).toArray();
  const row={obj,base,normal,origin,water,groups:[],far:false};
  rows.push(row);
  function pair(key,parent,scale=1){
   const meshes=['','-far'].map(suffix=>{
    const source=kit.getObjectByName('mooring-'+key+suffix);
    const m=key==='bell'?obj.getObjectByName(source.name):source.clone();
    if(m.parent!==parent)parent.add(m);
    m.material=key==='bell'?signal:wet;
    m.scale.setScalar(scale);m.receiveShadow=true;m.visible=!suffix;return m;
   });
   row.groups.push(meshes);return meshes;
  }
  const bell=poi.model==='reef-buoy';
  if(bell)pair('bell',obj);
  else if(poi.waterFeature==='cache')pair('cradle',obj,1/poi.scale);
  else continue;
  const size=bell?.43:1;
  row.stones=pair('ballast',scene);
  const bed=ground.matrix(poi.normal,poi.yaw,size,null,false,0);
  // Set the skirt just inside the sampled slope without tilting the eye.
  const p=new Vector3(),dir=new Vector3();
  let shift=0;
  for(const m of row.stones){
   const v=m.geometry.attributes.position;
   for(let i=0;i<v.count;i++)if(v.getY(i)<-.2){
    p.fromBufferAttribute(v,i).applyMatrix4(bed);
    shift=Math.max(shift,p.length()-ground.radiusAt(dir.copy(p).normalize().toArray())+.025);
   }
  }
  bed.setPosition(p.setFromMatrixPosition(bed).addScaledVector(normal,-shift));
  for(const m of row.stones){m.matrixAutoUpdate=false;m.matrix.copy(bed);m.matrixWorldNeedsUpdate=true;}
  row.eye=new Vector3(0,.943,0).applyMatrix4(bed);
  const rope=row.rope=kit.getObjectByName('mooring-line').clone();
  rope.material=wet;rope.position.copy(row.eye);scene.add(rope);
  row.join=bell?-.315:-.134/poi.scale;
  rope.scale.x=rope.scale.z=bell?.7:1;
 }
 return function update(pos,time,reduced,wind,map,tier,daylight=1){
  dusk.value=1-daylight;
  clock.value=time;gust.value=reduced?0:Math.min(1,.55+.45*wind);
  for(const row of rows){
   const {obj,normal,water,base,origin,groups,rope}=row;
   if(rope&&!obj.visible){rope.visible=row.stones[0].visible=row.stones[1].visible=false;}
   if(!obj.visible)continue;
   const y=waveHeight(water,time);
   obj.matrix.copy(base).setPosition(down.copy(origin).addScaledVector(normal,y));
   if(!reduced)obj.matrix.multiply(tilt.makeRotationZ(Math.sin(time*.8+water[0])*.025));
   obj.matrixWorldNeedsUpdate=true;
   const limit=(tier==='performance'?10:16)*(row.far?.84:1);
   row.far=map>.35||origin.distanceToSquared(pos)>limit*limit;
   for(const [near,far]of groups){near.visible=!row.far;far.visible=row.far;}
   if(rope){
    rope.visible=map<.35;
    down.set(0,row.join,0).applyMatrix4(obj.matrix).sub(row.eye);
    rope.scale.y=down.length();
    rope.quaternion.setFromUnitVectors(up,down.normalize());
   }
  }
 };
}
