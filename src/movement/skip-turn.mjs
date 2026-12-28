// A local flourish. Read the actual rail at launch and touchdown, including
// prediction on guests. No score, time limit or change to expedition state.
export function skipTurn(run,p,time){
 const s=p?.sail;
 if(!s?.active||time<run.time||time-run.time>.35||run.owner!==p?.id){
  run.owner=p?.id;run.takeoff=run.side=run.until=run.chain=0;run.air=false;
 }
 run.time=time;
 if(!s?.active)return;
 const rail=s.speed>=6&&Math.abs(s.bank)>.18?Math.sign(s.bank):0;
 if(s.hop>0){
  if(!run.air){run.air=true;run.takeoff=run.side;run.until=0;}
  return;
 }
 const landed=run.air;
 run.side=rail;run.air=false;
 if(!rail&&s.speed<4)run.chain=0;
 if(!landed)return;
 const clean=run.takeoff&&s.speed>5&&run.takeoff*s.bank<-.1;
 run.chain=clean?run.chain+1:0;
 run.until=time+(clean?2:1.25);
 return !!clean;
}
export function skipHint(run){
 if(run.air)return run.takeoff?run.takeoff>0?'Land on the left rail':'Land on the right rail':'Carve before the next hop';
 if(run.time<run.until)return run.chain?'Skip turn'+(run.chain>1?' × '+run.chain:'')+'  ·  Clean landing!':'For a skip turn, switch sides in the air';
 return run.side?'Jump now, then steer '+(run.side>0?'left':'right'):'Try a skip turn. Build speed and carve hard.';
}
