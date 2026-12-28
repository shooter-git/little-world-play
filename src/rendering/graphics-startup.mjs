import * as THREE from '../../vendor/three.module.min.js';
// Some mobile/software drivers reject multisampled high-performance contexts.
// Retry a standard WebGL2 context before declaring 3D unavailable.
export function createGraphicsRenderer(canvas,factory=options=>new THREE.WebGLRenderer(options)){
 let cause;
 for(const profile of [{antialias:true,powerPreference:'high-performance'},{antialias:false,powerPreference:'default'}]){
  try{return factory({canvas,alpha:false,...profile});}catch(error){cause=error;}
 }
 throw new Error('This browser could not start 3D graphics. Close other 3D tabs and retry, or open the game in another browser.',{cause});
}
