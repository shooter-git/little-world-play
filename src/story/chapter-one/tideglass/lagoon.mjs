import * as T from '../../../../vendor/three.module.min.js';
import {softenPointLight} from '../../../characters/atelier-cloth.mjs';
import {WORLD_RADIUS} from '../../../world/world-data.mjs';

// Surface colour lives on the model. Attenuate the lamp at arm's length,
// and let only pale scales and petal edges pick up light from the waves.
export function lagoonPaint(material,kind,clock,amount){
 material.customProgramCacheKey=()=>'lagoon-'+kind;
 material.onBeforeCompile=shader=>{
  softenPointLight(shader);
  shader.uniforms.lagoonClock=clock;
  shader.uniforms.swell=amount;
  shader.vertexShader=`uniform float lagoonClock, swell;
   varying float wash;
   ${kind==='fish'?'attribute vec2 paddle;':''}
   `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float angle=dot(instanceMatrix[3].xyz,vec3(.61,.23,.42));
    float drift=lagoonClock*.92+angle;
    wash=swell*sin(3.2*position.y+4.7*position.z+drift*1.5);
    ${kind==='grass'?`
     // Root and holdfast stay pinned, the crest lags the middle of a blade.
     float w=max(0.,position.y-.075);
     transformed.xz+=swell*w*w*vec2(.134*sin(drift-1.16*w),.081*sin(1.35*drift+position.x));
    `:kind==='fish'?`
     // Body and tail both meet an immobile point in their own hinge frame.
     float beat=paddle.x;
     float reach=smoothstep(.144,.206,abs(position.x));
     // The caudal fin cups after the hinge changes direction. Its root stays attached.
     if(paddle.y<0.)transformed.x+=.046*abs(paddle.y)*sin(beat-1.12)*smoothstep(.04,.19,-position.z);
     float strength=abs(paddle.y);
     transformed.x+=sign(position.x)*reach*.036*strength*sin(beat-.74);
     transformed.y+=reach*.037*strength*cos(beat);
     transformed.y+=max(0.,position.y-.18)*.082*strength*sin(beat+position.z*5.);
     wash+=strength*.45*sin(beat+position.z*8.);
    `:''}
   `);
  shader.fragmentShader='varying float wash;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float pale=smoothstep(.32,1.,max(vColor.g,vColor.r));
   float edge=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   outgoingLight+=vColor.rgb*(.046+pale*(.085+.06*wash)+.105*edge*edge);
   #include <opaque_fragment>`);
 };
}

// One small point list per visible close reef. Use the live, grounded
// matrices as anchors. Stop below the surface even on the narrowest shelf.
export function makeBeads(grass,clock){
 const anchors=[],travel=[],m=new T.Matrix4(),v=new T.Vector3();
 for(let i=0;i<grass.count;i+=3){
  grass.getMatrixAt(i,m);
  v.set(.1,.63,.15).applyMatrix4(m);
  const rise=Math.min(1.85,WORLD_RADIUS-.34-v.length());
  if(rise<.36)continue;
  for(let j=0;j<3;j++){
   anchors.push(v.x,v.y,v.z);travel.push(i*1.71+j*.079,rise,.19+.013*(i%5)+.022*j);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(anchors,3));
 g.setAttribute('travel',new T.Float32BufferAttribute(travel,3));
 const material=new T.ShaderMaterial({
  uniforms:{lagoonClock:clock},transparent:true,depthWrite:false,
  vertexShader:`uniform float lagoonClock;attribute vec3 travel;varying float fade;
   void main(){
    float cycle=fract(lagoonClock*travel.z+travel.x);
    vec3 p=position+normalize(position)*(cycle*travel.y);
    float a=cycle*7.+travel.x;
    p+=vec3(sin(a),cos(a),sin(a*.74))*(.021+.061*cycle);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    fade=.62*smoothstep(.0,.18,cycle)*(1.-smoothstep(.66,1.,cycle))*(1.-smoothstep(4.,9.,-mv.z));
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((7.+13.*fract(2.32*travel.x))/max(.25,-mv.z),1.,11.);
   }`,
  fragmentShader:`varying float fade;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p);
    float rim=smoothstep(.38,.78,r)*(1.-smoothstep(.78,1.,r));
    float spot=1.-smoothstep(.03,.38,length(p+vec2(.35,.31)));
    gl_FragColor=vec4(.72,1.,.96,fade*(rim*.59+spot));
    #include <colorspace_fragment>
   }`
 });
 const points=new T.Points(g,material);
 points.name='Shallows · rising pearls';
 points.frustumCulled=false;
 return points;
}
