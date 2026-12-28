import * as T from '../../../../vendor/three.module.min.js';

// Deform in local metres before instancing. The hinge offset lets a tail
// sample the same travelling curve as the body at the shared seam.
const stroke={
 fish:`
  float aft = max(0.,.18-position.z-beat.z);
  float wave = beat.x-5.4*aft;
  float gain = beat.y*.32;
  transformed.x += gain*aft*aft*sin(wave);
  float paddle = max(0.,abs(position.x)-.144);
  transformed.y += beat.y*paddle*.36*sin(beat.x+position.z*4.);
  vNormal = normalize(vNormal + normalMatrix * mat3(instanceMatrix) *
   vec3(0.,0.,gain*aft*(2.*sin(wave)-5.4*aft*cos(wave))*normal.x));`,
 ray:`
  float span = max(abs(position.x)-.24,0.);
  float wave = beat.x-span*2.7+position.z*1.5;
  float lift = beat.y*.43;
  transformed.y += lift*span*span*sin(wave);
  float whip = max(-.43-position.z,0.);
  transformed.x += beat.y*.16*whip*whip*sin(beat.x*.75-whip*2.4);
  vNormal = normalize(vNormal + normalMatrix * mat3(instanceMatrix) *
   vec3(-sign(position.x)*normal.y*lift*span*(2.*sin(wave)-2.7*span*cos(wave)),0.,0.));`,
 jelly:`
  float pulse = sin(beat.x);
  float fringe = max(.1-position.y,0.);
  float sway = beat.x-3.6*fringe;
  transformed.xz *= 1.+.116*beat.y*sin(sway)*(1.-smoothstep(.1,.66,position.y));
  transformed.y -= beat.y*pulse*.1*position.y;
  transformed.xz += beat.y*.14*fringe*vec2(sin(sway),cos(sway+position.x*4.));`
};

export function tideMaterial(material,kind){
 const form=kind==='jelly'||kind==='ray'?kind:'fish';
 material.customProgramCacheKey=()=> 'tideglass-1-'+kind;
 material.onBeforeCompile=shader=>{
  shader.vertexShader='#ifdef USE_INSTANCING\nattribute vec3 beat;\n#endif\n'+shader.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n'+stroke[form]+'\n#endif');
  const glow=kind==='glassfin'?'.20 + .34*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)':kind==='jelly'?'.54':kind==='lanternfish'?'.16 + 1.85*smoothstep(.77,.98,vColor.g)':'.095';
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight += vColor.rgb*('+glow+');\n#include <opaque_fragment>');
 };
}

export function bindTide(part,mesh,capacity,owned){
 if(!mesh.drift)return;
 part.detail=mesh.geometry;
 part.drift=mesh.drift;
 owned.add(mesh.drift);
 part.beat=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 for(const geometry of [part.detail,part.drift])geometry.setAttribute('beat',part.beat);
}

export function strokePhase(b,item,i,reduced){
 const f=b.swimmers?.[i];
 const speed=f?Math.hypot(f.vx,f.vy,f.vz):0;
 const rate=b.key==='jelly'?1.59:b.key==='ray'?1.2+speed*.7:3.6+speed*3.4;
 item.beat=((item.beat??(i*2.4))+(reduced?0:rate*(.94+.03*(i%5))*b.stepDelta))%(Math.PI*8);
 item.gain=reduced?0:f?Math.min(1.15,.51+speed*.51):1;
}

// Whole schools switch together. A three-metre overlap avoids toggling
// back and forth at the edge of the shoal.
export function tideDetail(part,nearest){
 part.beat.needsUpdate=true;
 const threshold=part.mesh.geometry===part.drift?12:15;
 part.mesh.geometry=nearest>threshold*threshold?part.drift:part.detail;
}
