import {tieKerchief} from './wayfinder-motion.mjs';
import {softenPointLight} from './atelier-cloth.mjs';
import * as T from '../../vendor/three.module.min.js';

// One fabric draw for each rigid assembly, with an optional skeleton for the
// explorer's gloves, laces and trim. Keep all original pivot transforms.
const studio=new T.MeshStandardMaterial({name:'Sundial cloth',vertexColors:true,roughness:.78});
const leather=studio.clone();
leather.onBeforeCompile=softenPointLight;
// Woven wind rose. Use rest-space coordinates so the print is carried
// by each animated panel and never slides through a turn or a bank.
function makeFabric(canopy){
 const sail=studio.clone();sail.side=T.DoubleSide;
 sail.customProgramCacheKey=()=>canopy?'wind-rose-canopy':'wind-rose-wing';
 sail.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 loom;varying vec3 vLoom;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLoom=loom;');
  shader.fragmentShader='varying vec3 vLoom;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(vLoom.z>.9){
    vec2 q=vLoom.xy;
    vec2 centre=vec2(q.x, q.y-.5);
    float r=length(centre);
    float strokeWidth=max(.003,.9*fwidth(r));
    vec3 amber=vec3(.99,.47,.071),cream=vec3(1.,.82,.45),indigo=vec3(.013,.047,.093);
    float band=abs(q.y-.5);
    float line=abs(band-.434);
    float edge=1.-smoothstep(.015,.015+strokeWidth,line);
    vec3 base=mix(diffuseColor.rgb,indigo,.53*step(.398,band));
    base=mix(base,amber,edge);
    float V=abs(q.x)-.28*q.y;
    float wingTip=smoothstep(1.03,1.05,V);
    base=mix(base,mix(vec3(.59,.063,.015),amber,step(1.13,V)),wingTip);
    float chevron=abs(fract(V*3.+.13)-.5);
    base=mix(base,cream,.73*(1.-smoothstep(.014,.014+strokeWidth*3.,chevron))*step(.27,V)*step(V,1.09));
    float disc=1.-smoothstep(.21,.21+strokeWidth,r);
    base=mix(base,indigo,disc);
    base=mix(base,amber,(1.-smoothstep(.011,.011+strokeWidth,abs(r-.19))));
    vec2 u=abs(centre);
    float diamond=max(u.x,u.y)+min(u.x,u.y)*3.7;
    base=mix(base,cream,1.-smoothstep(.286,.286+strokeWidth*2.,diamond));
    base=mix(base,amber,1.-smoothstep(.067,.067+strokeWidth,r));
    diffuseColor.rgb=base;
   }`);
 };
 return sail;
}
const parafoil=makeFabric(true),sail=makeFabric(false);
const inks={
 'actor-leather':0x733329,'actor-canvas':0xffdfa3,'actor-brass':0xf9af40,
 'actor-rubber':0x2d1b2c,'actor-trousers':0x243043,'actor-skin':0xe6a171,
 teal:0x097279,cream:0xffe2a7,wood:0x743230,woodlight:0xbc6b32,
 copper:0xe97832,gold:0xffbd42
};
const padRings=[0,1,3,5,6,7,8];
export function stitch(root,parts,name,material=studio,skin=false,coat=null){
 if(!parts.length)return;
 const inv=root.matrixWorld.clone().invert(),p=new T.Vector3(),n=new T.Vector3(),color=new T.Color();
 const joints=[],position=[],normal=[],colors=[],index=[],ids=[],weights=[];
 let tucked;
 const wing=material===sail||material===parafoil,loom=[];
 for(const part of parts){
  const mesh=part.geometry,attr=mesh.attributes;
  const transform=inv.clone().multiply(part.matrixWorld);
  const turn=new T.Matrix3().getNormalMatrix(transform);
  const base=position.length/3;
  const bone=skin?(joints.includes(part.parent)?joints.indexOf(part.parent):joints.push(part.parent)-1):0;
  // Both garment halves have the same rim. Bind them to both bones,
  // including UV seam duplicates, so a deep knee bend cannot open a gap.
  const seam=skin&&part.seam&&part.userData.regions?.join!==undefined?part.userData:null;
  const mate=seam?(joints.includes(part.seam)?joints.indexOf(part.seam):joints.push(part.seam)-1):0;
  // Keep the welt with the upper arm. Ease just the inner crown
  // towards the collar, using the existing chest joint on both rigs.
  const shoulder=skin&&(part.name==='party-shoulder'||part.name.startsWith('mantle-'));
  const chest=shoulder?part.parent.parent:null;
  const collar=shoulder?(joints.includes(chest)?joints.indexOf(chest):joints.push(chest)-1):0;
  const fingers=skin&&part.userData.regions?.knuckle!==undefined&&part.name.startsWith('glove-');
  // Bone zero of a fold is its parent, the rest follow in order.
  // The outsole and heel turn as one. The leather above the instep
  // folds over the ankle and the gaiter stays on the lower leg.
  const shaft=skin&&/^explorer-ankle-/.test(part.parent.name)&&/^(boot-[LR]|party-boot)$/.test(part.name);
  const shin=shaft?part.parent.parent:null;
  const calf=shaft?(joints.includes(shin)?joints.indexOf(shin):joints.push(shin)-1):0;
  // Both explorer LODs append the loose ends and knot last. The wrap
  // stays visible when the ends are tucked under the shoulder straps.
  if(part.weave){
   tucked??=index.length;
   joints.push(...part.weave.slice(1));
  }
  let links;
  if(fingers){
   const sign=part.name.endsWith('R')?1:-1;
   const knuckle=new T.Group(),tip=new T.Group();
   knuckle.name=part.name+'-knuckles';tip.name=part.name+'-tips';
   knuckle.position.set(sign*.056,-.046,0);
   tip.position.set(-sign*.043,-.054,0);
   part.parent.add(knuckle);knuckle.add(tip);
   const start=joints.length;
   const thumb=new T.Group();
   thumb.name=part.name+'-thumb';
   thumb.position.set(0,.019,.04);
   part.parent.add(thumb);
   joints.push(knuckle,tip,thumb);
   // Outer pads inherit the middle finger. A prop can still close the
   // whole glove with the original two hinges, including the far mitten.
   for(const digit of ['little','ring','index']){
    const pad=new T.Group();
    pad.name=part.name+'-'+digit;
    tip.add(pad);joints.push(pad);
   }
   const {regions,splitStart,parents}=part.userData;
   // Four nine-ring finger profiles, with UV splits appended by Blender.
   const stride=(regions.tip-regions.knuckle)/(4*9);
   if(!Number.isInteger(stride)||stride<3)throw Error('Invalid glove sections');
   // The six rings immediately before the fingers form the thumb.
   links={start,regions,splitStart,parents,stride,thumb:regions.knuckle-6*stride};
  }
  if(skin&&part.name==='party-palm'&&part.userData.regions){
   // Reuse the actual joint transforms, including any grip already in progress.
   const knuckle=part.parent.children.find(j=>j.name.endsWith('-knuckles'));
   if(knuckle){
    const start=joints.length;
    joints.push(knuckle,knuckle.children[0],part.parent.children.find(j=>j.name.endsWith('-thumb')));
    const {regions,splitStart,parents}=part.userData;
    const stride=(regions.tip-regions.knuckle)/padRings.length;
    if(!Number.isInteger(stride)||stride<3)throw Error('Invalid palm sections');
    links={start,regions,splitStart,parents,stride,mitten:true,thumb:regions.thumb};
   }
  }
  const key=part.material.name;
  const dyed=coat&&['party-coat','party-sleeve','party-forearm'].includes(part.name);
  const boundCoat=dyed&&part.name==='party-coat'&&part.userData.regions?.vents!==undefined;
  if(inks[key]&&!(key==='actor-skin'&&root.name.startsWith('npc-')))color.setHex(inks[key]);
  else color.copy(part.material.color);
  for(let i=0;i<attr.position.count;i++){
   p.fromBufferAttribute(attr.position,i).applyMatrix4(transform).toArray(position,position.length);
   n.fromBufferAttribute(attr.normal,i).applyNormalMatrix(turn).toArray(normal,normal.length);
   if(wing){
    const canopy=material===parafoil;
    const u=Math.abs(p.x)/(canopy?3.8:2.9);
    const v=canopy?(.94-.29*u*u-p.z)/1.76:(.95-2*u-p.z)/(2.25-1.65*u);
    loom.push(p.x/(canopy?2.98:2.25),v,key==='cream'||key==='teal'?1:0);
   }
   if(boundCoat&&attr.color.getZ(i)>.99){
    const value=attr.color.getY(i);
    colors.push(coat.r*value,coat.g*value,coat.b*value);
   }else if(dyed&&!boundCoat)colors.push(coat.r,coat.g,coat.b);
   else if(attr.color)colors.push(attr.color.getX(i),attr.color.getY(i),attr.color.getZ(i));
   else{
    // Hand-finished flying panels: an ochre band across each wing, with the
    // original spar positions retaining their highlight.
    let k=.91+.09*n.y;
    if(wing&&key==='teal'){
     const u=Math.abs(p.x),v=p.z+p.y*.1;
     k+=.19*Math.cos(2.8*u-v*2)+.14*Math.sin(3.9*v);
     if(u>1.65&&u<2.19)k*=1.52;
    }
    colors.push(Math.min(1,color.r*k),Math.min(1,color.g*k),Math.min(1,color.b*k));
   }
   if(skin){
    const pattern=links||seam;
    const j=pattern?(i<pattern.splitStart?i:pattern.parents[i-pattern.splitStart]):-1;
    if(shoulder){
     const inside=Math.abs(part.parent.position.x)-Math.abs(p.x);
     const t=Math.max(0,Math.min(1,(inside+.034)/.123));
     const drop=Math.max(0,Math.min(1,(attr.position.getY(i)+.08)/.14));
     const w=.082*t*t*(3-2*t)*drop*drop;
     ids.push(bone,collar,0,0);weights.push(1-w,w,0,0);
    }else if(shaft){
     // Spread flex evenly between the heel seat and the rigid cuff.
     // Easing here concentrated the bend and inverted the vamp on kicks.
     const w=Math.max(0,Math.min(1,(attr.position.getY(i)+.049)/.153));
     ids.push(bone,calf,0,0);weights.push(1-w,w,0,0);
    }else if(part.weave){
     const d=Math.min(part.weave.length-1,-attr.position.getY(i)/-part.weave[1].position.y);
     const k=Math.min(part.weave.length-2,Math.floor(d)),w=d-k;
     ids.push(bone+k,bone+k+1,0,0);weights.push(1-w,w,0,0);
    }else if(seam&&j>=seam.regions.join&&j<seam.regions.bound){
     ids.push(bone,mate,0,0);weights.push(.5,.5,0,0);
    }else if(links&&j>=links.thumb&&j<links.regions.knuckle){
     const ring=Math.floor((j-links.thumb)/(links.mitten?4:links.stride));
     const w=ring===0?0:ring===1?.68:1;
     ids.push(bone,links.start+2,0,0);weights.push(1-w,w,0,0);
    }else if(links&&j>=links.regions.knuckle&&j<links.regions.tip){
     const section=Math.floor((j-links.regions.knuckle)/links.stride);
     const ring=links.mitten?padRings[section]:section%9;
     const mid=links.start;
     if(ring<=1){ids.push(bone,mid,0,0);weights.push(ring?.5:1,ring?.5:0,0,0);}
     else if(ring<4){ids.push(mid,0,0,0);weights.push(1,0,0,0);}
     else{
      const digit=links.mitten?2:Math.floor(section/9);
      const w=ring===4?.28:ring===5?.73:1;
      ids.push(mid,mid+(digit===2?1:digit===3?5:3+digit),0,0);weights.push(1-w,w,0,0);
     }
    }else{ids.push(bone,0,0,0);weights.push(1,0,0,0);}
   }
  }
  if(mesh.index&&part.scale.x<0){
   // Baking a reflected mesh removes Three’s automatic winding correction.
   const src=mesh.index.array;
   for(let i=0;i<src.length;i+=3)index.push(base+src[i],base+src[i+2],base+src[i+1]);
  }else if(mesh.index)for(const j of mesh.index.array)index.push(j+base);
  else for(let j=0;j<attr.position.count;j++)index.push(j+base);
 }
 for(const p of parts)p.removeFromParent();
 const packed=new T.BufferGeometry();
 for(const [key,data]of [['position',position],['normal',normal],['color',colors]])packed.setAttribute(key,new T.Float32BufferAttribute(data,3));
 packed.setIndex(index);
 if(tucked!==undefined)packed.setDrawRange(0,tucked);
 if(wing)packed.setAttribute('loom',new T.Float32BufferAttribute(loom,3));
 if(skin){
  packed.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  packed.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 }
 const result=skin?new T.SkinnedMesh(packed,material):new T.Mesh(packed,material);
 result.name=name;result.castShadow=result.receiveShadow=true;root.add(result);
 if(skin){
  result.frustumCulled=false;root.updateMatrixWorld(true);
  result.bind(new T.Skeleton(joints));
 }
 return result;
}

export function tailorExplorer(actor){
 const root=actor.root,parts=[];
 for(const child of root.children){
  if(/glider|motor/.test(child.name))continue;
  child.traverse(o=>{
   if(o.isMesh&&!o.isSkinnedMesh&&!['blink','face-explorer','costume-explorer','explorer__actor-cloth'].includes(o.name))parts.push(o);
  });
 }
 tieKerchief(actor.rig,parts);root.updateMatrixWorld(true);
 actor.trim=stitch(root,parts,'Sundial boots, cuffs and satchel',leather,true);
 for(const limb of actor.rig.sides){
  const id=limb.hand.name.endsWith('R')?'R':'L';
  limb.knuckle=limb.hand.getObjectByName('glove-'+id+'-knuckles');
  limb.tip=limb.knuckle?.children[0];
  limb.thumb=limb.hand.getObjectByName('glove-'+id+'-thumb');
 }
}

export function tailorWings(root){
 root.updateWorldMatrix(true,true);
 const wing=root.getObjectByName('explorer-glider'),canopy=root.getObjectByName('explorer-paraglider'),motor=root.getObjectByName('explorer-paramotor');
 if(wing.getObjectByName('Trailwing-sail')){
  for(const m of wing.children)if(m.name.startsWith('Trailwing-sail'))m.name=m.name.replace('Trailwing-sail','hang-glider_sail_panel');
 }else{
  const wingParts=wing.children.filter(c=>c.isMesh),isCloth=m=>m.name.startsWith('hang-glider_sail_panel');
  stitch(wing,wingParts.filter(isCloth),'hang-glider_sail_panel',sail);
  stitch(wing,wingParts.filter(m=>!isCloth(m)),'Varnished spars',studio);
 }
 if(canopy.getObjectByName('Canopywing-silk'))return;
 stitch(canopy,canopy.children.filter(c=>c.isMesh),'Woven canopy',parafoil);
 stitch(motor,motor.children.filter(c=>c.isMesh),'Sunspindle frame',studio);
}
