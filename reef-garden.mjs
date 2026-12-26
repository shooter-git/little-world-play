import * as T from './vendor/three.module.min.js';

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
 const slate=(key==='rock'||key==='lamp-rest')&&zone.surfaces.textures.get('slate');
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
 const part={mesh,local:new T.Matrix4(),name:view.name,detail:view.geometry,outer};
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
 }
 return part;
}

export function gardenInstance(part,pose,index,distance2){
 const limit=part.far[index]?12:15;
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
