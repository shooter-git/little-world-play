// The sheltered side of Copperwind. Motion is visual only, synchronized on
// simulation time for returning players and their guests. +Z faces the screen.
import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {HOLLOW} from './hollow-art.mjs';
const smooth=T.MathUtils.smoothstep,up=new T.Vector3(0,1,0);
const paint=()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86,vertexColors:true});
function mate(side,plumage,feathers){
 const root=new T.Group(),body=new T.Mesh(plumage,paint()),wings=new T.Mesh(feathers,paint());
 root.name=side<0?'Dusk':'Dawn';root.add(body,wings);
 if(side>0){
  body.material.color.setRGB(.88,.94,1);wings.material.color.copy(body.material.color);
  root.scale.setScalar(.95);
 }
 const folded={value:1};
 wings.material.customProgramCacheKey=()=> 'swallow-fold-1';
 wings.material.onBeforeCompile=sh=>{
  sh.uniforms.folded=folded;
  sh.vertexShader='uniform float folded;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float lengthwise=max(0.,abs(position.x)-.079)*folded;
  transformed.x-=sign(position.x)*.926*lengthwise;
  transformed.z-=.48*lengthwise;
  transformed.y-=.19*lengthwise;`);
 };
 // The launch glides past the screen to survey-lift. Climb over the core,
 // bank around the far shoulder and return in the lee without a wingbeat.
 const x=side*.216,y=side<0?.873:.869,rest=new T.Vector3(x,y,.302),landing=new T.Vector3(x,y,.462);
 const track=[rest,new T.Vector3(x,1.11,1.4),new T.Vector3(1.47,1.47,5.2),
  new T.Vector3(6,2.4,12),new T.Vector3(13,4.8,22),new T.Vector3(17.61,8,26.906),
  new T.Vector3(18,11.8,31),new T.Vector3(13,13,34),new T.Vector3(4,10,28),
  new T.Vector3(-.35,5.7,17),new T.Vector3(-.43,2.5,6),new T.Vector3(x,1.2,1.41),landing];
 const arc=new T.CatmullRomCurve3(track),right=new T.Vector3(),vertical=new T.Vector3(),forward=new T.Vector3(),basis=new T.Matrix4();
 function pose(time,reduced){
  const t=(time+(side<0?0:9))%18;
  if(t>=9||reduced){
   // Face into the cup until the other bird clears the lip, then hop around.
   const turn=reduced?0:1-smooth(t,9.64,10.49);
   const ready=reduced?0:smooth(t,17.72,18);
   root.position.copy(rest);root.position.z+=(landing.z-rest.z)*turn;root.position.y+=.040*Math.sin(turn*Math.PI);
   root.rotation.set(0,side*(Math.PI*turn+.19*(1-turn)*(1-ready)),0);folded.value=1;return;
  }
  const phase=t/9;
  arc.getPoint(phase,root.position);
  arc.getPoint(Math.min(1,phase+.0004),forward);arc.getPoint(Math.max(0,phase-.0004),right);
  forward.sub(right).normalize();
  // Ease the last little flare and the first push off the lip. Neither
  // landing nor takeoff snaps from the pitch of the arc into a standing pose.
  const edge=Math.min(t,9-t);
  forward.lerp(vertical.set(0,0,t<4.5?1:-1),1-smooth(edge,0,.31)).normalize();
  right.crossVectors(up,forward).normalize();vertical.crossVectors(forward,right);
  root.quaternion.setFromRotationMatrix(basis.makeBasis(right,vertical,forward));
  root.rotateZ(.61*smooth(t,3.2,4.7)*(1-smooth(t,5.4,6.92))-.19*smooth(t,.6,1.83)*(1-smooth(t,2.2,2.7)));
  // Unfurl after clearing both the limestone and the perched mate.
  folded.value=1-smooth(edge,.21,.79);
 }
 return {root,pose};
}
export function assemble(scene,atlas){
 const root=new T.Group(),geometries=new Set(),materials=new Set();
 root.name='Copperwind hollow';
 scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}});
 const geometry=name=>scene.getObjectByName(name).geometry;
 for(const name of ['hollow-stone','woven-cup']){
  const shell=new T.Mesh(geometry(name),paint());shell.name=name;
  if(name==='hollow-stone'&&atlas){
   // A single lookup on the existing rock tile. Recessed paint is authored
   // in Blender. The tile is shared with other sites and never owned here.
   shell.material.customProgramCacheKey=()=> 'swallow-stone-2';
   shell.material.onBeforeCompile=sh=>{
    sh.uniforms.layer={value:atlas};
    sh.vertexShader='varying vec4 carve;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarve=vec4(position,1.);\n#ifdef USE_COLOR_ALPHA\ncarve.w=vColor.a; vColor.a=1.;\n#endif\n');
    sh.fragmentShader='varying vec4 carve;uniform sampler2D layer;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     if(carve.w<.8){
      vec2 strata=vec2(carve.x+.35*carve.z,carve.y-.65*carve.z);
      vec2 tile=vec2(.013,.513-.5*step(.50,carve.w));
      vec3 grain=texture2D(layer,tile+.474*abs(fract(strata*.25+.32)*2.-1.)).rgb;
      float moss=smoothstep(.29,.60,carve.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,grain*(.21+1.8*diffuseColor.g),.62+.19*moss);
     }
     diffuseColor.rgb*=1.-.58*(1.-smoothstep(.36,.77,length(carve.xyz*vec3(1.,2.,1.25)-vec3(0.,1.,0.))));`);
   };
  }
  shell.receiveShadow=true;root.add(shell);
 }
 const pair=[-1,1].map(sign=>mate(sign,geometry('swift'),geometry('swift-wings')));
 for(const bird of pair)root.add(bird.root);
 root.traverse(o=>{if(o.isMesh)materials.add(o.material)});
 function pose(time,reduced){for(const bird of pair)bird.pose(time,reduced)}
 pose(0,true);
 return {root,pose,dispose(){
  root.removeFromParent();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
 }};
}
export async function loadHollow(loader,prepare,atlas){
 const kit=assemble(await loadSculpture(loader,HOLLOW,'hollow.task'),atlas);
 try{await prepare(kit.root);return kit}
 catch(e){kit.dispose();throw e}
}
