// Same survey as the main-thread fallback. Keep world generation out of
// the worker and exchange only a local tangent frame and the sampled grid.
import {sampleRows} from './mini-map.mjs';
self.onmessage=({data:{n,basis,samples=new Float64Array(2304),biomes=new Uint8Array(2304)}})=>{
 sampleRows(n,basis,0,48,samples,biomes);
 self.postMessage({samples,biomes},[samples.buffer,biomes.buffer]);
};
