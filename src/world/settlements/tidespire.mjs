import {TIDESPIRE} from './tidespire-art.mjs';
import {fitHouses} from './fit-houses.mjs';
export function fitTideglass(loader,buildings,closed){
 return fitHouses(loader,buildings,closed,TIDESPIRE,'tidespire.task','tideglass','tideglass-spiral','tideglass-ray');
}
