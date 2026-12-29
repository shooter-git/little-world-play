export const GAME_RELEASE=Object.freeze({version:"1.7.66",build:"9ec28da069589174"});
export const RELEASE_LABEL='Solo · v'+GAME_RELEASE.version+' · '+GAME_RELEASE.build.slice(0,8);
if(typeof document!=='undefined')for(const node of document.querySelectorAll('[data-game-version]'))node.textContent=RELEASE_LABEL;
