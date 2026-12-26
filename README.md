# Little World · The Living Wilds

**[Play Little World](https://shooter-git.github.io/little-world-play/)**

![Aven from the overlook](assets/cover-landscape.webp)

Start in Fernwood. Restore the seven landmarks of Aven, explore below the reef, take to the air and follow the clues Rowan left behind. This is the single-player browser edition of Part One.

## Play

Open the link in a browser with WebGL 2 enabled. On touchscreens, use the left stick to move and drag the view to look around. Tap the compass for your journal. On a keyboard, walk with WASD, look by dragging, press E to interact, Space to jump, B for the backpack, M for the map and Escape for the menu.

## Install

- **iPhone or iPad** — Open the game in Safari. Tap Share → Add to Home Screen. Enable Open as Web App if offered. Launch from the new icon before starting your expedition.
- **Android** — Open in Chrome. Choose Install game when offered, or open the browser menu and choose Install app or Add to Home screen.
- **Desktop** — Use the install icon in Chrome or Edge. Fullscreen is requested when launched as an app. System bars and window behavior depend on the device.

For offline play, open the expedition menu, choose **Download for offline play** and wait for **Ready to play offline**. Allow about 100 MB for the game plus browser storage overhead. Repeat after an update. If the download is interrupted, retry to finish the remaining files.

## Check your build

The title screen and Settings show the solo version and an eight-character build ID. This identifies the installed code even when offline. The full build ID matches the version in `catalog.js`. To pick up a new build, reconnect and close all game windows before reopening. Keep your site data so your save stays on the device.

### Solo release history

[Browse tagged releases and download a source snapshot](https://github.com/shooter-git/little-world-play/releases). Each tag from v1.1.0 onward points to the commit that introduced that playable build.

**1.4.0 · The reef garden** — Tide anemones fold when you swim close and unfurl when you give them room. Look for gold-tipped branches and amber shelves on the basalt. At the lamp rest, follow the blue strap from the old hook down to the repair.

**1.3.0 · Beneath Tideglass** — Swim with gold-striped glassfins and watch a wave travel along each ray’s wings. In the cavern, look for the lanternfish’s four blue lights and the trailing ribbons of the moonbells. Each animal keeps its own rhythm. Reduced motion quiets the new fin and bell movements.

**1.2.0 · Familiar faces** — The keepers beyond Fernwood have new hand-shaped faces, animated eyes and individual greetings. Look for the wheat in Jun’s hat, Nori’s woven braid and the brass ring on Rook’s cap. Their dialogue portraits come from the characters you meet on the trail.

**1.1.0 · Atlas of Aven** — Open the world map and choose Regions. Each illustration shows the landmark you will find there. Set waypoint tracks your next stop and keeps a selected waystone on the compass. When some waystones are awake, Fast travel lists only those destinations. Once all seven are awake, every region offers Travel.

For the original 1.0 builds, use the build ID to distinguish updates. The hosted multiplayer game has its own version history.

## Saves

The game saves automatically in this browser on this device. The installed app and a regular browser tab may have separate saves. Clearing site data or using a private window can remove progress. Use one game window at a time. Starting a new expedition retains one previous expedition as a backup. Switch between them in the menu.

This edition uses no account or multiplayer server. It cannot access shared expeditions or move an existing online save.

## Run locally

Serve this directory over HTTP on localhost. For example, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000/`. The game needs no package install. Run `node catalog.mjs` with Node 22 after changing game files to update the build stamp, service worker cache version and offline file list. Verify all three with `node catalog.mjs --check`. GitHub Pages serves the root of `main`.

## Publishing a solo release

1. Bump the three-part version in `release.mjs`. Use a patch for a fix, a minor release for new content and a major release for a breaking change.
2. Add one line under Solo release history using `**X.Y.Z · Title** — What players will notice.` Run `node catalog.mjs` and commit the notes, stamp, catalog and game files together.
3. Before pushing, run `node catalog.mjs --check`, `node --test tools/release.test.mjs` and `node tools/release.mjs` in a full clone. The last command previews the notes for the committed build.
4. A push to `main` runs the Solo release workflow. It verifies the catalog and publishes a GitHub release with the version tag, build ID and play link. Check the workflow and Pages deployment separately. After a transient failure, rerun the workflow on current main. Published tags stay fixed. A rollback gets a new patch version.

## Game size

The full playable download has a **150 MB soft cap** (150,000,000 bytes). Running `node catalog.mjs` reports the shipped code, artwork and sound, along with remaining space. It warns at 90% and flags overages without blocking a build. The separate startup target stays at **10 MB through Play**. Larger assets should load when needed. Browser storage overhead, authoring files and Git history are outside the game download.

## License

Little World is released under the [MIT License](LICENSE). Third-party components retain their original licenses.

See [asset credits](LICENSES.txt), [Three.js](vendor/THREE-LICENSE.txt) and [meshoptimizer](vendor/MESHOPT-LICENSE.txt) for third-party notices.
