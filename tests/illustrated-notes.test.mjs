import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {coastalEvidence,coastalPanel} from '../src/story/chapter-two/coast/coastal-investigation-view.mjs';
import {newCoastalInvestigation} from '../src/story/chapter-two/coast/coastal-investigation.mjs';
import {HARBOR_PULSE,RESPONSE_PULSE} from '../src/story/chapter-two/coast/coastal-investigation-layout.mjs';

test('A field notebook opens on the latest earned study, without filling future pages',()=>{
 const s={coastal:newCoastalInvestigation(),investigation:{rubbing:true}};
 const expected=['route'];
 for(const [flag,page]of [['',''],['nori','coast'],['ledger','landing'],['iona','reef'],['response','sound']]){
  if(flag){s.coastal[flag]=true;expected.push(page)}
  const saved=structuredClone(s),html=coastalEvidence(s);
  assert.deepEqual(s,saved);
  assert.deepEqual([...html.matchAll(/data-page="(\w+)"/g)].map(x=>x[1]),expected);
  assert.equal((html.match(/aria-current=/g)||[]).length,1);
  assert(html.includes('aria-controls="leaf-'+expected.at(-1)+'" aria-current="page"'));
  assert.equal(html.includes('saltbound-field-notes'),s.coastal.nori);
  assert.equal(html.includes('harbour-pulse'),s.coastal.ledger);
  assert.equal(html.includes('reef-field-notes'),s.coastal.iona);
  assert.equal(html.includes('reef-response'),s.coastal.response);
  assert.equal(html.includes('Record 03'),s.coastal.ledger);
  assert.equal(html.includes('Record 04'),s.coastal.response);
 }
});

test('A later written record supplies the missing time without inventing a meeting',()=>{
 const s={coastal:{nori:true},heights:{}};
 assert(!coastalEvidence(s).includes('09:05'));
 assert(coastalEvidence(s).includes('data-secret="clover-npc"'));
 s.heights.ridge=true;
 assert(!coastalEvidence(s).includes('09:05'));
 s.heights.bearing=true;
 assert.match(coastalEvidence(s),/09:05.*Rowan’s record 02/);
 assert(!coastalEvidence(s).includes('clover-npc'));
 assert(!s.coastal.ridgeAccount);
 s.coastal.ridgeAccount=true;
 assert.match(coastalEvidence(s),/09:05.*Jun’s sighting/);
 assert.equal(coastalEvidence(s).split('09:05').length,2);
});

test('The two listening strips use the game recordings on the same scale',()=>{
 const html=coastalEvidence({coastal:{response:true,ledger:true,iona:true,nori:true}});
 const pair=html.split('class="paired-sounding"')[1];
 for(const [i,beats]of [HARBOR_PULSE,RESPONSE_PULSE].entries()){
  const strip=pair.split('<figure')[i+1].split('</figure>')[0];
  assert(strip.includes('Beats at '+beats.join(', ')));
  assert.equal(strip.match(/<i /g).length,9);
  assert.deepEqual([...strip.matchAll(/class="knock">(\d)/g)].map(x=>Number(x[1])),beats);
  assert(strip.includes(i?'reef-response':'harbour-pulse'));
 }
});

test('The notebook and resident use the same compact illustrations',async()=>{
 for(const [region,name]of [['shell','saltbound'],['tideglass','reef']]){
  const image=name+'-field-notes.webp';
  const data=await readFile(new URL('../assets/'+image,import.meta.url));
  assert(data.length<215000);
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.readUInt16LE(26)&16383,1024);
  assert.equal(data.readUInt16LE(28)&16383,683);
  const sim={coastal:{nori:true,iona:true}};
  assert(coastalPanel(sim,region+'-npc').includes(image));
  assert(coastalEvidence(sim).includes(image));
 }
});
