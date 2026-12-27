// One small occupancy grid per visit. Coverage is measured in map space,
// never by pointer travel, so repeated strokes and resizing cannot fill it.
const cols=42,rows=28,total=cols*rows;
export function sheet(w,h){
 const width=Math.min(820,w*.988,h*1.38),height=width/1.5;
 return {left:(w-width)/2,top:(h-height)/2,width,height};
}
export function paper(){
 return {cells:new Uint8Array(total),count:0,landmarks:0,ready:false,strokes:[],dirty:true};
}
export function stroke(a,from,to,box){
 const {width,height,left,top}=box;
 const x0=(from.x-left)/width,y0=(from.y-top)/height,x1=(to.x-left)/width,y1=(to.y-top)/height;
 const dx=x1-x0,dy=(y1-y0)/1.5;
 const len=dx*dx+dy*dy;
 if(!len||!Number.isFinite(len)||a.ready)return false;
 const before=a.count;
 let features=0;
 for(let j=0,i=0;j<rows;j++)for(let k=0;k<cols;k++,i++){
  const x=(k+.5)/cols,y=(j+.5)/rows;
  if(x<.08||x>.92||y<.1||y>.9)continue;
  const ox=x-x0,oy=(y-y0)/1.5;
  const f=Math.min(1,Math.max(0,(ox*dx+oy*dy)/len));
  if(!a.cells[i]&&(ox-dx*f)**2+(oy-dy*f)**2<.009){
   a.cells[i]=1;a.count++;
  }
  if(a.cells[i]){
   if(x>.18&&x<.28&&y>.64&&y<.74)features|=1;
   if(x>.45&&x<.54&&y>.39&&y<.51)features|=2;
   if(x>.63&&x<.72&&y>.22&&y<.33)features|=4;
  }
 }
 if(before===a.count)return false;
 a.landmarks=features;a.ready=a.count>=492&&features===7;
 a.strokes.push([x0,y0,x1,y1]);a.dirty=true;
 return true;
}
export function charcoalStatus(a){
 if(a.ready)return 'Three stones and a sheltered inlet. The route is clear.';
 if(a.count===0)return 'Find the three stones in Rowan’s sketch.';
 if(!(a.landmarks&1))return 'Try the lower left, near the crossing.';
 if(!(a.landmarks&2))return 'Follow the reef through the middle.';
 if(!(a.landmarks&4))return 'Trace the inlet at the upper right.';
 return 'Shade the gaps around the reef.';
}
function buffer(){
 const b=document.createElement('canvas');b.width=900;b.height=600;
 return b;
}
export function drawRubbing(c,m,w,h,g,image){
 const a=m.sheet,{left,top,width,height}=sheet(w,h);
 const paper=image('sounding/board'),stick=image('sounding/willow'),map=image('whisperfall-route-rubbing');
 c.save();c.translate(left,top);c.scale(width/900,height/600);
 c.shadowColor='#100d08b5';c.shadowBlur=16;c.shadowOffsetY=9;
 if(paper)c.drawImage(paper,0,0,900,600);
 else {c.fillStyle='#dfbf94';c.fillRect(0,0,900,600)}
 c.shadowBlur=c.shadowOffsetY=0;
 if(map){
  if(!a.surface)a.surface=buffer();
  if(a.dirty){
   const b=a.surface.getContext('2d');
   b.clearRect(0,0,900,600);b.save();
   b.lineCap='round';
   if(a.ready||m.copied)b.fillRect(0,0,900,600);
   else for(const [x,y,u,v] of a.strokes){
    b.strokeStyle='#100f09';b.beginPath();b.moveTo(x*900,y*600);b.lineTo(u*900,v*600);
    for(const wd of [187,173,151,127]){b.lineWidth=wd;b.globalAlpha=wd>160?.19:.88;b.stroke()}
   }
   b.globalAlpha=1;b.globalCompositeOperation='source-in';b.drawImage(map,63,52,774,488);b.restore();
   a.dirty=false;
  }
  c.save();c.globalCompositeOperation='multiply';
  c.globalAlpha=m.lit?.16:.035;c.drawImage(map,63,52,774,488);
  c.globalAlpha=m.lit||m.copied?.98:.22;c.drawImage(a.surface,0,0);c.restore();
 }
 if(stick&&!m.copied&&!a.ready){
  const x=g?(g.x-left)*900/width:575,y=g?(g.y-top)*600/height:447;
  if(g&&m.lit){
   for(let n=0;n<17;n++){
    c.fillStyle=n%2?'#311509a0':'#5a452ab0';
    c.fillRect(x+Math.sin(n*19)*n*4,y+Math.cos(n*14)*n*3,2+n%3,2);
   }
  }
  c.translate(x,y);c.rotate(g?-.76:-.25);c.scale(-1,1);
  c.shadowColor='#22090895';c.shadowBlur=5;c.shadowOffsetY=6;
  c.drawImage(stick,-9,-24,289,50);
 }
 c.restore();
}
