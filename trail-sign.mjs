import * as T from './vendor/three.module.min.js';
import {WORLD_RADIUS,tangentBasis} from './world-data.mjs';

// Four inlaid flourishes interrupt the old continuous circle. Their tips point
// inward. Each vertex follows the same surface as a standing explorer.
export function trailSign(poi,ground){
 const radius=poi.kind==='landmark'?5:2.2;
 const center=new T.Vector3(...poi.position),n=new T.Vector3(...poi.normal);
 const forward=new T.Vector3(...tangentBasis(poi.normal).forward),right=n.clone().cross(forward);
 const pos=[],colors=[],indices=[],point=new T.Vector3(),unit=[];
 const water=!!poi.waterFeature;
 function mark(angle,r,light){
  point.copy(center).addScaledVector(forward,Math.cos(angle)*r).addScaledVector(right,Math.sin(angle)*r);
  point.normalize().toArray(unit);
  point.multiplyScalar(water?WORLD_RADIUS+.14:ground.radiusAt(unit)+.031).sub(center);
  pos.push(point.x,point.y,point.z);
  // Snow needs a dark enamel edge, still tinted by the current quest color.
  if(poi.region==='northlight'&&light<.8)colors.push(.009,.077,.16);else colors.push(light,light,light);
  return pos.length/3-1;
 }
 function stroke(a,t0,t1,steps,width,drift=0){
  for(let k=0;k<=steps;k++){
   const t=k/steps,b=a+t0+(t1-t0)*t;
   const w=.002+(poi.region==='northlight'?1.56:1)*width*Math.sin(t*Math.PI)**.72,r=radius+drift*t;
   const i=mark(b,r-w,.95);
   mark(b,r+w,.57);
   if(k)indices.push(i-2,i-1,i,i,i-1,i+1);
  }
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5;
  const steps=radius===5?11:6;
  for(const s of [-1,1]){
   stroke(a,.088*s,.70*s,steps,.027);
   stroke(a,.038*s,.175*s,3,.032,-.13);
  }
  const d=mark(a,radius-.17,.57);
  mark(a-.041,radius-.006,.9);mark(a,radius+.106,1);mark(a+.041,radius-.006,.9);
  indices.push(d,d+1,d+2,d,d+2,d+3);
  const j=mark(a+Math.PI*.25,radius-.052,.63);
  mark(a+Math.PI*.25-.029,radius,1);mark(a+Math.PI*.25,radius+.052,.66);mark(a+Math.PI*.25+.029,radius,1);
  indices.push(j,j+1,j+2,j,j+2,j+3);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeBoundingSphere();
 const material=new T.MeshBasicMaterial({color:poi.kind==='npc'?'#ffe2a2':'#9bf2d4',vertexColors:true,
  transparent:true,depthWrite:false,opacity:.68,side:T.DoubleSide,forceSinglePass:true});
 const sign=new T.Mesh(g,material);sign.position.copy(center);sign.name='Trail compass · '+poi.id;
 return sign;
}
