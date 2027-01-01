import {tideMaterial} from '../story/chapter-one/tideglass/pelagic.mjs';
import * as T from '../../vendor/three.module.min.js';

// Mesh children are replaced in the authored joint frames. Preserve non-mesh
// pivots, shared geometry, and the +Z heading convention throughout.
function strip(root){
 for(const child of [...root.children])if(child.isMesh)child.removeFromParent();else strip(child);
}
function paint(source,name,material){
 const mesh=source.getObjectByName(name);
 if(!mesh?.geometry?.attributes.color)throw Error('Missing painted part '+name);
 const image=mesh.clone();
 if(name==='shoal'||name==='shoal-tail')image.current=source.getObjectByName(name+'-shoalview')?.geometry;
 if(name.startsWith("summit-petrel"))image.outer=source.getObjectByName(name+"-outer")?.geometry;
 if(name.startsWith("deep-"))image.drift=source.getObjectByName(name+"-drift")?.geometry;
 image.material=material;
 image.receiveShadow=image.castShadow=true;
 return image;
}
export function dressWildlife(kit,source){
 for(const kind of ['fox','rabbit','turtle','deer','penguin']){
  const root=kit.getObjectByName(kind),head=root.getObjectByName(kind+'-head');
  strip(root);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
  material.name='actor-'+({turtle:'shell',penguin:'feather',rabbit:'fur-white'}[kind]||kind);
  const add=(node,suffix)=>node.add(paint(source,'wild-'+kind+suffix,material));
  add(root,'');add(head,'-head');
  if(kind==='deer'){
   const neck=new T.Group();neck.name='stag-throat';neck.position.set(0,1.10,.27);
   root.add(neck);head.position.sub(neck.position);neck.add(head);add(neck,'-ruff');
  }
  if(kind!=='penguin')add(root.getObjectByName(kind+'-tail')||root.children.find(c=>c.name.startsWith(kind+'-tail')),'-tail');
  for(const s of [-1,1]){
   const side=s===1?'R':'L';
   if(kind==='penguin')add(root.getObjectByName('penguin-arm-'+side),'-arm-'+s);
   if(kind==='rabbit'){
    const ear=new T.Group();ear.name='rabbit-ear-'+s;
    ear.position.set(s*.065,.077,-.021);head.add(ear);
   }
   const ear=head.getObjectByName(kind+'-ear-'+s);
   if(ear)add(ear,'-ear-'+s);
   for(const back of [false,true]){
    const leg=root.getObjectByName(kind+'-leg-'+(back?'back-':'')+side);
    // The narrow forepaws tuck under the bib, inside the broad haunches.
    if(kind==='rabbit'&&!back&&leg)leg.position.x=s*.096;
    if(leg)add(leg,kind==='turtle'||kind==='penguin'?'-leg-'+s:back?'-hind':'-fore');
    if(kind==='deer'){
     const type=back?'-hind':'-fore';
     const knee=new T.Group(),hoof=new T.Group();
     knee.name='stag-knee';hoof.name='stag-hoof';
     knee.position.set(0,-.555,back?-.144:.066);
     hoof.position.set(0,-.535,.026-knee.position.z);
     leg.add(knee);knee.add(hoof);
     add(knee,type+'-shin');add(hoof,type+'-hoof');
    }
   }
  }
 }
 const fish=kit.getObjectByName('reef-fish');
 strip(fish);
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.4});
 material.name='fish-lacquer';
 const lacquer=material.clone();
 lacquer.name='lagoon-fins';lacquer.side=T.DoubleSide;
 fish.add(paint(source,'shoal',lacquer));
 fish.getObjectByName('reef-fish-tail').add(paint(source,'shoal-tail',lacquer));
 const ray=kit.getObjectByName('reef-ray');
 function tidal(name,finish){
  const part=paint(source,name,finish);
  part.userData.shelf=name;
  kit.add(source.getObjectByName(name+'-shoalview').clone());
  return part;
 }
 const disc=material.clone();disc.name='disc';
 ray.clear();ray.add(tidal('grotto-ray',disc));
 for(const sign of [-1,1]){
  const fin=tidal('grotto-ray-fin-'+sign,disc);
  fin.name=sign===1?'ray-wing-L':'ray-wing-R';
  ray.add(fin);
 }
 const bell=kit.getObjectByName('moon-jelly');bell.clear();
 const moonlight=material.clone();
 moonlight.emissive.set('#664893');moonlight.emissiveIntensity=.42;
 moonlight.name='bell';bell.add(tidal('grotto-jelly',moonlight));
 for(const key of ['shelf-grass','shelf-coral']){
  const part=source.getObjectByName(key);
  part.current=source.getObjectByName(key+'-shoalview')?.geometry;
  kit.add(part);
 }
}

export function dressShoal(scene,deep){
 for(const kind of deep?['glassfin','lanternfish','jelly','ray']:['petrel']){
  const root=scene.getObjectByName('living-'+kind);
  const id=(deep?'deep-':'summit-')+kind,glow=kind==='jelly'||kind==='lanternfish';
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:deep?.44:.83});
  m.name='hand-painted-'+kind;
  if(glow)m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float glow = smoothstep(.52,.83, max(vColor.g, vColor.r));
    outgoingLight+=vColor.rgb*(.18+glow*1.45);
    #include <opaque_fragment>`);
  };
  const body=paint(scene,id,m);
  if(body.drift)tideMaterial(m,kind);
  strip(root);root.add(body);
  if(kind==='ray'||kind==='petrel'){
   for(const s of [-1,1]){
    const key=(kind==='ray'?'fin-':'wing-')+s;
    const wing=paint(scene,id+'-'+key,m);
    wing.name=key;root.add(wing);
   }
  }else if(kind!=='jelly'){
   const tail=paint(scene,id+'-tail',m);
   tail.name='tail-'+kind;tail.position.z=-.4;root.add(tail);
  }
 }
 for(const mesh of [...scene.children])if(mesh.name.startsWith(deep?'deep-':'summit-'))mesh.removeFromParent();
}
