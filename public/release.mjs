export const GAME_RELEASE=Object.freeze({version:"1.7.64",build:"06a358a68c94bf9a"});
export const RELEASE_LABEL='Solo · v'+GAME_RELEASE.version+' · '+GAME_RELEASE.build.slice(0,8);
if(typeof document!=='undefined')for(const node of document.querySelectorAll('[data-game-version]'))node.textContent=RELEASE_LABEL;
