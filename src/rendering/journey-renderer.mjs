import {createRenderer as createAven} from './render.mjs';
// Keep the off-world renderer out of first play, including the title preview.
// Acquire it during the same held transition as its models and sky.
async function createFlightView(...args){
 const flight=await import('../story/chapter-three/flight/departure-flight-view.mjs');
 return flight.createFlightView(...args);
}
import {departureActive} from '../story/chapter-three/departure.mjs';
// Dispose the old detailed world before admitting the next. Authority holds the
// explorer until loading succeeds; a rejected load cannot advance an unseen flight.
export async function createRenderer(canvas,world,options={}){
 let current=await createAven(canvas,world,options),mode='aven',loading=null,disposed=false,error=null,desired='aven',departing=false;
 const notify=(ready,err)=>options.onJourneyReady?.(ready,err);
 async function change(next){if(loading||disposed)return;mode=next;notify(false);current?.dispose();current=null;error=null;
  loading=(next==='flight'?createFlightView:createAven)(canvas,world,options).then(view=>{if(disposed){view.dispose();return;}current=view;current.resize();notify(true);}).catch(e=>{error=e;notify(false,e);}).finally(()=>loading=null);
 }
 const api={update(sim,id,dt,camera){departing=departureActive(sim,id);desired=departing&&sim.departure.flight.players[id]?.world!=='little-world'?'flight':'aven';if(mode!==desired&&!loading)void change(desired);if(current&&mode===desired)current.update(sim,id,dt,camera);},retry(){if(!loading)void change(desired);},dispose(){disposed=true;current?.dispose();},get ready(){return !!current&&!loading&&(!departing||mode!=='aven'||current.stats().departure.fleet.ships>0);},get error(){return error;},stats:()=>({...current?.stats(),streaming:{mode,desired,loading:!!loading,error:error?.message||null}})};
 for(const method of ['schoolStatus','retrySchool','stageFarewell','resize','sampleQuality','resetQuality','setQuality','renderSurveyLens','renderCelestialLens','releaseCelestialLens'])api[method]=(...args)=>current?.[method]?.(...args);
 api.getForward=(n,steering)=>current?.getForward(n,steering)||[0,0,1];api.getQuality=()=>current?.getQuality()||{mode:'balanced'};api.getCameraState=()=>current?.getCameraState()||{};api.getOrbitYaw=()=>current?.getOrbitYaw()||0;api.celestialLensStats=()=>current?.celestialLensStats?.();api.celestialState=()=>current?.celestialState?.();return api;
}
