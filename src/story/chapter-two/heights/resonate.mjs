// Feeling the brass. This local performance never moves the expedition actor.
import {Vector3,Quaternion,PlaneGeometry,MeshBasicMaterial,InstancedMesh,Matrix4} from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {express} from '../../../characters/atelier-motion.mjs';
import {reach} from '../../chapter-one/fernwood/sprig.mjs';

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// Unroll the nine stitched rings on each finger of leather.py, retaining
// the web, nail, turned hems, UV splits and painted knuckle highlights.
// The inside of the leather lies 46 mm in front of the wrist pivot.
function unfold(glove){
 const {regions,parents,splitStart}=glove.userData;
 const geo=glove.geometry.clone(),p=geo.attributes.position;
 const base=regions.knuckle,thumb=base-42;
 const lengths=[.85,1,1.03,.97];
 const angles=[-.42,-.04,.405,.84,1.25,1.69,2.135,2.45,2.61];
 for(let i=0;i<p.count;i++){
  const k=i<splitStart?i:parents[i-splitStart];
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(k<thumb){
   const a=ease((.045-y)/.076);
   x=Math.min(.046,x+.072*a);
   y-=a*.031;
  }else if(k<base){
   const j=Math.floor((k-thumb)/7),t=j/5;
   x+=.014*(1-t)-.041*t;
   y-=.014*(1-t);z+=.103*t;
   x=Math.min(.046,x);
  }else if(k<regions.tip){
   const d=Math.floor((k-base)/63),j=Math.floor((k-base)%63/7);
   const a=angles[j]*lengths[d],c=Math.cos(a),s=Math.sin(a);
   const u=c*x+s*(y+.046),v=c*(y+.046)-s*x;
   x=Math.min(.046,u+.09-.014*ease((j-5)/3));
   y=-.077+v-a*.052;
   z+=(d-1.5)*.012*ease(j/8);
  }
  p.setXYZ(i,x,y,z);
 }
 // Positions are in metres. Accumulating the small face normals directly
 // in the packed signed-byte export would quantize them all to black.
 geo.deleteAttribute('normal');
 geo.computeVertexNormals();
 glove.geometry=geo;
 return geo;
}
export function feelBrass(kit,stand,ground,glow){
 const source=kit?.getObjectByName('explorer');
 if(!source?.getObjectByName('glove-L')?.userData.regions)return;
 const root=source.clone(true);
 for(const k of ['glider','paraglider','paramotor'])root.getObjectByName('explorer-'+k)?.removeFromParent();
 const open=unfold(root.getObjectByName('glove-L'));
 const actor=installExplorerSkin({root}),r=actor.rig;
 open.dispose();
 root.name='Listening hand';stand.add(root);
 root.rotation.y=Math.PI;
 const frame=root.quaternion.clone().invert(),inv=new Quaternion(),joint=new Quaternion();
 const x=new Vector3(1,0,0),y=new Vector3(0,1,0),z=new Vector3(0,0,1);
 const v=new Vector3(),pole=new Vector3(),shoulder=new Vector3(),palm=new Quaternion();
 const flat=new Quaternion().setFromAxisAngle(y,Math.PI/2).multiply(joint.setFromAxisAngle(x,Math.PI));
 const dir=[],feet=[new Vector3(-.48,0,.897),new Vector3(-.891,0,1.125)];
 stand.updateWorldMatrix(true,false);
 function floor(pos){
  v.copy(pos).applyMatrix4(stand.matrixWorld);
  const length=v.length();
  return ground.radiusAt(v.normalize().toArray(dir))-length;
 }
 for(const f of feet)f.y=floor(f);
 const slope=Math.atan2(feet[1].y-feet[0].y,feet[1].z-feet[0].z);
 // Soft contact in the hall, including the no-shadow phone tier.
 const shade=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
  color:0x100c13,map:glow??null,transparent:true,opacity:.76,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 }),2);
 if(glow)stand.add(shade);
 for(const f of feet){
  const matrix=new Matrix4().makeRotationX(-Math.PI/2-slope);
  matrix.scale(v.set(.66,.97,1)).setPosition(f.x,f.y+.009,f.z-.049);
  shade.setMatrixAt(feet.indexOf(f),matrix);
 }
 shade.visible=false;
 function pose(gong,t,quiet){
  const meet=ease((t-.045)/.357),away=ease((t-2.276)/.51),weight=meet-away;
  const listen=ease((t-.29)/.87)-ease((t-2.16)/.55);
  const fall=-gong.position.z,rest=1-weight;
  root.position.set(-.692+.061*weight,-.024-.027*weight,1.008-.139*weight);
  r.chest.rotation.set(.215+.345*weight+fall,.12+.303*weight+.44*fall,.042+.04*listen);
  r.head.rotation.set(-.068-.273*weight-.14*away,.175-.34*weight+.24*away,-.034-.134*listen);
  blink(r.eyes,t,.47,quiet);express(r,t,.23,.02,0,.29*listen,0,quiet);
  for(let i=0;i<2;i++){
   const l=r.sides[i],s=i?1:-1;
   v.copy(feet[i]);v.y-=l.soleFloor;
   v.sub(root.position).applyQuaternion(frame);
   reach(l.leg.position,v,pole.set(.44*s,0,1),l.leg,l.knee,.39,.4);
   l.ankle.quaternion.copy(l.leg.quaternion).multiply(l.knee.quaternion).invert()
    .multiply(joint.setFromAxisAngle(x,slope)).multiply(joint.setFromAxisAngle(y,.22*s));
   const chain=r.ties[i];
   for(let j=0;j<chain.length;j++)chain[j].rotation.set((j===0?.26:j===1?-.21:-.039)-.069*weight+.038*Math.sin(6*t-j*.71)*listen,j===0?s*.19:0,j===0?-s*.13:.019*s);
   if(i){
    l.arm.rotation.set(.31+.177*weight,-.13,.183+.126*weight);
    l.elbow.rotation.set(-.72+.12*weight,-.14,0);
    l.hand.rotation.set(.13,.22,-.05);
    l.knuckle.rotation.z=-.26;l.tip.rotation.z=-.43;
    continue;
   }
   shoulder.copy(l.arm.position).applyQuaternion(r.chest.quaternion).add(r.chest.position);
   v.set(-.191,-.123,.120).applyQuaternion(gong.quaternion).add(gong.position);
   v.x-=.164*rest;v.y-=.218*rest+.073*away;v.z+=.473*rest;
   v.sub(root.position).applyQuaternion(frame);
   reach(shoulder,v,pole.set(-.54,-1,-.1),l.arm,l.elbow,.32,.32);
   joint.copy(l.arm.quaternion);
   l.arm.quaternion.premultiply(inv.copy(r.chest.quaternion).invert());
   palm.copy(frame).multiply(gong.quaternion).multiply(inv.setFromAxisAngle(z,-.22)).multiply(flat).multiply(inv.setFromAxisAngle(z,.23*rest));
   l.hand.quaternion.copy(joint).multiply(l.elbow.quaternion).invert().multiply(palm);
   l.knuckle.rotation.z=rest*.26;l.tip.rotation.z=rest*.44;
  }
  r.wrap?.(r.head.rotation.x);
 }
 return {root,pose,show(on){shade.visible=root.visible=on},dispose(){
  shade.removeFromParent();shade.geometry.dispose();shade.material.dispose();shade.dispose();
  root.removeFromParent();disposeExplorerSkin(actor);
 }};
}

