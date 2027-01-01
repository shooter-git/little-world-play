// Exercise the actual dressed kit, including cloth weights, LOD and the new head.
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {dressCast} from '../src/characters/expedition-cast.mjs';
import {installActorArt} from '../src/characters/actor-art.mjs';
async function load(name){
 const b=await readFile(new URL('../assets/'+name+'.task',import.meta.url));
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
export const kit=new T.Group(),wardrobe=await load('expedition');
installActorArt(kit,await load('actor-kit'),new T.Texture());
dressCast(kit,wardrobe);
