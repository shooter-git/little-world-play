import {BEARING_HOLD} from './departure.mjs';
import {shoreStep} from '../../flight/flight-dial.mjs';
import {flightStations} from './departure-missions.mjs';
// Current instructions are derived from earned state, never from future journal prose.
export function departureObjective(d, id){
 const has=k=>d.flags.includes(k),c=d.crew?.[id],f=d.flight.players?.[id];
 if(has('complete'))return {title:'A first foothold on Aster',text:'Your first expedition is complete. You can explore the arrival shore or fly Wayfarer home. Nori’s return curve is clipped to the chart.',target:null};
 if(has('course')&&c?.active&&f?.mode==='flight'&&c.destination==='little-world')return {title:'Home to Aven',text:'Follow the home bearing and brake for the berth.',target:null};
 if(f?.world==='aster'&&c?.active){
  const shore=(title,text)=>({title,text,target:null});
  if(f.mode==='landed')return shore('Aster’s shore','Open instruments and begin a sealed excursion. The Mantle and Trailjet recharge in the cabin.');
  if(f.mode!=='excursion')return shore('Find the bay','Brake for the dark gap in the cliffs. Set down beside the pale arch.');
  const step=shoreStep(d,f),o=d.observations||{};
  if(o.bail&&!o.ridgeLit)return shore('The two short flashes',step+'.'+(o.signalAge==null&&!o.firstFlash?' Send Mira’s greeting with the shutter.':''));
  if(step)return shore(o.ridgeLit?'Before boarding':'A lighter step',step+'.');
  return shore('Back to Wayfarer','Board beside the cabin to finish your expedition. You can take the shore walks later.');
 }
 if(has('course')&&c?.active&&f?.mode==='flight')return {title:'The bearing to Aster',text:'Follow the dial. Coast between corrections and start braking before you reach the bay.',target:null};
 if(has('course'))return {title:'The shore beyond the chart',text:'Board Wayfarer and climb clear of Aven. '+(d.course==='outer'?'Follow the outer course. Coast to the turn and realign for the cove.':'Follow the direct line. Make short burns and brake early for the gap.'),target:'departure-yard'};
 if(has('rehearsal'))return {title:'Put the records together',text:'Return to the yard. Three bearings meet at the bay. Trace a course on Eira’s chart, then mark the way home.',target:'departure-yard'};
 if(has('upper'))return {title:'One more test, with a way back',text:'Climb beyond Aven’s air. Coast for two seconds, then tap thrust. Pull down the red handle and let the Listening Cup settle before you recover the cabin.',target:'departure-yard'};
 if(has('ridge')){
  if(!has('air-proof'))return {title:'Air of your own',text:'The Reef Siphon needs dissolved air. Prove the Breathing Mantle’s closed circuit at the yard. The reserve must hold under the test load.',target:'departure-yard'};
  if(!has('pack-proof'))return {title:'Learn the smaller wings',text:'Board Wayfarer and step outside for the Trailjet trial. Close the intake for two breaths, then reopen it. Run, unfold the jets and hold jump. Release thrust and brake to a soft landing. Fold both arms and walk through Rook’s timber frame.',target:'departure-yard'};
  return {title:'The high call',text:'Climb above 120 m. Release thrust and brake for a second. Press the star on the Resonance Cell to send the harbour call. Listen with the transmitter dark until the tape stops. Recover safely.',target:'departure-yard'};
 }
 if(has('coast')){
  if(!has('guidance'))return {title:'Let the wind show you',text:'At the high test station, run the suspended nose under load from both ends of the platform. Balance its response on the lee and windward sides.',target:'departure-ridge'};
  if(d.observations.drive==='loose')return {title:'A heart for the Trailjet',text:'Fit a solar drive to the harness at the high station. If you came without a Sunspindle, Rook has a spare.',target:'departure-ridge'};
  if(!has('pack-rig'))return {title:'Thrust for thin air',text:'At the high station, fire up the stand and slide each nozzle in along its rail. Watch the needle as you test the folding catch. You’ll try the harness yourself back at the yard.',target:'departure-ridge'};
  return {title:'Take the ridge in your stride',text:'Return to Wayfarer. Fly to both the lee and windward receiving areas above the ridge. Coast at each to fit the sight and compare Aster through the telescope. Land safely with both views.',target:'departure-yard'};
 }
 if(has('hop')){
  if(!has('condenser'))return {title:'Water for the journey',text:'Follow the coast to the flooded works. Someone moved the lamp bracket to clear the rail. Trim the condenser’s lift bladder, take its haul line and swim beside the load to guide it out.',target:'departure-tidal'};
  if(!has('cooler'))return {title:'Fit the condenser',text:'Return to the service yard and fit the recovered condenser to Wayfarer.',target:'departure-yard'};
  if(!has('air-bench'))return {title:'Trace the returning water',text:'Run the pump and follow the water. Watch for a shortcut through the bypass and a glint on the lower pipe. The drive needs steady pressure under load.',target:'departure-yard'};
  return {title:'Beyond the headland',text:'Fly to the headland and open-coast receiving areas shown by your flight bearing. Coast quietly at both, then land safely. The drive masks the bearing. Listen while the engine cools.',target:'departure-yard'};
 }
 if(has('frame'))return has('ground-fire')?{title:'The first clear view',text:'Launch Wayfarer above the yard. Release thrust for a quiet coast, then return in the sealed cabin. A careful early landing keeps the observation.',target:'departure-yard'}:{title:'First fire',text:'Board Wayfarer on its stand. Hold the drive control for a restrained firing before you launch. The craft remains secured while you test.',target:'departure-yard'};
 if(has('yard')&&d.observations.drawing&&!d.workshop.formed)return {title:'Stock into structure',text:'Operate the forming jig at the yard. Follow its three chalk bends, then brace the frame and test it under the hoist.',target:'departure-yard'};
 if(has('yard')&&d.workshop.hoisted&&!has('frame'))return {title:'Room for a long load',text:'Guide the rolling cradle around the workshop, then straighten it on the brass launch marks.',target:'departure-yard'};
 if(has('yard'))return d.observations.drawing?{title:'A frame for the drawing',text:'Fit the bracing and drive mounts, balance the cabin load and use the hoist to check its response.',target:'departure-yard'}:{title:'The old trial strip',text:'Seat your Crown record beside the yard recorder. Tilt the drafting lamp to look beneath the stiff drawing flap.',target:'departure-yard'};
 return {title:'A shore to build from',text:'The old service yard below Ember Heights has room for a small craft. Choose a footing, clear the drain and balance the haul line before lifting the test weight.',target:'departure-yard'};
}
export function flightTestStatus(d,id){const c=d.crew[id],f=d.flight.players[id];if(!c||!f)return [];
 if(f.mode==='excursion'&&f.world==='little-world'&&d.flags.includes('ridge')&&!d.flags.includes('upper')&&!f.records.includes('personal-trial'))return [
  ['Two breaths and reopen',f.records.includes('mantle-cycled')],['Powered hop and soft landing',f.records.includes('trailjet-landing')],['Walk clear of the timber frame',false]];
 const base=[['A safe return',f.mode==='landed']];switch(c.flightTest){case 2:return [['Clear of the yard',c.peak>12],['Quiet receiving trace',!!c.lowTrace],...base];case 3:return [...flightStations(3).map(q=>[q.name,!!c.stationRecords?.includes(q.id)]),['Above the headland',c.peak>45],['A coastal pass',c.coastDistance>80],['A change of direction',c.courseTurn>.45],['A quiet comparison',!!c.lowTrace&&c.coastTime>1],...base];case 4:return [...flightStations(4).map(q=>[q.name,!!c.stationRecords?.includes(q.id)]),['A ridge-height view',c.peak>80],['Controlled turn',c.courseTurn>.6],...base];case 5:return [['Upper-air view',c.peak>120],['Harbour call sent',c.callSeconds!=null],['Recording complete',c.callSeconds!=null&&!!c.changed],...base];case 6:return [['Beyond the air',c.peak>180],['Coast and restart',c.coastTime>2&&!!c.restart],['Drive stage released',f.stage==='separated'||d.flags.includes('rehearsal')],['Orbital bearing',c.bearingTime===BEARING_HOLD||d.flags.includes('rehearsal')],...base];default:return [];}}
