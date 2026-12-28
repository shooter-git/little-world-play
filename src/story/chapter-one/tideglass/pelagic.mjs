import * as T from '../../../../vendor/three.module.min.js';

// Deform in local metres before instancing. The hinge offset lets a tail
// sample the same travelling curve as the body at the shared seam.
const stroke={
 fish:`
  // Quills flex at the trailing edge. Each flank carries a different
  // brushed pattern. Its coordinates stay on the swimmer through a stroke.
  vScales=vec3(position.zy*vec2(25.,32.)+beat.w,1.-smoothstep(.0,.27,color.a));
  float membrane=step(.17,color.a)*(1.-step(.85,color.a));
  float shape=.5+beat.w;
  transformed.y *= 1.+.086*beat.w;
  vColor.rgb*=mix(vec3(1.),vec3(1.1+.33*beat.w,1.02-.14*beat.w,1.-.24*beat.w),membrane);
  vColor.rgb*=mix(vec3(1.),vec3(1.05-.19*beat.w,1.+.23*beat.w,1.-.27*beat.w),vScales.z);
  vColor.a=1.;
  float aft = max(0.,.18-position.z-beat.z);
  float wave = beat.x-5.4*aft;
  float gain = beat.y*(.31+.07*beat.w);
  transformed.x += gain*aft*aft*sin(wave);
  float paddle = max(0.,abs(position.x)-.084)*membrane;
  float finStroke = beat.x*1.25+shape*3.3+position.z*4.;
  transformed.y += beat.y*paddle*.66*sin(finStroke);
  transformed.z += beat.y*paddle*.28*cos(finStroke);
  transformed.x += beat.y*membrane*max(0.,position.y-.11)*.23*cos(wave);
  vNormal = normalize(vNormal + normalMatrix * mat3(instanceMatrix) *
   vec3(0.,0.,gain*aft*(2.*sin(wave)-5.4*aft*cos(wave))*normal.x));`,
 ray:`
  float span = max(abs(position.x)-.24,0.);
  float wave = beat.x-span*2.7+position.z*1.5;
  float lift = beat.y*(.37+beat.w*.1);
  transformed.y += lift*span*span*sin(wave);
  float whip = max(-.43-position.z,0.);
  transformed.x += beat.y*.16*whip*whip*sin(beat.x*.75-whip*2.4);
  vNormal = normalize(vNormal + normalMatrix * mat3(instanceMatrix) *
   vec3(-sign(position.x)*normal.y*lift*span*(2.*sin(wave)-2.7*span*cos(wave)),0.,0.));`,
 jelly:`
  float pulse = sin(beat.x);
  vColor.rgb*=vec3(1.+beat.w*.3,1.-beat.w*.16,1.);
  float fringe = max(.1-position.y,0.);
  float sway = beat.x-3.6*fringe;
  transformed.xz *= 1.+.116*beat.y*sin(sway)*(1.-smoothstep(.1,.66,position.y));
  transformed.y -= beat.y*pulse*.1*position.y;
  transformed.y+=.13*beat.w*fringe;
  transformed.xz += beat.y*.14*fringe*vec2(sin(sway),cos(sway+position.x*4.));`
};

export function tideMaterial(material,kind){
 const form=kind==='jelly'||kind==='ray'?kind:'fish';
 const fish=form==='fish';
 if(fish||kind==='jelly')material.side=T.DoubleSide;
 const scales=fish?'varying vec3 vScales;\n':'';
 material.customProgramCacheKey=()=> 'tideglass-2-'+kind;
 material.onBeforeCompile=shader=>{
  shader.vertexShader=scales+'#ifdef USE_INSTANCING\nattribute vec4 beat;\n#endif\n'+shader.vertexShader.replace(
   '#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n'+stroke[form]+'\n#endif');
  const glow=kind==='glassfin'?'.20 + .34*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)':kind==='jelly'?'.54':kind==='lanternfish'?'.16 + 2.05*smoothstep(.79,.99,vColor.g)*(1.-smoothstep(.36,.65,vColor.r))':'.095';
  const pigment=fish?`
   // A staggered crescent at the trailing lip of each scale. Fade before
   // the mark falls below one pixel and the school starts to shimmer.
   vec2 tile=vScales.xy;
   float resolution=max(fwidth(tile.x),fwidth(tile.y));
   float strength=vScales.z*(1.-smoothstep(.16,.64,resolution));
   tile.x+=.5*mod(floor(tile.y),2.);
   vec2 lip=fract(tile)-.5;
   float pearl=lip.x-lip.y*lip.y*.98;
   float rim=smoothstep(.24,.37,-pearl)*(1.-smoothstep(.37,.51,-pearl));
   float wash=smoothstep(.075,.39,pearl)*(1.-smoothstep(.1,.55,abs(lip.y)));
   float glint=max(0.,1.-dot(lip-vec2(.28,.11),lip-vec2(.28,.11))*23.);
   outgoingLight*=1.+strength*(.23*wash-.31*rim);
   outgoingLight+=strength*(wash*vec3(.031,.043,.036)+glint*vec3(.12,.09,.04));
   ${kind==='lanternfish'?`
   // Blue bodies stay in the water's shadow. Preserve bright turquoise
   // photophores while rolling back white glare along the body and fins.
   float bead=smoothstep(.8,.98,vColor.g)*(1.-smoothstep(.36,.65,vColor.r));
   outgoingLight*=mix(vec3(.56,.65,.71),vec3(.92),bead);
   outgoingLight*=mix(vec3(1.),vec3(.43,.52,.65)+.41*vColor.rgb,smoothstep(.31,.98,outgoingLight.g));
   `:''}
   // Keep the enamel visible in the bright pool below a close dive lamp.
   vec3 shoulder=max(vec3(0.),outgoingLight-.47);
   outgoingLight=min(outgoingLight,vec3(.47))+shoulder/(1.+shoulder*1.08);
   outgoingLight*=mix(vec3(1.),vColor.rgb+.18,smoothstep(1.3,5.,max(shoulder.g,shoulder.r))*.55);
  `:'';
  shader.fragmentShader=scales+shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight += vColor.rgb*('+glow+');\n'+pigment+'\n#include <opaque_fragment>');
 };
}

export function bindTide(part,mesh,capacity,owned){
 if(!mesh.drift)return;
 part.detail=mesh.geometry;
 part.drift=mesh.drift;
 owned.add(mesh.drift);
 part.beat=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
 for(const geometry of [part.detail,part.drift])geometry.setAttribute('beat',part.beat);
}

export function strokePhase(b,item,i,reduced){
 const f=b.swimmers?.[i];
 const speed=f?Math.hypot(f.vx,f.vy,f.vz):0;
 item.tint??=((i*17+9)%37)/36-.5;
 const drift=b.key==='glassfin' ? .89+.24*Math.sin(.25*(item.beat||0)+i*1.61):1;
 const rate=b.key==='jelly'?1.59:b.key==='ray'?1.2+speed*.7:(4.4+speed*3.95)*drift;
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
