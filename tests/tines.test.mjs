import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.mjs';
import {CARILLON} from '../src/story/chapter-two/heights/carillon-art.mjs';
import {flueBreath,glideAt,setChime,moveChime,paintChime} from '../src/story/chapter-two/heights/chime.mjs';

test('The four sockets close flush and travel without crossing neighbours',async()=>{
 const read=k=>readFileSync(new URL('../assets/'+k,import.meta.url));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 for(const glb of [read('carillon.task'),gunzipSync(read('stream/'+CARILLON+'.task'))]){
  const {scene}=await loader.parseAsync(Uint8Array.from(glb).buffer,'');
  const get=k=>scene.getObjectByName('carillon-'+k);
  const pipes=get('comb'),link=get('arm'),fixed=get('phase');
  const p=new T.Vector3(),h=Object.freeze({phase:1,bypass:false});
  const a=fixed.geometry.attributes;
  for(const side of [-1,1]){
   let end=0,jaw=0;
   for(let j=0;j<a.color.count;j++){
    if(a.position.getX(j)*side<0)continue;
    const weight=1-a.color.getW(j);
    if(weight>0){
     assert(Math.abs(a.position.getX(j))>.86);
     if(weight===1)end++;else jaw++;
    }
   }
   assert(end>0&&jaw>0);
  }
  const bellows={value:0},rig={pipes,bellows},cue={breath:1000};
  for(const [t,quiet,expected]of [[990,false,0],[1420,false,.097],[1420,true,0],[1900,false,0]]){
   setChime(rig,h,null,cue,t,quiet);assert(Math.abs(bellows.value-expected)<1e-6);
  }
  for(const name of ['phase','choir']){
   const pos=get(name).geometry.attributes.position;
   // Each bore is open at the rim. Check the slit through the curved
   // front wall and the recessed, shadowed plate behind the whistle.
   for(const [x,top]of [[-.585,2.585],[-.195,2.858],[.195,2.858],[.585,2.585]]){
    let rim=0,lower=0,upper=0;
    for(let j=0;j<pos.count;j++){
     p.fromBufferAttribute(pos,j);
     const radial=Math.hypot(p.x-x,p.z+.091);
     if(radial>.19)continue;
     if(Math.abs(p.y-top)<.001){assert(radial>.146);rim++}
     if(Math.abs(p.x-x)<.094&&p.z>.05){
      if(Math.abs(p.y-top+.246)<.001)lower++;
      if(Math.abs(p.y-top+.166)<.001)upper++;
     }
    }
    assert(rim>=20&&upper&&lower,name+' missing aperture '+x);
    const probe=new T.Raycaster(new T.Vector3(x,top-.206,.5),new T.Vector3(0,0,-1));
    const mesh=get(name);mesh.material.side=T.DoubleSide;
    const hit=probe.intersectObject(mesh,false)[0];
    assert(hit&&Math.abs(hit.point.z+.007)<.002,'obstructed slot '+x);
   }
  }
  // Sight along the operating camera. At either stop every lower ferrule
  // must clear the projected rim of *every* receiver, even the next pipe.
  for(const f of [0,2]){
   setChime({pipes},h,{f},null,0,false);
   const scale=2.44/(2.44-.018-pipes.position.z);
   const axes=[-.57,-.21,.185,.57];
   for(const a of axes)for(const b of axes){
    const offset=Math.abs((a+pipes.position.x)*scale-b*2.44/(2.44-.008));
    assert(offset>.060*scale+.060*2.44/(2.44-.008),'false join at '+f+' between '+a+' and '+b+' offset '+offset);
   }
  }
  // Project the full front edges of the posts and their rivets against
  // the swept carriage, even where its widest lip crosses in front of them.
  const bars=pipes.geometry.attributes.position;
  const bounds=[-1,1].map(side=>{
   let inner=Infinity,front=-Infinity;
   for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i);
    if(p.y<.912||p.y>1.71||p.x*side<.81)continue;
    inner=Math.min(inner,p.x*side);
    front=Math.max(front,p.z);
   }
   assert(inner<.88&&front>.07);
   return {side,inner,front};
  });
  // Separate the top lip from the iron body. A single box around both
  // would add a volume of empty air at the back of the drawer.
  const sweep=[];
  for(let j=0;j<bars.count;j++){
   p.fromBufferAttribute(bars,j);
   if(Math.abs(p.x)>.625)sweep.push(p.clone());
  }
  assert(sweep.length>50);
  const collars=[-.57,-.21,.185,.57].map(x=>{
   let lip=-Infinity,top=Infinity;
   for(const obj of [pipes,fixed]){
    const pos=obj.geometry.attributes.position;
    for(let j=0;j<pos.count;j++){
     p.fromBufferAttribute(pos,j);
     if(Math.abs(p.x-x)>.125||Math.abs(p.z-.008)>.12)continue;
     if(obj===pipes)lip=Math.max(lip,p.y);
     else if(p.y>1.3)top=Math.min(top,p.y);
    }
   }
   assert(Math.abs(top-lip-1.521)<.002);
   return {x,lip,top};
  });
  for(let i=0;i<=480;i++){
   const f=i/240;
   setChime({pipes},h,{f},null,0,false);
   for(const {side,inner,front} of bounds)for(const v of sweep){
    if((v.x+pipes.position.x)*side>=inner-.001)
     assert(v.z+pipes.position.z>front+.002,'slide intersects the upright at '+f);
   }
   for(const a of collars)for(const b of collars){
    const radial=Math.hypot(a.x+pipes.position.x-b.x,.01+pipes.position.z);
    const gap=b.top-a.lip-pipes.position.y;
    assert(radial>.223||gap>-.002);
    if(a!==b&&gap<0)assert(radial>.24);
   }
   setChime({link},h,{f:f/2},null,0,false);
   p.set(0,.895,.012).applyQuaternion(link.quaternion).add(link.position);
   if(i===0||i===480)assert(p.distanceTo(new T.Vector3(i?.61:-.61,1.655,.132))<.003);
   if(i>31&&i<449)assert(p.z>.16);
  }
 }
});
test('Touch arcs, local settling, reduced motion and superseding shared state',()=>{
 const m={mode:'linkage',mount:{x:160,y:290,ppm:100},dials:[{value:1}],settle:{at:100,from:0,to:1,ms:240}};
 const g={k:'grip',origin:0,sx:20,sy:50};
 moveChime(g,{x:87,y:50},m);
 assert.equal(g.f,1);
 assert.equal(glideAt(m,220,false),.5);
 assert.equal(glideAt(m,220,true),undefined);
 assert.equal(glideAt(m,342,false),undefined);
 m.dials[0].value=0;
 assert.equal(glideAt(m,220,false),undefined);
});

test('The bellows effect has a short attack and dies away cleanly',()=>{
 for(const rate of [22050,44100,48000]){
  const samples=flueBreath(rate);
  assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert(samples.some(v=>Math.abs(v)>.1));
  assert(samples.slice(-20).every(v=>Math.abs(v)<.001));
 }
});

test('The breath starts inside each whistle and never fires on a preview',()=>{
 const m={mode:'reeds',mount:{x:200,y:320,ppm:120},dials:[{value:1}],breath:1000};
 const spots=[];
 const show=g=>paintChime({},m,1290,g,{hit(){},fade:(x,y,r,color)=>{if(color==='#fff3bf9a')spots.push([x,y])}});
 show({f:1});
 assert.equal(spots.length,0);
 show(null);
 assert.equal(spots.length,4);
 const scale=u=>120*2.44/(2.44-.083);
 for(const [i,[u,v]]of [[-.585,2.379],[-.195,2.652],[.195,2.652],[.585,2.379]].entries()){
  const [x,y]=spots[i];
  assert(Math.hypot(x-200-u*scale(u),y-320+(v-1.43)*scale(u))<1);
 }
});
