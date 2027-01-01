import * as T from '../../../../vendor/three.module.min.js';

// Light focused by the pools at the two mouths, sampled in local metres.
// Two crossed, sheared currents keep a coherent weave on the rock and sand.
export const poolLight=`
 float pool(vec2 q,float t){
  vec2 w=q+sin(q.yx*1.21+t*vec2(.33,-.44))*.28+sin(q*.88+q.yx*.76-.23*t)*.34;
  w+=.095*sin(3.65*w.yx+.92*q+t*.45);
  vec2 warp=sin(w*vec2(1.64,1.36)+w.yx*vec2(.51,-.36)+t*vec2(-.21,.19));
  float d=abs(warp.x+.92*warp.y);
  float facet=.68+.32*sin(q.x+.87*q.y+t*.41);
  return .89*facet*(1.-smoothstep(.0,.115,d))+.26*(1.-smoothstep(.0,.38,d))+.17*(1.-smoothstep(.0,.88,d));
 }
`;

// Share the same anchored camera fade on blades and living fan tips.
function clearSight(ray,diver){
 return `
   vec3 eyeToDiver=${diver};
   float line2=dot(eyeToDiver,eyeToDiver);
   float along=dot(${ray},eyeToDiver)/max(.001,line2);
   if(line2>2.72&&along>0.&&along<1.13){
    vec3 gap=${ray}-along*eyeToDiver;
    float width=.17+.69*along;
    float edge=smoothstep(.75,1.44,dot(gap,gap)/(width*width));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(edge<grain)discard;
   }
 `;
}

// Owned by one streamed zone. Teardown releases both the paint and the
// decorated geometry through the same registry as the cavern LOD pair.
export function colonyMaterial(tide={value:new T.Vector2(0,1)},grain,observer=new T.Vector3()){
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.62});
 shell.customProgramCacheKey=()=>'mantle-film-'+!!grain;
 shell.onBeforeCompile=s=>{
  s.uniforms.tide=tide;s.uniforms.diver={value:observer};
  // Reuse the streamed limestone wash on the pillars and relief of the lips.
  if(grain){
   s.uniforms.vein={value:grain};
   s.fragmentShader='uniform sampler2D vein;\n'+s.fragmentShader;
  }
  s.vertexShader='varying vec3 form,fanRay;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   form=position;
   fanRay=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;`);
  // Keep the diver clear through the upper fingers of the attached red
  // fans. The rock, shelves and supporting masonry stay wholly opaque.
  s.fragmentShader='uniform vec2 tide;uniform vec3 diver;varying vec3 form,fanRay;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(vColor.a<.61){
    ${clearSight('fanRay','diver*1.0008-cameraPosition')}
   }
  `).replace('#include <opaque_fragment>',`
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   float warm=smoothstep(.03,.24,vColor.r-vColor.b);
   float gold=step(.61,vColor.a);
   float wash=${grain?'clamp(.21+6.6*texture2D(vein,vec2(form.z+.41*form.x,form.y-.17*form.z)*.58).g,.46,1.48)':'1.'};
   float strokes=.86+.14*sin(21.*form.y+8.*form.z+sin(5.*form.x)+sin(7.*form.z));
   vec3 pigment=mix(vec3(1.14,.35,.44),vec3(1.49,1.12,.35),gold)*strokes;
   outgoingLight*=mix(vec3(.81,.85,.86),pigment,warm*tide.y);
   outgoingLight+=diffuseColor.rgb*(.12+1.42*smoothstep(.43,.93,diffuseColor.g));
   outgoingLight+=warm*(diffuseColor.rgb*(.58+.49*edge)*pigment+mix(vec3(.265,.005,.002),vec3(.088,.043,.003),gold))*(.13+.87*tide.y);
   outgoingLight*=mix(1.,wash,.68*(1.-smoothstep(.5,.95,vColor.g)));
   if(gold<.5){
    vec3 paint=diffuseColor.rgb*vec3(1.21,.46,.61);
    outgoingLight=mix(paint*(.18+.64*tide.y),outgoingLight,.38);
   }
   #include <opaque_fragment>`);
 };
 return shell;
}

