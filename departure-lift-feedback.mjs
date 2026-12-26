// Read-only feedback for the actual lift criteria in departureTick.
export function liftFeedback(d,id){
  const b=d.bench,m=d.machine,running=d.crew[id]?.working==='lift',complete=d.flags.includes('yard');
  const target=d.pad==='slip'?3:2;
  const checks={
    drain:{ok:b.drain>=3,text:b.drain>=3?'The channel drains freely.':'The outlet is restricted. Open the drain farther.'},
    foot:{ok:Math.abs(b.foot-target)<=1,text:Math.abs(b.foot-target)<=1?'The footing supports this pad.':b.foot<target?'The footing is too low for this pad. Raise it.':'The footing is too high for this pad. Lower it.'},
    line:{ok:b.line===2,text:b.line===2?'The haul line pulls evenly.':'The haul line pulls unevenly. Move it towards Balanced.'}
  };
  const ready=Object.values(checks).every(x=>x.ok);
  const phase=complete?'complete':!running?'idle':m.load<=.8?'raising':!ready?'adjusting':'holding';
  const [title,detail]={
    idle:['Lift test ready','Start once, then adjust the three settings while the test runs.'],
    raising:['Raising the test weight','The load is coming on. You can adjust the settings as it rises.'],
    adjusting:['The lift needs adjustment','The weight is up. Check the notes beside the three settings.'],
    holding:['Holding steady','Keep these settings while the support is checked.'],
    complete:['Lift test passed','The yard is ready. The recorder has power again.']
  }[phase];
  return {phase,title,detail,checks,running,complete,load:Math.round(m.load*100),hold:complete?100:phase==='holding'?Math.min(99,Math.round(m.proof/2*100)):0};
}

const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
export function paintLiftFeedback(root,d,id){
  const panel=root.querySelector('[data-lift-feedback]');if(!panel)return;
  const state=liftFeedback(d,id);
  setText(panel.querySelector('[data-lift-title]'),state.title);
  setText(panel.querySelector('[data-lift-detail]'),state.detail);


  for(const key of ['load','hold']){
    const meter=panel.querySelector('[data-lift-'+key+']');
    const value=state[key]+'%';
    setText(meter,value);
    if(meter?.style&&meter.style.getPropertyValue('--raised')!==value)meter.style.setProperty('--raised',value);
  }
  for(const [key,check] of Object.entries(state.checks)){
    const node=root.querySelector('[data-lift-check="'+key+'"]');
    setText(node,check.text);
    if(node&&node.dataset.ready!==String(check.ok))node.dataset.ready=String(check.ok);
  }
}
