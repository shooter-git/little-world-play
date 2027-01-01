// The harbour strikes a little after the leader on each recording.
// All distances below are local CSS pixels, independent of render scale.
import * as T from '../../../../vendor/three.module.min.js';
import {VANE_TARGETS,HARBOR_PULSE,RESPONSE_PULSE} from '../../chapter-two/coast/coastal-investigation-layout.mjs';


const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stations=['Arch','Garden','Ravine'];
const gaps=a=>a.slice(1).map((v,i)=>v-a[i]).join(' · ');
export const beatAt=ms=>(ms-120)/300;
export const isGate=site=>site==='reef-bypass'||site==='reef-baffle';
export const isReef=site=>isGate(site)||site==='reef-well'||site.startsWith('reef-vane-');
export function readiness(c,p){
 if(!c.bypass)return 'Open the coral intake bypass.';
 const need=c.vanes.findIndex((n,i)=>n!==VANE_TARGETS[i]);
 if(need>=0)return 'Wake the shell wheel at the '+stations[need]+'.';
 if(!c.baffle)return 'Divert the gallery current at the baffle.';
 if(!p.diving)return 'Dive beside the well.';
 if(!p.lanternOn)return 'Light your tide lantern beside the well.';
 if(Math.hypot(...p.velocity)>1.6)return 'Stay still while the silt settles.';
 return '';
}
export function prepareReef(m,c,p){
 const site=m.site;
 m.reef=true;
 const d=m.dials[0];
 if(isGate(site)){
  const intake=site==='reef-bypass';
  m.mode=intake?'intake':'gallery';
  d.items.reverse();d.names.reverse();d.value=1-d.value;
  m.hint=d.value?(intake?'The side channel carries the flow past the coral.':'The baffle diverts the silty stream.') :intake?'Follow the red ribbon. Lift the sluice to spare the coral.':'Pull down on the grip to divert the silt.';
  m.status=d.value?(intake?'The stream is clear. Find the quiet shell wheels.':'The gallery is clear. Swim to the well.'):
   (intake?'The current pulls toward the coral.':'The current runs through the gallery.');
  return;
 }
 const well=site==='reef-well';
 m.mode=well?'well':'vane';
 m.saved=well&&c.response;
 m.harbour=HARBOR_PULSE;
 m.block=well?readiness(c,p):!c.bypass?'Open the coral intake bypass.':!p.diving?'Dive beside the vane.':'';
 if(well){
  m.hint=m.saved?'The well answers one beat late.':m.block||'Lift Iona’s cup onto the glowing socket.';
  m.signal=m.saved?RESPONSE_PULSE:null;
  m.status=m.saved?'The last echo comes a beat later. '+(c.reported?'Saved in your journal.':'Show Iona the recording.'):
   m.block?'The cup needs a clear signal.':'Listen for a change in the last gap.';
  m.actions=[];
 }else{
  const index=site.charCodeAt(site.length-1)-97;
  d.value=c.vanes[index];
  m.signal=!m.block&&d.value===VANE_TARGETS[index]?HARBOR_PULSE:null;
  const next=c.vanes.findIndex((n,i)=>n!==VANE_TARGETS[i]);
  m.matched=m.signal===HARBOR_PULSE;
  m.hint=m.block||(m.matched?'The wheel sings back.':index===1?'The garden current pulls to the left.':'Can you wake the shell wheel?');
  m.status=m.block?(!c.bypass?'The spout is dry.':'Dive to reach the spout.'):m.matched?(next>=0?'Follow the current to the '+stations[next]+'.':!c.baffle?'All three turning · Quiet the gallery':'Visit the listening well'):'Turn the brass spout.';
  m.actions=[];
 }
}

