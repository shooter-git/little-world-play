import * as T from '../../../../vendor/three.module.min.js';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {FROTTAGE} from './frottage-art.mjs';

// The stone relief, transferred pigment and journal share the same master.
export async function loadSlate(loader,resources){
 const model=await loadSculpture(loader,FROTTAGE,'frottage.task'),parts={};
 for(const mesh of model.children){
  resources.add(mesh.geometry);mesh.material.dispose();parts[mesh.name]=mesh;
 }
 return parts;
}

export function mountSlate(parts,resources,ground,map){
 const {route,leaf,willow,'keeper-stud':brass,'tide-frame':lamp,'honey-glass':bulb}=parts;
 const material=m=>{resources.add(m);return m};
 const metal=material(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.61,metalness:.21}));
 brass.material=lamp.material=willow.material=metal;
 bulb.material=material(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 route.position.set(0,1.25+ground(0,14.79),14.772);
 // Children follow the wall and its distance visibility, including the hanging bow.
 route.add(brass,lamp,bulb,leaf,willow);
 leaf.position.set(0,.075,-.014);
 leaf.visible=willow.visible=lamp.visible=bulb.visible=false;
 const mask=new T.DataTexture(new Uint8Array(42*28),42,28,T.RedFormat);
 resources.add(mask);mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const glow={value:0},contact={value:new T.Vector2(3,3)},coverage={value:mask};
 const point=new T.Vector2();
 function relief(paper){
  const skin=material(new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}));
  skin.customProgramCacheKey=()=>paper?'transfer-v1':'survey-v1';
  skin.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{glow,contact,coverage});
   s.vertexShader='varying vec3 slab;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n slab=position;');
   s.fragmentShader='varying vec3 slab;uniform float glow;uniform vec2 contact;uniform sampler2D coverage;\n'+s.fragmentShader.replace('#include <map_fragment>',paper?`
    vec2 uv=.5-slab.xy/vec2(1.8,1.2);
    vec3 ink=texture2D(map,uv).rgb;
    vec2 jitter=vec2(ink.g-.15,texture2D(map,uv.yx).r-.14);
    vec2 coord=uv+jitter*.012;
    vec2 softness=vec2(.009,.013);
    float m=.5*texture2D(coverage,coord).r+.125*(texture2D(coverage,coord+softness).r+texture2D(coverage,coord-softness).r+texture2D(coverage,coord+vec2(softness.x,-softness.y)).r+texture2D(coverage,coord+vec2(-softness.x,softness.y)).r);
    float grain=fract(176.54*fract(dot(floor(uv*vec2(560.,372.)),vec2(.162,.071))));
    float stain=smoothstep(.075,.94,m+(grain-.5)*.25+(ink.r-.25)*.12);
    float tone=.93+.07*smoothstep(.03,.2,uv.y)-.18*smoothstep(.0,.009,slab.z);
    vec3 pulp=vec3(.95,.78,.5)*(.93+.08*ink.r+.02*grain);
    vec2 dist=(uv-contact)*vec2(1.,.66667);
    float chalk=step(.961,grain)*(1.-smoothstep(.01,.085,length(dist)));
    ink*=1.-chalk*.74;
    float hand=1.-.57*exp(-dot(dist,dist)*214.);
    diffuseColor.rgb=mix(pulp,ink,stain)*tone*hand;
   `:`
    vec2 uv=.5-(slab.xy-vec2(0.,.075))/vec2(1.8,1.2);
    vec2 t=clamp(uv,.0,1.);
    float cut=texture2D(map,t).r;
    float lip=texture2D(map,t-vec2(.006,.002)).r;
    float vein=texture2D(map,fract(uv*vec2(.63,.51)+.21)).g;
    float border=max(abs(t.x-.5),abs(t.y-.5));
    float depth=1.-smoothstep(.442,.49,border);
    float bevel=smoothstep(.0,.038,slab.z);
    float halo=exp(-length((uv-vec2(-.04,.91))*vec2(1.55,1.))*1.71);
    vec3 bed=vec3(.065,.116,.125)*(.75+vein*.16+.024*sin(slab.y*105.+slab.x*7.+vein*9.));
    vec3 wash=vec3(1.,.57,.22)*halo;
    vec3 face=bed+glow*(wash*.72+vec3(.038,.053,.055));
    float shade=smoothstep(.38,.7,cut);
    vec3 gouge=vec3(.012,.016,.023)+glow*(.13+halo)*vec3(.15,.13,.09);
    face=mix(face,gouge,shade*depth*(.008+.985*glow));
    face+=max(.0,lip-cut)*depth*glow*vec3(.91,.56,.23);
    diffuseColor.rgb=face*(1.-.53*bevel);
   `);
  };
  return skin;
 }
 route.material=relief(false);leaf.material=relief(true);
 let current,last=-1,complete=false;
 const desk={
  update(active,f){
   if(!leaf.visible)current=null;
   glow.value+=((active?1:0)-glow.value)*f;
   route.material.color.setScalar(.45+.55*glow.value);
   lamp.visible=bulb.visible=false;
   leaf.visible=willow.visible=false;
  },
  show(page,lit,g,box){
   lamp.visible=bulb.visible=lit;
   const visible=page.ready||lit&&(page.count>0||g);
   leaf.visible=!!visible;
   if(!visible){current=null;return}
   if(page!==current||page.count!==last||page.ready!==complete){
    if(page.ready)mask.image.data.fill(255);
    else for(let i=0;i<page.cells.length;i++)mask.image.data[i]=page.cells[i]*255;
    mask.needsUpdate=true;current=page;last=page.count;complete=page.ready;
   }
   if(!g||!lit||page.ready){contact.value.set(3,3);return}
   point.set((g.x-box.left)/box.width,(g.y-box.top)/box.height);
   if(point.x<0||point.x>1||point.y<0||point.y>1){contact.value.set(3,3);return}
   contact.value.copy(point);
   willow.visible=true;
   willow.rotation.z=.14*(.5-point.x);
   willow.position.set((.5-point.x)*1.8,(.5-point.y)*1.2+.075,-.0145);

   willow.scale.setScalar(1.34);
  }
 };
 route.userData.desk=desk;
 return route;
}
