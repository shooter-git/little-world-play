import {CRAGFOX} from './cragfox-art.mjs';
import {fitHouses} from './fit-houses.mjs';
export function fitEmber(loader,buildings,closed){
 return fitHouses(loader,buildings,closed,CRAGFOX,'cragfox.task','ember','ember-altimeter','ember-fox');
}
