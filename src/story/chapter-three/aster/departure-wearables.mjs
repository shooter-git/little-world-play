import {ATELIER} from '../../../rendering/atelier-assets.mjs';
import {stitch} from '../../../characters/cast-tailoring.mjs';
import {Vector3,Quaternion,Group,Matrix4} from '../../../../vendor/three.module.min.js';

const up=new Vector3(0,1,0);
function fitBottle(model,packed){
 // The bottle clips to the left strap or the central jet bracket.
 // Keep the collar and hose ends fixed at their shoulder socket.
 const depth=packed?-.665:-.494;
 const x=packed?0:-.129;
 model.air.position.setX(x).setZ(depth);
 if(model.ring)model.ring.position.set(-x/.43,.62,-depth/.43);
 if(model.hose?.morphTargetInfluences)model.hose.morphTargetInfluences[0]=packed?1:0;
}

// The regulator follows the jaw. Fade into the fixed shoulder socket
// along the lower leather straps, without pulling the hose or the bottle.
// Both the full and compact stitches store their vertices in chest space.
function laceMask(actor,mesh){
 const {ring}=actor.departureWearables;
 const {head,chest}=actor.rig;
 const skin=mesh.skeleton;
 const collar=skin.bones.indexOf(ring);
 if(collar<0)throw Error('Missing collar binding');
 const jaw=skin.bones.length;
 const rest=new Matrix4().makeTranslation(-head.position.x,-head.position.y,-head.position.z);
 rest.multiply(chest.matrixWorld.clone().invert());
 // The companion assembly can stream in during a turn. Bind at rest
 // even when the head is already looking away from the flight path.
 skin.bones.push(head);skin.boneInverses.push(rest);
 skin.init();
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
 for(let i=0;i<position.count;i++){
  if(skinIndex.getX(i)!==collar)continue;
  const t=Math.min(1,Math.max(0,(position.getZ(i)+.018)/.091));
  const w=t*t*(3-2*t);
  skinIndex.setY(i,jaw);skinWeight.setXY(i,1-w,w);
 }
}

function rigMask(actor,mount){
 const model=actor.departureWearables;
 const mask=model.ring;
 if(!mask?.isMesh||actor.rig?.head?.parent!==mount)return;
 const socket=new Group();socket.name=mask.name;
 socket.position.copy(mask.position);
 mask.parent.add(socket);socket.add(mask);
 mask.name='regulator';mask.position.set(0,0,0);
 model.ring=socket;
 mount.updateWorldMatrix(true,true);
 model.mask=stitch(mount,[mask],'Breathing mask',undefined,true);
 laceMask(actor,model.mask);
 model.mask.visible=false;
}

// Both travel views rig the same equipment in the local chest frame, so
// banking, walking and the zero-G recovery pose cannot leave the pack behind.
export function mountEquipment(actor,jet,air){
 const mount=actor.rig?.chest||actor.root,offset=mount===actor.root?0:1.02;
 jet.position.set(0,1.04-offset,-.465);jet.scale.setScalar(.72);
 air.position.set(-.129,1.222-offset,-.609);air.scale.setScalar(.43);
 mount.add(jet,air);
 const model={jet,air,swivel:new Quaternion(),ring:air.getObjectByName('collar'),hose:air.getObjectByName('air-hose'),
  left:jet.getObjectByName('left-hinge'),right:jet.getObjectByName('right-hinge')};
 model.carriers=[model.left,model.right].map(hinge=>hinge?.getObjectByName(hinge.name+'-carrier'));
 fitBottle(model,true);model.packed=true;
 actor.departureWearables=model;
 rigMask(actor,mount);
 return model;
}

