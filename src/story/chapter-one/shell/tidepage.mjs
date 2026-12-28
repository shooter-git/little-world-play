// The wet leaf. A local response to Nori, separate from the shared night return.
import * as T from '../../../../vendor/three.module.min.js';
import {installExplorerSkin,disposeExplorerSkin} from '../../../characters/explorer-skin.mjs';
import {blink} from '../../../characters/expedition-cast.mjs';
import {lampAssembly} from './tide-lantern.mjs';
import {hold} from '../fernwood/ink.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {TIDEPAGE,SKETCH} from './tidepage-art.mjs';

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function bind(w){
 w.sketch=(dialog,i,lines)=>{
  if(lines.length===1){lines.push('');w.paint();return}
  const reading=w.mode==='talk'&&i===1;
  dialog.querySelector('small').textContent=reading?'Field journal':'Tide cartographer';
  dialog.querySelector('#keeper-name').textContent=reading?'Outer Reef Lookout':'Nori';
  const text=dialog.querySelector('p');
  text.hidden=reading;
  if(reading)dialog.setAttribute('aria-description','A sea turtle with a blue and amber shell. The wet ink trails off the folded flipper.');
  else dialog.removeAttribute('aria-description');
  if(!i)dialog.querySelector('[data-next]').textContent='Show the sketch';
 };
 w.paint();
}

export function tidepage(kit,g,book,paper,deck,height){
 const root=new T.Group(),reader=kit.getObjectByName('explorer').clone(true);
 root.name='A night at the pier';root.visible=false;
 const actor=installExplorerSkin({root:reader}),rig=actor.rig;
 for(const o of reader.children)if(/glider|motor/.test(o.name))o.visible=false;
 root.add(reader);g.pivot.add(root);
 reader.position.set(1.03,-.019,.37);reader.rotation.y=-1.86;
 const objects=[...book.children],hinge=new T.Group(),cup=book.getObjectByName('sounder-cup');
 const porcelain=new T.MeshStandardMaterial({vertexColors:true,roughness:.33,side:T.DoubleSide});
 const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});
 const paperMat=new T.MeshBasicMaterial({map:paper,toneMapped:false,vertexColors:true,side:T.DoubleSide});
 for(const m of objects){
  m.material.dispose();
  m.material=m===cup?porcelain:m.name.startsWith('wash-')?paperMat:leather;
 }
 hinge.add(book.getObjectByName('flyleaf'),book.getObjectByName('wash-left'));
 book.add(hinge);reader.add(book);root.add(cup);
 // The rail belongs to the deck even if Nori turns to face a visitor.
 const rail=book.getObjectByName('hawser'),p=rail.geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+height(p.getX(i),p.getZ(i)));
 rail.geometry.computeBoundingSphere();
 const lamp=kit.getObjectByName('tide-lantern').clone(true),light=lampAssembly(kit);
 light.attach(lamp);lamp.scale.setScalar(.65);
 lamp.position.set(-1.92,.748+height(-1.92,-1.12),-1.12);
 deck.add(rail);rail.add(lamp);
 const aim=new T.Vector3();
 const trim=actor.trim,full=trim.geometry,skeleton=trim.skeleton,ids=full.attributes.skinIndex;
 const parts=reader.children.filter(o=>o.visible&&o!==trim&&o!==book&&!o.name.includes('-arm-'));
 const indices=[];
 for(let i=0;i<full.index.count;i+=3){
  const joint=skeleton.bones[ids.getX(full.index.getX(i))];
  if(rig.sides.some(l=>joint===l.hand||joint===l.knuckle||joint===l.tip||joint===l.thumb||joint===l.elbow))
   indices.push(full.index.getX(i),full.index.getX(i+1),full.index.getX(i+2));
 }
 const hands=full.clone().setIndex(indices);

 function detail(close){
  // Keep the reader's hat behind the insert camera.
  for(const o of parts)o.visible=!close;
  trim.geometry=close?hands:full;
 }

 function pose(w,camera,quiet){
  if(!w.sketch)bind(w);
  root.visible=true;light.update(w.time,quiet);
  const t=w.page?quiet?3:w.clock:0;
  const read=ease((t-.08)/.68),turn=ease((t-.67)/.63);
  const pause=quiet?0:Math.sin(3*w.time)*.013;
  const l=g['arm-L'],fore=g['elbow-L'];
  l.rotation.set(-.19-.08*turn+pause,0,-.105);
  fore.rotation.set(-Math.PI/2-l.rotation.x,0,0);
  g.left.fill(0);
  cup.position.set(.009,-.414,.024).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(l.quaternion).add(l.position);
  cup.rotation.y=.19;
  g['arm-R'].rotation.set(-.11,0,.143);
  g['elbow-R'].rotation.set(-.17,0,-.053);
  g.right.fill(0);g.right[0]=1;
  g.head.rotation.set(.073+.49*read,.99-.207*turn,-.063-.053*turn);
  if(g.face)g.face.morphTargetInfluences[2]=.38+.47*turn;
  rig.head.rotation.set(.19+.36*read-.26*turn,-.23+.29*read,.035);
  rig.wrap?.(rig.head.rotation.x);blink(rig.eyes,w.time,.65,quiet);
  for(const chain of rig.ties){
   chain[0].rotation.x=.24;chain[1].rotation.x=-.19;
   chain[2].rotation.x=-.08;chain[3].rotation.x=.08*turn;
  }
  hold(actor,book,.32+.15*read-.75*turn,read);
  hinge.rotation.y=(1-read)*Math.PI;
  g.pivot.updateMatrixWorld(true);
  const {side,shift}=w,a=camera.aspect,tan=Math.tan(camera.fov*Math.PI/360);
  detail(t>=1.18);
  if(t<1.18){
   const span=Math.max(.81,.99/(a*(side?.52:1))),x=.438+(side?span*a*.445:0);
   const m=g.pivot.matrixWorld;
   camera.up.set(0,1,0).transformDirection(m);
   camera.position.set(x,1.66+.55*read,.4+span/tan).applyMatrix4(m);
   camera.lookAt(aim.set(x,1.338-.09*read-(side?0:shift*span),.4).applyMatrix4(m));
  }else{
   const span=Math.max(.194,.204/(a*(side?.51:1))),x=side?span*a*.44:0;
   const m=book.matrixWorld;
   camera.up.set(0,1,0).transformDirection(m);
   camera.position.set(x,0,span/tan).applyMatrix4(m);
   camera.lookAt(aim.set(x,side?0:-.13*span,0).applyMatrix4(m));
  }
  camera.updateMatrixWorld();
 }
 return {pose,detail,actor,book,cup,root,hide(distance,day){root.visible=false;rail.visible=distance<24**2;lamp.visible=day<.48},dispose(){
  detail(false);hands.dispose();root.removeFromParent();rail.removeFromParent();disposeExplorerSkin(actor);
  lamp.getObjectByName('Tide fittings').geometry.dispose();porcelain.dispose();
  for(const m of objects)m.geometry.dispose();
  for(const part of ['Tide fittings','Tide silhouette','lantern-light'])lamp.getObjectByName(part).material.dispose();
  leather.dispose();paperMat.dispose();paper.dispose();
 }};
}
export async function openTidepage(kit,g,loader,deck,height){
 const paper=await new T.TextureLoader().loadAsync('./assets/stream/'+SKETCH+'.webp');
 paper.colorSpace=T.SRGBColorSpace;paper.flipY=false;
 try{return tidepage(kit,g,await loadSculpture(loader,TIDEPAGE,'tidepage.task'),paper,deck,height)}
 catch(e){paper.dispose();throw e}
}
