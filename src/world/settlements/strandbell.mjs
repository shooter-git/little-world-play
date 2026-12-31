import {STRANDBELL} from './strandbell-art.mjs';
import {fitHouses} from './fit-houses.mjs';
export function fitShellCove(loader,buildings,closed){
 return fitHouses(loader,buildings,closed,STRANDBELL,'strandbell.task','shell','shell-belfry','shell-skiff');
}