// Each piece shares a bone with the detailed equipment. At normal chase
// distance a distant fully-equipped explorer draws the whole kit once.
export function bindPorter(actor,source){
 const model=actor.departureWearables;
 if(!model||model.compact||!source)return;
 const {jet,air,ring,carriers}=model;
 const anchors=[jet,...carriers,air,air,ring];
 if(!anchors.every(Boolean))return;
 const pieces=['cradle','port','starboard','bottle','tube','mask'].map(name=>source.getObjectByName(name).clone());
 const mount=jet.parent;
 const rotations=carriers.map(c=>c.quaternion.clone());
 carriers.forEach(c=>c.quaternion.copy(c.parent.quaternion).invert());
 fitBottle(model,true);
 pieces.forEach((piece,i)=>anchors[i].add(piece));
 mount.updateWorldMatrix(true,true);
 model.compact=stitch(mount,pieces,'Departure gear',undefined,true);
 if(model.mask)laceMask(actor,model.compact);
 model.compact.visible=false;
 carriers.forEach((c,i)=>c.quaternion.copy(rotations[i]));
 if(!model.packed)fitBottle(model,false);
}
export function removePorter(actor){
 const detail=actor.departureWearables?.compact;
 if(!detail)return;
 detail.removeFromParent();detail.geometry.dispose();detail.skeleton.dispose();
 delete actor.departureWearables.compact;
}
export function deployEquipment(actor,packed,oxygen,folded,dt=1/60,reduced=false){
 const model=actor.departureWearables;
 if(!model)return;
 const {jet,air,left,right}=model;
 if(!!packed!==model.packed)fitBottle(model,!!packed);
 model.packed=!!packed;
 const suit=actor.partySuit;
 const compact=!!(model.compact&&packed&&oxygen&&(suit?.simplified||suit?.low.visible));
 if(model.compact)model.compact.visible=compact;
 const hold=packed&&oxygen&&model.waiting&&!model.compact;
 jet.visible=!!packed&&!compact&&!hold;
 air.visible=!!oxygen&&!compact&&!hold;
 if(model.mask)model.mask.visible=air.visible;
 const target=folded?1.1:0;
 const response=reduced||model.angle===undefined||!packed?1:1-Math.exp(-Math.min(.12,dt)*13);
 const angle=(model.angle||0)+(target-(model.angle||0))*response;
 model.angle=Math.abs(angle-target)<.0001?target:angle;
 if(left)left.rotation.z=model.angle;
 if(right)right.rotation.z=-model.angle;
 // Counter-rotate the carrier on the axle. Both pods swing aft on their
 // upright swivels as the linkage closes. Nozzle sockets ride with them.
 for(let i=0;i<2;i++){
  const carrier=model.carriers[i];
  if(!carrier)continue;
  const yaw=(i===0?-1:1)*model.angle*.87;
  model.swivel.setFromAxisAngle(up,yaw);
  carrier.quaternion.copy(carrier.parent.quaternion).invert().multiply(model.swivel);
 }
}

export function detachEquipment(actor){
 const model=actor.departureWearables;
 if(!model)return;
 removePorter(actor);
 if(model.mask){
  model.mask.removeFromParent();model.mask.geometry.dispose();model.mask.skeleton.dispose();
 }
 model.jet.removeFromParent();model.air.removeFromParent();
 delete actor.departureWearables;
}

function release(models){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 for(const root of models)root.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
   materials.add(m);
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  }
 });
 for(const t of textures)t.dispose();
 for(const m of materials)m.dispose();
 for(const g of geometries)g.dispose();
}

export function createPorterLibrary(loader){
 let source,pending,deadline,disposed=false;
 // Start the shared stitch alongside the first remote kit. While waiting,
 // avoid flashing three high-detail sets on the first distant frame.
 function prepare(){
  if(pending||disposed)return;
  deadline=performance.now()+1500;
  pending=loader.loadAsync('./assets/stream/'+ATELIER.porter+'.task').then(result=>{
   if(disposed)release([result.scene]);else source=result.scene;
  }).catch(()=>{deadline=0;});
 }
 return {
  prepare,
  update(actor,jet,air){
   const suit=actor.partySuit,model=actor.departureWearables;
   if(!model)return;
   model.waiting=false;
   if(disposed||!jet||!air||!suit||model.compact)return;
   prepare();
   if(!(suit.simplified||suit.low.visible))return;
   if(source)bindPorter(actor,source);
   else model.waiting=performance.now()<deadline;
  },
  dispose(){if(disposed)return;disposed=true;if(source)release([source]);}
 };
}
export function createDepartureWearables(loader){
 const porters=createPorterLibrary(loader);
 let disposed=false,pending=null,models=null,failed=false;
 const attached=new Set();
 function ready(){
  const downloads=['trailjet','breathing-mantle'].map(n=>loader.loadAsync('./assets/'+n+'.task'));
  return Promise.allSettled(downloads).then(results=>{
   const loaded=results.filter(r=>r.status==='fulfilled').map(r=>r.value.scene);
   failed=loaded.length!==downloads.length;
   if(disposed||failed)release(loaded);else models=loaded;
  }).finally(()=>pending=null);
 }
 return {
  update(actor,p,dt=1/60,reduced=false){
   if(disposed)return;
   const needed=p.departurePack||p.departureAir;
   if(actor.partySuit&&p.departurePack&&p.departureAir)porters.prepare();
   if(needed&&!models&&!pending&&!failed)pending=ready();
   if(models&&!actor.departureWearables&&needed){
    mountEquipment(actor,models[0].clone(true),models[1].clone(true));
    attached.add(actor);
   }
   if(actor.departureWearables)porters.update(actor,p.departurePack,p.departureAir);
   deployEquipment(actor,p.departurePack,p.departureAir,p.departureFolded,dt,reduced);
  },
  detach(actor){
   if(!attached.delete(actor))return;
   detachEquipment(actor);
  },
  dispose(){
   disposed=true;porters.dispose();
   for(const actor of attached)this.detach(actor);
   if(models)release(models);
   models=null;
  }
 };
}
