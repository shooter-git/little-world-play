// Twin lung bench. Coordinates in Blender metres, viewed from the operator's +Z.
import * as T from '../../../../vendor/three.module.min.js';
const clamp=n=>Math.min(1,Math.max(0,n));
const travel=.625,eye=3.7;
export function benchState(m,d,id){
 const air=m.mode==='air',fit=m.mode==='socket',b=d.bench,u=d.machine;
 const parts={
  inlet:[air?'intakeClosed':'intake',air?3:2,air?'Disconnect the outside air':'Open the hot feed'],
  outlet:['return',air?2:3,air?'Open the regulator':'Open the cold return'],
  yoke:['seal',3,'Lock the air seal'],
  bypass:['bypass',1,'Turn the bypass wheel'],
  wrench:['seal',2,'Turn Rook’s wrench a quarter turn']
 };
 const active=k=>b[parts[k][0]]>=parts[k][1];
 const left=active('inlet'),right=active('outlet'),joined=active(air?'yoke':'wrench');
 const closed=air||active('bypass'),head=u.coolant??0;
 const found=!air&&!!d.observations.seep;
 const leaking=!air&&!joined&&closed&&left&&right&&head>=.3;
 const owner=!fit&&Object.keys(d.crew).find(key=>d.crew[key].working===m.mode);
 if(id!==undefined)m.running=!!owner;
 const foreign=id!==undefined&&!!owner&&owner!==id;
 const running=m.running,fluid=running&&right&&joined&&closed&&(air||left&&head>=.8);
 const fault=air?(!joined?'yoke':!right?'outlet':!left?'inlet':null):!left?'inlet':!right?'outlet':!closed?'bypass':!joined?(found?'wrench':'priming'):null;
 m.pump={air,fit,parts,left,right,joined,fluid,fault,foreign,closed,head,found,leaking:running&&leaking};
 // Air is optional until the ridge flight. Keep the flight route in view.
 const board=air&&!d.flags.includes('ridge')&&m.sources?.has('board');
 m.actions=board?(m.sources.has('recall')?['board','recall']:['board']):[];m.dials=[];
 const nextFlight=!d.flags.includes('coast')?'Cooling proved. Fly the coast':d.flags.includes('pack-rig')?'Fly the ridge':'Visit the high test station';
 const airHint=board?nextFlight+' or spin the fan to test the air first.':'Start the fan. Can the cabin keep its air without the outside line?';
 m.pump.key=[m.mode,owner,running,b.intake,b.intakeClosed,b.seal,b.return,b.bypass,found].join('/');
 m.pump.clue={
  inlet:air?'The tank is filling. Is it drawing air from outside?':'The hot side is dry.',
  outlet:air?'No air reaches the tank.':'Water backs up on the cold side.',
  bypass:'The water takes a shortcut. The glass barely fills.',
  priming:leaking?'A bright bead forms under the union.':'Pressure rising. Watch the lower pipe.',
  wrench:'A bead of water is hanging from the brass union.',
  yoke:'Air is escaping at the lower joint.'
 }[fault]||'';
 m.title=fit?'The recovered heart':air?'A breath of our own':'The cooling loop';
 m.progress=running&&!fault?clamp(u.proof/3):0;
 m.hint=fit?'Lift the brass fan up the rails into the empty socket.':
  !running?(air?airHint:fault==='wrench'?'Turn the wrench clockwise to seat the union.':
   joined?'The joint is dry. Spin the fan to test it under load.':'Spin the fan and follow the water. Where does it stop?'):
  fault==='wrench'?'Pull the red grip left through a quarter turn.':
  fault==='priming'?m.pump.clue:
  fault==='bypass'?'Turn the orange wheel to close the short pipe.':
  fault==='yoke'?'Air is escaping. Slide the clamp left one more notch.':
  fault==='outlet'?(air?'The tank is empty. Lower the green regulator.':'The cold pipe is blocked. Lower the green handle.'):
  fault==='inlet'?(air?'Cut the outside supply. Raise the red handle.':'No water is getting in. Lower the red handle.'):
  m.progress?(air?'The cabin is sealed. Watch the three lamps.':'The core is holding steady. Watch the three lamps.'):
  air?'Let the reserve fill past 85%.':!fluid?'Pressure rising. Watch the glass on the right.':'The ribs are carrying the heat away.';
 const phase=!running?'Off':m.progress?Math.min(3,Math.floor(3*m.progress))+' of 3 s':fluid?'Flow':m.pump.leaking?'Leak':'On';
 m.status=fit?'Lift or tap the fan':(foreign?'Crew · ':'')+(air?'Reserve '+Math.round(100*u.pressure)+'%':
  'Core '+Math.round(u.temperature)+'° · Loop '+Math.round(100*head)+'%')+' · '+phase;
}
export function pumpAction(m,k,g){
 const a=m.pump;
 if(g?.moved&&g.fraction<.6)return;
 if(a.fit)return k==='fit-cooler'?k:undefined;
 if(k==='turbine')return a.foreign?undefined:m.running?'stop':'work:'+m.mode;
 if(k==='wrench')return a.found&&!a.joined?'set:seal=2':undefined;
 if((k==='yoke'&&!a.air)||(k==='bypass'&&a.air))return;
 const part=a.parts[k];
 if(!Array.isArray(part))return;
 const on=k==='inlet'?a.left:k==='outlet'?a.right:k==='bypass'?a.closed:a.joined;
 return 'set:'+part[0]+'='+(on?(k==='yoke'&&a.air?2:0):part[1]);
}
// A nearby player or the pump itself can move an unrelated part before
// the next paint. Only discard a gesture if its own command has changed.
export function samePumpControl(previous,current,k){
 return !!current?.pump&&previous?.mode===current.mode&&
  pumpAction(previous,k)===pumpAction(current,k);
}
function geometry(w,h){
 const scale=Math.min(w/2.52,h/2.34,385);
 return {x:w/2,y:h/2,scale};
}
export function pumpPull(g,m,w,h){
 const {scale}=geometry(w,h),a=m.pump;
 const dx=(g.x-g.sx)/scale,dy=(g.y-g.sy)/scale;
 // The spanner sweeps clockwise through the lower quadrant. Project drags
 // onto the sweep's chord so a short straight swipe also works on a phone.
 const f=g.k==='wrench'?(-dx+.13*dy)/.49:g.k==='bypass'?(dx+dy)*(a.closed?-1:1)/.21:
  g.k==='fit-cooler'?-dy/travel:g.k==='yoke'?dx*(a.joined?1:-1)/(a.air?.21:.49):
  g.k==='inlet'?dy*(a.left!==a.air?-1:1)/.29:g.k==='outlet'?dy*(a.right?-1:1)/.29:
  g.k==='turbine'?Math.hypot(dx,dy)/.18:0;
 g.fraction=clamp(f);
}
// Stable hit tests. The controls travel under a captured finger without moving
// their hit zones or sending incremental settings across the network.
export function mountPump(root){
 const find=k=>root.getObjectByName(k),face=find('enamel');
 const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.53,side:T.DoubleSide});
 const baked=new T.MeshBasicMaterial({side:T.DoubleSide,color:'#125754'});
 const old=new Set();
 root.traverse(o=>{if(o.isMesh){old.add(o.material);o.material=o===face?baked:brass;o.receiveShadow=false}});
 for(const m of old)m.dispose();
 const guard=new T.MeshBasicMaterial({color:'#132032',side:T.DoubleSide});
 find('guard').material=guard;
 const rig=root.bellows={guard,face,baked,cage:find('cage'),fan:find('turbine'),inlet:find('inlet'),outlet:find('outlet'),yoke:find('yoke'),needle:find('pointer'),spin:0};
 Object.assign(rig,{copper:find('copper'),vial:find('sightGlass'),wheel:find('bypass'),union:find('union'),tool:find('spanner'),bead:find('bead')});
 rig.vial.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 rig.bead.material=rig.vial.material;
 rig.wheel.position.set(-.57,-.352,0);
 rig.union.position.set(0,-.352,0);rig.tool.position.copy(rig.union.position);
 rig.vial.position.set(.929,-.188,.158);
 rig.bead.position.set(0,-.453,.238);
 rig.needle.position.y=.643;
 rig.inlet.position.set(-.68,.403,0);rig.outlet.position.set(.68,.403,0);
 return root;
}
function loadPaint(name,material,valid,fail){
 const map=new T.TextureLoader().load('./assets/sounding/'+name+'.webp',()=>{
  if(!valid()){map.dispose();return}
  material.map?.dispose();material.map=map;material.color.set(0xffffff);material.needsUpdate=true;
 },undefined,()=>{map.dispose();if(valid())fail()});
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;
}
function skin(r,name){
 if(!r.guardStarted){
  r.guardStarted=true;
  loadPaint('cedar',r.guard,()=>r.skin!=='disposed',()=>{r.guardStarted=false});
 }
 if(r.skin===name)return;
 r.skin=name;
 loadPaint(name,r.baked,()=>r.skin===name,()=>{r.skin='failed'});
}
export function setBench(root,d,near){
 const r=root.bellows;
 const air=d.flags.includes('air-bench');
 const fit=!d.flags.includes('cooler');
 for(const o of root.children)o.visible=near||o.name==='brasswork'||o.name==='enamel'||o.name==='guard';
 if(typeof document!=='undefined'&&r.skin!=='failed')skin(r,air?'mantle':'cell');
 if(!near)return;

 const cool=!fit&&!air;
 r.inlet.visible=r.outlet.visible=!fit;r.yoke.visible=air;
 r.copper.visible=r.wheel.visible=r.union.visible=cool;
 const head=d.machine.coolant??0;
 r.vial.visible=cool&&head>.005;r.vial.scale.y=Math.max(.001,head);
 r.wheel.rotation.z=d.bench.bypass===1?-Math.PI*.5:0;
 r.union.rotation.z=d.bench.seal>=2?-Math.PI*.5:0;
 r.tool.visible=cool&&!!d.observations.seep&&d.bench.seal<2;
 r.tool.rotation.z=0;
 r.bead.visible=cool&&d.bench.seal<2&&head>=.3&&d.bench.bypass===1&&d.bench.intake>=2&&d.bench.return>=3;
 r.cage.position.y=r.fan.position.y=fit?-travel:0;
 r.inlet.rotation.z=(air?d.bench.intakeClosed<3:d.bench.intake>=2)?-1.03:1.03;
 r.outlet.rotation.z=Math.PI+(d.bench.return>=(air?2:3)?1.03:-1.03);
 r.yoke.position.set(d.bench.seal>=3?-.19:d.bench.seal>=2?0:.49,-.358,0);
 r.needle.rotation.z=1.95-3.9*(air?d.machine.pressure:clamp((d.machine.temperature-12)/60));
}
export function pumpView(root,lens,m,g,box,W,H,t){
 const {x,y,scale}=geometry(box.width,box.height);
 const a=m.pump,r=root.bellows;

 const f=g?.fraction||0;
 r.cage.position.y=r.fan.position.y=a.fit?-(1-(g?.k==='fit-cooler'?f:0))*travel:0;
 const arm=(k,on)=>on?1-(g?.k===k?f:0):g?.k===k?f:0;
 r.inlet.rotation.z=1.03*(1-2*arm('inlet',a.left!==a.air));
 r.outlet.rotation.z=Math.PI+1.03*(2*arm('outlet',a.right)-1);
 if(!a.air&&!a.fit){
  // The same pivots respond to a drag, a tap, a key or a companion's turn.
  // Resume at the last preview angle, never replay it from zero on release.
  const dt=t&&r.last?Math.min(.08,Math.max(0,(t-r.last)*.001)):0;
  const ease=(prev,goal,seconds)=>!t||prev==null?goal:prev+Math.sign(goal-prev)*Math.min(Math.abs(goal-prev),dt/seconds);
  r.wheelTravel=g?.k==='bypass'?arm('bypass',a.closed):ease(r.wheelTravel,+a.closed,.24);
  r.wheel.rotation.z=-Math.PI*.5*r.wheelTravel;
  r.turn=g?.k==='wrench'?f:ease(r.turn,+a.joined,.32);
  r.union.rotation.z=r.tool.rotation.z=-Math.PI*.5*r.turn;
  r.tool.visible=a.found&&(r.turn<1||g?.k==='wrench'&&!a.joined);
  r.bead.visible=a.leaking;
  r.bead.scale.setScalar((1-r.turn*.96)*clamp(.32+(a.head-.30)*5));
 }
 const shut=arm('yoke',a.joined);
 r.yoke.position.x=a.air?-.19*shut:.49*(1-shut);
 if(!t){r.last=0;r.fan.rotation.z=0;}
 else{
  r.spin=(r.spin+Math.min(.08,(t-(r.last||t))*.001)*(m.running?(a.fluid?6:1.6):0))%(Math.PI*2);
  r.last=t;r.fan.rotation.z=-r.spin-(g?.k==='turbine'?f*2:0);
 }
 root.updateWorldMatrix(true,false);
 lens.position.set(0,0,eye).applyMatrix4(root.matrixWorld);
 lens.quaternion.setFromRotationMatrix(root.matrixWorld);
 const fov=2*Math.atan(H/(2*scale*eye))*180/Math.PI;
 const ox=W/2-box.left-x,oy=H/2-box.top-y;
 if(lens.fov!==fov||lens.view?.offsetX!==ox||lens.view?.offsetY!==oy||lens.view.fullWidth!==W||lens.view.fullHeight!==H){
  lens.fov=fov;lens.near=eye-.32;lens.far=eye+1.3;
  lens.setViewOffset(W,H,ox,oy,W,H);
 }
 return lens;
}
export function paintPump(c,m,w,h,t,g,{hit,circ,line,type,fade,sparkle}){
 const a=m.pump,{x,y,scale:s}=geometry(w,h),z=s*eye/(eye-.2);
 const glow='#8fffee',gold='#ffe091',ink='#042531';
 const px=X=>x+X*z,py=Y=>y-Y*z;
 if(!m.hardware){
  type('Opening the workshop…',x,y,16,gold);
  type('Use ? for manual controls',x,y+27,13,glow);
  return;
 }
 const pulse=1+.08*Math.sin(t*.006);
 function focus(X,Y,r,size,col=gold){
  const cx=px(X),cy=py(Y);
  fade(cx,cy,r*2,col+'30');
  for(let j=0;j<4;j++){
   const b=j*Math.PI/2;
   c.beginPath();c.arc(cx,cy,r*pulse,b-.42,b+.42);
   c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.strokeStyle=col;c.lineWidth=2;c.stroke();
  }
  if(size){
   const d=size*7;
   line([[cx-6,cy+d*2],[cx,cy+d*3],[cx+6,cy+d*2]],col,2);
  }
 }
 const fan=a.fit?'fit-cooler':'turbine',lift=g?.k===fan?g.fraction||0:0;
 const fy=a.fit?-travel*(1-lift):0;
 const r=Math.max(44,.40*z);
 if(!a.foreign)hit(fan,x,py(fy),r,r,a.fit?'Lift the condenser into the socket':m.running?'Pause the fan':'Spin the fan');
 if(a.fit){
  focus(0,0,z*.207,0,glow);
  focus(0,fy,z*.2,0);
  if(lift<.35)for(let j=0;j<2;j++){
   const u=py(-.255-.084*j+.025*Math.sin(t*.006));
   line([[x-8,u+6],[x,u],[x+8,u+6]],gold,2.5);
  }
  return;
 }
 const l=a.left!==a.air,b=a.right;
 const X=a.air?(a.joined?-.19:0):(a.joined?0:.49);
 const controls=[['inlet',-.598,.403+(l?-.11:.11)],['outlet',.598,.403+(b?-.11:.11)]];
 if(a.air)controls.push(['yoke',X,-.405]);
 else{
  controls.push(['bypass',-.57,-.352]);
  if(a.found&&!a.joined)controls.push(['wrench',.177,-.485]);
 }
 for(const [k,u,v]of controls){
  const enabled=k==='inlet'?a.left:k==='outlet'?a.right:k==='bypass'?a.closed:a.joined;
  const tool=k==='wrench',wheel=k==='bypass',width=Math.max(44,z*(tool?.55:.351)),height=Math.max(44,z*(tool?.48:.34));
  const cy=v<0?Math.max(py(v),y+(r+height)*.5+1):py(v);
  const cx=wheel?Math.min(px(u),x-(r+width)*.5-1):px(u);
  hit(k,cx,cy,width,height,a.parts[k][2]+(wheel?a.closed?' · closed':' · open':enabled?' · engaged':''));
  if(tool&&(a.assist||g?.k==='wrench')){
   const turn=[];
   for(let j=0;j<=14;j++){
    const angle=.64+j*.11;
    turn.push([px(.53*Math.cos(angle)),py(-.352-.53*Math.sin(angle))]);
   }
   line(turn,ink,5);line(turn,gold,2);
   const [tx,ty]=turn.at(-1);line([[tx+1,ty+8],[tx,ty],[tx+8,ty-2]],gold,2);
  }
  if(m.running&&a.fault===k&&a.assist&&!tool){
   focus(u,v,.168*z,0);
   if(k==='yoke'){
    const j=px(u-.16),cy=py(v);
    line([[j+5,cy-6],[j,cy],[j+5,cy+6]],gold,2);
   }
  }
 }
 if(!m.running)focus(0,0,.204*z,0);
 if(m.running){
  // Water runs from the intake to the return. Air feeds the receiver
  // independently and spills through an unsealed joint.
  const path=[[-.71,0],[-.71,.29],[-.614,.35],[-.45,.31],[.45,.31],[.614,.35],[.71,.29],[.71,-.29],[.614,-.35],[.45,-.312],[0,-.312],[-.45,-.312],[-.614,-.35],[-.71,-.29],[-.71,0]];
  const end=!a.air&&!a.left?1.32:!a.right?5:!a.closed?8:!a.joined?10:14;
  for(let j=0;j<48;j++){
   const u=(t*.003+j*14/48)%14;if(u>end)continue;
   const i=Math.floor(u),f=u-i,p=path[i],q=path[i+1];
   const X=x+(p[0]+(q[0]-p[0])*f)*s*1.018,Y=y-(p[1]+(q[1]-p[1])*f)*s*1.018;
   if(!a.air&&Math.abs(p[1]+(q[1]-p[1])*f)<.095)continue;
   const col=a.air?'#cffaff':u<4?'#ffcf73':glow;
   fade(X,Y,s*.042,col+'a0');circ(X,Y,s*.009,col);
  }
  if(!a.air&&a.fluid){
   const yy=py(-.188+.376*a.head);
   fade(px(.93),yy,s*.082,'#87fff591');
   line([[px(.89),yy],[px(.97),yy]],'#d9ffff',1.7);
  }
  if(!a.air&&a.left&&a.right&&!a.closed){
   for(let j=0;j<14;j++){
    const u=.58-1.16*((t*.0005+j/14)%1);
    if(Math.abs(u)>.2)circ(px(u),py(0),2,gold);
   }
  }
  if(a.leaking&&g?.k!=='wrench'){
   const dx=px(-.016),dy=py(-.556);
   fade(dx,dy,.144*z,'#97ffff87');
   const q=(.031+.014*Math.sin(t*.005))*z;
   line([[dx-q,dy],[dx+q,dy]],'#fffde3',1.6);
   line([[dx,dy-q],[dx,dy+q]],'#fffde3',1.6);
  }
  if(a.fault==='yoke'||a.air&&a.fault==='inlet'){
   const supply=a.fault==='inlet';
   for(let j=0;j<19;j++){
    const f=(t*.001+j/19)%1;
    const X=px((supply?-.69:a.air?-.19:0)+f*(.24*Math.sin(j*42)-.075)),Y=py((supply?.45:-.34)+(a.air?.58*f:-.51*f*f));
    c.globalAlpha=1-f;circ(X,Y,1+f*4,a.air?null:glow,'#deffff',1.2);
   }
   c.globalAlpha=1;
  }
 }
 for(let i=0;i<3;i++){
  const q=clamp(m.progress*3-i);
  if(q){const u=px((i-1)*.09),v=py(.545);fade(u,v,.085*s,'#67ffcfb0');circ(u,v,.026*s*q,glow)}
 }
 if(!a.air)type(a.closed?'Shut':'Bypass',px(-.57),py(-.602),Math.min(16,Math.max(11,s*.061)),a.closed?glow:gold,.53*z);
 const span=Math.min(17,Math.max(12,s*.067));
 type(a.air?(a.left?'Isolated':'Outside'):(a.left?'Open':'Hot feed'),px(-.724),py(a.air?-.646:0),span,a.left?glow:gold,.49*z);
 type(a.air?(a.right?'Open':'Regulator'):(a.right?'Open':'Return'),px(.724),py(a.air?-.646:0),span,a.right?glow:gold,.49*z);
 if(m.running&&a.fluid)fade(px(.7),py(0),.21*s,'#90f9ff4c');
}
