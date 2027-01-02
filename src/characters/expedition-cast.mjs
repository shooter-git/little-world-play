import {tailorKerchief,expressions,keeperWrist,keeperBoots} from './atelier-motion.mjs';
import {brush,softenPointLight} from './atelier-cloth.mjs';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
import {tailorWings} from './cast-tailoring.mjs';
import {dressWildlife} from './cast-portraits.mjs';
import {MeshStandardMaterial,Group,Float32BufferAttribute} from '../../vendor/three.module.min.js';
import {BIOMES} from '../world/world-data.mjs';

// Each head retains its original neck pivot. The two eye meshes share a joint
// local to each clone, so blinking does not upload vertex data or affect peers.
const portraitOrder=['clover','sunstone','shell','tideglass','ember','northlight'];
// Extend just the outsole lip through the small gap between the
// authored anchor and the rendered ground. Fade before the instep so
// the ankle, stance, hand targets and world position stay unchanged.
function seatSoles(mesh){
 const p=mesh.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);
  if(y<.04)p.setY(i,y-.003*Math.min(1,1-y/.04));
 }
}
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
 const glass=new MeshStandardMaterial({vertexColors:true,roughness:.71});
 glass.onBeforeCompile=softenPointLight;
 const palm=wardrobe.userData.palm;
 const palms=palm&&brush(paint.clone(),palm,6,true);
 if(palms)palms.roughness=.87;
 const pigment=wardrobe.userData.guild;
 const guild=pigment&&brush(paint.clone(),pigment,5,true);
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
   const {regions}=face.userData;
   if(regions?.endSkin&&wardrobe.userData.sienna){
    projectPortrait(face,regions.tresses,regions.endTresses,.49,.332,576);
    face.material=brush(paint.clone(),wardrobe.userData.sienna,4,true);
   }else face.material=brush(paint.clone(),sheet,0);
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
  const keeper=name==='fernwood',prefix=keeper?'keeper-':'trade-'+name+'-';
  const cloth=brush(paint.clone(),wash,keeper?3:2,true),skin=brush(paint.clone(),wash,0,true);
  costume.material=cloth;
  if(face.userData.regions){
   face.material=skin;
   // Match the studio projection on the rest pose. The mouth, eyes,
   // earrings and every animated hair strand retain their own paint.
   const {regions}=face.userData;
   if(keeper&&regions.endSkin&&wardrobe.userData.glaze){
    projectPortrait(face,regions.coils,regions.endCoils,.44,.35,768);
    face.material=brush(paint.clone(),wardrobe.userData.glaze,4,true);
   }else if(guild&&regions.speaking!==undefined){
    projectPortrait(face,null,null,.44,.38,1088,portraitOrder.indexOf(name));
    face.material=guild;
   }
   expressions(face,eyes);
  }
  // The six outfits share boot and attachment tags across tailored patterns.
  // Join the individual pocket inserts once before cloning the actors.
  const keepsakes=wardrobe.getObjectByName('keepsakes-'+name);
  if(keepsakes){
   const uniform=costume.geometry;
   costume.geometry=mergeGeometries([uniform,keepsakes.geometry]);
   // Appended vertices have no seam parents, so keeperBoots leaves them rigid.
   uniform.dispose();
  }
  const needsTread=keeper||name==='clover'||name==='ember';
  if(needsTread)seatSoles(costume);
  keeperBoots(costume);
  root.add(costume);
  for(const side of ['L','R'])for(const piece of ['arm','elbow']){
   const mesh=wardrobe.getObjectByName(prefix+piece+'-'+side);
   mesh.material=piece==='arm'?cloth:(palms||skin);
   mesh.castShadow=mesh.receiveShadow=true;
   if(piece==='elbow')keeperWrist(mesh,side==='R'?1:-1);
   const joint=root.getObjectByName(id+'-'+piece+'-'+side);
   // Mira's fitted sleeve pivots under the cap, not at its outer welt.
   if(keeper&&piece==='arm')joint.position.x=side==='R'?.240:-.240;
   joint.add(mesh);
  }
  // Turn only the dressed body. The anchor, interaction and collision
  // remain in their original planetary frame.
  const pivot=new Group();pivot.name='keeper-pivot';
  pivot.add(...root.children.slice());root.add(pivot);
  const low=part('lookout',paint);
  if(needsTread)seatSoles(low);
  low.name='lookout';low.visible=false;root.add(low);
 }
}

