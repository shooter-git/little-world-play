// Tideglass marine instruments. All pivots and recordings belong to nacre.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {COQUINA} from './coquina-art.mjs';

export function loadStations(loader){
 return loadSculpture(loader,COQUINA,'coquina.task');
}

import {weathered} from './reef-grain.mjs';
const seats=['arch','garden','ravine'];
export function installStations(scene,stations,atlas){
 const retired=new Set(),geometries=new Set(),installed=[];
 const time={value:0},material=weathered(atlas,time);
 scene.traverse(o=>{if(o.isMesh){retired.add(o.material);geometries.add(o.geometry)}});
 for(const m of retired)m.dispose();
 for(const [id,r] of stations){
  if(!r.well&&!r.rotor)continue;
  const root=r.root,near=new T.Group(),index=id.charCodeAt(id.length-1)-97;
  // Preserve the original anchors and signal instances. The earlier model
  // remains available when a device cannot fetch either new representation.
  const prior=root.getObjectByName(r.well?'coast-well':'coast-vane');
  const part=(name,parent=near)=>{
   const m=scene.getObjectByName('coquina-'+name).clone();
   m.material=material;parent.add(m);return m;
  };
  const far=part(r.well?'distant':r.x?'side':'small',root);
  const shell=r.well?part('cup'):part('shell');
  const nozzle=r.well?null:part('spout');
  const face=r.well?r.lights:r.flow;
  const original=face.geometry;
  face.geometry=scene.getObjectByName(r.well?'coquina-inlay':'coquina-spray').geometry;
  if(r.well){r.code=undefined;part('well');part('register')}
  else {part('bronze');part(seats[index])}
  prior.visible=near.visible=false;
  root.add(near);
  r.instrument={range(distance,active){
   near.visible=!!active||distance<(near.visible?13:11);
   far.visible=!near.visible;
   if(r.well)r.dots.visible=r.lights.visible=near.visible;
   else if(!near.visible)r.flow.visible=false;
  },sync(now,quiet){
   time.value=quiet?0:now*.00157;
   if(!near.visible){if(r.flow)r.flow.visible=false;return}
   if(r.well)shell.position.copy(r.cup.position);
   else{
    shell.position.copy(r.rotor.position);
    shell.rotation.z=r.rotor.rotation.z;
    nozzle.position.copy(r.needle.position);
    nozzle.rotation.z=r.needle.rotation.z;
   }
  }};
  installed.push({near,far,prior,r,face,original});
 }
 return {dispose(){
  for(const {near,far,prior,r,face,original} of installed){
   face.geometry=original;
   near.removeFromParent();far.removeFromParent();prior.visible=true;
   if(r.well){r.code=undefined;r.lights.visible=r.dots.visible=true}
   delete r.instrument;
  }
  for(const g of geometries)g.dispose();
  material.dispose();
 }};
}
