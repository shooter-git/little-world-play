export async function loadSculpture(loader,id,file){
 const base='./assets/';
 try{
  const [r,{MeshoptDecoder}]=await Promise.all([fetch(base+'stream/'+id+'.task'),import('../../vendor/meshopt_decoder.mjs')]);
  if(!r.ok||!r.body)throw Error('Missing stream '+id);
  const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await MeshoptDecoder.ready;
  return (await loader.setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,base)).scene;
 }catch{
  return (await loader.loadAsync(base+file)).scene;
 }
}