// The stone and rest have a separate, fixed sight obstruction. Read it before
// replacing the visible pieces so a detail transition never nudges the camera.
export function gardenPart(zone,key,capacity,station){
 const view=zone.asset.getObjectByName('bed-'+key);
 if(!view)return;
 const outer=zone.asset.getObjectByName('bed-'+key+'-outer').geometry;
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
 material.name='Painted '+key;
 // Reuse the cavern slate. Project in local metres so nearby shelves keep
 // their brushwork through a mesh change. The warm lip and brass stay clean.
 const slate=(key==='rock'||key==='lamp-rest'||key==='cavern'||key==='coral')&&zone.surfaces.textures.get('slate');
 const cavern=key==='cavern',strap=key==='lamp-rest';
 if(cavern)zone.tide={value:new T.Vector2()};
 material.customProgramCacheKey=()=>strap?'mended-sling-'+!!slate:cavern?'grotto-'+!!slate:slate?'reef-slate-1':'reef-bounce-1';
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
  if(strap){
   // Both distances share the same sewn pivot and current. Alpha carries
   // the loose warp weight. The hook, knots and inscriptions never move.
   shader.uniforms.slingTide=zone.tide;
   shader.vertexShader='uniform vec2 slingTide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float warp=1.-color.a;
    float swell=sin(1.74*slingTide.x);
    transformed.x+=warp*(.073*swell+.021*sin(3.1*slingTide.x));
    transformed.z+=warp*(.058*sin(2.24*slingTide.x)+.018*swell);
    transformed.y+=warp*.021*swell*swell;
   `);
  }
  if(cavern){
   shader.uniforms.grottoTide=zone.tide;
   shader.vertexShader='varying vec3 arch;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    arch=position;
   `);
   shader.fragmentShader=poolLight+'varying vec3 arch;uniform vec2 grottoTide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float aperture=1.-smoothstep(2.,9.,abs(arch.x+.91*sin(.68*arch.z)));
    float sky=smoothstep(10.,15.,arch.y)*(1.-smoothstep(18.,21.,arch.y));
    float inner=(1.-smoothstep(.55,1.55,arch.y-10.-7.*cos(min(1.,abs(arch.x)/15.)*1.571)-.35*cos(.3*arch.z)))
               *(1.-smoothstep(15.1,16.2,abs(arch.x)));
    float outer=1.-smoothstep(3.,12.,abs(arch.x+.91*sin(.68*arch.z)));
    float wet=grottoTide.y*mix(outer,aperture,inner)*sky;
    float ochre=smoothstep(.015,.22,vColor.r-vColor.b);
    float rim=mix(smoothstep(.24,.65,vColor.r),ochre,inner);
    float lightPath=pool(arch.xz*.83+.24*arch.y,grottoTide.x);
    outgoingLight*=mix(vec3(.77,.74,.81)+.64*wet,vec3(.21,.33,.44)+.29*wet,inner);
    outgoingLight+=wet*(lightPath+.102)*vec3(.043,.9,.93)*(1.-.61*inner);
    outgoingLight+=rim*mix(vec3(.52,.26,.05)*(.38+.62*grottoTide.y),vec3(.89,.44,.05)*(.09+.91*grottoTide.y),inner);
    #include <opaque_fragment>`);
  }
 };
 zone.materials.add(material);
 const mesh=new T.InstancedMesh(view.geometry,material,capacity);
 if(cavern&&station)innerLane(mesh,station,zone.geometry);
 mesh.receiveShadow=true;mesh.name='Tideglass '+key;
 const part={mesh,vault:key==='cavern',local:new T.Matrix4(),name:view.name,detail:view.geometry,outer};
 zone.group.add(mesh);
 if(key==='anemone'){
  const bloom=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  part.bloom=bloom;part.seats=[];
  part.offset=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  for(const g of [outer,view.geometry])g.setAttribute('bloom',bloom).setAttribute('seat',part.offset);
  mesh.frustumCulled=false;
  material.customProgramCacheKey=()=> 'reef-anemone-2';
  material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 bloom,seat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    // The pigment's fourth channel measures distance along a tentacle.
    // Withdraw the tips in sequence and keep the root below the sand.
    float reach = color.a < .92 ? color.a : 0.;
    vColor.a=1.;
    float crown=smoothstep(.16,.59,position.y);
    float delay=.17*reach*(position.x-position.z);
    float fold=crown*(1.-smoothstep(0.,1.,bloom.x+delay*4.*bloom.x*(1.-bloom.x)));
    float ripple=reach*dot(bloom.yz,vec2(position.z,position.x));
    transformed.xz *= 1. - fold*(.33+.5*reach);
    transformed.y -= fold*(.24+.32*(position.y-.70));
    transformed.xz += crown*bloom.yz*(.54+reach*1.23)*(.36+.64*bloom.x);
    transformed.y+=ripple*1.77;
    transformed+=seat;
    transformed.xz+=vec2(-position.z,position.x)*reach*(fold*.62+ripple*4.);
    vNormal=normalize(vNormal+normalMatrix*mat3(instanceMatrix)*vec3(-ripple,fold*.21,ripple));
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

// The detailed shell wraps both sides of the swimming lane. When looking
// from well inside it, the entire reverse of the buttresses is occluded.
// Sort only this draw's index once. Keep the source, contact and camera
// proxies intact, sharing all vertex attributes with the original batch.
function innerLane(mesh,station,registry){
 const source=mesh.geometry,{position:p}=source.attributes;
 const input=source.index.array,index=new input.constructor(input.length);
 let front=0,back=input.length;
 const exterior=i=>Math.abs(p.getX(i))>15.67&&Math.abs(p.getZ(i))<20.72;
 for(let i=0;i<input.length;i+=3){
  const a=input[i],b=input[i+1],c=input[i+2];
  const hidden=exterior(a)&&exterior(b)&&exterior(c);
  if(hidden)back-=3;
  const slot=hidden?back:front;
  index[slot]=a;index[slot+1]=b;index[slot+2]=c;
  if(!hidden)front+=3;
 }
 const draw=new T.BufferGeometry();
 for(const [key,value] of Object.entries(source.attributes))draw.setAttribute(key,value);
 draw.setIndex(new T.BufferAttribute(index,1));
 mesh.geometry=draw;registry.add(draw);
 const inverse=station.clone().invert(),eye=new T.Vector3(),axis=new T.Vector3().setFromMatrixColumn(station,2).normalize();
 mesh.onBeforeRender=(renderer,scene,camera,geometry)=>{
  if(geometry!==draw)return;
  eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
  // Side-on views between folds can glimpse the far side of a seam.
  const inside=Math.abs(eye.x)<4&&Math.abs(eye.z)<19.5&&eye.y<10;
  const along=inside&&Math.abs(eye.setFromMatrixColumn(camera.matrixWorld,2).dot(axis))>.87;
  draw.setDrawRange(0,along?front:index.length);
 };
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
 const p=part.seats[index].offset;
 part.offset.setXYZ(slot,p.x,p.y,p.z);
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
 mat.customProgramCacheKey=()=> 'tideglass-surge-4';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.surge=surge;shader.uniforms.company=company;shader.uniforms.guests=guests;
  shader.vertexShader='varying float kelpFlow;varying vec3 kelpRay;varying vec3 swimmerRay;uniform vec4 surge;uniform vec3 company[3];uniform int guests;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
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
    kelpFlow=dot(position,vec3(.67,.5,-.31));
    kelpRay=(instanceMatrix*vec4(transformed,1.)).xyz-cameraPosition;
    // Aim between the shoulders and the kick, a hand above the dive origin.
    swimmerRay=surge.xyz*1.0008-cameraPosition;
  `);
  // A plant can sit well behind the swimming body and still mask the
  // follow camera. Clear only the intervening cone. Keep the same depth
  // buffer and avoid a second, blended plant pass.
  shader.fragmentShader='varying float kelpFlow;varying vec3 kelpRay;varying vec3 swimmerRay;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   ${clearSight('kelpRay','swimmerRay')}
  `).replace('#include <opaque_fragment>',`
   float leaf=smoothstep(.05,.22,vColor.g-vColor.b*.55);
   outgoingLight+=vColor.rgb*mix(.19,.42,leaf);
   // Copper midrib, combed brush strokes and gold leaf margins. Pigment
   // alpha is a signed distance across a leaf. One marks wood and stone.
   float u=abs(vColor.a-.45)*2.222;
   float aa=max(.003,fwidth(u));
   if(vColor.a<.93){
    float brush=.5+.5*sin(62.*u+1.5*sin(kelpFlow*6.+8.*u)+3.*kelpFlow);
    float lines=1.-smoothstep(.06,.19,aa);
    float vein=1.-smoothstep(.008,.033+aa,u);
    vec3 gold=vec3(1.,.53,.035);
    outgoingLight*=1.+lines*(brush-.47)*.27;
    outgoingLight+=gold*(.49*vein*min(1.,.039/aa)+.34*smoothstep(.87,1.,u));
   }
   #include <opaque_fragment>
  `);
 };
}

