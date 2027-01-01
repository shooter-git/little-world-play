import {ALPENGLOW} from '../story/chapter-two/heights/alpenglow-art.mjs';
import {GUST} from '../story/chapter-two/heights/gust-art.mjs';
import {BELLOWS} from '../story/chapter-three/workshop/bellows-art.mjs';
import {FIRSTFIRE} from '../story/chapter-three/workshop/firstfire-art.mjs';
import {COPPERBEND} from '../story/chapter-three/workshop/copperbend-art.mjs';
import {PELAGIC} from '../story/chapter-one/tideglass/pelagic-art.mjs';
import {BELL} from '../art/bell-art.mjs';
import {RIDGELINE} from '../art/ridgeline-art.mjs';
import {TIDEWORKS} from '../art/tideworks-art.mjs';
import {WAYFARER} from '../art/wayfarer-art.mjs';
import {SUNSKATE} from '../story/chapter-one/tideglass/sunskate-art.mjs';
import {SUNLEAF} from '../art/sunleaf-art.mjs';
import {TIDELIGHT} from '../art/tidelight-art.mjs';
import {TRAILWING} from '../art/trailwing-art.mjs';
import {TextureLoader,SRGBColorSpace} from '../../vendor/three.module.min.js';
import {FAIRWEEK} from '../world/settlements/fairweek-art.mjs';
import {GARDEN} from '../art/garden-art.mjs';
import {loadWardrobe,unpackPigment} from '../characters/atelier-cloth.mjs';
import {transposeGLB} from './vertex-transport.mjs';
// A shared finish pass runs once per distinct Blender material, before the
// authored scene-specific texture bindings. No extra samplers or draw passes.
export function finishMaterials(root){
 const visited=new Set();
 root.traverse(node=>{
  if(!node.isMesh)return;
  for(const m of Array.isArray(node.material)?node.material:[node.material]){
   if(!m?.isMeshStandardMaterial||visited.has(m))continue;
   visited.add(m);
   const key=m.name.toLowerCase();
   let reflect=.025;
   if(/brass|gold|silver|copper|crystal|enamel/.test(key)){
    // No environment cube on mobile. Keep a diffuse contribution in shade.
    m.metalness=Math.min(m.metalness,.48);m.roughness=.34;
    m.color.multiplyScalar(1.13);reflect=.095;
   }else if(/glass|glazing|shell|ivory|ceramic|wet|eye/.test(key)){
    m.roughness=.26;reflect=.075;
   }else if(/skin|hair|lip|fur|deer|fox|feather|leather|canvas|cloth|wool|suede|rubber|hat|trousers|thread|scarf/.test(key)){
    m.roughness=/hair|skin|leather/.test(key)?.67:.9;reflect=.054;
   }else if(/leaf|leaves|frond|kelp|coral|fish|ray|jelly|moss|flower|anemone|needles|palm/.test(key)){
    m.roughness=.68;reflect=.055;
   }else if(/stone|rock|basalt|slate|sand|ledge|clay|snow|mineral/.test(key)){
    m.roughness=.96;m.metalness=0;
   }else if(/bark|wood|cedar|rope|roof|pinecone/.test(key)){
    m.roughness=.83;m.color.multiplyScalar(1.08);
   }
   if(!/glow|light|amber/.test(key)&&m.emissive.getHex()===0){
    m.emissive.copy(m.color).multiplyScalar(reflect);
   }
  }
 });
 return visited.size;
}
import {ART_TRANSIT} from './art-transit.mjs';
async function loadSculpt(loader,base,id,sheetId,hearthId){
 async function decode(id){
  const r=await fetch(base+'stream/'+id+'.task');
  if(!r.ok||!r.body)throw Error('Missing art stream '+id);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 const [mesh,{MeshoptDecoder},texture,hearth,print,citrus,crests,burl,azimuth,dawnwell,neroli,slate]=await Promise.all([decode(id),import('../../vendor/meshopt_decoder.mjs'),sheetId?decode(sheetId).catch(()=>null):null,hearthId?decode(hearthId).catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.print+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.citrus+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.crests+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.burl+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.azimuth+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.dawnwell+'.webp').catch(()=>null):null,
  hearthId?new TextureLoader().loadAsync(base+'stream/'+GARDEN.neroli+'.webp').catch(()=>null):null,
  sheetId===SUNLEAF.grain?new TextureLoader().loadAsync(base+'stream/'+SUNLEAF.slate+'.webp').catch(()=>null):null]);
 await MeshoptDecoder.ready;
 loader.setMeshoptDecoder(MeshoptDecoder);
 const result=await loader.parseAsync(mesh,base);
 if(slate){slate.flipY=false;slate.colorSpace=SRGBColorSpace;result.scene.userData.slate=slate;}
 if(dawnwell){dawnwell.flipY=false;dawnwell.colorSpace=SRGBColorSpace;result.scene.userData.dawnwell=dawnwell;}
 if(azimuth){azimuth.flipY=false;azimuth.colorSpace=SRGBColorSpace;result.scene.userData.azimuth=azimuth;}
 if(burl){burl.flipY=false;burl.colorSpace=SRGBColorSpace;result.scene.userData.burl=burl;}
 if(crests){crests.flipY=false;crests.colorSpace=SRGBColorSpace;result.scene.userData.crests=crests;}
 if(neroli){neroli.flipY=false;neroli.colorSpace=SRGBColorSpace;result.scene.userData.neroli=neroli;}
 if(citrus){
  citrus.name='Heartwood · orange blossom and coral bells';
  citrus.flipY=false;citrus.colorSpace=SRGBColorSpace;
  result.scene.userData.citrus=citrus;
 }
 if(print){
  print.name='Hearth · orchard, chart, specimens and weave';
  print.flipY=false;print.colorSpace=SRGBColorSpace;
  result.scene.userData.print=print;
 }
 if(hearth){
  const surface=unpackPigment(hearth,384);
  surface.name='Hearth · chestnut, plaster, cedar and fieldstone';
  result.scene.userData.hearth=surface;
 }
 if(texture){
  if(sheetId===WAYFARER.wash){
   const wash=unpackPigment(texture,128);
   wash.name='Wayfarer · burnished enamel';
   result.scene.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    m.roughnessMap=wash;m.roughness=.88;
    m.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float stroke=texture2D(roughnessMap,vRoughnessMapUv*vec2(4.,2.)).r;
      float roughnessFactor=clamp(.41+.35*(stroke-.5),.22,.65);
      diffuseColor.rgb*=.82+.36*stroke;
     `).replace('#include <emissivemap_fragment>',`
      float glow=smoothstep(.53,.89,diffuseColor.g)*smoothstep(.39,.75,diffuseColor.b);
      totalEmissiveRadiance=diffuseColor.rgb*(.145+glow*.52);
     `);
    };
   });
   return result;
  }
  if(sheetId===SUNSKATE.wash){
   result.scene.userData.wash=unpackPigment(texture,256);
   return result;
  }
  const grain=sheetId===SUNLEAF.grain;
  const sheet=unpackPigment(texture,grain?256:512);
  if(grain){
   sheet.name='Sunleaf · fluted grain';
   result.scene.userData.grain=sheet;
   return result;
  }
  sheet.name='Heartwood · stone, oak, patina and blown glass';
  result.scene.userData.garden=sheet;
 }
 return result;
}
export async function loadQuarry(loader){
 return (await loadSculpt(loader,'./assets/',SUNLEAF.quarry)).scene;
}
export function artLoader(loader){
 const plain=loader.loadAsync.bind(loader);
 loader.loadAsync=async (url,onProgress)=>{
  const key=ART_TRANSIT[url.slice(url.lastIndexOf('/')+1)];
  if(key&&typeof document!=='undefined'&&typeof DecompressionStream==='function'&&!onProgress){
   try{
    const base=url.slice(0,url.lastIndexOf('/')+1);
    const file=url.slice(url.lastIndexOf('/')+1);
    if(file==='living-high-mountain-v3.task')return await loadSculpt(loader,base,ALPENGLOW);
    if(file==='living-deep-reef-v4.task')return await loadSculpt(loader,base,PELAGIC);
    if(file==='drogue.task')return await loadSculpt(loader,base,'fa6f38732393f7de');
    if(file==='trailjet-course.task')return await loadSculpt(loader,base,'c85ae69b154801f4');
    if(file==='bellows.task')return await loadSculpt(loader,base,BELLOWS);
    const vessel=file==='gust.task'?GUST:WAYFARER[file]||TIDEWORKS[file]||RIDGELINE[file]||BELL[file]||COPPERBEND[file]||FIRSTFIRE[file];
    if(vessel)return await loadSculpt(loader,base,vessel,WAYFARER.wash);
    const garden=/\/(landmarks|crowns)\.task$/.exec(url);
    if(url.endsWith('/actor-kit.task')||url.endsWith('/horizons.task')){
    const cast=url.endsWith('/actor-kit.task');
    const embroidery=cast?new TextureLoader().loadAsync(base+'stream/'+TRAILWING.canopy+'.webp').catch(()=>null):null;
    const sheet=cast?new TextureLoader().loadAsync(base+'stream/'+TRAILWING.cloth+'.webp').catch(()=>null):null;
    try{
     const [r,{MeshoptDecoder}]=await Promise.all([fetch(base+'stream/'+(cast?TRAILWING['actor-kit']:FAIRWEEK.horizons)+'.task'),import('../../vendor/meshopt_decoder.mjs')]);
     if(!r.ok||!r.body)throw Error('Missing landscape stream');
     const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     await MeshoptDecoder.ready;
     const model=await loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,base);
     if(cast){
      const canopy=await embroidery;
      if(canopy){
       canopy.flipY=false;canopy.colorSpace=SRGBColorSpace;canopy.name='Canopywing · golden flower';
       model.scene.userData.canopySilk=canopy;
      }
      const cloth=await sheet;
      if(cloth){
       cloth.flipY=false;cloth.colorSpace=SRGBColorSpace;cloth.name='Trailwing · Aven sun and fern';
       model.scene.userData.wingCloth=cloth;
      }
     }
     return model;
    }catch(error){(await sheet)?.dispose();(await embroidery)?.dispose();console.warn('Using archived artwork.',error.message);}
   }
    if(url.endsWith('/chapter-one-kit.task')){
     const [model,print]=await Promise.all([
      loadSculpt(loader,base,SUNSKATE.kit,SUNSKATE.wash).catch(()=>plain(url,onProgress).catch(()=>null)),
      new TextureLoader().loadAsync(base+'stream/'+SUNSKATE.print+'.webp').catch(()=>null)
     ]);
     if(model){
      if(print){print.flipY=false;print.colorSpace=SRGBColorSpace;model.scene.userData.silk=print;}
      return model;
     }
     print?.dispose();
    }
    const oak=url.endsWith('/natural-kit.task');
    if(oak||garden||url.endsWith('/secrets-kit.task')){
     const id=oak?SUNLEAF.kit:garden?GARDEN[garden[1]]:TIDELIGHT;
     const sheet=oak?SUNLEAF.grain:garden?.[1]==='landmarks'?GARDEN.sheet:null;
     try{return await loadSculpt(loader,base,id,sheet,garden?.[1]==='landmarks'?GARDEN.hearth:null);}
     catch(error){console.warn('Using the archived model for '+url,error.message);}
    }
    if(url.endsWith('/expedition.task')){
     try{return await loadWardrobe(loader,base);}
     catch(error){console.warn('Using the uncompressed wardrobe.',error.message);}
    }
    const response=await fetch(base+'stream/'+key+'.task');
    if(response.ok&&response.body){
     const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     return await loader.parseAsync(transposeGLB(raw,true),base);
    }
   }catch{/* Hosts serving older archives and partial caches retain the original GLB. */}
  }
  return plain(url,onProgress);
 };
 return loader.register(()=>({name:'LittleWorldMaterials',afterRoot(gltf){finishMaterials(gltf.scene);}}));
}
