import * as T from '../../../../vendor/three.module.min.js';

// The stone and rest have a separate, fixed sight obstruction. Read it before
// replacing the visible pieces so a detail transition never nudges the camera.
export function gardenPart(zone,key,capacity){
 const view=zone.asset.getObjectByName('bed-'+key);
 if(!view)return;
 const outer=zone.asset.getObjectByName('bed-'+key+'-outer').geometry;
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
 material.name='Painted '+key;
 // Reuse the cavern slate. Project in local metres so nearby shelves keep
 // their brushwork through a mesh change. The warm lip and brass stay clean.
 const slate=(key==='rock'||key==='lamp-rest'||key==='cavern')&&zone.surfaces.textures.get('slate');
 material.customProgramCacheKey=()=>slate?'reef-slate-1':'reef-bounce-1';
 material.onBeforeCompile=shader=>{
  let bounce='vColor.rgb';
  if(slate){
   shader.uniforms.slate={value:slate};
   shader.vertexShader='varying vec2 strata;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     strata=vec2(position.x+.63*position.z,position.y-.47*position.z)*.8;
   `);
   shader.fragmentShader='uniform sampler2D slate; varying vec2 strata;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 strataPaint=texture2D(slate,strata).rgb;
    float mineral=smoothstep(.01,.06,vColor.b-vColor.r)*(1.-smoothstep(.46,.82,vColor.b));
    diffuseColor.rgb*=mix(vec3(1.),clamp(.46+strataPaint*4.6,.49,1.6),min(.95,mineral));
   `);
   bounce='diffuseColor.rgb';
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight += '+bounce+'*vec3(.36,.39,.41);\n#include <opaque_fragment>');
 };
 zone.materials.add(material);
 const mesh=new T.InstancedMesh(view.geometry,material,capacity);
 mesh.receiveShadow=true;mesh.name='Tideglass '+key;
 const part={mesh,vault:key==='cavern',local:new T.Matrix4(),name:view.name,detail:view.geometry,outer};
 zone.group.add(mesh);
 if(key==='anemone'){
  const bloom=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  part.bloom=bloom;
  for(const g of [outer,view.geometry])g.setAttribute('bloom',bloom);
  mesh.frustumCulled=false;
  material.customProgramCacheKey=()=> 'reef-anemone-1';
  material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 bloom;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float crown = smoothstep(.25,.66,position.y);
    float fold = (1.-bloom.x)*crown;
    float curl = smoothstep(.18,.58,length(position.xz));
    transformed.xz *= 1. - fold*(.39+.34*curl);
    transformed.y -= fold*(.23-.09*curl);
    transformed.xz += crown*bloom.yz*(.42+.58*bloom.x);
    transformed.y += .36*crown*(position.x*bloom.z-position.z*bloom.y);
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
     'outgoingLight+=vColor.rgb*.23;\n#include <opaque_fragment>');
  };
 }else{
  // Draw one distant batch for the entire colony, regardless of population.
  const bank=part.bank=new T.InstancedMesh(outer,material,capacity);
  bank.name=mesh.name+' shelf';bank.receiveShadow=true;bank.count=0;bank.visible=false;
  part.far=new Uint8Array(capacity);
  zone.group.add(bank);
  if(key==='kelp')installKelp(part);
 }
 return part;
}

export function gardenInstance(part,pose,index,distance2){
 // The cave is 42 m long. Keep the detailed shell through both mouths.
 const limit=part.vault?(part.far[index]?39:44):part.surge?(part.far[index]?7:9):(part.far[index]?12:15);
 if(distance2>limit*limit){
  part.far[index]=1;
  part.bank.setMatrixAt(part.bank.count++,pose);
  return;
 }
 part.far[index]=0;
 part.mesh.setMatrixAt(part.mesh.count++,pose);
}
export function finishGarden(part){
 for(const m of [part.mesh,part.bank]){
  m.visible=m.count>0;
  if(!m.visible)continue;
  m.instanceMatrix.needsUpdate=true;
  m.computeBoundingSphere();
 }
}
export function openFlower(part,index,slot,open,time,reduced){
 const phase=time*1.14+index*2.4;
 part.bloom.setXYZ(slot,open,reduced?0:.037*Math.sin(phase),reduced?0:.029*Math.cos(phase*.83));
}

// Both detail levels sample the same wave at the same point. The instance
// matrix stays fixed. The current trails the root higher up the blade.
// Local bending is purely visual and never changes a multiplayer snapshot.
function installKelp(part){
 const mat=part.mesh.material;
 const surge=part.surge={value:new T.Vector4(0,0,0,-1)};
 const company=part.company={value:[new T.Vector3(),new T.Vector3(),new T.Vector3()]};
 const guests=part.guests={value:0};
 for(const mesh of [part.mesh,part.bank])mesh.frustumCulled=false;
 mat.customProgramCacheKey=()=> 'tideglass-surge-3';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.surge=surge;shader.uniforms.company=company;shader.uniforms.guests=guests;
  shader.vertexShader='varying vec3 kelpRay;varying vec3 swimmerRay;uniform vec4 surge;uniform vec3 company[3];uniform int guests;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(surge.w>=0. && position.y>.46){
     float h=smoothstep(.46,5.9,position.y);
     vec3 root=instanceMatrix[3].xyz;
     float phase=dot(root,vec3(.59,.19,-.31));
     float bend=surge.w*.84+phase-position.y*.73;
     vec3 sway=vec3(.41*sin(bend),.14*cos(.51*bend),.29*sin(.67*bend+.42*phase))*h;
     vec3 blade=(instanceMatrix*vec4(position,1.)).xyz;
     vec3 delta=blade-surge.xyz;
     // The closest swimmer wins so a party cannot stretch one blade four times.
     for(int i=0;i<3;i++){
      if(i>=guests)break;
      vec3 other=blade-company[i];
      if(dot(other,other)<dot(delta,delta))delta=other;
     }
     float reach=(1.-smoothstep(.09,2.9,dot(delta,delta)))*smoothstep(.46,1.35,position.y);
     float invScale=1./dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);
     vec3 flow=sway+reach*delta*inversesqrt(dot(delta,delta)+.055)*.72;
     transformed.xz+=vec2(dot(flow,instanceMatrix[0].xyz),dot(flow,instanceMatrix[2].xyz))*invScale;
     transformed.y+=h*.051*sin(1.7*bend+position.x*2.7)-.09*reach;
    }
    kelpRay=(instanceMatrix*vec4(transformed,1.)).xyz-cameraPosition;
    // Aim between the shoulders and the kick, a hand above the dive origin.
    swimmerRay=surge.xyz*1.0008-cameraPosition;
  `);
  // A plant can sit well behind the swimming body and still mask the
  // follow camera. Clear only the intervening cone. Keep the same depth
  // buffer and avoid a second, blended plant pass.
  shader.fragmentShader='varying vec3 kelpRay;varying vec3 swimmerRay;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   float line2=dot(swimmerRay,swimmerRay);
   float along=dot(kelpRay,swimmerRay)/max(.001,line2);
   if(line2>2.72&&along>0.&&along<1.13){
    vec3 gap=kelpRay-along*swimmerRay;
    float width=.17+.69*along;
    float edge=smoothstep(.75,1.44,dot(gap,gap)/(width*width));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(edge<grain)discard;
   }
  `).replace('#include <opaque_fragment>',`
   float leaf=smoothstep(.05,.22,vColor.g-vColor.b*.55);
   outgoingLight+=vColor.rgb*mix(.19,.42,leaf);
   #include <opaque_fragment>
  `);
 };
}