// The streamed colony is one stationary instance. The two walls are
// contiguous in the authored index. Bound short sections from actual data
// so a repack can cost a missed cull, but can never cut a visible triangle.
export function fitColonyView(mesh){
 const source=mesh.geometry,{position}=source.attributes,index=source.index;
 if(!index||mesh.instanceMatrix.count!==1)return;
 let cut=0;
 while(cut<index.count&&position.getX(index.getX(cut))<0)cut+=3;
 if(!cut||cut===index.count)return;
 const v=new T.Vector3();
 const tiles=[];
 // Never straddle the broad central gap. Walk in from the ends only,
 // preserving one contiguous draw with no per-frame uploads or sorting.
 for(let first=0;first<index.count;){
  const end=Math.min(first+576*3,first<cut?cut:index.count);
  const box=new T.Box3();
  for(let i=first;i<end;i++)box.expandByPoint(v.fromBufferAttribute(position,index.getX(i)));
  tiles.push({first,end,box:box.expandByScalar(.02)});
  first=end;
 }
 const vp=new T.Matrix4(),pose=new T.Matrix4(),frustum=new T.Frustum();
 mesh.onBeforeRender=(renderer,scene,camera,geometry)=>{
  if(geometry!==source)return;
  mesh.getMatrixAt(0,pose);
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld).multiply(pose);
  frustum.setFromProjectionMatrix(vp);
  let i=0,j=tiles.length-1;
  while(i<=j&&!frustum.intersectsBox(tiles[i].box))i++;
  if(i>j){geometry.setDrawRange(0,0);return;}
  while(j>i&&!frustum.intersectsBox(tiles[j].box))j--;
  geometry.setDrawRange(tiles[i].first,tiles[j].end-tiles[i].first);
 };
}
