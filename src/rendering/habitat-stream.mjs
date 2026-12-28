import {Matrix4,Vector3,Frustum,Sphere} from '../../vendor/three.module.min.js';
const byDistance=(a,b)=>a.d-b.d;
const treeKinds=new Set(['tree','pine','palm','rock']);
// Visibility is budgeted per individual, then uploaded as a compact instance
// prefix. Buffered selection arrays make stationary updates allocation-free.
export function habitatStream(scatter,radius){
 const matrix=new Matrix4(),cameraUp=new Vector3(),mapPoint=new Vector3(),candidates=[],view=new Frustum(),sphere=new Sphere();
 for(const ch of scatter.chunks){
  ch.pool=ch.matrices.map((matrix,i)=>({ch,i,matrix,extra:ch.bank?.roots.includes(matrix)?ch.bank.cost:0,d:0,cost:0,low:false,reserve:0}));
  ch.batches=[{objects:ch.objects,list:[],last:[],casts:treeKinds.has(ch.kind)},{objects:ch.lowObjects,list:[],last:[],casts:false}];
  ch.bound=new Sphere().setFromPoints(ch.positions);
  ch.bound.radius+=22;
 }
 return function refresh(pos,camera,mapBlend,quality){
  camera.updateMatrixWorld();
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  cameraUp.copy(camera.position).normalize();mapPoint.copy(cameraUp).multiplyScalar(radius);
  const map=mapBlend>.5,performance=quality==='performance',balanced=quality==='balanced';
  const range=quality==='ultra'?72:quality==='high'?44:balanced?33:22;
  candidates.length=0;
  for(const ch of scatter.chunks){
   for(const batch of ch.batches)batch.list.length=0;
   if(!view.intersectsSphere(ch.bound))continue;
   const distance=ch.kind==='flower'?52:performance?119:161;
   for(const entry of ch.pool){
    const point=ch.positions[entry.i],d=point.distanceTo(pos);
    if(d>=distance&&!(map&&ch.kind!=='flower'&&point.dot(cameraUp)>.1*point.length()))continue;
    // Allow a full crown and moving shadow outside the camera's view.
    if(d>28&&!view.intersectsSphere(sphere.set(point,19)))continue;
    const low=ch.lowObjects.length>0&&(d>range+(entry.low?-1:1)||mapBlend>.4);
    entry.d=map?point.distanceTo(mapPoint):d;
    entry.low=low;entry.cost=low?ch.lowCost:ch.cost+entry.extra;
    candidates.push(entry);
   }
  }
  candidates.sort(byDistance);
  const limit=(map?260000:230000)*(performance?.245:balanced?.59:quality==='high'?.85:1);
  let spent=0;
  // Keep a nearby silhouette even if the detailed meshes would consume
  // the whole budget. Never feed a budget downgrade into distance hysteresis.
  const protect=range+15;
  for(const item of candidates){
   const ch=item.ch;
   const base=ch.lowObjects.length?ch.lowCost:ch.cost;
   item.reserve=!map&&item.d<=protect&&treeKinds.has(ch.kind)&&spent+base<=limit?base:0;
   spent+=item.reserve;
  }
  for(const item of candidates){
   const upgrade=item.cost-item.reserve;
   if(spent+upgrade<=limit){
    spent+=upgrade;
    item.ch.batches[+item.low].list.push(item.matrix);
   }else if(item.reserve)item.ch.batches[1].list.push(item.matrix);
  }
  // The four steep plantings share one compact index buffer per
  // region. Only include roots of trees selected for the near model.
  for(const ch of scatter.chunks)if(ch.bank){
   ch.bank.select(ch.batches[0].list);
  }
  scatter.triangles=spent;
  for(const ch of scatter.chunks)for(const batch of ch.batches){
   const {objects,list,last,casts}=batch;
   let match=list.length===last.length;
   for(let i=0;i<list.length&&match;i++)match=list[i]===last[i];
   for(const o of objects){
    o.visible=!!list.length;o.count=list.length;o.castShadow=casts;
    if(match||!list.length)continue;
    for(let i=0;i<list.length;i++)o.setMatrixAt(i,matrix.multiplyMatrices(list[i],o.userData.partTransform));
    if(ch.coppice){
     const attr=o.geometry.attributes.stool;
     for(let i=0;i<list.length;i++)attr.array.set(ch.coppice.get(list[i]),i*4);
     attr.clearUpdateRanges();attr.addUpdateRange(0,list.length*4);attr.needsUpdate=true;
    }
    o.instanceMatrix.clearUpdateRanges();
    o.instanceMatrix.addUpdateRange(0,list.length*16);
    o.instanceMatrix.needsUpdate=true;
   }
   batch.last=list;batch.list=last;
  }
 };
}
