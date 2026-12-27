// Optional observations belong to the physical expedition. They never gate travel.
export const ASTER_FIELDWORK=Object.freeze([
 {id:'shore-rim',name:'A thin rim of sky',x:12,z:6,text:"Jun was right. Down here the sky is just a pale skin—barely thick enough to carry a gust up the cleft. My old wing would fall like a folded coat. Out here you bring your own air, and you bring your own lift."},
 {id:'tidal-cleft',name:'Between two waterlines',x:0,z:16,text:"Two salt lines along the wall, and whoever cut that lamp rest placed it clean above the higher one. They didn’t land here by accident and scramble inland—they stayed long enough to watch Aster’s tides cycle."},
 {id:'quiet-receiver',name:'The receiver in the lee',x:17,z:31,text:"No reflection off my own hull. The source is buried deep inland, past the first ridge—strong enough to punch straight across empty space to Aven’s mountains. Either a Builder relay far older than ours, or someone keeping it stoked."},
 {id:'clear-horizon',name:'Aven over the water',x:-18,z:40,text:"I have stood on Ember Heights and watched the whole island shrink below my boots, and it never felt like this. Home is hanging above the water like a pearl you could cover with your thumb. The return course is still logged on Nori’s card. The distance is real—and so is the way back."}
]);
export function asterFieldTarget(item){const n=[item.x,140,item.z],r=Math.hypot(...n);return n.map(x=>x/r);}
