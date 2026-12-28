// Scene 08. This animal is a local sighting, never a quest gate or a new save flag.
import * as T from '../../../../vendor/three.module.min.js';
import {COAST} from '../../../world/coast-data.mjs';
import {WORLD_RADIUS as R,tangentBasis} from '../../../world/world-data.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {UNDERTOW} from './undertow-art.mjs';
const V=T.Vector3,up=new V(...COAST.reef),basis=tangentBasis(COAST.reef),
 side=new V(...basis.right),sea=new V(...basis.forward);
const {clamp,smoothstep}=T.MathUtils;

// The margin of the drop runs away from the buoy in the -sea direction.
// Sample the rendered seabed once per approach, away from the shallow bank.
export function crossing(position,ground){
 const x=clamp(position.dot(side),-7,2),z=clamp(position.dot(sea)-2.4,-9,-3.4);
 const depth=clamp(R-position.length()+1.86,1.94,3.68);
 const path=[],normal=[];
 for(let i=-12;i<=15;i++){
  const a=i<0?i*i:0,b=i>0?i*i:0;
  const u=x-.84*i-.027*a+.023*b,v=z-.36*i-.058*a-.046*b;
  const p=up.clone().multiplyScalar(R).addScaledVector(side,u).addScaledVector(sea,v).normalize();
  const floor=ground.radiusAt(p.toArray(normal));
  p.multiplyScalar(Math.max(floor+1.04,R-depth-.016*b+.095*Math.sin(i*.47)));
  path.push(p);
 }
 return new T.CatmullRomCurve3(path);
}

function rig(mesh){
 const g=mesh.geometry,r=mesh.userData.regions,pos=g.attributes.position;
 const limb=new Float32Array(pos.count);
 limb.fill(1,r.head,r.frontPort);
 for(const [label,s,end] of [['Port',-1,r.frontStarboard],['Starboard',1,pos.count]]){
  limb.fill(2*s,r['front'+label],r['rear'+label]);
  limb.fill(3*s,r['rear'+label],end);
 }
 g.setAttribute('fin',new T.BufferAttribute(limb,1));
 g.computeBoundingSphere();g.boundingSphere.radius+=.35;
 return g;
}

// One opaque, fogged draw. Fold the wrists later than the shoulders and
// let the hind paddles trail. Colour and edge light follow the moving normals.
function enamel(clock,light){
 const m=new T.MeshBasicMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  s.uniforms.stroke=clock;s.uniforms.sight=light;
  s.vertexShader=`attribute float fin;uniform float stroke,sight;
  mat2 swing(float t){float c=cos(t),b=sin(t);return mat2(c,b,-b,c);}
  `+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position,N=normal;
   float h=sign(fin),a=stroke+.105*h;
   if(abs(fin)==2.){
    vec3 root=vec3(.307*h,-.058,.307);
    vec3 p=position-root;
    float reach=smoothstep(.0,.66,p.x*h);
    float cycle=a-reach*.61;
    float fold=pow(.5+.5*cos(cycle),3.);
    float beat=.52*sin(cycle)*(.76+.24*reach);
    mat2 down=swing(h*beat);
    mat2 back=swing(-h*(.14+.57*reach)*fold);
    p.xy=down*p.xy; N.xy=down*N.xy;
    p.xz=back*p.xz; N.xz=back*N.xz;
    transformed=root+p;
   }else if(abs(fin)==3.){
    transformed.y+=.066*h*sin(a-.65)*smoothstep(.33,.67,-position.z);
   }else if(fin==1.){
    transformed.z+=.023*sin(stroke-.85);
    transformed.y+=.018*cos(stroke-.7);
   }
   vec3 viewN=normalize(normalMatrix*N);
   float edge=pow(1.-abs(dot(viewN,normalize((modelViewMatrix*vec4(transformed,1.)).xyz))),3.);
   float key=smoothstep(-.5,.8,dot(N,normalize(vec3(.42,.94,.21))));
   vColor.rgb=vColor.rgb*mix(vec3(.27,.44,.53),vec3(1.,1.08,1.12),key)
      +edge*vec3(.13,.39,.42)*(.25+.75*key);
   vColor.rgb*=sight;
  `);
 };
 return m;
}

export function makeUndertow(scene,loader,ground){
 const near=new V(),aim=new V(),right=new V(),top=new V(),matrix=new T.Matrix4();
 const clock={value:0},light={value:0};
 let actor,high,low,pending=false,disposed=false,retry=0,still=0,path,age=0;
 async function stream(){
  pending=true;
  try{
   const group=await loadSculpture(loader,UNDERTOW,'undertow.task');
   if(!disposed){
    high=rig(group.getObjectByName('amberback'));low=rig(group.getObjectByName('amberback-low'));
    actor=new T.Mesh(low,enamel(clock,light));actor.name='Amberback';actor.visible=false;scene.add(actor);
   }
   group.traverse(o=>{if(o.isMesh){o.material.dispose();if(disposed)o.geometry.dispose()}});
  }catch{retry=6}finally{pending=false}
 }
 function update(p,camera,dt,day,small,hidden){
  if(!path&&p.mode!=='dive'){still=0;return}
  const distance=near.fromArray(p.position).addScaledVector(up,-R).lengthSq();
  const diving=p.mode==='dive';
  if(!actor&&!pending&&diving&&distance<30**2&&day<.48&&!hidden&&(retry-=dt)<=0)stream();
  if(hidden||distance>28**2||day>.45){
   if(actor)actor.visible=false;
   still=0;path=null;return;
  }
  if(!path){
   const quiet=diving&&day<.25&&distance<10**2&&!p.lanternOn&&aim.fromArray(p.velocity).lengthSq()<.35**2;
   still=quiet?still+dt:0;
   if(still<18||!actor)return;
   path=crossing(near.fromArray(p.position),ground);age=still-18;
  }else age+=dt;
  if(age>=27){actor.visible=false;path=null;still=0;return}
  path.getPoint(age/27,actor.position);
  path.getPoint(Math.min(1,(age+.025)/27),aim).sub(actor.position).normalize();
  right.crossVectors(up,aim).normalize();top.crossVectors(aim,right);
  matrix.makeBasis(right,top,aim);actor.quaternion.setFromRotationMatrix(matrix);
  const beat=(age-12)*Math.PI/2;
  clock.value=beat+Math.PI+.3*Math.sin(beat);
  actor.rotateZ(.074*Math.sin(beat-.62));
  actor.visible=true;
  view(camera,small);
  light.value=.87*smoothstep(age,0,6)*smoothstep(27-age,0,5);
 }
 function view(camera,small){
  if(actor?.visible)actor.geometry=camera.position.distanceToSquared(actor.position)<(small?12:16)**2?high:low;
 }
 return {update,view,dispose(){
  disposed=true;
  if(actor){actor.removeFromParent();actor.material.dispose();high.dispose();low.dispose()}
 }};
}
