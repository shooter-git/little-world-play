import {Mesh,MeshStandardMaterial,MeshBasicMaterial,BufferGeometry,Float32BufferAttribute,DoubleSide,Color} from '../../vendor/three.module.min.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.mjs';
import {loadSculpture} from '../rendering/packed-sculpture.mjs';
import {YOKE} from '../story/chapter-one/ember/yoke-art.mjs';

// Integrate the painted blade profile over one revolution. Radius and
// angular coverage follow the two wooden blades, down to the brass tips.
// This avoids the backwards wagon-wheel effect on a 30 Hz screen.
function exposure(){
 const xyz=[],rgba=[],index=[],c=new Color();
 const bands=[
  [.101,0x6b3527,.29],[.156,0x81412a,.24],[.26,0xc57945,.21],
  [.429,0xc9622d,.15],[.44,0xffdf91,.20],[.459,0xffe6a3,.17],
  [.468,0xc25b32,.14],[.507,0xbd5a2d,.133],[.516,0xffe499,.186],
  [.55,0xffeca5,.15],[.574,0xffd380,.08],[.581,0xffdb99,0]
 ];
 for(let j=0;j<bands.length;j++){
  const [r,color,alpha]=bands[j];c.setHex(color);
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32;
   xyz.push(r*Math.cos(a),r*Math.sin(a),0);
   rgba.push(c.r,c.g,c.b,alpha);
   if(j){
    const b=j*64+i,d=j*64+(i+1)%64;
    index.push(b-64,b,d,d,b-64,d-64);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new Float32BufferAttribute(rgba,4));
 g.setIndex(index);return g;
}

// The two Blender rotor meshes begin with a separate pair of sweeps.
// Keep the hub and its ten inlays. Never mutate another explorer's mesh.
function hub(g){
 const skip=g.index.count===4884?1416:g.index.count===1158?408:0;
 if(!skip)return;
 const copy=g.clone();copy.setDrawRange(skip,g.index.count-skip);return copy;
}

export async function loadRotors(loader){
 const art=(await loadSculpture(loader,YOKE,'yoke.task')).children;
 const part=name=>art.find(m=>m.name===name).geometry;
 const petals=part('petals').rotateZ(.4),bolt=part('fastener').rotateZ(.36).translate(.105,0,0);
 const body=mergeGeometries([part('clamp'),petals,bolt]);
 const gem=part('prism').rotateZ(.4);
 for(const m of art){m.material.dispose();if(m.geometry!==gem)m.geometry.dispose()}
 const metal=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,metalness:.19,roughness:.52});
 const ring=exposure(),hubs=new Map();
 const wash=new MeshBasicMaterial({transparent:true,side:DoubleSide,vertexColors:true,depthWrite:false});
 wash.forceSinglePass=true;
 const fixtures=new Map();
 function fit(actor){
  const bell=new Mesh(body,metal);
  bell.name='Flight cell';bell.position.set(-.645,1.25,-.899);
  const glow=new MeshBasicMaterial({vertexColors:true});
  const cell=new Mesh(gem,glow);bell.add(cell);actor.motor.add(bell);
  const blades=[];
  for(const part of actor.canopyRig?.parts||[]){
   if(!part.name.startsWith('Sunspindle-rotor'))continue;
   const g=part.geometry;
   if(!hubs.has(g))hubs.set(g,hub(g));
   if(hubs.get(g))blades.push({part,full:g,centre:hubs.get(g)});
  }
  const film=new Mesh(ring,wash);
  film.name='Swept enamel';film.visible=false;
  actor.propeller.add(film);
  const state={bell,glow,blades,film,fast:false};
  fixtures.set(actor,state);
  return state;
 }
 return {
  update(actor){
   const m=actor.flightMotion;
   const f=fixtures.get(actor)||(m.gear===2&&m.active&&actor.propeller?fit(actor):null);
   if(!f)return;
   f.bell.visible=!actor.distantWing;
   f.glow.color.setScalar(.24+1.17*Math.max(0,Math.min(1,(m.propSpeed-17)/62)));
   const fast=m.active&&m.gear===2&&m.propSpeed>(f.fast?26:35)&&actor.propBlur.visible;
   if(f.fast!==fast){
    f.fast=fast;
    for(const b of f.blades)b.part.geometry=fast?b.centre:b.full;
   }
   f.film.visible=fast;
   if(fast)actor.propBlur.visible=false;
  },
  remove(actor){
   const f=fixtures.get(actor);if(!f)return;
   f.bell.removeFromParent();f.film.removeFromParent();f.glow.dispose();
   for(const b of f.blades)b.part.geometry=b.full;
   fixtures.delete(actor);
  },
  dispose(){
   for(const actor of fixtures.keys())this.remove(actor);
   for(const g of hubs.values())g?.dispose();
   for(const x of [ring,wash,metal,body,gem])x.dispose();
  }
 };
}
