// Light over Northlight. Each band is a backtracking, hand-painted fold in
// polar space. U is distance along its hem. V follows the radial light shafts.
import * as T from '../../vendor/three.module.min.js';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {BOREAL} from './boreal-art.mjs';

const vertexShader=`
uniform float phase;
varying vec2 brush;
varying vec4 tint;
varying float range,incidence;
void main(){
 brush=uv;
 vec3 p=position;
 float a=uv.x*19.;
 float roll=sin(a-phase*.092)+.48*sin(a*2.7+phase*.14);
 p.xz+=vec2(roll,cos(a*.7+phase*.08))*vec2(4.7,3.4)*(1.+.45*uv.y);
 p.y+=2.2*sin(a*1.45-phase*.12);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 range=length(eye.xyz);
 tint=color;
 incidence=dot(normalMatrix*normal,normalize(eye.xyz));
 gl_Position=projectionMatrix*eye;
}`;
const fragmentShader=`
uniform float phase,strength;
varying vec2 brush;
varying vec4 tint;
varying float range,incidence;
void main(){
 float t=brush.x,v=brush.y;
 float wave=.64+.22*sin(t*32.-phase*.23)+.14*sin(t*74.+phase*.17);
 float striation=sin(t*301.+3.*sin(t*53.-phase*.14)+phase*.17);
 float stroke=sin(t*817.+3.*striation-phase*.27);
 float grain=1.+(.18*striation+.14*stroke)*(1.-smoothstep(.002,.009,fwidth(t)));
 float shine=(.25+.82*wave)*grain;
 float edge=1.-smoothstep(.05,.18,abs(v-.063));
 vec3 light=tint.rgb*vec3(.39,1.05,.83);
 light=mix(light,vec3(.023,1.,.35),edge*.74);
 light+=vec3(.016,.08,.095)*edge;
 float alpha=tint.a*shine*strength*smoothstep(0.,.27,abs(incidence))*smoothstep(8.,52.,range);
 gl_FragColor=vec4(light,alpha);
 #include <colorspace_fragment>
}`;

export function winterLight(hemisphere,daylight,cloudiness){
 return T.MathUtils.smoothstep(hemisphere,.757,.92)*(1-T.MathUtils.smoothstep(daylight,.025,.61))*(1-.43*cloudiness);
}

export async function makeCurtains(loader,basis,prepare){
 const group=await loadSculpture(loader,BOREAL,'boreal.task');
 const winter=group.getObjectByName('winter').geometry,frost=group.getObjectByName('frost').geometry;
 const uniforms={phase:{value:0},strength:{value:0}};
 const material=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,toneMapped:false,uniforms,vertexShader,fragmentShader});
 material.forceSinglePass=true;
 const sheet=new T.Mesh(winter,material);
 sheet.name='Northlight curtains';
 sheet.matrixAutoUpdate=false;sheet.matrix.copy(basis);
 for(const g of [winter,frost]){
  g.computeBoundingSphere();g.boundingSphere.radius+=10;
 }
 const materials=new Set();
 group.traverse(o=>{if(o.material)materials.add(o.material)});
 for(const m of materials)m.dispose();
 function dispose(){
  sheet.removeFromParent();winter.dispose();frost.dispose();material.dispose();
 }
 try{await prepare(sheet)}catch(error){dispose();throw error}
 sheet.visible=false;
 let strength=0;
 return {sheet,dispose,update(dot,day,clouds,time,dt,still,low,hidden){
  strength=Math.min(1,strength+dt*1.15);
  uniforms.phase.value=still?0:time;
  uniforms.strength.value=strength*winterLight(dot,day,clouds);
  sheet.geometry=low?frost:winter;
  sheet.visible=!hidden&&uniforms.strength.value>.001;
 }};
}