// Locally projected from the same pivots that the visible mechanism uses.
// Distances are metres from the dial centre along the face normal.
const arc=1.09,travel=1.08,rest=-.53,range=2.44;
const origin=new T.Vector3(),axis=new T.Vector3(),matrix=new T.Matrix4(),temp=new T.Object3D();
const column=i=>(i-4)*.15;
const level=i=>i?.858:1.117;
export function rig(root,site,texture){
 const well=site==='reef-well',gate=isGate(site);
 const find=n=>root.getObjectByName(n);
 if(gate){
  const bypass=site==='reef-bypass';
  return {site,root,gate,bypass,plate:find(bypass?'intake':'gallery-way'),
   slide:find(bypass?'bypass-handle':'baffle'),weight:find(bypass?'intake-weight':'baffle-weight'),
   line:find(bypass?'intake-line':'weighted-arm')};
 }
 const name=well?'well-':'',plate=find(name+'dial'),light=find(name+'chime'),dot=find(name+'pip');
 plate.material=texture;
 if(!well)return turbine(site,root,plate,find,dot);
 const dots=new T.InstancedMesh(dot.geometry,dot.material,18);
 const lights=new T.InstancedMesh(light.geometry,light.material,8);
 dots.name='Beat scale';lights.name='Shell inlays';
 for(const obj of [lights,dots]){
  obj.position.copy(plate.position);
  obj.boundingSphere=new T.Sphere(new T.Vector3(0,.99,.07),.87);
  root.add(obj);
 }
 for(let j=0;j<18;j++){
  matrix.makeTranslation(column(j%9),level(+(j>=9)),.055);
  dots.setMatrixAt(j,matrix);
 }
 light.visible=dot.visible=false;
 return {site,root,plate,lights,dots,needle:find('pointer'),cup:find('conch'),fin:find('vane'),well,gate};
}
const top=new T.Color('#ffcd72'),bottom=new T.Color('#70ffdf'),glint=new T.Color(3,2.6,1.9);
// The garden current sweeps left across the brass face. The rim and the
// water use the same bend, so contact works even between the click stops.
function turbine(site,root,plate,find,dot){
 const i=site.charCodeAt(site.length-1)-97,bend=i===1?-arc:0;
 const a=(VANE_TARGETS[i]-1)*arc+bend;
 const rotor=find('rotor'),axle=find('axle'),x=.99*Math.sin(a),y=.99*Math.cos(a);
 axle.rotation.z=-a;
 for(const part of [axle,rotor]){
  part.position.copy(plate.position);
  part.position.x+=x;part.position.y+=y;part.position.z+=.098;
 }
 dot.visible=false;
 const flow=new T.InstancedMesh(dot.geometry,new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),68);
 flow.position.copy(plate.position);
 flow.boundingSphere=new T.Sphere(new T.Vector3(0,.62,.14),1.65);
 flow.name='Water from the intake';
 const pearl=new T.Color('#fffbe0'),sea=new T.Color('#39e6d9'),aqua=new T.Color('#9efffc');
 for(let n=0;n<68;n++)flow.setColorAt(n,n%4===0?pearl:n%3===0?sea:aqua);
 root.add(flow);
 return {site,root,plate,flow,rotor,needle:find('pointer'),fin:find('vane'),x,y,a,bend,speed:0,phase:0};
}
function drop(flow,n,X,Y,z,s,l,theta){
 matrix.makeRotationZ(-theta);
 axis.set(s,l,s);
 matrix.scale(axis);matrix.setPosition(X,Y,z);
 flow.setMatrixAt(n,matrix);
}
function water(r,f,open,now,quiet){
 const {rotor,flow,x,y,bend}=r;
 const dt=quiet?0:clamp((now-(r.last??now))/1000,0,.06);
 r.last=now;
 const a=(f-1)*arc;
 r.needle.rotation.z=-a;
 r.fin.rotation.z=(1-f)*.81;
 const catchment=open?clamp(1-Math.abs(a+bend-r.a)/.245,0,1):0;
 r.speed+=(catchment-r.speed)*(1-Math.exp(-dt*(catchment?12:4)));
 r.phase+=dt*r.speed*4.8;
 rotor.rotation.z=quiet?0:-r.phase;
 flow.visible=open;
 if(!open)return;
 const t=quiet?0:now*.001;
 let n=0;
 // Long strokes in the core, short trails in the spray.
 for(let j=0;j<32;j++){
  const u=(j*.618034+t*(j<16?1.31:1.06))%1;
  const d=.332+u*(.87-(bend?.307:.366)*catchment);
  const v=Math.min(1,(d-.332)/.658);
  const theta=a+bend*v*v-(bend?0:.086*v);
  const side=Math.sin(19*j+t*7)*(.012+(j<16?.013:.081)*u);
  const s=(j<16?.87:.55)*(1.06-u*.56)*(r.instrument&&u<.28?.48:1);
  const sn=Math.sin(theta),cs=Math.cos(theta);
  drop(flow,n++,d*sn+side*cs,d*cs-side*sn,(r.instrument ? .16-.062*v:.102)+.034*Math.sin(j*8),s,j<16?3.34:1.33,theta+2*bend*v*v);
 }
 if(catchment>0)for(let j=0;j<20;j++){
  const u=(j*.618034+t*.79)%1;
  const d=.14+.20*u;
  const theta=j*17.13-t*.67;
  const s=(.35+.82*(j%3))*Math.sin(Math.PI*u)*catchment;
  drop(flow,n++,x+d*Math.cos(theta)+.08*u*Math.sin(j+t),y+d*Math.sin(theta)+u*u*.59,.221,s,s,0);
 }
 // A lateral ribbon crosses the garden even when aimed the wrong way.
 if(bend)for(let j=0;j<16;j++){
  const u=(j*.618034+t*.63)%1;
  const h=.735+(j%5-2)*.061;
  const w=.39*Math.sin(Math.PI*u);
  drop(flow,n++,1.13-2.26*u,h+.035*Math.sin(u*7+j),.016,w,w*6,Math.PI/2);
 }
 flow.count=n;flow.instanceMatrix.needsUpdate=true;
}
export function pose(r,c,g,beat=-1,track=-1,now=performance.now(),quiet=false){
 const {gate,bypass,site,plate,lights,well}=r;
 const i=site.charCodeAt(site.length-1)-97;
 const f=g?.f??(gate?+(bypass?c.bypass:c.baffle):well?+c.response:c.vanes[i]);
 if(!gate)r.current?.draw(f,now,quiet,c.bypass);
 if(gate){
  const y=(f-.5)*travel*(bypass?1:-1);
  r.slide.position.y=plate.position.y+y;
  r.weight.position.set(1.014,plate.position.y-y,.15);
  r.line.position.set(1.014,r.weight.position.y,.15);
  r.line.scale.y=.932+y;
  r.current?.draw(f,now,quiet,c.bypass);
  return;
 }
 if(well){
  const pos=r.cup.position.copy(plate.position);
  if(g?.moved&&g.k==='record'&&!c.response){pos.x+=g.freeX;pos.y+=g.freeY}
  else if(!c.response)pos.y+=rest;
  pos.z+=.11;
 }else{
  water(r,f,c.bypass,now,quiet);
  r.instrument?.sync(now,quiet);
  return;
 }
 r.instrument?.sync(now,quiet);
 const reading=c.response?RESPONSE_PULSE:null;
 const hot=beat>=0&&beat<=8.44?Math.round(beat):-1;
 const code=(hot<0?0:(track+1))*10000+(reading?.[1]??0)*1000+(reading?.[3]??0)*100+hot;
 if(code===r.code)return;
 r.code=code;
 for(let j=0;j<8;j++){
  const k=+(j>=4),n=(k?reading:HARBOR_PULSE)?.[j%4];
  if(n===undefined)break;
  const lit=hot===n&&(track===-1||track===k);
  temp.position.set(column(n),level(k),.071);
  temp.scale.set(r.instrument?(lit?1.23:1):k?1:1.5,lit?1.47:1,1);
  temp.updateMatrix();lights.setMatrixAt(j,temp.matrix);
  lights.setColorAt(j,lit?glint:k?bottom:top);
 }
 lights.count=reading?8:4;lights.instanceMatrix.needsUpdate=true;lights.instanceColor.needsUpdate=true;
}
export function frameRig(r,lens,box,w,h){
 const gate=r.gate;
 const vane=!!r.rotor;
 const ppm=r.kind==='reeds'?Math.min(w/2.61,h/2.92,420):r.kind==='ram'?Math.min(w/2.66,h/3.56,420):r.chime?Math.min(w/2.51,h/2.58,420):Math.min(w/(gate?3.46:vane&&r.x?2.56:2.35),h/(gate?3.22:2.84),435);
 const x=w/2-(vane?r.x*.202*ppm:0),y=h/2+(r.kind==='reeds'?.345*ppm:r.kind==='ram'?-.31*ppm:r.chime?.11*ppm:gate?0:vane?(r.y*.5-.23)*ppm:.225*ppm);
 origin.copy(r.plate.position).applyMatrix4(r.root.matrixWorld);
 lens.up.setFromMatrixColumn(r.root.matrixWorld,1);
 lens.position.copy(origin).addScaledVector(axis.setFromMatrixColumn(r.root.matrixWorld,2),range);
 lens.lookAt(origin);
 const fov=360/Math.PI*Math.atan(innerHeight/(2*range*ppm));
 const ox=innerWidth*.5-box.left-x,oy=innerHeight*.5-box.top-y;
 if(fov!==lens.fov||lens.view?.offsetX!==ox||lens.view.offsetY!==oy||lens.view.fullWidth!==innerWidth||lens.view.fullHeight!==innerHeight){
  lens.fov=fov;lens.setViewOffset(innerWidth,innerHeight,ox,oy,innerWidth,innerHeight);
 }
 const mount=r.mount??={};mount.x=x;mount.y=y;mount.ppm=ppm;mount.flow=!!r.current;mount.recorder=!!r.recorder;return mount;
}
export function pull(g,p,m){
 const {x,y,ppm}=m.mount,dx=p.x-x,dy=y-p.y;
 if(m.mode==='vane'){
  if(Math.hypot(dx,dy)>ppm*.1&&dy>-ppm*.12)g.f=clamp(1+Math.atan2(dx,dy)/arc,0,2);
 }else if(m.mode==='well'){
  const f=(range-.11)/range/ppm;
  g.freeX=clamp(dx*f,-.66,.66);g.freeY=clamp(dy*f,-.66,.65);
  g.f=+!!(Math.hypot(g.freeX,g.freeY)<Math.max(24*f,.264));
 }else{
  const s=travel*ppm*range/(range-.09)*(m.mode==='intake'?-1:1);
  g.f=clamp(g.origin+(p.y-g.sy)/s*(g.k==='counterweight'?-1:1),0,1);
 }
}
export function paintReef(c,m,w,h,t,g,{hit,fade,type,sparkle,line}){
 if(!m.mount){type('Approaching the instrument…',w/2,h/2,16);return}
 const {x,y,ppm}=m.mount,scale=z=>ppm*range/(range-z);
 const d=m.dials[0],well=m.mode==='well';
 if(isGate(m.site)){
  const intake=m.mode==='intake',p=scale(.09),dy=(intake?-1:1)*p*travel;
  for(let j=0;j<2;j++){
   const Y=y+dy*(j-.5);
   if(j!==d.value&&!g?.moved&&!d.value){
    fade(x,Y,54,'#012b38bb');sparkle(x,Y,9,'#abffec');
    type(Y>y?'↓':'↑',x,Y+(Y>y?-29:29),23,'#ffdf91');
   }
   hit('step/0/'+j,x,Y,Math.max(64,p),Math.min(Math.abs(dy)*.83,Math.max(48,p*.6)),d.names[j]);
  }
  hit('counterweight',x+1.014*ppm,y-dy*(d.value-.5),Math.max(44,ppm*.43),Math.max(55,ppm*.58),'Move the counterweight');
  if(t&&!m.mount.flow)for(let i=0;i<24;i++){
   const f=g?.f??d.value;
   const v=(i*.618+t*.00028)%1;
   const X=x+ppm*((v-.5)*3),Y=y+ppm*(Math.sin(v*Math.PI*2)*.12+(i%7-3)*.044)+(f-.5)*dy;
   c.globalAlpha=(.24+.36*Math.sin(v*Math.PI))*(intake?.13+.87*f:1-f*.98);
   line([[X-8,Y-1],[X,Y]],'#97ffef',i%3+1);
  }c.globalAlpha=1;
  return;
 }
 const p=scale(.071);
 if(well)for(const [i,row] of [m.harbour,m.signal].entries()){
  const Y=y-level(i)*p;
  if(row)hit(i?'replay':'harbour',x,Y,p*1.58,Math.max(26,p*.253),(i?(well?'Well':'Vane'):'Harbour')+' rhythm · '+gaps(row));
  if(t&&row&&m.track===i&&m.listen>=0&&m.listen<8.48){
   for(const n of row)if(Math.abs(m.listen-n)<.48)fade(x+p*column(n),Y,23,i?'#70ffdbdb':'#ffce87db');
  }
 }
 if(well){
  if(!m.saved&&!m.block){
   fade(x,y,.23*p,'#81ffdec4');sparkle(x,y,12,'#aafff2');
   hit('record',x,y-rest*scale(.11),Math.max(54,.49*p),Math.max(54,.49*p),'Seat the listening cup');
  }
 }else{
  const R=.354*scale(.03),size=Math.max(44,R*.85);
  for(let j=0;j<3;j++){
   const a=(j-1)*arc;
   hit('step/0/'+j,x+Math.sin(a)*R,y-Math.cos(a)*R,size,size,d.names[j]);
  }
  hit('dial/0',x,y,size,size,'Turn the brass spout');
 }
}
