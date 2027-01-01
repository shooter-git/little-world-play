// Copperwind Cliffs, NEON p.7. Local presentation only. Flight scoring
// continues to use sailboard.mjs, including shared progress and retries.
import * as T from '../../../../vendor/three.module.min.js';
import {SWALLOW,NOTE} from '../../chapter-two/heights/swallow-art.mjs';
import {loadSculpture} from '../../../rendering/packed-sculpture.mjs';
import {WIND_LANDING,WIND_RIBBONS} from '../../../movement/sailboard.mjs';
const v=a=>new T.Vector3().fromArray(a);
const words='Run the ridge, thread all three ribbons in order, land in the wildflowers. Miss one and the meadow’s wide enough to forgive you—no shame in walking back up.';
const id='clover-flight-trail';
function readPaper(epoch,leave){
 const d=document.createElement('dialog');
 d.id='reef-winch';d.className='wind-letter';d.setAttribute('aria-label','Jun’s note');
 const text=document.createElement('p'),closeButton=document.createElement('button');
 text.textContent=words;closeButton.textContent='Back to the ridge';
 d.append(text,closeButton);
 let closed=false;
 function close(){
  if(closed)return;
  closed=true;window.removeEventListener('keydown',key,true);d.close();d.remove();
  document.body.classList.remove('at-winch');leave();
 }
 function key(e){
  if(!e.repeat&&(e.code==='KeyE'||e.code==='Escape')){e.preventDefault();e.stopPropagation();close()}
 }
 d.oncancel=e=>{e.preventDefault();close()};
 closeButton.onclick=close;
 document.body.append(d);document.body.classList.add('at-winch');d.showModal();
 window.addEventListener('keydown',key,true);
 return {epoch,id,windLetter:true,close,tick(dt,phase,valid){if(!valid)close()}};
}
// Loose brass tongue, the wooden strike and a short irregular decay.
function clapper(rate){
 const samples=new Float32Array(Math.floor(rate*.58));
 for(let i=0;i<samples.length;i++){
  const t=i/rate;
  samples[i]=(.17*Math.sin(4846*t)+.11*Math.sin(8159*t)+.086*Math.sin(12664*t)*Math.exp(-14*t))*
   (1-Math.exp(-490*t))*Math.exp(-10*t)*Math.min(1,(samples.length-i)/80);
 }
 return samples;
}
export async function loadLetters(loader,ground,site){
 const model=await loadSculpture(loader,SWALLOW,'swallow.task');
 let paper;
 try{
  paper=await new T.TextureLoader().loadAsync('./assets/stream/'+NOTE+'.webp');
  paper.colorSpace=T.SRGBColorSpace;paper.flipY=false;
  return letters(model,ground,site,paper);
 }catch(e){
  paper?.dispose();model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});throw e;
 }
}
export function letters(model,ground,site,paper){
 const art=new T.Group(),post=new T.Group(),cloth=[],blooms=[];
 const part=key=>model.getObjectByName('ridge-'+key);
 const base=v(site.normal),course=v(WIND_RIBBONS[2].position).sub(v(site.position));
 function frame(up,origin){
  const z=course.clone().projectOnPlane(up).normalize().negate();
  return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up,z),up,z).setPosition(origin);
 }
 // Keep both rails and the curled sheet out of the launch lane. The
 // waypoint, action and launch normal still belong to the original site.
 const bank=v([-1.64,0,0]).applyMatrix4(frame(base,v(ground.sample(site.normal).position))).normalize();
 const fence=frame(bank,v(ground.sample(bank.toArray()).position));
 art.name='Wind letters';post.matrix.copy(fence);post.matrixAutoUpdate=false;art.add(post);
 const all=new Set(),materials=new Set();
 for(const m of model.children){all.add(m.geometry);materials.add(m.material)}
 const shared=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
 const map=new T.MeshBasicMaterial({map:paper,vertexColors:true,toneMapped:false,side:T.DoubleSide});
 materials.add(shared);materials.add(map);
 const near=part('fence'),far=part('fence-hill'),note=part('letter');
 // Hold the sheet up to the light from behind. Keep the ink on its front.
 map.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(!gl_FrontFacing)diffuseColor.rgb=vec3(.92,.79,.53);
  `);
 };
 near.material=far.material=shared;note.material=map;near.castShadow=true;
 near.receiveShadow=far.receiveShadow=true;post.add(near,far,note);
 for(const k of ['swallow','swallow-hill']){
  const g=part(k).geometry;g.computeBoundingSphere();g.boundingSphere.radius+=1.8;
 }
 const clock={value:0},amount={value:0};
 for(const [i,r] of WIND_RIBBONS.entries()){
  const mat=shared.clone(),up=v(r.normal),origin=v(r.position);
  const m=frame(up,origin),side=i===1?-1:1;
  // Leave the entire central lane clear for both wing tips. The
  // free hem points down-course rather than back at the approach.
  const obj=new T.Mesh(part('swallow').geometry,mat);
  obj.name='Cliff swallow '+(i+1);
  obj.position.set(4.95*side,i===2?-1.82:0,0).applyMatrix4(m);obj.quaternion.setFromRotationMatrix(m);
  art.add(obj);
  const phase={value:i*2.37},caught={value:0},spring={value:0};
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{seaClock:clock,breeze:amount,start:phase,threaded:caught,pluck:spring});
   s.vertexShader='uniform float seaClock,breeze,start,threaded,pluck;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float tip=smoothstep(0.,5.4,2.02-position.y);
    float beat=seaClock*4.3+start;
    transformed.x+=tip*breeze*(.52*sin(beat+position.y*1.38)+.18*cos(beat*1.5+position.y*2.1));
    transformed.z+=tip*breeze*(.87*cos(beat+position.y*1.79)+.15*sin(3.*position.x+beat));
    transformed.y+=breeze*(.16*sin(beat*.57)+tip*.19*sin(beat+position.y)+pluck*.54);
    transformed.x+=breeze*position.y*.036*sin(beat*.62);
    #ifdef USE_COLOR
     if(color.r>.54 && color.g<.17)vColor.rgb=mix(vColor.rgb,vec3(.022,.63,.5),threaded);
     vColor.rgb+=vec3(.36,.25,.12)*pluck;
    #endif
   `);
  };
  materials.add(mat);cloth.push({obj,origin,caught,spring,side});
 }
 const seed=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 let state=31391;
 const centre=v(ground.sample(WIND_LANDING).position),field=frame(v(WIND_LANDING),centre);
 const foot={value:new T.Vector3()},eyeLine={value:new T.Vector3()};
 const plant=shared.clone();materials.add(plant);
 plant.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{seaClock:clock,breeze:amount,foot,eyeLine});
  s.vertexShader='uniform vec3 foot,eyeLine; uniform float seaClock,breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float stem=max(0.,position.y);
   // Hinge each plant at the root. Ease the foreground out of the
   // chase camera's line of sight during the roll, even on a slope.
   vec3 delta=instanceMatrix[3].xyz-foot;
   vec3 axis=normalize(instanceMatrix[1].xyz);
   float h=dot(delta,axis);
   vec3 radial=delta-axis*h;
   vec3 toLens=eyeLine-dot(eyeLine,axis)*axis;
   float along=clamp(dot(radial,toLens)/max(dot(toLens,toLens),.01),0.,.44);
   float gap=length(radial-along*toLens);
   float lean=(1.-smoothstep(.48,1.65,gap))*(1.-smoothstep(1.9,3.7,abs(h)))*1.17;
   vec3 local=radial*mat3(instanceMatrix);
   vec2 lateral=local.xz*inversesqrt(max(.002,dot(local.xz,local.xz)));
   transformed.xz+=lateral*stem*sin(lean);
   transformed.y-=stem*(1.-cos(lean));
   float sway=seaClock*2.8+dot(instanceMatrix[3].xyz,vec3(.72,.67,.27));
   transformed.x+=max(0.,transformed.y)*stem*(.13*sin(sway)+.045*sin(sway*2.2))*breeze;
  `);
 };
 // Scatter in winding drifts and keep a deliberately sparse central runout.
 // The root of every clump rests on the rendered triangle, even on the curved ridge.
 const points=[];
 for(let j=0;j<282;j++){
  const a=seed()*6.283185,t=j%4===0?Math.sqrt(seed())*10:6.4+seed()*6.5+1.58*Math.sin(3*a);
  const n=new T.Vector3(Math.cos(a)*t,0,Math.sin(a)*t*.87).applyMatrix4(field).normalize();
  const k=.85+.5*seed(),mat=ground.matrix(n.toArray(),seed()*6.283,k,null,false,.02);
  points.push({mat,tone:new T.Color().setRGB(.84+.32*seed(),.78+.34*seed(),.62+.51*seed())});
 }
 // Inner and outer LOD use the same root distribution. No floating circle on slopes.
 for(const key of ['bloom','bloom-hill']){
  const batch=new T.InstancedMesh(part(key).geometry,plant,points.length);
  batch.name='Meadowsweet '+key;
  batch.receiveShadow=true;
  for(const [j,{mat,tone}] of points.entries()){batch.setMatrixAt(j,mat);batch.setColorAt(j,tone)}
  batch.computeBoundingSphere();batch.boundingSphere.radius+=.5;
  blooms.push(batch);art.add(batch);
 }
 const petals=new T.InstancedMesh(part('petal').geometry,shared,38);
 const puff=new T.Matrix4(),burst=new T.Matrix4(),at=new T.Vector3(),rotation=new T.Quaternion();
 const unit=new T.Vector3(),angles=new T.Euler(),tint=new T.Color();
 petals.name='Poppy lift';petals.visible=false;petals.frustumCulled=false;art.add(petals);
 const seeds=Array.from({length:petals.count},(_,j)=>{
  petals.setColorAt(j,tint.set(j%3?'#fffbe1':'#ff472e'));
  const a=seed()*Math.PI*2,r=.42+seed()*1.77,delay=seed()*.21;
  return {a,r,delay,spin:(j%2?-1:1)*(3.8+seed()*3),scale:.64+.64*seed(),
   height:.46+seed()*.84,life:.72+.30*seed(),x:Math.cos(a)*r,z:Math.sin(a)*r};
 });
 let last=-1,epoch,remember=-1,detailed=false,landed=false,lift=-10;
 function scatter(t){
  for(let i=0;i<seeds.length;i++){
   const {a,x,z,delay,height,spin,life,scale}=seeds[i];
   const b=Math.max(0,Math.min(1,(t-delay)/life));
   // Fast push from the disturbed stems, then settle in the same breeze.
   const rise=4*b*(1-b),fan=.13+.87*b*(2-b),twist=a+b*spin;
   at.set(x*fan+b*b*.65+.14*rise*Math.sin(twist),
    .14+rise*(height+.13*Math.cos(twist)),z*fan-b*.38+.12*rise*Math.cos(twist));
   rotation.setFromEuler(angles.set(twist,4*b-a,twist*.62));
   unit.setScalar(scale*Math.min(1,b*7,(1-b)*3));
   petals.setMatrixAt(i,puff.compose(at,rotation,unit).premultiply(burst));
  }
  petals.instanceMatrix.needsUpdate=true;
 }
 const close=part('swallow').geometry,distant=part('swallow-hill').geometry;

 const wind=v([0,0,0]),lens=v([0,0,0]),tip=v([0,0,0]);
 function set(sim,pos,eye,t,quiet,profile,mapBlend,reel,knock){
  const reading=!!reel?.windLetter,small=profile==='performance';
  const data=sim.chapterOne,mask=data?.ribbons||0,ready=sim.quests.clover===4;
  if(epoch!==sim.epoch||mask<last){epoch=sim.epoch;last=-1;remember=-1;lift=-10}
  art.visible=mapBlend<.35;
  amount.value=quiet?0:1;clock.value=t;
  const d=wind.setFromMatrixPosition(fence).distanceToSquared(pos);
  post.visible=d<90**2;
  near.visible=reading||d<(near.visible?22:18)**2;far.visible=!near.visible;
  note.visible=near.visible;
  for(let i=0;i<3;i++){
   const {obj,origin,caught,spring}=cloth[i],bit=1<<i,done=!!(mask&bit);
   obj.visible=ready&&!data?.landed&&!reading&&pos.distanceToSquared(origin)<150**2;
   if(done&&last>=0&&!(last&bit)&&obj.visible&&art.visible&&pos.distanceToSquared(origin)<16**2){
    remember=t;
    if(!reel)knock?.(clapper,.9+i*.105,'swallow-clapper');
   }
   const age=t-remember;
   spring.value=!quiet&&done&&mask<(bit<<1)&&remember>=0&&age>=0&&age<.6?Math.sin(age*5.236):0;
   caught.value=done?1:0;
   obj.geometry=eye.distanceToSquared(origin)>(small?29:40)**2?distant:close;
  }
  if(data?.landed&&!landed&&last>=0&&ready&&!quiet&&pos.distanceToSquared(centre)<20**2){
   const normal=wind.copy(pos).normalize().toArray();
   burst.copy(ground.matrix(normal,0,1,null,true,0));lift=t;
  }
  landed=!!data?.landed;
  petals.visible=art.visible&&!quiet&&!reel&&t>=lift&&t-lift<1.25;
  if(petals.visible)scatter(t-lift);
  last=mask;
  const f=centre.distanceToSquared(pos);
  foot.value.copy(pos);eyeLine.value.subVectors(eye,pos);
  detailed=f<(detailed?19:15)**2;
  for(let i=0;i<2;i++){
   const batch=blooms[i];
   batch.visible=ready&&!reading&&f<130**2&&i===(detailed?0:1);
   batch.count=small?(detailed?134:202):detailed?226:282;
  }
 }
 function camera(c){
  const f=Math.tan(c.fov*Math.PI/360);
  const dist=Math.max(.558/c.aspect,c.aspect>1.9?.603:.744)/f;
  lens.set(.31,1.26,dist+.08);tip.set(.31,1.26,.07);
  c.position.copy(lens.applyMatrix4(fence));c.up.set(0,1,0).transformDirection(fence);
  c.lookAt(tip.applyMatrix4(fence));c.updateMatrixWorld();
 }
 return {art,set,camera,open:readPaper,dispose(){
  art.removeFromParent();petals.dispose();for(const b of blooms)b.dispose();
  for(const g of all)g.dispose();for(const m of materials)m.dispose();paper?.dispose();
 }};
}