export function blink(eyes,t,phase=0,reduced=false){
 if(!eyes)return;
 const x=(t+phase)%5.89;
 // A fast close, short hold and slower opening. Hold long enough to
 // read the closure even when a phone samples the motion at 30 Hz.
 const d=x<4?x-2.7:x-5.43;
 const amount=reduced?0:Math.max(0,Math.min(1,1-(Math.abs(d)-.018)/(d<0?.074:.123)));
 const closure=amount*amount*(3-2*amount);
 const glance=t+phase+.22;
 const ahead=reduced?0:Math.pow(.5+.5*Math.sin(glance*.77),3)*Math.sin(glance*.41);
 if(eyes.morphTargetDictionary?.close===1){
  // Some close-ups call blink on its own, without a later express pass.
  eyes.morphTargetInfluences[0]=Math.tanh(1.24*ahead);
  eyes.morphTargetInfluences[1]=closure;
 }else{
  eyes.scale.y=1-.96*closure;
  eyes.position.x=.0027*ahead;
 }
}


// Badge assignment is stable across join order and reconnects.
export function coatIndex(id,identities,players){
 const badge=identities?.find(p=>p.id===id)?.badge;
 if(Number.isInteger(badge)&&badge>=0)return badge%4;
 return Math.max(0,Object.keys(players).sort().indexOf(id))%4;
}

// Both Cycles portraits reserve two thirds for the face and the remaining
// strip for curls. The unpainted islands use (0,0) to retain vertex colour.
function projectPortrait(face,start,end,v,height,width,slot=-1){
 const {regions,splitStart,parents}=face.userData;
 const p=face.geometry.attributes.position;
 const uv=new Float32BufferAttribute(new Float32Array(2*p.count),2);
 for(let i=0;i<p.count;i++){
  const original=i<splitStart?i:parents[i-splitStart];
  if(original<regions.endSkin){
   if(slot<0)uv.setXY(i,(.5+p.getX(i)/.332)*2/3,v+p.getY(i)/height);
   else uv.setXY(i,(slot%3+.5+p.getX(i)/.34)*320/width,(Math.floor(slot/3)+v+p.getY(i)/height)/2);
  }else if(slot>=0){
   // Keep the painted strokes continuous at UV duplicates while excluding
   // the metal combs, cloth tie, felt and glasses from the hair wash.
   const {locks,felt,tie,endTie,forelock,endForelock,bristles,smile}=regions;
   if((original>=locks&&original<felt&&!(original>=tie&&original<endTie))||
      (original>=forelock&&original<endForelock)||(original>=bristles&&original<smile)){
    const lock=face.geometry.attributes.uv;
    uv.setXY(i,(964+120*lock.getX(i))/width,.01+.98*lock.getY(i));
   }else if(original>=regions.hat&&original<regions.pin){
    // Brush along the warp of wool, across the bias of silk and
    // around the bundled straw. Keep pins, feathers and gems clean.
    const warp=face.geometry.attributes.uv;
    const u=warp.getX(i),v=warp.getY(i);
    const wool=regions.turnup!==undefined;
    // Match the two cut edges at u=0 and u=1. Only use a
    // shallow sweep of the grain on wool to keep the ribs distinct.
    const course=Math.abs(u*2-1);
    uv.setXY(i,(964+120*(wool?.18+.29*course:v))/width,.01+.98*(wool?v:course));
   }
  }else if(original>=regions.felt&&original<regions.hatBand){
   // Sweep the grain around the crown and out from the bound edge.
   // Fold the sample at the back seam so both sides meet at the same dye.
   const warp=face.geometry.attributes.uv;
   const course=Math.abs(2*warp.getX(i)-1);
   // The next repeat marks felt. Its brushwork is softer than hair.
   uv.setXY(i,1+(386+188*(.035+.93*course))/width,.07+.84*warp.getY(i));
  }else if(original>=start&&original<end){
   // Preserve each UV copy, even when it shares a morph parent.
   const lock=face.geometry.attributes.uv;
   uv.setXY(i,2/3+(2+(width/3-4)*lock.getX(i))/width,.01+.98*lock.getY(i));
  }
 }
 face.geometry.setAttribute('uv',uv);
}
