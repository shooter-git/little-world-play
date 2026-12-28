export const cleanName=value=>String(value||'').normalize('NFKC').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/gu,' ').trim().slice(0,24);
export const cleanTitle=value=>String(value||'').normalize('NFKC').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/gu,' ').trim().slice(0,48);
export const symbols=['◆','●','▲','✦'];
export const colors=['#f0d998','#a8dbe4','#deb5da','#bae2b6'];
export function readProfile(storage){try{const p=JSON.parse(storage.getItem('little-world-explorer'));return cleanName(p?.name)?{name:cleanName(p.name)}:null;}catch{return null;}}
export function rememberProfile(storage,name){const profile={name:cleanName(name)};try{storage.setItem('little-world-explorer',JSON.stringify(profile));}catch{}return profile;}
export function expeditionMetadata(saved,makeId=()=>crypto.randomUUID()){
 const raw=saved?.expedition;
 return {id:/^[0-9a-f-]{36}$/i.test(raw?.id||'')?raw.id:makeId(),name:cleanTitle(raw?.name)||'The Living Wilds',explorer:cleanName(raw?.explorer)||''};
}
export function rosterIdentities(peers,names){
 return peers.map((peer,index)=>{const name=cleanName(names.get(peer.id))||'Explorer',duplicates=peers.filter(p=>(cleanName(names.get(p.id))||'Explorer').toLocaleLowerCase()===name.toLocaleLowerCase()).length;
  return {...peer,name,label:duplicates>1?`${name} · ${peer.id.slice(0,4)}`:name,symbol:symbols[(peer.badge??index)%4],color:colors[(peer.badge??index)%4]};});
}
