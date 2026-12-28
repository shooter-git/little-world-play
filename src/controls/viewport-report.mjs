import {GAME_RELEASE} from '../../public/release.mjs';
import {VIEWPORT_REVISION} from './viewport.mjs';

// Explicit, local-only troubleshooting. Never include invitation keys, query
// strings, player IDs, saved progress or storage contents in the copied report.
export function viewportReport(win=window,doc=document){
 const root=doc.documentElement,canvas=doc.getElementById('world');
 const css=win.getComputedStyle(root),probe=doc.querySelector('[data-viewport-probe]');
 const round=n=>Number.isFinite(n)?Math.round(n*100)/100:null;
 const bounds=e=>{if(!e)return null;const r=e.getBoundingClientRect();return Object.fromEntries(['x','y','width','height','bottom'].map(k=>[k,round(r[k])]));};
 const canvasStyle=canvas?win.getComputedStyle(canvas):null;
 const vv=win.visualViewport;
 return {
  check:'Little World display check 3',release:GAME_RELEASE,viewportCode:VIEWPORT_REVISION,
  route:win.location.pathname,
  installed:win.navigator.standalone===true||win.matchMedia('(display-mode: standalone)').matches,
  iphone:/iPhone|iPod/.test(win.navigator.userAgent),
  ios:win.navigator.userAgent.match(/(?:CPU (?:iPhone )?OS|iPhone OS) ([\d_]+)/)?.[1]??null,
  portrait:win.matchMedia('(orientation: portrait)').matches,
  screen:{width:win.screen.width,height:win.screen.height,availableHeight:win.screen.availHeight},
  window:{width:win.innerWidth,height:win.innerHeight,pixelRatio:win.devicePixelRatio},
  visual:vv?Object.fromEntries(['width','height','offsetTop','offsetLeft','pageTop','scale'].map(k=>[k,round(vv[k])])):null,
  viewportProbe:bounds(probe),
  safe:probe?{top:win.getComputedStyle(probe).paddingTop,bottom:win.getComputedStyle(probe).paddingBottom}:null,
  correction:css.getPropertyValue('--standalone-height').trim()||'none',
  document:bounds(root),body:bounds(doc.body),world:bounds(canvas),hud:bounds(doc.getElementById('hud')),
  worldStyle:canvasStyle?{height:canvasStyle.height,position:canvasStyle.position,transform:canvasStyle.transform}:null,
  buffer:canvas?{width:canvas.width,height:canvas.height}:null,
  scroll:{x:win.scrollX,y:win.scrollY},
 };
}

export function displayCheckMarkup(){return '<button class="panel-back" data-do="settings">← Sound & display</button><p>This checks the loaded game version and screen dimensions. Copy the report into our conversation so we can diagnose the bottom strip.</p><label for="display-report">Display report</label><textarea id="display-report" class="share-link" rows="11" readonly spellcheck="false" aria-label="Display report"></textarea><div class="invite-actions"><button data-do="copy-display" class="primary">Copy report</button></div><p id="display-feedback" role="status">This report stays on your device until you copy it. It contains no invite keys or saved progress.</p>';}
