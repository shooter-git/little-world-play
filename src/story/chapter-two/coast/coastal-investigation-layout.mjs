// Stable positions on existing shoreline; no settlement or planet terrain replacement.
import {COAST,coastPoint} from '../../../world/coast-data.mjs';
export const COASTAL_SITES=[
 ['salt-winch','Saltbound counterweight','shell',coastPoint(.48,32),'winch'],
 ['salt-float','Sheltered float well','shell',coastPoint(.60,-37),'float'],
 ['salt-channel','Protected service channel','shell',coastPoint(.60,10),'channel'],
 ['salt-ledger','Far shelter ledger','shell',coastPoint(.68,38),'shelter'],
 ['reef-vane-a','Arch listening vane','tideglass',coastPoint(.63,0),'vane',-15,7],
 ['reef-vane-b','Garden listening vane','tideglass',coastPoint(.63,0),'vane',15,5],
 ['reef-vane-c','Ravine listening vane','tideglass',coastPoint(.63,0),'vane',-9,-14],
 ['reef-bypass','Coral intake bypass','tideglass',coastPoint(.63,0),'bypass',4,13],
 ['reef-baffle','Weighted gallery baffle','tideglass',coastPoint(.63,0),'baffle',8,-6],
 ['reef-well','Sunlit listening well','tideglass',coastPoint(.63,0),'well',0,-22],
 ['reef-ravine-observation','Glassfin shelter','tideglass',coastPoint(.63,0),'ravine',23,-17],
];
export const HARBOR_PULSE=[0,2,5,7],RESPONSE_PULSE=[0,2,5,8];
export const VANE_TARGETS=[1,2,0];
export const ROUTE_DATE='18 Rainmoot';
export const COASTAL_ATTACHMENTS=[
 {id:'current-ribbon',category:'attachment',name:'Current ribbon',description:'Clipped to your tide lantern. Near the protected passage and reef, the cloth follows the local water flow. Inspect an instrument for a written direction. No switch needed.'},
 {id:'listening-cup',category:'attachment',name:'Listening cup',description:'Fitted to your resonance cell. Turn underwater. A fuller gold band and a warmer pulse lead to the source. Record a comparison at the well. Pulse diagrams in your journal preserve everything you can hear.'},
];
