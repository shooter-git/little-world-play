import {Matrix4,Vector3} from '../../vendor/three.module.min.js';
import {WORLD_RADIUS,sampleSurface} from '../world/world-data.mjs';

// The tube faces local +Z. Keep the optical axis level across a slope and
// extend the sliders independently, around their three fixed hinge centres.
const delta=new Vector3(),fit=new Matrix4();
function surface(p,ground){
 const dir=p.clone().normalize().toArray();
 p.setLength(ground?ground.radiusAt(dir):WORLD_RADIUS+sampleSurface(dir));
 if(ground?.stoneLift)p.setLength(p.length()+ground.stoneLift(p.toArray()));
 return p;
}
export function fieldStand(root,distant){
 const tube=root.getObjectByName('telescope-barrel'),near=tube.geometry;
 const lens=root.getObjectByName('telescope-lens'),tubeY=tube.position.y,lensY=lens.position.y;
 // A white emitter washes out polished brass and dark timber at camp.
 // Share one dyed night fill on the entire rig, including the far mesh.
 const finish=tube.material;
 finish.emissive.set(0);
 finish.roughness=.52;
 finish.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   totalEmissiveRadiance=diffuseColor.rgb*(.155+.31*smoothstep(.21,.6,diffuseColor.b));
  `);
 };
 const legs=root.children.filter(c=>c.name.startsWith('telescope-tripod')).map((leg,i)=>{
  leg.updateMatrix();
  leg.matrixAutoUpdate=false;
  const a=i*2*Math.PI/3;
  return {leg,rest:leg.matrix.clone(),foot:new Vector3(.47*Math.sin(a),0,.47*Math.cos(a)),height:0};
 });
 const forward=new Vector3(),up=new Vector3(),base=new Vector3(),contact=new Vector3(),right=new Vector3();
 const playerFoot=new Vector3(),last=new Vector3(),facing=new Vector3();
 let open=false,supported=true,far=false,deck,rise=0,elapsed=0;
 return function place(player,heading,eye,ground,map,hide,quiet=false,dt=.32){
  root.visible=!!player.scoping&&!!player.grounded&&!player.diving&&map<.2&&!hide;
  if(!player.scoping){elapsed=0;open=false}
  if(!root.visible)return;
  const moving=elapsed<.32;
  elapsed=quiet ? .32 : Math.min(.32,elapsed+dt);
  up.fromArray(player.normal);forward.fromArray(heading);
  const moved=!open||!last.equals(up)||!facing.equals(forward)||deck!==ground?.stoneLift;
  if(moved){
   open=true;last.copy(up);facing.copy(forward);deck=ground?.stoneLift;
   right.crossVectors(up,forward).normalize();
   playerFoot.fromArray(player.position).addScaledVector(up,-1);
   base.copy(playerFoot).add(forward);
   surface(base,ground);
   const matrix=root.matrix.makeBasis(right,up,forward).setPosition(base);
   rise=0;
   for(const l of legs){
    surface(contact.copy(l.foot).applyMatrix4(matrix),ground);
    l.height=delta.subVectors(contact,base).dot(up);
    rise=Math.max(rise,l.height-.38);
   }
   if(rise)matrix.setPosition(base.addScaledVector(up,rise));
   // A cliff can put the stand several metres above or below its user.
   // Keep the sky viewer available, but never stretch a prop across a drop.
   supported=Math.abs(delta.subVectors(base,playerFoot).dot(up))<1.05&&
    legs.every(l=>rise-l.height<.92);
   root.matrixWorldNeedsUpdate=true;
  }
  if(!supported){root.visible=false;return}
  if(moving||moved){
   // Slide up to the stop as one unit. Both optics ride the saddle.
   const t=elapsed/.32,lower=.23*(1-t*t*(3-2*t));
   tube.position.y=tubeY-lower;
   lens.position.y=lensY-lower;
   for(const {leg,rest,height} of legs){
    const dy=(height-rise+lower)/1.133;
    fit.makeScale(1,1-dy,1).setPosition(0,1.12*dy-lower,0);
    leg.matrix.multiplyMatrices(fit,rest);
    leg.matrixWorldNeedsUpdate=true;
   }
  }
  if(distant){
   far=eye.distanceToSquared(base)>(far?8:10)**2;
   tube.geometry=far?distant:near;
  }
 };
}
