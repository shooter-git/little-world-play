import * as T from '../../../vendor/three.module.min.js';
// Authored scenery uses local +Y as up, which must follow planetary gravity,
// not a steep triangle's outward face. Ground contact is handled independently.
const upright=new Set(['rock','kelp','coral','anemone','alpine','lamp-rest','echo','shelter','summit']);
const moving=new Set(['lanternfish','glassfin','ray','jelly','petrel']);
export function livingPlacement(source,key){
 source.updateMatrixWorld(true);
 if(source.userData.support)return {bounds:new T.Box3(...source.userData.support.map(v=>new T.Vector3().fromArray(v))),align:false};
 const bounds=new T.Box3().setFromObject(source);
 if(!upright.has(key)&&!moving.has(key)&&key!=='cavern')throw Error('Missing scenery orientation policy: '+key);
 if(!upright.has(key))return {bounds,align:false};
 const roots=new T.Box3(),point=new T.Vector3();
 source.traverse(part=>{if(!part.isMesh)return;const vertices=part.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);if(point.y<=bounds.min.y+.3)roots.expandByPoint(point);}
 });
 return {bounds:roots.isEmpty()?bounds:roots,align:false};
}
