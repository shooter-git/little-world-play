import {DEPARTURE_SITES,departureSurface} from '../story/chapter-three/aster/departure-layout.mjs';
import {landscapeSurface,LANDSCAPE_SITES} from './terrain/living-landscape.mjs';
import {HEIGHTS_SITES,heightsSurface,MOUNTAIN_ANCHOR} from '../story/chapter-two/heights/heights-layout.mjs';
import {COASTAL_SITES} from '../story/chapter-two/coast/coastal-investigation-layout.mjs';
import {WHISPERFALL} from '../story/chapter-two/whisperfall/whisperfall-layout.mjs';
import {COAST,coastPoint,coastalSurface} from './coast-data.mjs';
import {AVEN_RADIUS as R} from './planet-physics.mjs';
export const WORLD_RADIUS=R;
export const WATER_LEVEL = 0;
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const scale=(a,k)=>a.map(v=>v*k);
export const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
export const length=a=>Math.hypot(...a);
export const normalize=a=>length(a)>1e-10?scale(a,1/length(a)):[0,1,0];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function tangentBasis(up,forwardHint=[0,0,-1]) { let f=sub(forwardHint,scale(up,dot(up,forwardHint))); if(length(f)<1e-5){const axis=Math.abs(up[1])<.85?[0,1,0]:[1,0,0];f=cross(axis,up);}const forward=normalize(f);return {forward,right:normalize(cross(forward,up))}; }
const ll=(lat,lon)=>[Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)];
export const BIOMES=[
 {id:'fernwood',name:'Fernwood',color:'#357b57',normal:ll(.23,0),npc:'Mira',role:'Forest keeper',landmark:'Heartwood Conservatory',resource:'Dew seeds',animal:'deer',model:'conservatory'},
 {id:'clover',name:'Clover Fields',color:'#a3b961',normal:ll(.0,.93),npc:'Jun',role:'Orchard grower',landmark:'Copperwind Mill',resource:'Sungrain',animal:'rabbit',model:'windmill'},
 {id:'sunstone',name:'Sunstone',color:'#d9af69',normal:ll(-.45,1.95),npc:'Safa',role:'Water engineer',landmark:'Dawnwell Observatory',resource:'Prism shards',animal:'fox',model:'arch'},
 {id:'shell',name:'Shell Cove',color:'#e3d5a3',normal:ll(-.55,-.7),npc:'Nori',role:'Tide cartographer',landmark:'Shellsong Lighthouse',resource:'Pearl shells',animal:'turtle',model:'lighthouse'},
 {id:'tideglass',name:'Tideglass',color:'#3c9fa7',normal:ll(.0,-2.0),npc:'Iona',role:'Reef researcher',landmark:'Tideglass Beacon',resource:'Sea glass',animal:'turtle',model:'shrine'},
 {id:'ember',name:'Ember Heights',color:'#795a58',normal:ll(-.65,-3.0),npc:'Rook',role:'Mountain tender',landmark:'Ember Weather Station',resource:'Warm crystals',animal:'fox',model:'observatory'},
 {id:'northlight',name:'Northlight',color:'#cbdde0',normal:ll(1.15,2.5),npc:'Eira',role:'Aurora watcher',landmark:'Northlight Orrery',resource:'Star ice',animal:'penguin',model:'observatory'}
];
export function biomeAt(n) {return BIOMES.reduce((best,b)=>dot(n,b.normal)>dot(n,best.normal)?b:best,BIOMES[0]);}
const angular=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
function rawSurface(input) {const n=normalize(input);const tide=angular(n,BIOMES[4].normal);const h=4+3.2*Math.sin(n[0]*7+n[2]*3)*Math.cos(n[1]*8)+2.5*Math.sin(n[2]*11+n[1]*4);const ocean=-17*Math.exp(-(tide*tide)/.76);const island=30*Math.exp(-(tide*tide)/(.032*(240/R)**2));const ember=14*Math.exp(-Math.pow(angular(n,BIOMES[5].normal)/.28,2));return h+ocean+island+ember;}
// Seat settlement buildings on gently graded ground, retaining the sphere's curvature.
import {survey,relief} from './aven-passes.mjs';
export const PASSES=survey(BIOMES,R,tangentBasis);
const foundations=BIOMES.map(b=>({normal:b.normal,r:45,height:rawSurface(b.normal)}));
export const FLIGHT_CLIFF=offsetNormal(BIOMES[1].normal,92,38);
export function sampleBaseSurface(input){const n=normalize(input);let height=rawSurface(n);for(const f of foundations){const d=length(sub(n,f.normal))*WORLD_RADIUS;if(d>=f.r+55)continue;let t=Math.max(0,Math.min(1,(d-f.r)/55));t=t*t*(3-2*t);height=f.height*(1-t)+height*t;}return height+relief(n,PASSES.hills,R);}
export function samplePreviousSurface(input){const n=normalize(input);let height=sampleBaseSurface(n);const cb=tangentBasis(FLIGHT_CLIFF),delta=scale(sub(n,FLIGHT_CLIFF),WORLD_RADIUS),x=dot(delta,cb.right),z=dot(delta,cb.forward);const ramp=Math.max(0,Math.min(1,(x+45)/38))*Math.max(0,Math.min(1,(13-x)/5));if(dot(n,FLIGHT_CLIFF)>Math.cos(75/WORLD_RADIUS))height+=18*ramp*Math.exp(-Math.pow(z/18,4));return height;}
const mountainFoundation=coastalSurface(MOUNTAIN_ANCHOR,samplePreviousSurface(MOUNTAIN_ANCHOR));
export function samplePreObservatorySurface(input){return heightsSurface(normalize(input),coastalSurface(normalize(input),samplePreviousSurface(input)),mountainFoundation);}
const observatoryPads=[[BIOMES[2],62,-42],[BIOMES[6],42,-58]].map(([b,x,z])=>{const normal=offsetNormal(b.normal,x,z);return {normal,height:samplePreObservatorySurface(normal)};});
export function samplePreLandscapeSurface(input){const n=normalize(input);let height=samplePreObservatorySurface(n);for(const p of observatoryPads){const d=length(sub(n,p.normal))*WORLD_RADIUS;if(d>=10)continue;let a=Math.max(0,Math.min(1,(10-d)/6));a=a*a*(3-2*a);height=height*(1-a)+((WORLD_RADIUS+p.height)/dot(n,p.normal)-WORLD_RADIUS)*a;}return height;}
export function samplePreDepartureSurface(input){const n=normalize(input);return landscapeSurface(n,samplePreLandscapeSurface(n));}
export function sampleSurface(input){const n=normalize(input);return departureSurface(n,landscapeSurface(n,samplePreLandscapeSurface(n)),q=>landscapeSurface(q,samplePreLandscapeSurface(q)));}
export function positionAt(normal,offset=0) {return scale(normalize(normal),WORLD_RADIUS+sampleSurface(normal)+offset);}
export function offsetNormal(n,east,north) {const b=tangentBasis(n);return normalize(add(scale(n,WORLD_RADIUS),add(scale(b.right,east),scale(b.forward,north))));}
export const WORK_RECIPES={
 fernwood:{noun:'sapling',sites:['Brookside sapling','Canopy sapling','Hillside sapling'],phases:['Prepare planting bed','Plant dew seed','Water young roots'],messages:['The soil is ready.','A new sapling takes root.','The sapling is thriving.'],model:'tree'},
 clover:{noun:'garden plot',sites:['East terrace','Orchard terrace','Windmill terrace'],phases:['Sow sungrain','Water the seedlings','Harvest ripe grain'],messages:['Seeds settle into the furrow.','Water reaches the roots.','A bright harvest is ready.'],model:'flowers'},
 sunstone:{noun:'mirror',sites:['Dawn mirror','Zenith mirror','Dusk mirror'],target:[1,3,2],settings:['North','East','South','West'],model:'mirror'},
 shell:{noun:'cargo chest',sites:['Driftwood cargo','Coral cargo','Shoreline cargo'],phases:['Unfasten saltbound latch','Recover lighthouse supplies'],messages:['The latch opens.','The lighthouse cargo is recovered.'],model:'chest'},
 tideglass:{noun:'reef net',sites:['Lagoon net','Reef-edge net','Tidepool net'],phases:['Release the net anchors','Lift net clear of reef'],messages:['The reef anchors are released.','The reef is free to grow again.'],model:'reef-net'},
 ember:{noun:'pressure valve',sites:['Lower vent valve','Ridge vent valve','Summit vent valve'],target:[2,1,3],settings:['Closed','Low','Balanced','High'],model:'valve'},
 northlight:{noun:'star lens',sites:['Dawn star lens','Polar star lens','Evening star lens'],target:[3,2,1],settings:['Horizon','Crescent','Zenith','Polestar'],model:'lens'}
};
export function createWorldData(seed=20260909) {
 const pois=[],npcs=[],resources=[],animals=[],structures=[];
 for(const [i,b] of BIOMES.entries()){
  const definitions=[['npc',-8,5,b.npc,'npc'],['resource',19,14,WORK_RECIPES[b.id].sites[0],WORK_RECIPES[b.id].model],['resource-2',31,2,WORK_RECIPES[b.id].sites[1],WORK_RECIPES[b.id].model],['resource-3',8,-25,WORK_RECIPES[b.id].sites[2],WORK_RECIPES[b.id].model],['building',-24,2,`${b.npc}’s Field Station`,'cottage'],['building-2',18,-6,`${b.name} Trail Lodge`,'cottage'],['landmark',4,32,b.landmark,b.model],['shrine',-18,27,`${b.name} Waystone`,'shrine'],['cache',-30,-18,`${b.name} Explorer Cache`,'chest'],['observation',30,-22,`${b.name} Wildlife Watch`,'flowers']];
  for(const [kind,east,north,name,model] of definitions){const normal=offsetNormal(b.normal,east,north);const actualKind=kind.startsWith('resource')?'resource':kind.startsWith('building')?'building':kind;const p={id:`${b.id}-${kind}`,kind:actualKind,type:actualKind,region:b.id,biome:b.id,name,title:name,model,normal,position:positionAt(normal),scale:actualKind==='resource'&&b.id==='fernwood'?.17:1,yaw:0,description:kind==='npc'?`${b.npc}, ${b.role.toLowerCase()}`:`Explore ${name}.`};pois.push(p);if(kind==='npc')npcs.push({...p,role:b.role});if(actualKind==='resource'){p.workIndex=kind==='resource'?0:Number(kind.slice(-1))-1;p.recipe=b.id;resources.push({...p,resource:b.resource,amount:1});}
  }
  for(const suffix of ['building','building-2']){const p=pois.find(p=>p.id===`${b.id}-${suffix}`);
  // Cottage walls match Blender geometry; +Z front has a real 2.5 m doorway.
  structures.push({id:`${b.id}-${suffix}-cottage`,normal:p.normal,position:p.position,kind:'cottage',yaw:0,walls:[{x:-3,z:0,hx:.16,hz:3.2,height:3.3},{x:3,z:0,hx:.16,hz:3.2,height:3.3},{x:0,z:-3,hx:3.2,hz:.16,height:3.3},{x:-2.225,z:3,hx:.975,hz:.16,height:3.3},{x:2.225,z:3,hx:.975,hz:.16,height:3.3}],entrance:{x:0,z:3,width:2.5,height:2.76},clearance:1.0});}
  for(const hero of pois.filter(p=>p.region===b.id&&(p.kind==='landmark'||p.kind==='shrine'||p.kind==='resource'&&['mirror','valve','lens'].includes(p.model)))){
   const shape=['lighthouse','windmill','conservatory','shrine'].includes(hero.model)?hero.model:['mirror','valve','lens'].includes(hero.model)?'workstation':'pavilion';
   const columns=shape==='pavilion'?Array.from({length:8},(_,k)=>({x:Math.cos(k*Math.PI/4)*3.35,z:Math.sin(k*Math.PI/4)*3.35,radius:.35})):shape==='conservatory'?[...Array.from({length:11},(_,k)=>({x:Math.sin((k+1)*Math.PI/6)*3.8,z:Math.cos((k+1)*Math.PI/6)*3.8,radius:.12})),{x:-1.85,z:-1.3,radius:.85,height:.5},{x:1.85,z:-1.3,radius:.85,height:.5}]:[];
   structures.push({id:`${hero.id}-collision`,normal:hero.normal,position:hero.position,kind:shape,yaw:0,walls:[],radius:shape==='lighthouse'||shape==='windmill'?2:shape==='shrine'?1.1:shape==='workstation'?.55:4.15,height:shape==='lighthouse'?8:shape==='windmill'?5.6:shape==='workstation'?1.8:shape==='shrine'?2.9:3.55,columns,entrance:shape==='lighthouse'||shape==='windmill'?{x:0,z:2,width:2.5,height:2.76}:null});
  }
  for(let j=0;j<8;j++){const normal=offsetNormal(b.normal,Math.sin(j*2.4+i)* (38+j*3),Math.cos(j*2.4+i)*(38+j*3));animals.push({id:`${b.id}-animal-${j}`,kind:b.animal,model:b.animal,region:b.id,normal,position:positionAt(normal),scale:b.animal==='rabbit'?.65:1,yaw:j,phase:j*1.7+i,name:b.animal,behavior:j%3===0?'flee':j%3===1?'graze':'follow-food'});}
 }
 const marine=[];
 for(const region of ['shell','tideglass']){const b=BIOMES.find(x=>x.id===region),sites=[];
  for(let a=.4;a<6.3&&sites.length<(region==='shell'?2:6);a+=.15)for(let radius=45;radius<205;radius+=10){const normal=offsetNormal(b.normal,Math.sin(a)*radius,Math.cos(a)*radius),depth=-sampleSurface(normal);if(depth>2&&depth<6&&biomeAt(normal).id===region&&sites.every(site=>length(sub(site.normal,normal))*WORLD_RADIUS>15)){const site={id:`${region}-reef-${sites.length}`,region,normal,depth};sites.push(site);marine.push(site);break;}}
  for(const [index,kind]of ['observation','cache'].entries()){const site=sites[index];if(!site)continue;const normal=site.normal,id=`${region}-marine-${kind}`,name=kind==='observation'?`${b.name} reef watch`:`${b.name} drifting supplies`;pois.push({id,kind,type:kind,region,biome:region,name,title:name,model:kind==='observation'?'reef-buoy':'chest',normal,position:scale(normal,WORLD_RADIUS-.15),scale:kind==='observation'?1:.45,yaw:.4,waterFeature:kind,description:kind==='observation'?'Watch the reef fish beneath the marker.':'Recover the drifting expedition supplies.'});}
 }
 const secretNames=['Whisperfall Grotto','Copperwind Cliffs','Starglass Terrace','Saltbound Passage','The Luminous Reef','The Deep Resonator','Signal Crown'];
 const secretOffsets=[[80,38],[92,38],[62,-42],[0,0],[65,32],[58,44],[42,-58]];
 const requirements=['lantern','camp','telescope','lantern','charm','cell','atlas'];
 for(const [i,b]of BIOMES.entries()){let normal=offsetNormal(b.normal,...secretOffsets[i]);if(b.id==='tideglass'){const reef=marine.filter(r=>r.region==='tideglass').at(-1);normal=reef.normal;let found=false;for(let radius=8;radius<=64&&!found;radius+=8)for(let a=0;a<6.28;a+=.5){const candidate=offsetNormal(reef.normal,Math.sin(a)*radius,Math.cos(a)*radius);if(samplePreLandscapeSurface(candidate)<-8&&biomeAt(candidate).id==='tideglass'){normal=candidate;found=true;break;}}}
 pois.push({id:`${b.id}-secret`,kind:'secret',type:'secret',region:b.id,biome:b.id,normal,position:positionAt(normal,.15),name:secretNames[i],title:secretNames[i],requires:requirements[i],model:'echo-stone',yaw:0,scale:1});
 if(b.id==='tideglass')structures.push({id:'reef-chamber-walls',normal,position:positionAt(normal),kind:'grotto',yaw:0,height:4.8,walls:[{x:-2.7,z:0,hx:1,hz:1.2,height:4.8},{x:2.7,z:0,hx:1,hz:1.2,height:4.8}],columns:[]});
 }
 for(const [region,name,model,description]of [['fernwood','Lantern fern','grotto-fern','Its curled fronds collect the grotto’s cool mist.'],['shell','Saltglass bloom','resource-flower','A salt-tolerant flower that follows the evening light.'],['tideglass','Mooncap colony','luminous-mushroom','Living colonies pulse in a slow, steady rhythm.']]){const secret=pois.find(p=>p.id===region+'-secret'),normal=offsetNormal(secret.normal,0,-4);pois.push({id:region+'-flora-observation',kind:'specimen',type:'specimen',region,biome:region,name,title:name,model,normal,position:positionAt(normal),yaw:0,scale:1.2,description});}
 const coastalPoints=[
  ['shell-board-workbench','board-work','Folding sailboard','sailboard-stand',COAST.bench,'shell'],
  ['shell-channel-1','channel-marker','Inner channel marker','channel-marker',COAST.markers[0],'shell'],
  ['shell-channel-2','channel-marker','Outer channel marker','channel-marker',COAST.markers[1],'shell'],
  ['shell-coast-watch','coast-watch','Quiet landing beach','beach-sign',COAST.beach,'shell'],
  ['tideglass-coast-watch','coast-watch','Outer reef lookout','reef-buoy',COAST.reef,'tideglass']
 ];
 for(const [id,kind,name,model,normal,region]of coastalPoints){const water=['channel-marker','coast-watch'].includes(kind)&&sampleSurface(normal)<0;pois.push({id,kind,type:kind,region,biome:region,name,title:name,model,normal,position:water?scale(normal,WORLD_RADIUS-.05):positionAt(normal),scale:1,yaw:0,waterFeature:water?'coast':undefined,description:kind==='coast-watch'?'Take a moment to explore the water and shore.':'Nori’s optional sailboard errand.'});}
 const flightTrail=offsetNormal(FLIGHT_CLIFF,-10,0);pois.push({id:'clover-flight-trail',kind:'flight-trail',type:'flight-trail',region:'clover',biome:'clover',name:'Copperwind launch ridge',title:'Copperwind launch ridge',model:'beach-sign',normal:flightTrail,position:positionAt(flightTrail),scale:1,yaw:0,description:'Jun’s wind ribbons and a broad flower landing.'});
 const arch={id:'coastal-stone-arch',normal:COAST.arch,forward:tangentBasis(COAST.arch,sub(COAST.reef,COAST.arch)).forward,position:scale(COAST.arch,WORLD_RADIUS-.4),kind:'coastal-arch',yaw:0,baseHeight:-.4,height:9,walls:[{x:-5.5,z:0,hx:1.2,hz:2,height:9},{x:5.5,z:0,hx:1.2,hz:2,height:9}],columns:[]};structures.push(arch);
 // The first reef work is reachable while surface-swimming, before the charm.
 for(const [i,r]of resources.filter(r=>r.region==='tideglass').entries()){
  let shore=null;for(let t=.73;t<.87;t+=.001){const n=coastPoint(t,(i-1)*16),h=samplePreLandscapeSurface(n);if(h> -1.7&&h<-.9){shore=n;break;}}
  if(!shore)throw Error('Missing shallow reef work site');
  const data={normal:shore,position:scale(shore,WORLD_RADIUS-.65),description:'Release the net anchors from the shallows, then lift the net clear.'};Object.assign(r,data);Object.assign(pois.find(p=>p.id===r.id),data);
 }
 const spawn=positionAt(BIOMES[0].normal,1);
 const whisper=pois.find(p=>p.id==='fernwood-secret');
 for(const [id,name,coord]of [['whisperfall-inlet','Whisperfall inlet paddle',WHISPERFALL.inlet],['whisperfall-outlet','Whisperfall return paddle',WHISPERFALL.outlet],['whisperfall-panel','Whisperfall survey alcove',WHISPERFALL.panel]]){const normal=offsetNormal(whisper.normal,...coord);pois.push({id,name,title:name,region:'fernwood',biome:'fernwood',kind:'investigation',type:'investigation',normal,position:positionAt(normal),model:'echo-stone',yaw:0,scale:1});}
 // Small collision pieces share the same authored dimensions as the scene.
 for(const [i,[x,z,hx,hz]]of WHISPERFALL.walls.entries()){const normal=offsetNormal(whisper.normal,x,z);structures.push({id:'whisper-wall-'+i,normal,position:positionAt(normal),forward:tangentBasis(whisper.normal).forward,kind:'whisper-wall',height:WHISPERFALL.ceiling,walls:[{x:0,z:0,hx,hz}],columns:[]});}
 for(const [id,name,region,anchor,model,x=0,z=0] of COASTAL_SITES){const normal=offsetNormal(anchor,x,z);pois.push({id,name,title:name,kind:'coastal',type:'coastal',region,biome:region,model,normal,position:positionAt(normal,model==='float'?Math.max(0,-sampleSurface(normal)):0),scale:1,yaw:0});}
 for(const [id,name,region,anchor,model,x=0,z=0] of HEIGHTS_SITES){const normal=offsetNormal(anchor,x,z);pois.push({id,name,title:name,kind:'heights',type:'heights',region,biome:region,model,normal,position:positionAt(normal),scale:1,yaw:0});}
 const entry=pois.find(p=>p.id==='mountain-entry');structures.push({id:'mountain-service-walls',normal:entry.normal,position:entry.position,kind:'mountain-service',height:7,walls:[{x:-7,z:-10,hx:1.4,hz:12},{x:7,z:-10,hx:1.4,hz:12}],columns:[]});
 for(const site of LANDSCAPE_SITES)pois.push({...site,title:site.name,kind:'landscape',type:'landscape',biome:site.region,position:positionAt(site.normal,site.region==='tideglass'?1.8:0),scale:1,yaw:0});
 for(const q of DEPARTURE_SITES)pois.push({...q,kind:'departure',position:positionAt(q.normal),scale:1});
 return {seed:Number.isFinite(seed)?seed:20260909,pois,npcs,resources,animals,structures,spawn,biomes:BIOMES,marine};
}
