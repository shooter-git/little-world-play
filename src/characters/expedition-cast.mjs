import {tailorKerchief,expressions,keeperWrist,keeperBoots} from './atelier-motion.mjs';
import {brush,softenPointLight} from './atelier-cloth.mjs';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
import {tailorWings} from './cast-tailoring.mjs';
import {dressWildlife} from './cast-portraits.mjs';
import {MeshStandardMaterial,Group} from '../../vendor/three.module.min.js';
import {BIOMES} from '../world/world-data.mjs';

// Each head retains its original neck pivot. The two eye meshes share a joint
// local to each clone, so blinking does not upload vertex data or affect peers.
export function dressCast(kit,wardrobe){
 dressWildlife(kit,wardrobe);
 const paint=new MeshStandardMaterial({vertexColors:true,roughness:.78});
 paint.onBeforeCompile=s=>{
  softenPointLight(s);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.13+.31*rim*rim);
   #include <opaque_fragment>`);
 };
 const glass=new MeshStandardMaterial({vertexColors:true,roughness:.4});
 glass.onBeforeCompile=softenPointLight;
 for(const name of ['explorer',...BIOMES.map(b=>b.id)]){
  const id=name==='explorer'?name:'npc-'+name;
  const root=kit.getObjectByName(id),head=root.getObjectByName(id+'-head');
  const part=(type,material)=>{
   const o=wardrobe.getObjectByName(type+'-'+name);
   if(!o?.geometry?.attributes.color)throw Error('Missing painted '+type+' for '+name);
   o.material=material;
   o.castShadow=o.receiveShadow=true;
   return o;
  };
  const face=part('face',paint),eyes=part('gaze',glass),costume=part('costume',paint);
  eyes.name='blink';eyes.position.y=.018;
  head.clear();head.add(face,eyes);
  root.getObjectByName('outfitter')?.removeFromParent();
  if(name==='explorer'){
   // Keep the kinematic chain and flight attachment points. The new
   // surface is split at the shirt, neck, wrist and boot seams.
   for(const piece of root.children.slice())if(piece.isMesh)piece.removeFromParent();
   const dye=new MeshStandardMaterial({name:'actor-cloth',vertexColors:true,color:0x166978,roughness:.86});
   const sheet=wardrobe.userData.tailor;
   expressions(face,eyes);
   tailorKerchief(costume);
   face.material=brush(paint.clone(),sheet,0);
   costume.material=brush(paint.clone(),sheet,3);
   brush(dye,sheet,2);
   const twill=brush(paint.clone(),sheet,2);
   function fit(name,joint,material=paint){
    const mesh=wardrobe.getObjectByName(name).clone();
    mesh.material=material;mesh.castShadow=mesh.receiveShadow=true;
    joint.add(mesh);return mesh;
   }
   fit('dyed-banyan',root,dye).name='explorer__actor-cloth';
   root.add(costume);
   for(const side of ['L','R']){
    const joint=k=>root.getObjectByName('explorer-'+k+'-'+side);
    for(const k of ['arm','elbow','hand','leg','knee','ankle']){
     for(const piece of joint(k).children.slice())if(piece.isMesh)piece.removeFromParent();
    }
    fit('mantle-'+side,joint('arm'));
    fit('gauntlet-'+side,joint('elbow'));
    fit('glove-'+side,joint('hand'));
    fit('boot-'+side,joint('ankle'));
    fit('tailored-sleeve',joint('arm'),dye);
    fit('tailored-breeches',joint('leg'),twill);
   }
   tailorWings(root);
   continue;
  }
  const wash=wardrobe.userData.tailor;
  const cloth=brush(paint.clone(),wash,3),skin=brush(paint.clone(),wash,0);
  costume.material=cloth;
  const keeper=name==='fernwood',prefix=keeper?'keeper-':'trade-'+name+'-';
  if(face.userData.regions){face.material=skin;expressions(face,eyes);}
  // The six outfits share their vertex, UV, normal and index streams.
  // Join the individual pocket inserts once before cloning the actors.
  const keepsakes=wardrobe.getObjectByName('keepsakes-'+name);
  if(keepsakes){
   const uniform=costume.geometry;
   costume.geometry=mergeGeometries([uniform,keepsakes.geometry]);
   // Appended vertices have no seam parents, so keeperBoots leaves them rigid.
   uniform.dispose();
  }
  keeperBoots(costume);
  root.add(costume);
  for(const side of ['L','R'])for(const piece of ['arm','elbow']){
   const mesh=wardrobe.getObjectByName(prefix+piece+'-'+side);
   mesh.material=piece==='arm'?cloth:skin;
   mesh.castShadow=mesh.receiveShadow=true;
   if(piece==='elbow')keeperWrist(mesh,side==='R'?1:-1);
   root.getObjectByName(id+'-'+piece+'-'+side).add(mesh);
  }
  // Turn only the dressed body. The anchor, interaction and collision
  // remain in their original planetary frame.
  const pivot=new Group();pivot.name='keeper-pivot';
  pivot.add(...root.children.slice());root.add(pivot);
  const low=part('lookout',paint);
  low.name='lookout';low.visible=false;root.add(low);
 }
}

export function blink(eyes,t,phase=0,reduced=false){
 if(!eyes)return;
 const x=(t+phase)%5.89;
 const amount=reduced?0:Math.max(0,1-Math.abs(x-2.7)/.105,1-Math.abs(x-5.43)/.09);
 eyes.scale.y=1-.96*amount*amount*(3-2*amount);
 // The eyes move slightly ahead of the slower head turn, settling at centre.
 const glance=(t+phase+.22);
 eyes.position.x=reduced?0:.0027*Math.pow(.5+.5*Math.sin(glance*.77),3)*Math.sin(glance*.41);
}


// Badge assignment is stable across join order and reconnects.
export function coatIndex(id,identities,players){
 const badge=identities?.find(p=>p.id===id)?.badge;
 if(Number.isInteger(badge)&&badge>=0)return badge%4;
 return Math.max(0,Object.keys(players).sort().indexOf(id))%4;
}
