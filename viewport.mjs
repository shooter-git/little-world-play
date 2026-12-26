// iOS standalone + black-translucent can exclude the status bar from *all*
// viewport units even though the page origin is drawn behind that status bar.
// Use screen dimensions only for a full-width installed window whose missing
// height matches its measured safe areas. User-agent device names are unreliable.
// Browser tabs and ordinary window/keyboard height differences keep dynamic units.
export const VIEWPORT_REVISION='standalone-safe-area-3';
export function standaloneHeight({standalone,width,screenWidth,screenHeight,height,safeTop=0,safeBottom=0,scale=1,editing=false}) {
 if(!standalone||editing||Math.abs(scale-1)>.01)return null;
 if(![width,screenWidth,screenHeight,height,safeTop,safeBottom,scale].every(Number.isFinite))return null;
 if(Math.min(width,screenWidth,screenHeight,height)<=0)return null;
 const sides=[Math.min(screenWidth,screenHeight),Math.max(screenWidth,screenHeight)];
 const orientation=sides.findIndex(side=>Math.abs(width-side)<=2);
 if(orientation<0)return null; // Do not enlarge a window or an unsettled rotation.
 const fullHeight=sides[1-orientation],gap=fullHeight-height;
 if(gap<0)return null;
 if(gap>0&&![safeTop,safeBottom,safeTop+safeBottom].some(inset=>inset>0&&Math.abs(gap-inset)<=2))return null;
 return fullHeight;
}

export function installViewportSizing(win=window,doc=document) {
 const root=doc.documentElement;
 const probe=doc.createElement('div');
 probe.setAttribute('aria-hidden','true');probe.dataset.viewportProbe='';
 probe.style.cssText='position:fixed;top:0;left:0;width:0;height:100vh;height:100dvh;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;visibility:hidden;pointer-events:none';
 doc.body.append(probe);
 const standalone=win.matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
 const update=()=>{
  const style=win.getComputedStyle(probe),active=doc.activeElement;
  const height=standaloneHeight({
   standalone:win.navigator.standalone===true||standalone.matches,
   width:win.innerWidth,screenWidth:win.screen.width,screenHeight:win.screen.height,
   height:probe.getBoundingClientRect().height,
   safeTop:parseFloat(style.paddingTop)||0,safeBottom:parseFloat(style.paddingBottom)||0,
   scale:win.visualViewport?.scale??1,
   editing:!!active?.matches('input:not([readonly]):not([disabled]):not([type=range]):not([type=checkbox]):not([type=button]):not([type=submit]),textarea:not([readonly]):not([disabled]),[contenteditable=true]'),
  });
  if(height!==null)root.style.setProperty('--standalone-height',`${height}px`);
  else root.style.removeProperty('--standalone-height');
 };
 update();
 win.addEventListener('resize',update);win.addEventListener('orientationchange',update);
 win.addEventListener('pageshow',update);win.visualViewport?.addEventListener('resize',update);
 standalone.addEventListener('change',update);
 doc.addEventListener('visibilitychange',update);doc.addEventListener('focusin',update);doc.addEventListener('focusout',update);
 return ()=>{
  win.removeEventListener('resize',update);win.removeEventListener('orientationchange',update);
  win.removeEventListener('pageshow',update);win.visualViewport?.removeEventListener('resize',update);
  standalone.removeEventListener('change',update);
  doc.removeEventListener('visibilitychange',update);doc.removeEventListener('focusin',update);doc.removeEventListener('focusout',update);
  root.style.removeProperty('--standalone-height');probe.remove();
 };
}
