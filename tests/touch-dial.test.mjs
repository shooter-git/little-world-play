import test from 'node:test';
import assert from 'node:assert/strict';
import {travelMarks} from '../src/story/chapter-three/flight/cockpit.mjs';

function button(){
 const writes=[];
 const path={setAttribute(name,value){
  assert.equal(name,'d');
  writes.push(value);
 }};
 return {dataset:{},writes,querySelector(selector){
  assert.equal(selector,'svg path');
  return path;
 }};
}

test('Travel pictograms leave button contents intact and only change on transitions',()=>{
 const buttons=[button(),button(),button()];
 const [gear,jump,action]=buttons;
 const player={equippedTransport:'wing',sail:{active:false}};
 function paint(water,talking,expected){
  for(let i=0;i<3;i++)travelMarks(...buttons,player,water,talking);
  assert.deepEqual(buttons.map(b=>b.dataset.controlMode),expected);
 }
 paint(false,false,['flight','jump','use']);
 paint(false,true,['flight','jump','talk']);
 paint(true,false,['dive','rise','use']);
 player.sail.active=true;
 paint(true,false,['sail','jump','use']);
 player.sail.active=false;
 player.equippedTransport='none';
 paint(false,false,['stowed','jump','use']);
 assert.deepEqual(buttons.map(b=>b.writes.length),[4,3,3]);
 assert.equal(new Set(buttons.flatMap(b=>b.writes)).size,8);
 assert.equal(action.writes[0],action.writes[2]);
 assert.equal(jump.writes[0],jump.writes[2]);
 player.equippedTransport='wing';
 paint(false,false,['flight','jump','use']);
 assert.equal(gear.writes[0],gear.writes.at(-1));
});
