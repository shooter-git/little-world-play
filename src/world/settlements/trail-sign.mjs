import * as T from '../../../vendor/three.module.min.js';
import {WORLD_RADIUS,tangentBasis} from '../world-data.mjs';

// Causeway compass. The narrow dimension of each ribbon runs from -1 to
// +1 and the stars from 0 at the stud to 1 at the rim. All the metalwork
// shares a single surface, so no two translucent faces need to overlap.
export function trailSign(poi,ground){
 const radius=poi.kind==='landmark'?5:2.2;
 const center=new T.Vector3(...poi.position),n=new T.Vector3(...poi.normal);
 const forward=new T.Vector3(...tangentBasis(poi.normal).forward),right=n.clone().cross(forward);
 const pos=[],enamel=[],colors=[],indices=[],point=new T.Vector3(),unit=[];
 const water=!!poi.waterFeature;
 function mark(angle,r,light,edge){
  point.copy(center).addScaledVector(forward,Math.cos(angle)*r).addScaledVector(right,Math.sin(angle)*r);
  point.normalize().toArray(unit);
  point.multiplyScalar(water?WORLD_RADIUS+.14:ground.radiusAt(unit)+.031).sub(center);
  pos.push(point.x,point.y,point.z);
  enamel.push(edge);
  if(light<0)colors.push(.009,.077,.16);
  else colors.push(light,light,.91*light);
  return pos.length/3-1;
 }
 const a0=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
 function facet(i,j,k){
  // Wind every facet toward the sky, including the mirrored flourishes.
  a0.fromArray(pos,3*i);
  u.fromArray(pos,3*j).sub(a0);
  v.fromArray(pos,3*k).sub(a0);
  if(u.cross(v).dot(n)>0)indices.push(i,j,k);else indices.push(i,k,j);
 }
 const size=radius===5?1.24:1;
 const width=(poi.region==='northlight'||water ? .067 : .050)*size;
 const steps=radius===5?11:6;
 function quill(a,side){
  for(let k=0;k<=steps;k++){
   const t=k/steps,b=a+side*(.195/radius+(.7854-.137/radius-.195/radius)*t);
   const w=width*(.27+.73*Math.sin(t*Math.PI)**.68);
   const i=mark(b,radius-w,1.34,-1);
   mark(b,radius+w,-1,1);
   if(k){facet(i-2,i-1,i);facet(i,i-1,i+1)}
  }
  const d=mark(a+side*.097/radius,radius-.083,-1,1);
  mark(a+side*.23/radius,radius-.081,1.56,-1);
  mark(a+side*.415/radius,radius-.188,1.04,-1);
  mark(a+side*.219/radius,radius-.159,-1,1);
  facet(d,d+1,d+3);facet(d+1,d+2,d+3);
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5;
  quill(a,-1);quill(a,1);
  // Repeat the four-point brass compass from the trail paving. Narrow
  // the shoulder beneath each point and cut alternating facets into it.
  const stud=mark(a,radius,1.74,0);
  for(const [x,y,lit]of [[0,-.226,1],[.055,-.054,-1],[.159,0,.9],[.055,.055,-1],[0,.161,1],[-.055,.055,-1],[-.159,0,1],[-.055,-.054,-1]])
   mark(a+x*size/radius,radius+y*size,lit,1);
  for(let j=0;j<8;j++)facet(stud,stud+1+j,stud+1+(j+1)%8);
  const b=a+Math.PI*.25,d=mark(b,radius,1.7,0);
  mark(b,radius-.066,-1,1);mark(b-.10/radius,radius,1,1);
  mark(b,radius+.066,-1,1);mark(b+.10/radius,radius,1,1);
  for(let j=0;j<4;j++)facet(d,d+1+j,d+1+(j+1)%4);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('enamel',new T.Float32BufferAttribute(enamel,1));
 g.setIndex(indices);g.computeBoundingSphere();
 const material=new T.MeshBasicMaterial({color:poi.kind==='npc'?'#ffe2a2':'#9bf2d4',vertexColors:true,
  transparent:true,depthWrite:false,opacity:.68,side:T.FrontSide});
 // Fade the enamel into a single readable stroke when the two rims
 // would be less than a pixel apart. Use the existing quest tint.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float enamel; varying float edge;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n edge=enamel;');
  shader.fragmentShader='varying float edge;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float span=fwidth(edge);
   float border=smoothstep(.45,.83,abs(edge));
   vec3 metal=mix(diffuse*vec3(1.14,1.07,.84),diffuseColor.rgb,.43);
   vec3 stroke=mix(metal,vec3(.008,.067,.077),border);
   diffuseColor.rgb=mix(stroke,mix(metal,vec3(.014,.099,.119),.35),smoothstep(.35,1.65,span));
  `);
 };
 const sign=new T.Mesh(g,material);sign.position.copy(center);sign.name='Trail compass · '+poi.id;
 // Transparent water renders at order 2 and otherwise covers its
 // own signs. Single-sided faces hide the inlay from submerged eyes.
 if(water)sign.renderOrder=3;
 return sign;
}
