import {AVEN_RADIUS as R} from '../world/planet-physics.mjs';
import {normalize,sub,scale,dot,tangentBasis} from '../world/world-data.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function clampMapDistance(value){return clamp(Number.isFinite(value)?value:R*3.15,R+82,Math.max(3600,R*12));}
export function fitMapDistance(width,height){const aspect=Math.max(.2,(width||1)/(height||1)),halfFov=Math.atan(Math.tan(55*Math.PI/360)*Math.min(1,aspect));return clampMapDistance((R+52)/Math.sin(halfFov)*1.18);}
export function adjustCamera(camera,dx=0,dy=0,dz=0){
 if(![dx,dy,dz].every(Number.isFinite))return;
 if(camera.map){camera.mapYaw-=dx;camera.mapPitch=clamp(camera.mapPitch+dy,-1.45,1.45);camera.mapDistance=clampMapDistance((camera.mapDistance||R*3.15)*Math.exp(dz*.045));}
 else{if(!camera.follow)camera.yaw-=dx;camera.pitch=clamp(camera.pitch+dy,.08,1.25);camera.distance=clamp(camera.distance+dz,5,32);}
}
export function inputAvailability({launched,panelOpen,confirmOpen,hidden,stale,map}){
 const unavailable=!launched||panelOpen||confirmOpen||hidden||stale;
 return {blocked:!!(unavailable||map),allowLook:!!(map&&!unavailable)};
}

// Reserve the centre of the view for the sailing line. A fixed 23°
// yaw places a distant target completely off a portrait display.
export function sailFollowAngle(aspect,bank){
 const halfWidth=Math.atan(aspect*Math.tan(55*Math.PI/360));
 return Math.min(.40,.31*halfWidth)*(1+.325*clamp(bank,-.35,.35));
}

export function groundCameraForward(normal,freeForward,heading,follow){
 const n=normalize(normal),candidate=follow&&Array.isArray(heading)&&heading.every(Number.isFinite)?heading:freeForward;
 const projected=sub(candidate,scale(n,dot(candidate,n)));
 return Math.hypot(...projected)>1e-6?normalize(projected):tangentBasis(n).forward;
}

// Shorten the orbit boom at the water boundary, preserving the viewing angle.
// The inset also keeps the near plane below the trough of the small waves.
export function clipCameraToWater(position,target,radius){
 if(Math.hypot(...position)<=radius)return [...position];
 const origin=Math.hypot(...target)<radius?target:scale(normalize(target),radius-.05);
 const delta=sub(position,origin),a=dot(delta,delta),b=dot(origin,delta),c=dot(origin,origin)-radius*radius;
 if(a<1e-12)return scale(normalize(position),radius);
 const t=clamp((-b+Math.sqrt(Math.max(0,b*b-a*c)))/a,0,1);
 return origin.map((v,i)=>v+delta[i]*t);
}

// Ease toward a flatter view in very shallow water instead of zooming into the hero.
export function diveOrbitPitch(pitch,targetRadius,waterRadius){
 const minimumBoom=7,sine=(waterRadius*waterRadius-targetRadius*targetRadius-minimumBoom*minimumBoom)/(2*targetRadius*minimumBoom);
 return Math.min(pitch,Math.asin(clamp(sine,-1,1)));
}

// Limit tangential travel of the end of the boom. Interpolating straight
// through a 180° reversal would drive the camera straight through the body.
export function followBearing(turn,previous,wanted,up,range,dt){
 const c=clamp(previous.dot(wanted),-1,1);
 const maxStep=Math.min(3.8,11/Math.max(5,range))*dt;
 if(c>=Math.cos(maxStep))return;
 const sin=turn.crossVectors(previous,wanted).dot(up);
 const sign=c<-.99999?1:Math.sign(sin)||1;
 wanted.copy(previous).applyAxisAngle(up,sign*maxStep);
}

// The explorer swims head first. The standing pivot trails the mouth by
// 1.5 m. Frame the stroke halfway to the face without steering the camera
// or changing the requested orbit distance in a following view.
export function frameSwimmer(target,side,up,forward,player,aspect,diving){
 if(!diving&&player.mode!=='swim')return;
 const h=player.heading;
 if(!Array.isArray(h)||h.length!==3||!h.every(Number.isFinite))return;
 side.crossVectors(up,forward);
 const across=side.x*h[0]+side.y*h[1]+side.z*h[2];
 const amount=.58+.24*clamp((1-aspect)/.48,0,1);
 target.addScaledVector(side,amount*across).addScaledVector(up,diving?-.48:-.68);
}

function smooth(t){const q=clamp(t,0,1);return q*q*(3-2*q)}

// Ease over the diver's shoulder on the face of the inscribed stone.
// Shift the boom before collision resolution. Leave the travel bearing,
// the simulation and the user's orbit alone. All vectors are world-space.
export function glimpseRest(target,eye,up,forward,anchor,side,aspect){
 const dx=anchor.x-target.x,dy=anchor.y-target.y,dz=anchor.z-target.z;
 const d2=dx*dx+dy*dy+dz*dz;
 if(d2>81)return false;
 const ahead=forward.x*dx+forward.y*dy+forward.z*dz;
 if(ahead<=0)return false;
 const near=smooth((81-d2)/59)*smooth(ahead/1.5);
 side.crossVectors(up,forward);
 const lateral=side.x*dx+side.y*dy+side.z*dz;
 const weight=near*smooth((1.52-Math.abs(lateral))/1.24);
 if(!weight)return false;
 const narrow=clamp((1-aspect)*2,0,1);
 eye.addScaledVector(side,weight*(3.18-.14*narrow)).addScaledVector(up,weight*1.26);
 target.addScaledVector(side,weight*(.83+.25*narrow));
 return true;
}

// The light hangs at the diver's left hand. Watch from that side when
// swimming into the school. The player keeps the original travel bearing.
export function frameShoal(target,eye,up,forward,centre,side,aspect,distance,pitch){
 const x=centre.x-target.x,y=centre.y-target.y,z=centre.z-target.z;
 const r2=x*x+y*y+z*z;
 if(r2>49||pitch>.66||distance>16)return false;
 const along=x*forward.x+y*forward.y+z*forward.z;
 const height=x*up.x+y*up.y+z*up.z;
 side.crossVectors(up,forward);
 const lateral=x*side.x+y*side.y+z*side.z;
 const w=smooth((49-r2)/37)*smooth((along+1.45)/2.5)*smooth((2.35-Math.abs(lateral))/1.64)*
  smooth((1.95-Math.abs(height))/1.28)*smooth((.66-pitch)/.29)*smooth((16-distance)/6);
 if(!w)return false;
 const narrow=clamp((1-aspect)*2,0,1);
 const reach=w*(.92-.33*narrow);
 const turn=-.58*w;
 eye.sub(target).applyAxisAngle(up,turn).add(target);
 target.addScaledVector(side,reach).addScaledVector(up,.31*w).addScaledVector(forward,.38*w);
 eye.addScaledVector(side,reach).addScaledVector(up,.24*w).addScaledVector(forward,.84*w);
 return true;
}
