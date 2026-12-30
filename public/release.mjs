export const GAME_RELEASE=Object.freeze({version:"1.7.89",build:"c272bc0a5c8ed5f7"});
export const RELEASE_LABEL='Solo · v'+GAME_RELEASE.version+' · '+GAME_RELEASE.build.slice(0,8);
if(typeof document!=='undefined')for(const node of document.querySelectorAll('[data-game-version]'))node.textContent=RELEASE_LABEL;
