export const GAME_RELEASE=Object.freeze({version:"1.0.0",build:"solo"});
export const RELEASE_LABEL='Solo edition · 1.0';
for(const node of document.querySelectorAll('[data-game-version]'))node.textContent=RELEASE_LABEL;
