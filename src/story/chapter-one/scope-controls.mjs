import {CHART_DISTANCE} from '../../world/celestial-model.mjs';
import {tangentBasis,normalize} from '../../world/world-data.mjs';
// Use the same screen-space basis as projectStar, not terrain compass axes.
export function panScope(view,x,y){const {right,forward}=tangentBasis(view.centre,[0,1,0]),amount=.0025/view.zoom;return {...view,centre:normalize(view.centre.map((v,i)=>v+amount*(right[i]*x+forward[i]*y)))};}
export function centreScope(pattern,observer=[0,0,0],time=0){return {id:pattern.id,centre:normalize(pattern.centre.map((v,i)=>v*CHART_DISTANCE-observer[i])),zoom:2};}
