// Losslessly group like bytes (e.g. X exponents or green channels) before
// DEFLATE. Works on exported buffer views, independent of mesh topology.
// Metadata, aligned padding and all gameplay anchor coordinates are exact.
export function transposeGLB(input,decode=false){
 const buffer=input.buffer??input,offset=input.byteOffset??0;
 const header=new DataView(buffer,offset,input.byteLength);
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==input.byteLength)throw Error('Malformed art stream');
 const size=header.getUint32(12,true);
 const asset=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset+20,size)));
 const source=new Uint8Array(buffer,offset,input.byteLength),out=source.slice();
 const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},units={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
 for(const a of asset.accessors){
  const v=asset.bufferViews[a.bufferView];if(!v||v.buffer!==0)continue;
  const stride=v.byteStride||widths[a.type]*units[a.componentType];
  if(!(stride>=2&&stride<=16)||v.byteLength<256)continue;
  const start=28+size+(v.byteOffset||0),end=start+v.byteLength;
  if(end>out.length)throw Error('Incomplete art stream');
  let k=start;
  if(decode){
   for(let lane=0;lane<stride;lane++)for(let i=start+lane;i<end;i+=stride)out[i]=source[k++];
  }else{
   for(let lane=0;lane<stride;lane++)for(let i=start+lane;i<end;i+=stride)out[k++]=source[i];
  }
 }
 return out.buffer;
}
