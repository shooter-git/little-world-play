import {skyAvailable} from '../story/chapter-one/astronomy.mjs';
import {campNearby} from './campsite.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The same three hit areas belong to the tent, the loading fallback and the pack.
const periods={dusk:'Dusk',night:'Night',morning:'Dawn'};
export function campHorizon(owner){
 const choices=Object.entries(periods).map(([key,label])=>
  `<button type="button" data-rest="${key}" data-camp-owner="${esc(owner)}" aria-label="Wait until ${label.toLowerCase()}">${label}</button>`).join('');
 return `<div class="camp-sky" role="group" aria-label="Wait until"><span aria-hidden="true">Wait until</span><div class="camp-light">${choices}</div></div>`;
}
export function campsiteMarkup(sim,id,owner){
 if(!campNearby(sim,id,owner))return '<p>The campsite is no longer within reach.</p><button data-camp-leave>Leave camp</button>';
 return `<section class="camp-fallback">${campHorizon(owner)}<div class="campsite-actions">${skyAvailable(sim,sim.players[id])?'<button data-watch>Watch the stars</button>':''}${id===owner?`<button data-camp-pack="${esc(owner)}">Pack away</button>`:''}<button data-camp-leave>Leave camp</button></div></section>`;
}
export function createRestUI({getSim,getNetwork,isReady,isObscured}){
 const hud=document.getElementById('hud');
 const root=document.createElement('section');root.className='rest-invitation';root.hidden=true;root.setAttribute('aria-label','Campsite rest invitation');
 const period=document.createElement('strong'),text=document.createElement('p'),actions=document.createElement('div');
 text.setAttribute('role','status');
 const yes=document.createElement('button'),no=document.createElement('button');
 yes.textContent='Join rest';no.textContent='Keep playing';actions.append(yes,no);root.append(period,text,actions);hud.append(root);
 for(const type of ['pointerdown','pointerup','click','keydown','keyup'])root.addEventListener(type,e=>e.stopPropagation());
 let voteId='',doneId='',busy='',covered=null,priorFocus=null;
 // Modal dialogs make the rest of the HUD inert. Move, never duplicate, the
 // live vote so campers already inside can agree without leaving the shelter.
 function mount(next){
  if(covered===next&&root.parentElement===(next?.parentElement||hud))return;
  if(covered)covered.hidden=false;
  covered=next;
  if(next){
   priorFocus=next.contains(document.activeElement)?document.activeElement:null;
   next.hidden=true;next.after(root);
  }else{
   hud.append(root);
   if(priorFocus?.isConnected&&priorFocus.getClientRects().length)priorFocus.focus({preventScroll:true});
   priorFocus=null;
  }
 }
 function vote(answer){
  const r=getSim().campRest,n=getNetwork();
  if(root.hidden||busy||!isReady()||r?.phase!=='pending'||r.id!==voteId||(answer==='yes'&&r.accepted.includes(n.id))||r.expiresAt<=Date.now()||!r.members.includes(n.id))return;
  busy=answer;yes.disabled=no.disabled=true;
  n.action('interact',`camp:vote:${r.id}:${answer}`);
 }
 yes.onclick=()=>vote('yes');no.onclick=()=>vote('no');
 return {result(result){if(result?.ok===false)busy='';},update(){
  const n=getNetwork(),s=getSim(),r=s.campRest;
  if(!isReady()||!r||r.expiresAt<=Date.now()||!r.members.includes(n.id)){
   if(!root.hidden)root.hidden=true;
   if(covered)mount(null);
   return;
  }
  const pending=r.phase==='pending',accepted=r.accepted.includes(n.id);
  const dock=document.querySelector('.camp-fire[open] .camp-dock, #panel[open] .camp-fallback')||
   document.querySelector('#panel[open] .inventory-actions .camp-sky')?.parentElement||null;
  const visible=!!dock||!isObscured();
  const fresh=voteId!==r.id||covered!==dock||root.hidden;
  const joined=accepted&&!yes.hidden;
  if(voteId!==r.id||!pending||(accepted&&busy==='yes'))busy='';
  voteId=r.id;
  mount(dock);
  if(root.hidden===visible)root.hidden=!visible;
  if(r.phase==='done'&&doneId!==r.id){
   doneId=r.id;
   const fade=document.createElement('div');fade.className='camp-time-transition';fade.setAttribute('aria-hidden','true');document.body.append(fade);setTimeout(()=>fade.remove(),1400);
  }
  const label=n.social.identities().find(p=>p.id===r.requester)?.label||'An explorer';
  const ready=r.accepted.length+'/'+r.members.length+' ready';
  const place=r.members.length<(s._connected?.size??Object.keys(s.players).length)?'Only camp light changes.':'';
  const name=periods[r.period]||'Rest';
  const line=pending?((r.requester===n.id?'You invited the group':accepted?'You agreed':label+' invited you')+' · '+ready+'. '+place).trim():r.reason;
  if(text.textContent!==line)text.textContent=line;
  if(period.textContent!==name)period.textContent=name;
  if(root.dataset.period!==r.period)root.dataset.period=r.period;
  const cancel=r.requester===n.id?'Cancel rest':'Keep playing';
  if(no.textContent!==cancel)no.textContent=cancel;
  if(actions.hidden===pending)actions.hidden=!pending;
  if(yes.hidden!==accepted)yes.hidden=accepted;
  if(yes.disabled!==!!busy)yes.disabled=no.disabled=!!busy;
  if(dock&&pending&&(fresh||joined))(accepted?no:yes).focus({preventScroll:!dock.closest('#panel')});
 },dispose(){mount(null);root.remove();}};
}
