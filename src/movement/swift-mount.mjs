export function mountGlass(root,enamel){
 const glass=root.getObjectByName('swift-glass');
 if(!glass)return null;
 glass.material=enamel;
 return {root,wheel:root.getObjectByName('swift-wheel'),first:root.getObjectByName('swift-first'),second:root.getObjectByName('swift-second')};
}

export function mountCrown(root,enamel){
 const part=id=>root.getObjectByName('sounder-'+id);
 const sea=part('sea');
 if(!sea)return null;
 sea.material=enamel;
 return {root,sea,arm:root.getObjectByName('receiving-arm'),fork:part('fork'),comb:part('comb'),bell:part('bell'),keys:['reef','ridge','response'].map(part)};
}
export function setCrown(r,o,angle=o.angle,shift=o.filter,down=-1){
 const quiet=o.plates.includes('reef')&&o.filter===1;
 r.arm.rotation.y=Math.PI/2-angle*Math.PI/180;
 r.fork.visible=quiet&&o.plates.includes('ridge')&&!o.confirmed&&!o.plates.includes('response');
 r.fork.rotation.z=-angle*Math.PI/180;
 r.comb.visible=o.plates.includes('reef')&&!quiet&&!o.confirmed;
 r.comb.position.x=(shift-1)*.165;
 r.bell.visible=!r.comb.visible&&!r.fork.visible;
 for(let i=0;i<3;i++){
  const key=r.keys[i],active=o.plates.includes(['reef','ridge','response'][i]);
  key.position.y=2.445+(active?.09:0);
  key.position.z=1.34-(i===down?.082:active?.06:0);
 }
}
