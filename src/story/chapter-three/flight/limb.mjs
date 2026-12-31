// One full-window instrument. Paint only when a control, the image set or the viewport changes.
const notes={
 mount:['Lift the sight into the brass seat','Slide the red notch up to the gold mark.'],
 turn:['Lock the collar','Turn the red notch clockwise to the right.'],
 scope:['Raise the telescope','Slide the lens into the centre of the sight.'],
 lee:['“All I can see is glare.”','Take a second look from the windward side.'],
 shade:['Slide the glare east','Draw the shade to the right across the glass.'],
 shore:['Find the break in the shore','Touch the inlet where dark water cuts into rock.'],
 scale:['Fit Eira’s chart to Aster','Drag the gold ring to the pale edge of the planet.'],
 read:['“A rocky shore. And so little air.”','My pack would weigh about three fifths as much there.']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const assets=['passage','disc','rim','wheel','yoke','telescope','parallax-chart','linen','worlds','port-sill'];
let cache;
export function prepareWindow(){
 return cache??=Promise.all(assets.map(async(k,i)=>{
  const img=new Image();img.src=i===5||i===6?'./assets/items/'+k+'.png':'./assets/folio/'+(i<5?'limb-':'')+k+'.webp';
  await img.decode();return [k,img];
 })).then(Object.fromEntries).catch(e=>{cache=null;throw e;});
}
export function openOptics({images,read,send,cue,leave,epoch}){
 const dialog=document.createElement('dialog'),abort=new AbortController();
 const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal,capture:true});
 const add=(tag,style,label='')=>{
  const el=document.createElement(tag);el.style.cssText=style;el.textContent=label;dialog.append(el);return el;
 };
 dialog.style.cssText='position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;height:100dvh;margin:0;padding:0;overflow:hidden;border:none;border-radius:0;background:#081325;color:#ffedcc;user-select:none;touch-action:none;text-align:center';
 dialog.setAttribute('aria-label','Wayfarer · Survey sight');
 const canvas=add('canvas','position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab');
 const ctx=canvas.getContext('2d',{alpha:false});
 const head=add('div','pointer-events:none;position:absolute;top:calc(env(safe-area-inset-top) + 15px);left:max(16px,env(safe-area-inset-left));font:700 clamp(10px,2.6vw,12px)/1.6 system-ui;letter-spacing:.15em;text-transform:uppercase;text-align:left;color:#ffda92');
 const btn='position:absolute;min-height:44px;padding:0 16px;border:1px solid #ffc97988;border-radius:28px;background:#0c1a2ad9;font:600 14px system-ui;color:#ffe4ac;touch-action:manipulation;';
 const exit=add('button',btn+'top:calc(env(safe-area-inset-top) + 9px);right:max(12px,env(safe-area-inset-right))','Return to flight');
 const caption=add('div','position:absolute;bottom:calc(env(safe-area-inset-bottom) + 68px);pointer-events:none;text-align:center;text-shadow:0 2px 5px #020917');
 caption.setAttribute('aria-live','polite');
 const text=document.createElement('div'),hint=document.createElement('div');
 text.style.cssText='font:normal clamp(20px,min(5.8vw,4.2vh),34px)/1.08 Georgia,serif;text-wrap:balance';
 hint.style.cssText='font:500 clamp(13px,2.9vw,16px)/1.35 system-ui;margin-top:7px;text-wrap:balance;color:#d3e5e9';
 caption.append(text,hint);
 const assist=add('button',btn+'bottom:calc(env(safe-area-inset-bottom) + 13px);transform:translateX(-50%);white-space:nowrap');
 document.body.append(dialog);dialog.showModal();
 let w,h,size,x,y,r,lift,side,stage,value,drag,pending=0,dirty=true,closed=false;
 const ring=(x,y,r,colour,width=1.5,start=0,end=2*Math.PI)=>{
  ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();
 };
 const art=(k,x,y,s,rotation=0)=>{
  const img=images[k],t=s*img.height/img.width;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(img,-s/2,-t/2,s,t);ctx.restore();
 };
 function paint(){
  dirty=false;
  const sky=Math.max(w,h*1.5);art('passage',w*.5,h*.5,sky);
  const dark=ctx.createLinearGradient(0,0,0,h);
  for(const [p,a]of [[0,.94],[.2,.1],[.5,.03],[.7,.5],[1,1]])dark.addColorStop(p,'rgba(3,13,27,'+a+')');
  ctx.fillStyle=dark;ctx.fillRect(0,0,w,h);
  if(side){
   const fade=ctx.createLinearGradient(w*.42,0,w*.76,0);fade.addColorStop(0,'#07142300');fade.addColorStop(1,'#071423ed');
   ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  }
  const gold='#ffd480',aqua='#c5faff';
  const fitting=['mount','turn','scope'].includes(stage);
  const deck=y+size*(fitting?.468:.447);
  const wood=Math.max(w*1.1,size*1.8);
  ctx.drawImage(images['port-sill'],(w-wood)*.5,deck,wood,wood*.21);
  const dusk=ctx.createLinearGradient(0,deck,0,h);
  dusk.addColorStop(0,'#03112200');dusk.addColorStop(.3,'#031122de');dusk.addColorStop(1,'#031122');
  ctx.fillStyle=dusk;ctx.fillRect(0,deck,w,h-deck);
  if(fitting){
   ctx.save();ctx.beginPath();ctx.arc(x+size*.20,y-size*.329,size*.042,0,Math.PI*2);ctx.clip();
   art('disc',x+size*.20,y-size*.329,size*.092);ctx.restore();
   const s=size*1.09,dy=stage==='mount'?lift*(1-value/100):0;
   art('yoke',x,y,s);
   if(stage==='mount'&&dy>8){
    ctx.setLineDash([4,6]);ring(x,y,s*.22,gold,2);ctx.setLineDash([]);
   }
   const angle=stage==='mount'?0:stage==='turn'?value:90;
   art('wheel',x,y+dy,s,angle*Math.PI/180);
   if(stage==='turn'){
    ring(x,y,s*.307,gold,2,-1.57,0);ring(x+s*.307,y,9,gold,3);
   }
   if(stage==='scope'){
    const offset=1-value/100;
    art('telescope',x-s*.145,y+s*.146+lift*offset,s*.59);
    ring(x,y,s*.096,aqua,2);
   }
  }else{
   ctx.save();ctx.beginPath();ctx.arc(x,y,size*.39,0,Math.PI*2);ctx.clip();
   ctx.fillStyle='#031023';ctx.fillRect(x-size/2,y-size/2,size,size);
   const glint=stage==='lee'||stage==='shade';
   art('disc',x+.009*r,y+.02*r,2.16*r);
   ring(x,y,r,'#acf1ffab',1.5);
   if(glint){
    const gx=x+r*(-.43+2.55*(stage==='lee'?0:value/100));
    const g=ctx.createRadialGradient(gx,y,0,gx,y,r*1.28);
    g.addColorStop(0,'#fffde6');g.addColorStop(.42,'#fff1d4fa');g.addColorStop(.88,'#ffcf9855');g.addColorStop(1,'#fff2cb00');
    ctx.fillStyle=g;ctx.fillRect(x-size/2,y-size/2,size,size);
    if(stage==='shade'){ring(gx,y,16,'#694833',2);ctx.fillStyle='#694833';ctx.font='bold 20px system-ui';ctx.fillText('→',gx-8,y+6);}
   }
   if(stage==='scale'||stage==='read'){
    const radius=r*(stage==='read'?1:value*.01);
    ctx.setLineDash([6,4]);ring(x,y,radius,'#0c1c35',4);ring(x,y,radius,gold,2);ctx.setLineDash([]);
    for(let i=0;i<4;i++){
     const u=x+Math.cos(i*Math.PI/2)*radius,v=y+Math.sin(i*Math.PI/2)*radius;
     ring(u,v,6,'#152036',5);ring(u,v,6,gold,3);
    }
   }
   if(stage==='read')ring(x-.38*r,y+.08*r,r*.13,aqua,2);
   ctx.restore();art('rim',x,y,size);
  }
  // A pair of bound linen pages on the ledge. Keep the reader's text clear even at 320 px.
  const gap=caption.offsetTop-deck,folio=side?Math.min(w*.125,(caption.offsetTop-65)*.67,152):Math.min(w*.22,gap*1.13,114);
  if(folio>36){
   ctx.save();ctx.translate(side?w*.79:w*.5,side?65+folio*.62:deck+gap*.41);ctx.rotate(-.055);ctx.scale(1,.75);
   ctx.shadowBlur=12;ctx.shadowColor='#000a';
   for(const dx of [-.485,.485])art('linen',dx*folio,0,folio);
   ctx.shadowBlur=0;art('worlds',0,0,1.59*folio);
   if(stage==='scale'||stage==='read')art('parallax-chart',folio*.95,0,folio*.95,.23);
   ctx.restore();
  }
 }
 function resize(){
  w=dialog.clientWidth;h=dialog.clientHeight;side=w>h*1.28;
  const d=Math.min(1.5,devicePixelRatio||1);
  canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  const right=side?78:50;
  caption.style.left=side?'59%':'4%';caption.style.right=side?'3%':'4%';
  assist.style.left=right+'%';
  size=Math.min(w*(side?.53:.98),h*(side?.79:.60),790);
  x=w*(side?.30:.5);y=h*(side?.5:.411);r=size*.304;lift=size*.285;
  drag=null;dirty=true;
 }
 function sync(){
  drag=null;stage=read();pending=0;dirty=true;
  if(!stage){close();return;}
  dialog.dataset.step=stage;value=stage==='scale'?66:0;
  head.innerHTML='Wayfarer<br>' + (['mount','turn','scope','lee'].includes(stage)?'Ridge lee':'Windward');
  text.textContent=notes[stage][0];hint.textContent=notes[stage][1];
  assist.textContent=stage==='lee'?'Fly to the windward side  ›':stage==='read'?'Keep both views  ›':'Guide my hand';
  assist.style.background=stage==='read'||stage==='lee'?'#ffe0a5':'#081628d9';
  assist.style.color=stage==='read'||stage==='lee'?'#102339':'#ffe4ac';
 }
 function submit(v){
  if(pending||closed)return;
  pending=performance.now()+2500;drag=null;
  cue(stage==='shore'||stage==='scale'?'departure-reference':'departure-fit');send(stage,v);
 }
 function settle(){
  if(stage==='turn'&&Math.abs(value-90)>8)hint.textContent=value>90?'Ease back to the gold stop.':'Keep turning to the right.';
  else if(stage==='scale'&&Math.abs(value-100)>4)hint.textContent=value>100?'A little smaller.':'A little wider. Match the blue edge.';
  else if(!['turn','scale'].includes(stage)&&value<95)hint.textContent=stage==='shade'?'Further right, past the rim.':'A little higher, to the brass seat.';
  else submit(value.toFixed(1));
  dirty=true;
 }
 function assistStep(){
  if(pending)return;
  if(stage==='lee'||stage==='read')return submit(1);
  if(stage==='shore')return submit('31,54');
  value=stage==='turn'?90:100;settle();
 }
 on(assist,'click',assistStep);
 on(exit,'click',()=>submit('back'));
 on(dialog,'cancel',e=>{e.preventDefault();submit('back');});
 on(dialog,'contextmenu',e=>e.preventDefault());
 on(window,'keydown',e=>{
  if(e.key==='Tab')return;
  e.stopImmediatePropagation();
  if((e.key==='Enter'||e.key===' ')&&e.target===exit)return;
  e.preventDefault();
  if(pending)return;
  if(e.key==='Escape')submit('back');
  else if((e.key==='Enter'||e.key===' ')&&!e.repeat)assistStep();
  else if(e.key.startsWith('Arrow')&&!['lee','read','shore'].includes(stage)){
   value=clamp(value+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(stage==='scale'?3:10),0,stage==='turn'?110:stage==='scale'?118:100);
   settle();
  }
 });
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const a=e.clientX-x,b=e.clientY-y;
  if(stage==='turn')value=clamp(Math.atan2(a,-b)*180/Math.PI,0,120);
  else if(stage==='scale')value=clamp(Math.hypot(a,b)*100/r,45,118);
  else value=clamp(drag.base+100*(stage==='shade'?(e.clientX-drag.x)/(r*1.32):(drag.y-e.clientY)/lift),0,100);
  dirty=true;
 }
 on(canvas,'pointerdown',e=>{
  if(pending||drag||e.button!==0||['read','lee'].includes(stage))return;
  const u=e.clientX-x,v=e.clientY-y;
  if((stage==='mount'||stage==='scope')&&Math.hypot(u,v-lift*(1-value/100))>size*.34)return;
  if(['turn','scale','shore','shade'].includes(stage)&&Math.hypot(u,v)>size*.455)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:value};
  canvas.setPointerCapture(e.pointerId);
 });
 on(canvas,'pointermove',move);
 on(canvas,'pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  move(e);drag=null;
  if(stage==='shore'){
   const u=50+(e.clientX-x)*50/r,v=50+(e.clientY-y)*50/r;
   if(Math.hypot(+u.toFixed(2)-31,+v.toFixed(2)-54)<=12)submit(u.toFixed(2)+','+v.toFixed(2));
   else hint.textContent='Follow the dark bay in from the left.';
  }else settle();
 });
 on(canvas,'lostpointercapture',e=>{if(drag?.id===e.pointerId){value=drag.base;drag=null;dirty=true;}});
 on(window,'resize',resize);
 function close(){
  if(closed)return;closed=true;abort.abort();dialog.close();dialog.remove();leave();
 }
 resize();sync();assist.focus({preventScroll:true});paint();
 return {id:'ridge-optics',epoch,optics:true,close,tick(dt,phase,valid){
  if(!valid||!read())return close();
  if(stage!==read())sync();
  if(pending&&performance.now()>pending){pending=0;hint.textContent='No reply yet. Try that movement again.';}
  if(dirty)paint();
 }};
}