// Separate inspection lens only during the automatic call. Keep the pulse
// cues registered to the pegs even in narrow portrait or a resized viewport.
const look=new Vector3(),marker=new Vector3();
export function listenLens(stand,lens,box,mount){
 const width=innerWidth,height=innerHeight;
 const pos=stand.matrixWorld;look.set(-.26,1.364,.329).applyMatrix4(pos);
 lens.position.set(1.383,1.702,2.416).applyMatrix4(pos);
 lens.up.setFromMatrixColumn(pos,1);
 lens.lookAt(look);
 const range=lens.position.distanceTo(look);
 const scale=Math.min(box.width/2.67,box.height/2.05,522);
 lens.fov=360/Math.PI*Math.atan(height/(2*range*scale));
 lens.setViewOffset(width,height,width*.5-box.left-box.width*.5,height*.5-box.top-box.height*.5,width,height);
 lens.updateMatrixWorld(true);

 mount.left=box.left;mount.top=box.top;
 mount.mark=mount.projectBeat??=(x,y,z)=>{
  marker.set(x,y+1.43,z).applyMatrix4(pos).project(lens);
  marker.x=(marker.x+1)*.5*innerWidth-mount.left;
  marker.y=(1-marker.y)*.5*innerHeight-mount.top;
  return marker;
 };
}
