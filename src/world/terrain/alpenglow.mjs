import * as T from '../../../vendor/three.module.min.js';

// The rendered mountain can differ by metres from the analytical height.
// Keep the original transform for collisions, activity and visibility.
// Seat only the artwork on the local triangles in the radial up direction.
export function alpinePart(zone,key,poses,ground,sight=null){
 const source=zone.asset.getObjectByName('fell-'+key);
 if(!source)return;
 const outer=zone.asset.getObjectByName(source.name+'-outer').geometry;
 const slate=zone.surfaces.textures.get('slate');
 if(!zone.breeze){
  zone.breeze={value:new T.Vector2(0,1)};
  const material=zone.fell=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.85});
  zone.materials.add(material);
  material.customProgramCacheKey=()=>'fell-'+!!slate;
  material.onBeforeCompile=s=>{
   s.uniforms.gust=zone.breeze;
   s.vertexShader='uniform vec2 gust; varying vec3 fell;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float weight=color.a;
    vColor.a=1.;
    fell=vec3(position.x+.54*position.z,position.y-.62*position.z,weight);
    if(weight>0. && weight<.99 && gust.x>=0.){
     float phase=gust.x*2.9+dot(instanceMatrix[3].xyz,vec3(.81,.17,.31))-position.x*3.2;
     float wave=sin(phase)+.46*sin(phase*1.93);
     transformed.xz+=weight*vec2(.068*wave,.088*sin(phase-.9));
     transformed.y+=weight*(.026*wave-.02);
    }
   `);
   s.fragmentShader='uniform vec2 gust; varying vec3 fell;\n'+s.fragmentShader;
   if(slate){
    s.uniforms.slate={value:slate};
    s.fragmentShader='uniform sampler2D slate;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 stone=texture2D(slate,fell.xy*.62).rgb;
     diffuseColor.rgb*=mix(clamp(.35+stone*4.6,.64,1.55),vec3(1.),step(.01,fell.z));
    `);
   }
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*(.09+.24*gust.y);
    #include <opaque_fragment>`);
  };
 }
 // Only decorative outcrops can overlap the player. Fade one whole
 // rock when it crosses the boom instead of cutting a hole in its face.
 let stone=zone.fell;
 if(key==='rock'&&sight){
  stone=zone.fell.clone();
  zone.materials.add(stone);
  stone.customProgramCacheKey=()=>zone.fell.customProgramCacheKey()+'-outcrop';
  stone.onBeforeCompile=s=>{
   zone.fell.onBeforeCompile(s);
   s.uniforms.trailFocus=sight.focus;
   s.vertexShader='uniform vec4 trailFocus; varying float visibility;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    visibility=1.;
    if(trailFocus.w>0.){
     vec3 centre=(modelViewMatrix*instanceMatrix*vec4(0.,.56,0.,1.)).xyz;
     vec3 nearest=trailFocus.xyz*clamp(dot(centre,trailFocus.xyz)/dot(trailFocus.xyz,trailFocus.xyz),0.,1.);
     float clearance=length(centre-nearest)/length(instanceMatrix[0].xyz);
     visibility=smoothstep(1.14,1.72,clearance);
    }`);
   s.fragmentShader='varying float visibility;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(visibility<1.&&visibility<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;`);
  };
 }
 const mesh=new T.InstancedMesh(source.geometry,stone,poses.length);
 const bank=new T.InstancedMesh(outer,stone,poses.length);
 for(const item of [mesh,bank]){
  item.name=key+' crags';item.receiveShadow=true;item.count=0;item.visible=false;zone.group.add(item);
 }
 const up=new T.Vector3(),p=new T.Vector3();
 const stands=poses.map(m=>{
  if(key==='scree'||key==='rock'||key==='shelter'||key==='summit')return m;
  p.setFromMatrixPosition(m);up.copy(p).normalize();
  return m.clone().setPosition(p.setLength(ground.radiusAt(up.toArray())));
 });
 return {mesh,bank,stands,name:source.name,local:new T.Matrix4(),far:new Uint8Array(poses.length)};
}

// Break up the foot of each outcrop. Local gravity sets up, even at the rim.
export function scree(batches,ground){
 const p=new T.Vector3(),normal=new T.Vector3(),items=[];
 for(const b of batches){
  const [width,depth,count]=({rock:[1.83,1.35,3],alpine:[1.09,.68,3],shelter:[1.7,1,10],summit:[1,.88,8],echo:[1,.8,5]})[b.key];
  for(const m of b.garden.stands)for(let i=0;i<count;i++){
   const a=2.4*i+m.elements[12]*.7,r=1.04+.16*Math.sin(a*3);
   const n=p.set(Math.sin(a)*width*r,0,Math.cos(a)*depth*r).applyMatrix4(m).normalize().toArray();
   if(normal.fromArray(ground.sample(n).normal).dot(p)<.8)continue;
   items.push({matrix:ground.matrix(n,a,.74+.29*Math.cos(4*a),null,false,.02)});
  }
 }
 return items;
}

// See the crest when looking uphill from directly beneath the cleft.
// Ease with approach and look angle. Never force a heading.
export function ledgeView(site,ground){
 const anchor=new T.Vector3(...site.normal).multiplyScalar(ground.radiusAt(site.normal)+.45);
 const ray=new T.Vector3(),smooth=T.MathUtils.smoothstep;
 return (target,eye,up,forward,pitch,range)=>{
  ray.subVectors(anchor,target);
  const d=ray.lengthSq();
  if(d>196||d<1)return;
  const distance=Math.sqrt(d);
  const w=smooth(ray.dot(up),1.3,3.5)*smooth(ray.dot(forward)/distance,.12,.46)*
   (1-smooth(distance,8,14))*(1-smooth(Math.abs(pitch),.32,.65));
  if(!w)return;
  eye.addScaledVector(forward,-Math.max(0,7.3-range*Math.cos(pitch))*w)
   .addScaledVector(up,-(range*Math.sin(pitch)+1)*w);
  target.addScaledVector(up,.66*w);
 };
}
