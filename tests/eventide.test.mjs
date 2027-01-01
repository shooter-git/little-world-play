import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createWorldData,offsetNormal,positionAt} from '../src/world/world-data.mjs';
import {createSimulation,addPlayer} from '../src/core/simulation.mjs';
import {campHorizon,campsiteMarkup} from '../src/backpack/campsite-ui.mjs';
import {backpackMarkup,backpackStateKey} from '../src/backpack/backpack-view.mjs';

function visit(){
 const world=createWorldData(),s=createSimulation(world);
 s.quests.clover=4;
 const p=addPlayer(s,'owner');addPlayer(s,'guest');
 p.camp=[...p.normal];
 return s;
}
test('The three labelled hours use the same painted horizon at camp and in the pack',()=>{
 const s=visit(),h=campHorizon('owner');
 assert.deepEqual([...h.matchAll(/data-rest="(.*?)"/g)].map(m=>m[1]),['dusk','night','morning']);
 for(const label of ['dusk','night','dawn'])assert(h.includes('aria-label="Wait until '+label+'"'));
 assert.equal(h.match(/data-camp-owner="owner"/g).length,3);
 const owner=campsiteMarkup(s,'owner','owner'),guest=campsiteMarkup(s,'guest','owner');
 assert(owner.includes(h)&&owner.includes('data-camp-pack'));
 assert(guest.includes(h)&&!guest.includes('data-camp-pack'));
 assert(!guest.includes('data-watch'));
 assert(backpackMarkup(s,'owner',true,'camp').includes(h));
 assert(!campHorizon('"><img src=x>').includes('<img'));
});
test('Rest stays with the tent and packing remains available from the trail',()=>{
 const s=visit(),key=backpackStateKey(s,'owner');
 s.players.owner.position=positionAt(offsetNormal(s.players.owner.normal,17,0),1);
 assert.notEqual(backpackStateKey(s,'owner'),key);
 const away=backpackMarkup(s,'owner',true,'camp');
 assert(!away.includes('data-rest')&&away.includes('Pack camp'));
 assert(!campsiteMarkup(s,'owner','owner').includes('data-rest'));
 s.players.owner.camp=null;
 assert(!campsiteMarkup(s,'guest','owner').includes('data-rest'));
 assert(backpackMarkup(s,'owner',true,'camp').includes('Pitch camp'));
});
test('The panorama is one compact WebP with three equal windows',()=>{
 const b=readFileSync(new URL('../assets/folio/eventide.webp',import.meta.url));
 assert(b.length<100000);
 assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(b.readUInt16LE(26),1050);assert.equal(b.readUInt16LE(28),350);
 assert.equal(createHash('sha256').update(b).digest('hex'),'e4f132f4bffe4bc83da77c902402a1416a0258e5fdb7cb20140b85478bf0ce21');
});
