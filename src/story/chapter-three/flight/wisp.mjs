// A pair of painted jets in one draw. The compact party suit hides the
// detailed pack, but both are driven by the same two carrier transforms.
import {Mesh,ShaderMaterial,Vector3,DoubleSide,PropertyBinding} from '../../../../vendor/three.module.min.js';
import {EXPLORER_CLEARANCE} from './departure-flight.mjs';

const vertexShader=`
uniform vec3 leftBell,rightBell;
uniform float clock,travel,fan,brake,still;
varying vec4 paint;
void main(){
 float hand=sign(position.x);
 vec3 bell=hand<0.?leftBell:rightBell;
 float t=abs(position.y);
 float time=clock+hand*1.7;
 paint=color;
 if(position.y>0.){
  // Wrap each fleck as a unit so no triangle spans the whole jet.
  float birth=.127+.114*floor((t-.127)/.114+.5);
  float flight=fract(birth+time*1.15);
  t=.24+.63*flight+(t-birth);
  paint.a*=(1.-still)*sin(3.141593*flight);
 }
 float freeEnd=smoothstep(.02,.55,t);
 float wave=sin(time*16.-t*13.);
 float r=1.+smoothstep(.02,.23,t)*(fan+.085*wave*(1.-still));
 vec2 crossSection=vec2(position.x-hand,position.z)*r;
 crossSection+=vec2(hand*(.095+.24*brake),-.06)*t*t;
 crossSection+=freeEnd*(1.-still)*.022*vec2(wave,cos(time*13.-t*12.));
 float drop=t+max(0.,t-.03)*(travel-1.+.042*wave*(1.-still));
 vec3 jet=vec3(crossSection.x,-drop,crossSection.y);
 paint.rgb=mix(paint.rgb,vec3(1.,.58,.11),brake*smoothstep(.03,.2,t)*.78);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(bell+jet,1.);
}`;
const fragmentShader=`
varying vec4 paint;
void main(){
 gl_FragColor=paint;
 #include <colorspace_fragment>
}`;

export function fitJets(actor,kit){
 // The distant suit carries a sewn-in travel bag. Cut only that group
 // from this actor's own stitched index list, keeping the collar and sling.
 const suit=actor.partySuit;
 if(suit?.bag){
  const [start,count]=suit.bag,geo=suit.low.geometry;
  const indices=Array.from(geo.index.array);
  indices.splice(start,count);
  geo.setIndex(indices);geo.setDrawRange(0,indices.length);
 }
 const {jet}=actor.departureWearables;
 actor.plumes=['nozzle--0.38','nozzle-0.38'].map(name=>jet.getObjectByName(PropertyBinding.sanitizeNodeName(name)));
 if(!kit||!actor.plumes.every(Boolean))return;
 const uniforms={leftBell:{value:new Vector3()},rightBell:{value:new Vector3()},clock:{value:0},travel:{value:1},fan:{value:0},brake:{value:0},still:{value:0}};
 const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false});
 material.forceSinglePass=true;
 const mesh=actor.jetLight=new Mesh(kit.getObjectByName('fire').geometry,material);
 mesh.name='Twin exhaust';
 mesh.visible=false;
 mesh.position.copy(jet.position);mesh.scale.copy(jet.scale);
 jet.parent.add(mesh);
}

export function fireJets(actor,kit,p,env,time,quiet,range){
 if(!actor.jetLight)return;
 const mesh=actor.jetLight,{jet,compact}=actor.departureWearables;
 const brake=p.jetBrake===true&&env.clearance>EXPLORER_CLEARANCE+.025;
 mesh.visible=!!(p.qualifiedPack&&!p.packFolded&&(jet.visible||compact?.visible)&&(p.thrust>0||brake));
 if(!mesh.visible)return;
 const u=mesh.material.uniforms;
 // Walk only the local hinge chain, even when the full gear is hidden.
 for(let i=0;i<2;i++){
  const socket=actor.plumes[i],point=i?u.rightBell.value:u.leftBell.value;
  point.set(0,0,0);
  for(let node=socket;node!==jet;node=node.parent){
   if(node.matrixAutoUpdate)node.updateMatrix();
   point.applyMatrix4(node.matrix);
  }
 }
 const thin=env.body.id==='aster';
 mesh.geometry=kit.getObjectByName(range>9||compact?.visible?'vapor':'fire').geometry;
 u.clock.value=quiet?0:time;
 u.still.value=quiet?1:0;
 u.brake.value=brake?1:0;
 u.travel.value=brake?.52:(.26+.74*p.thrust)*(thin?1.22:1);
 u.fan.value=brake?.7:thin?.27:0;
}
export function retireJets(actor){
 if(!actor.jetLight)return;
 actor.jetLight.removeFromParent();
 actor.jetLight.material.dispose();
}
