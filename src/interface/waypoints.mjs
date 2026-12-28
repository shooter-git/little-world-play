// Peer IDs identify live companions; names are display-only and can be duplicated.
export const playerWaypointId=id=>'player:'+id;
export function resolveWaypoint(world,sim,id,identities=[]){
 if(id?.startsWith('craft:')){const ship=sim.departure?.flight.players[id.slice(6)];if(!ship||ship.world!=='little-world')return null;return {id,name:'Wayfarer',normal:ship.position.map(x=>x/Math.hypot(...ship.position)),position:ship.position};}
 if(!id?.startsWith('player:'))return world.pois.find(p=>p.id===id)||null;
 const playerId=id.slice(7),identity=identities.find(p=>p.id===playerId),player=sim.players[playerId];
 if(!identity||!player)return null;
 return {id,playerId,name:identity.label,normal:player.normal,position:player.position,color:identity.color,symbol:identity.symbol};
}
