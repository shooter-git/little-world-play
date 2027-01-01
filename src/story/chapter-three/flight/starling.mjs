// Aster's return stake. The anchor stays in simulation space. Only the three
// shoes conform to the visible triangles. They share a single draw per party member.
import * as T from '../../../../vendor/three.module.min.js';
const Y=new T.Vector3(0,1,0);
const frame=new T.Vector3(),sampleAxis=[],offset=new T.Vector3();
export function makeStake(model){
 const root=model.clone(true),pole=root.getObjectByName('starling-mast'),vane=root.getObjectByName('starling-vane');
 const hill=root.getObjectByName('starling-hill');
 if(!pole||!vane||!hill)throw Error('Incomplete return stake');
 // Rotation pivot at the brass hinge, in the fixed mast's frame.
 const hinge=new T.Group();hinge.position.set(0,1.236,0);
 vane.position.sub(hinge.position);root.add(hinge);hinge.add(vane);
 root.stake={pole,hill,hinge,planted:false,far:false,t:0,deformed:null};
 return root;
}
function bed(root,point,ground){
 const state=root.stake;
 const axis=frame.fromArray(point).sub(ground.centre).normalize();
 root.quaternion.setFromUnitVectors(Y,axis);
 root.position.fromArray(ground.sample(axis.toArray(sampleAxis)).position);
 const pole=state.pole;
 if(!state.deformed){
  state.source=pole.geometry.attributes.position;
  state.deformed=pole.geometry=pole.geometry.clone();
 }
 const dst=state.deformed.attributes.position,src=state.source;
 // The sockets remain round. Only the casting below the pivot follows
 // the change in height. Work once per placement, including network restores.
 for(let i=0;i<src.count;i++){
  const x=src.getX(i),y=src.getY(i),z=src.getZ(i);
  if(y>=.119||Math.hypot(x,z)<.08)continue;
  offset.set(x,0,z).applyQuaternion(root.quaternion).add(root.position).sub(ground.centre).normalize();
  const h=offset.fromArray(ground.sample(offset.toArray(sampleAxis)).position).sub(root.position).dot(axis);
  dst.setY(i,y+h*Math.min(1,(.119-y)/.062));
 }
 dst.needsUpdate=true;
 state.deformed.computeBoundingSphere();
 state.anchor=point.slice();
 state.planted=true;state.t=0;
}
export function updateStake(root,point,ground,eye,dt,quiet,avatars){
 const s=root.stake,a=s.anchor;
 if(!s.planted||point[0]!==a[0]||point[1]!==a[1]||point[2]!==a[2])bed(root,point,ground);
 // A new stake is placed between the pilot's boots. Extend it only
 // once the party is clear. Passing back over it never replays the action.
 let clear=true;
 for(const actor of avatars.values()){
  if(actor.root.visible&&actor.root.position.distanceToSquared(root.position)<.68**2){clear=false;break;}
 }
 if(clear)s.t=quiet?1:Math.min(1,s.t+dt/.52);
 s.far=root.position.distanceToSquared(eye)>(s.far?13**2:16**2);
 s.hill.visible=clear&&s.far;
 s.pole.visible=clear&&!s.far;
 s.hinge.visible=s.pole.visible&&s.t>=.45;
 s.pole.scale.y=1-.93*(1-Math.min(1,s.t/.45))**3;
 s.hinge.rotation.y=Math.min(1,(1-s.t)/.55)**3*1.48;
}
export function retireStake(root){
 root.stake.deformed?.dispose();
 root.removeFromParent();
}

// The lens uses the second row of the vertex-paint UV sheet. Keep the
// brass cage opaque and unlit by the lens. No point light or bloom pass.
export function finishStakes(root){
 const material=root.getObjectByName('starling-mast').material;
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying float wick;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    wick=step(.5,uv.y);
  `);
  shader.fragmentShader='varying float wick;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(.35+wick*vec3(3.,1.31,.38));
  `);
 };
 return root;
}
