// Tideglass • the left hand rests on the rail. The right remains free
// to unclip the siphon and lead the moth. Local distances are in metres.
import * as T from '../../../../vendor/three.module.min.js';
import {COWRIE} from './cowrie-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';

const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
function curl(mesh){
 const src=mesh.geometry,geo=src.clone(),{regions:r,splitStart,parents}=mesh.userData;
 const p=src.attributes.position,original=mesh.morphTargetInfluences,slot=original.length;
 const turn=[];
 // Four six-sided loops per finger, then six seven-sided thumb loops.
 // Bend the cross sections too, so the pads retain their thickness.
 for(const tight of [false,true]){
  const d=new T.Float32BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
   const k=i<splitStart?i:parents[i-splitStart];
   if(k<r.finger0)continue;
   const thumb=k>=r.thumb,j=thumb?Math.floor((k-r.thumb)/7):Math.floor((k-r.finger0)%24/6);
   const digit=Math.floor((k-r.finger0)/24);
   if(!j)continue;
   const start=thumb?r.thumb+j*7:r.finger0+24*digit+6*j,n=thumb?7:6;
   let x0=0,y0=0,z0=0;
   for(let l=start;l<start+n;l++){x0+=p.getX(l)/n;y0+=p.getY(l)/n;z0+=p.getZ(l)/n}
   const [s,h,a]=thumb?[
    null,[368,13,.38],[378,32,1.1],[381,50,1.35],[tight?397.3:386,62,1.13],[tight?405:393,69,.78]
   ][j]:[
    null,[440,16,.56],[tight?(digit===1?455.6:455):465,47,1.56],[tight?437:458,69,2.13]
   ][j];
   const little=digit===3&&!thumb;
   const x=thumb?-[0,26,45,55,57,55][j]*.001:x0;
   const y=-(s+(little&&tight&&j>1?1.65:0))*.001,z=(h-(little&&j>1?6:0))*.001;
   const dy=p.getY(i)-y0,dz=p.getZ(i)-z0;
   d.setXYZ(i,x-x0,y+Math.cos(a)*dy+Math.sin(a)*dz-p.getY(i),z-Math.sin(a)*dy+Math.cos(a)*dz-p.getZ(i));
  }
  d.name=tight?'clench':'rest';turn.push(d);
 }
 geo.morphAttributes.position.push(...turn);
 mesh.geometry=geo;mesh.updateMorphTargets();mesh.morphTargetInfluences=original;
 original.push(0,0);
 return ()=>{mesh.geometry=src;original.length=slot;mesh.updateMorphTargets();mesh.morphTargetInfluences=original;geo.dispose()};
}

export async function loadRail(loader,guide){
 const group=await loadSculpture(loader,COWRIE,'cowrie.task');
 return mountRail(guide,group);
}
export function mountRail(guide,group){
 const near=group.getObjectByName('strand-posts'),far=group.getObjectByName('strand-distant');
 if(!near||!far)throw Error('Missing Tideglass posts');
 const fore=guide.getObjectByName('trade-tideglass-elbow-L');
 const rest=fore.morphTargetInfluences.length,clench=rest+1;
 const reset=curl(fore),pivot=guide.getObjectByName('keeper-pivot');
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide});
 for(const m of [near,far]){m.material.dispose();m.material=mat;m.receiveShadow=true}
 guide.add(group);
 const rotation=new T.Quaternion().setFromEuler(new T.Euler(-1.47596,Math.PI,0));
 const inv=new T.Quaternion();
 let pressure=0;
 return {
  draw(g,w,reduced,dt,range){
   group.visible=range<30;
   near.visible=range< (near.visible?9:8);far.visible=!near.visible;
   if(!g||!pivot.visible)return;
   if(pivot.rotation.y!==0){
    // A delayed stream can arrive after the keeper has turned to greet
    // a visitor. Restore her planted stance with the rail, including feet.
    pivot.rotation.y=0;g.planted.fill(0);g.stepping=-1;g.soles.fill(0,0,6);
   }
   if(w?.shallows&&w.mode==='talk'){
    const focus=w.page===0&&!reduced?ease((w.clock-.48)/1.03):1;
    g.head.rotation.set(.31-.22*focus,-.90+.95*focus,-.08+.07*focus);
    const face=g.face?.morphTargetInfluences;
    if(face){face[1]=-.65+.21*focus;face[2]=-.86}
    if(g.eyes?.morphTargetInfluences)g.eyes.morphTargetInfluences[0]=-.75+.82*focus;
   }
   const arm=g['arm-L'],elbow=g['elbow-L'];
   // Forearm length follows the authored joint chain. The crossbar
   // passes through (0, -.4204, .0446) in the local palm frame.
   arm.rotation.set(.04516,0,-.155);
   elbow.quaternion.copy(rotation).premultiply(inv.copy(arm.quaternion).invert());
   const tense=w?.siphon&&w.mode==='talk'&&w.page>=6;
   const target=tense?1:0;
   pressure=reduced?target:pressure+Math.sign(target-pressure)*Math.min(Math.abs(target-pressure),dt*(tense?1.9:1.35));
   g.left.fill(0);g.left[clench]=ease(pressure);g.left[rest]=1-g.left[clench];
  },
  dispose(){
   group.removeFromParent();mat.dispose();near.geometry.dispose();far.geometry.dispose();reset();
  }
 };
}
