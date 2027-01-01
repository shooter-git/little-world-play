import {SNOWGLASS} from './snowglass-art.mjs';
import {fitHouses} from './fit-houses.mjs';
export function fitNorthlight(loader,buildings,closed){
 return fitHouses(loader,buildings,closed,SNOWGLASS,'snowglass.task','northlight','northlight-lantern','northlight-pair');
}
