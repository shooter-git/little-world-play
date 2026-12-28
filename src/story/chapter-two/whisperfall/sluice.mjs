// Independent fittings. The rotor art and these parts share the same local axle.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {SLUICE} from './sluice-art.mjs';

export async function loadFittings(loader,resources){
 const jobs=await Promise.allSettled([loadSculpture(loader,SLUICE,'sluice.task'),new T.TextureLoader().loadAsync('./assets/sluice.webp')]);
 const [model,sheet]=jobs.map(j=>j.value);
 if(sheet){resources.add(sheet);sheet.colorSpace=T.SRGBColorSpace;sheet.flipY=false}
 const mat=new T.MeshStandardMaterial({map:sheet,vertexColors:true,side:T.DoubleSide,roughness:.71,metalness:.15});
 resources.add(mat);
 const parts={};
 for(const part of model?.children||[]){
  resources.add(part.geometry);part.material.dispose();part.material=mat;
  parts[part.name]=part;
 }
 for(const j of jobs)if(j.status==='rejected')throw j.reason;
 return parts;
}

const turn=Math.PI/3;
export function assemble(parts,group,detail,ground,resources){
 const inlet=group.getObjectByName('inlet-wheel'),outlet=group.getObjectByName('outlet-wheel');
 const {spindle,glass,indicator,guide,weight,sleeve}=parts;
 function attach(part,anchor,x=0,y=0,z=0){
  part.position.copy(anchor.position);part.position.x+=x;part.position.y+=y;part.position.z+=z;
  group.add(part);detail.push(part);
 }
 attach(parts['inlet-scale'],inlet);attach(parts['outlet-scale'],outlet);
 attach(guide,outlet,1.03,-.177,-.36);attach(weight,guide);
 inlet.add(spindle);outlet.add(spindle.clone());
 // Leaded glass and its needle stay on the same stone support even on the slope.
 glass.position.set(-4,ground(-4,-2)+1.32,-2.22);
 glass.material=glass.material.clone();resources.add(glass.material);
 group.add(glass);detail.push(glass);
 attach(indicator,glass,0,-.32,-.071);indicator.name='float';
 const zero=indicator.position.y;
 const grip=new T.Group(),gauntlet=parts['gauntlet-pull'];
 gauntlet.position.y=.32;
 grip.name='Crank grip';grip.add(gauntlet,parts['glove-pull'],sleeve);
 group.add(grip);grip.visible=false;
 const arm=new T.Vector3();
 // Keep the fingers concentric with the 80 mm spindle. The wrist turns
 // about the grip and the forearm inclines out of the camera's lower edge.
 function hold(wheel,pose){
  const a=wheel.rotation.z;
  arm.set(-.44,-.115,-.94).applyAxisAngle(axis,a);
  grip.position.copy(wheel.position).add(arm);
  grip.rotation.z=2.72-.15*Math.sin(a)+.09*pose;
  grip.translateY(.046);
  sleeve.rotation.x=-.48+.06*Math.cos(a);
  sleeve.position.set(0,.127,0);sleeve.translateY(-.127);
  grip.visible=true;
 }
 const axis=new T.Vector3(0,0,1);
 let pressure=0,lock=0;
 return {
  update(c,f,lamp){
   grip.visible=false;
   indicator.position.y+=(zero+(c.inlet||0)*.32-indicator.position.y)*f;
   glass.material.emissive.setHex(lamp?0x205454:0);
   // Lift the stop completely clear of the lug, then let it seat behind it.
   pressure+=((c.inlet===1||c.outlet?1:0)-pressure)*f;
   lock+=((c.outlet&&outlet.rotation.z>.76?1:0)-lock)*f;
   weight.position.y=guide.position.y+pressure*.95-lock*.94;
  },
  grasp(wheel,amount){hold(wheel,amount)}
 };
}
