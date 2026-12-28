// Keep finished adventures available without crowding the next invitation.
export function completedJournalEntry(title,body,status='Completed'){
 return `<details class="journal-completed"><summary><span class="journal-completed-title">${title}</span><span class="journal-completed-status">${status}</span><span class="journal-completed-chevron" aria-hidden="true">⌄</span></summary><div class="journal-completed-body">${body}</div></details>`;
}
const activity=(title,body,complete)=>complete?completedJournalEntry(title,body):`<article><h4>${title}</h4>${body}</article>`;
export function chapterActivitiesMarkup(sim,mode='all'){
 const show=done=>mode==='all'||(mode==='completed'?done:!done);
 const c=sim.chapterOne||{},ribbons=[1,2,4].filter(bit=>(c.ribbons||0)&bit).length;
 if(sim.quests.clover!==4&&sim.quests.shell!==4)return '';
 const entries=[];
 if(sim.quests.clover===4&&show(!!c.landed))entries.push(activity('Jun’s wind ribbons',`<p>Take a running start at Jun’s note on Copperwind Cliffs. Fly close beside each red ribbon in order. A ribbon turns teal when you pass it. After the third, land among the wildflowers. With the Canopywing, point the nose down along the ridge. As the last ribbon turns teal, hold Brake or Space until your boots touch petals.</p><p>${ribbons}/3 ribbons · ${c.landed?'Flower landing complete':'Flower landing waiting'}</p><button data-secret="clover-flight-trail">${c.landed?'Revisit the launch ridge':'Find the launch ridge'} ↗</button>`,!!c.landed));
 if(sim.quests.shell===4&&show(c.sailStage===3))entries.push(activity('Nori’s coastal crossing',`<p>${!c.sailStage?'Nori mentioned a small errand beside the bay. Take a look at the workbench.':c.sailStage===1?'The fin is fitted. Rig the sail next.':c.sailStage===2?'The board is borrowed. Follow the pier and wade into the bay. Use the hand control to launch, then again beside each leaning marker.':'The board is yours. Follow the chain of islands from Shell Cove toward Iona in Tideglass. Remount your parked board nearby, or recall it from suitable water through your backpack.'}</p>${c.sailStage>=2?`<p>${[1,2].filter(bit=>(c.markers||0)&bit).length}/2 markers secured</p>`:''}<button data-secret="${(c.sailStage||0)<2?'shell-board-workbench':!(c.markers&1)?'shell-channel-1':!(c.markers&2)?'shell-channel-2':'tideglass-coast-watch'}">${c.sailStage===3?'Revisit the coast':'Follow the coast'} ↗</button>`,c.sailStage===3));
 if(sim.quests.tideglass===4&&sim.quests.shell===4&&c.sailStage===3&&show(!!c.nightReturn))entries.push(activity('A light for the way back',`<p>At the Outer Reef Lookout, dive at night. Turn off your lantern and float still for thirty seconds. Watch below your feet. Then follow the lighthouse back to Nori.</p><p>${c.nightReturn?'Night return recorded.':'An optional journey. Resting at a tent changes shared time only if everyone agrees.'}</p><button data-secret="shell-npc">Follow the lighthouse home ↗</button>`,!!c.nightReturn));
 if(!entries.length)return '';
 return `<section class="chapter-side-trails">${mode==='all'?'<span class="eyebrow">Chapter 1 · Take the long way</span><h3>Little adventures along the trail</h3>':''}${entries.join('')}</section>`;
}
