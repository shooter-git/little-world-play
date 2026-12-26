import {STAR_WASH} from './star-wash.mjs';
import * as T from './vendor/three.module.min.js';
import {asterSurface} from './departure-ground.mjs';
import {sampleSurface} from './world-data.mjs';

// Camera-centred celestial sphere. Atmospheric colour fades with the actual
// atmosphere of the nearest world. The sky uses the same bearings as Aven.
export function starRiver(map){
 map.colorSpace=T.SRGBColorSpace;
 map.wrapS=T.RepeatWrapping;
 const uniforms={skyMap:{value:map},zenith:{value:new T.Vector3()},air:{value:0},tint:{value:new T.Color()}};
 const dome=new T.Mesh(new T.SphereGeometry(5600,32,16),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
   ${STAR_WASH}
   uniform vec3 zenith,tint; uniform float air;
   void main(){
    vec3 d=normalize(ray);
    vec3 stars=sampleRiver(d)*1.05;
    float h=max(dot(d,zenith),0.);
    vec3 halo=mix(tint,vec3(.68,.47,.31),.4*exp(-12.*h));
    vec3 light=halo*air*(.065+.94*exp(-5.*h));
    gl_FragColor=vec4(stars*(1.-air*.64)+light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 dome.renderOrder=-100;dome.frustumCulled=false;
 return {dome,update(camera,e){
  dome.position.copy(camera.position);
  uniforms.zenith.value.fromArray(e.up);
  uniforms.air.value=Math.min(1,e.density*(e.body.id==='aster'?3.6:1));
  uniforms.tint.value.set(e.body.id==='aster'?'#70aec0':'#81bbdf');
 }};
}

// Use the same elevation fields as the playable surfaces, baking a small
// distant mesh once. Keep ocean level flat and the coast silhouette intact.
export function orbitalBody(body){
 const aster=body.id==='aster',geometry=new T.SphereGeometry(body.radius,96,48);
 const positions=geometry.attributes.position,colors=new Float32Array(positions.count*3);
 const v=new T.Vector3(),c=new T.Color(),shore=new T.Color(aster?'#8ba69c':'#65d5c9');
 for(let i=0;i<positions.count;i++){
  v.fromBufferAttribute(positions,i).normalize();
  const height=(aster?asterSurface:sampleSurface)(v.toArray());
  if(height<0)c.set(aster?'#274858':'#17496b').lerp(shore,Math.exp(height*.17));
  else if(aster)c.set(height>4?'#e1c4a1':'#8b7974');
  else c.set(height<1?'#d3b77c':height<10?'#749b5c':height<20?'#705e49':'#eff3e5');
  c.multiplyScalar(.88+.12*Math.sin(v.x*33+v.z*15+height*.6)).toArray(colors,3*i);
  v.multiplyScalar(body.radius+Math.max(-.2,height));
  positions.setXYZ(i,v.x,v.y,v.z);
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
 material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float rim=1.-max(dot(normalize(vViewPosition),normal),0.);
  outgoingLight+=vec3(.14,.43,.62)*pow(rim,3.);
  #include <opaque_fragment>`);};
 const globe=new T.Mesh(geometry,material);globe.position.fromArray(body.centre);return globe;
}
