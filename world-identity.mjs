import {bodyLabel as catalogLabel} from './celestial-model.mjs';
// Display identity is separate from the stable physics/save key.
export const HOME_WORLD=Object.freeze({id:'little-world',name:'Aven'});
export function worldBodyLabel(body,state){return body.id===HOME_WORLD.id?HOME_WORLD.name:catalogLabel(body,state);}
