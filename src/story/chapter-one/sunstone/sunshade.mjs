import {SUNSHADE} from './sunshade-art.mjs';
import {fitHouses} from '../../../world/settlements/fit-houses.mjs';
export function fitSunstone(loader,buildings,closed){
 return fitHouses(loader,buildings,closed,SUNSHADE,'sunshade.task','sunstone','sunstone-tower','sunstone-awning');
}
