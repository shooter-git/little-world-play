import {skyAvailable} from '../story/chapter-one/astronomy.mjs';
import {campNearby} from './campsite.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function campsiteMarkup(sim,id,owner){
 if(!campNearby(sim,id,owner))return '<p>The campsite is no longer within reach.</p><button data-camp-leave>Leave camp</button>';
 return `<p>Wait for dusk, night or dawn at your tent.</p><div class="campsite-actions"><button data-rest="dusk" data-camp-owner="${esc(owner)}">Wait until dusk</button><button data-rest="night" data-camp-owner="${esc(owner)}">Wait until night</button><button data-rest="morning" data-camp-owner="${esc(owner)}">Wait until morning</button>${skyAvailable(sim,sim.players[id])?'<button data-watch>Watch the stars</button>':''}${id===owner?`<button data-camp-pack="${esc(owner)}">Pack away</button>`:''}<button data-camp-leave>Leave camp</button></div>`;
}
export function createRestUI({getSim,getNetwork,isReady,isObscured}){
 const root=document.createElement('section');root.className='rest-invitation';root.hidden=true;root.setAttribute('aria-label','Campsite rest invitation');
 const text=document.createElement('p');text.setAttribute('role','status');const actions=document.createElement('div');
 const yes=document.createElement('button'),no=document.createElement('button');yes.textContent='Join rest';no.textContent='Keep playing';actions.append(yes,no);root.append(text,actions);document.getElementById('hud').append(root);
 for(const type of ['pointerdown','pointerup','click','keydown','keyup'])root.addEventListener(type,e=>e.stopPropagation());
 let key='',voteId='',doneId='',busy=false;
 function vote(answer){const n=getNetwork(),r=getSim().campRest;if(busy||r?.phase!=='pending')return;busy=true;yes.disabled=no.disabled=true;n.action('interact',`camp:vote:${r.id}:${answer}`);}
 yes.onclick=()=>vote('yes');no.onclick=()=>vote('no');
 return {result(){busy=false;key='';},update(){
  const n=getNetwork(),r=getSim().campRest;
  if(!isReady()||!r||r.expiresAt<Date.now()||!r.members.includes(n.id)){if(!root.hidden)root.hidden=true;return;}
  const obscured=!!isObscured();if(root.hidden!==obscured)root.hidden=obscured;
  if(r.phase==='done'&&doneId!==r.id){doneId=r.id;const fade=document.createElement('div');fade.className='camp-time-transition';fade.setAttribute('aria-hidden','true');document.body.append(fade);setTimeout(()=>fade.remove(),1400);}
  const label=n.social.identities().find(p=>p.id===r.requester)?.label||'An explorer';
  const next=JSON.stringify([r,label,busy]);if(next===key)return;key=next;
  if(voteId!==r.id){voteId=r.id;busy=false;}
  const pending=r.phase==='pending',accepted=r.accepted.includes(n.id);
  text.textContent=pending?(r.requester===n.id?`At camp · ${r.accepted.length}/${r.members.length} ready for ${r.period} at the campsite.`:`${label} wants to wait until ${r.period} at the campsite.${accepted?' You agreed.':''}`):r.reason;
  actions.hidden=!pending;yes.hidden=accepted;yes.disabled=busy;no.disabled=busy;no.textContent=r.requester===n.id?'Cancel rest':'Keep playing';
 },dispose(){root.remove();}};
}
