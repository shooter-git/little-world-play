# Little World · The Living Wilds

**[Play Little World](https://shooter-git.github.io/little-world-play/)**

![Aven from the overlook](assets/cover-landscape.webp)

Start in Fernwood. Restore the seven landmarks of Aven, explore below the reef, take to the air and follow the clues Rowan left behind. This is the single-player browser edition of Part One.

## Finding the code

This repository doubles as the static site. The browser imports the modules directly. A clone includes the playable game and exported art, music and effects. Editable Blender projects, the multiplayer host and authoring tools live separately.

| Area | Start here |
| --- | --- |
| Launch and game loop | [Page](index.html) · [Entry point](main.mjs) · [Renderer](render.mjs) |
| Expedition and saves | [Solo storage](solo.mjs) · [Simulation](simulation.mjs) · [World](world-data.mjs) |
| Movement | [Input](input.mjs) · [Camera](camera-controls.mjs) · [Wing physics](flight-aerodynamics.mjs) |
| Story | [Chapter 1](chapter-one.mjs) · [Investigation](investigation.mjs) · [Departure](departure-story.mjs) |
| Player interface | [Journal](journal-view.mjs) · [Backpack](backpack-view.mjs) · [Milestones](chapter-milestone.mjs) |
| Presentation | [Characters](actor-art.mjs) · [Artwork](assets/) · [Audio](audio/) · [Libraries](vendor/) |
| Installation and updates | [Manifest](little-world.manifest.json) · [Installer](install.mjs) · [Offline cache](sw.js) |
| Releases | [Catalog generator](catalog.mjs) · [Tests and release tools](tools/) · [Workflow](.github/workflows/solo-release.yml) |

## Play

Open the link in a browser with WebGL 2 enabled. On touchscreens, push the left stick gently to walk or to the rim to sprint and drag the view to look around. With a wing open, push up for lift and down to dive. On landing, holding up carries you forward. Release a held dive or bank to steer on foot again. Tap the compass for your journal. On a keyboard, walk with WASD, hold Shift to run, use W or ↑ for lift and S or ↓ to dive in flight, look by dragging, press E to interact, Space to jump, B for the backpack, M for the map and Escape for the menu.

## Install

- **iPhone or iPad** — Open the game in Safari. Tap Share → Add to Home Screen. Enable Open as Web App if offered. Launch from the new icon before starting your expedition.
- **Android** — Open in Chrome. Choose Install game when offered, or open the browser menu and choose Install app or Add to Home screen.
- **Desktop** — Use the install icon in Chrome or Edge. Fullscreen is requested when launched as an app. System bars and window behavior depend on the device.

For offline play, open the expedition menu, choose **Download for offline play** and wait for **Ready to play offline**. Allow about 115 MB for the game plus browser storage overhead. Repeat after an update. If the download is interrupted, retry to finish the remaining files.

## Check your build

The title screen and Settings show the solo version and an eight-character build ID. This identifies the installed code even when offline. The full build ID matches the version in `catalog.js`. To pick up a new build, reconnect and close all game windows before reopening. Keep your site data so your save stays on the device.

### Solo release history

**1.7.15 · The far bank** — Return to Safa after restoring Dawnwell. Watch her unfold the brass telescope and listen for what Rowan left out. Raise the glass to the far bank, then lower it to look up.

**1.7.14 · The prism ring** — Bring the three shards to Dawnwell. Trace a half turn around the brass ring, tap it three times or press E at each stop. Watch the ceiling and the water outside.

**1.7.13 · Half a degree** — Meet Safa at Sunstone. Watch her nudge the brass rim, follow the light across the canal and see what she notices about your pack.

**1.7.12 · Light across the canal** — In Sunstone, sweep each mirror’s beam across the irrigation channel. Tap a carved sun or drag to aim, wait for the light to settle and press the brass lever.

**1.7.11 · Quiet Landing** — Find the leaning palms by the sea arch. At the Saltbound tide gate, wind the brass wheel clockwise or tap it to raise the barrier. Follow the current to the float well.

**1.7.10 · Ink on the tide** — Once both beacons are restored and the sailboard is yours, visit Nori at night. Choose **Show the sketch** to turn the wet pages toward the light.

**1.7.9 · A light across the swell** — After restoring the lighthouse, sail home from the Outer Reef Lookout at night. Watch for the brass lamp at the buoy and a streak of gold through the arch.

**1.7.8 · Thirty seconds in the dark** — Dive at the Outer Reef Lookout by night. Turn off your lantern and float still for half a minute. Watch for a flash of amber below you.

**1.7.7 · The first breath** — Dip below the waves with the Reef Siphon. Watch your reflection break, listen for the first breath and let the reef fish come back to the bubbles.

**1.7.6 · Where the tide turns** — Watch Iona’s grip on the carved rail as she remembers Rowan. The explorer lifts the Reef Siphon from an open glove and fastens it to the coat. You can step back through the conversation or head straight for the water.

**1.7.5 · A breath from the reef** — After lighting Tideglass Beacon, visit Iona. Watch her unclip the Reef Siphon and place it in your palm. Look for the little spiral at your collar and in your pack.

**1.7.4 · Three pieces of the tide** — Watch for sea glass in the nets. When the shoal gathers, follow the oak boards up to Tideglass Beacon. Tap the pieces, sweep across them or press E to set each one. Follow the light to the tips of the fins.

**1.7.3 · A way through the reef** — Slip both rope loops off the anchor stones, then turn the wheel to raise each net. Ease off when the line goes taut. The catch holds your progress while the rope slackens. Watch for the shoal coming through the gap. Tap, drag or use E. Assist can work the wheel for you.

**1.7.2 · Through the Narrows** — Sail between the limestone stacks on the way to Tideglass. Look for sea stars on the tide line and coral fans below. The Follow camera now keeps the channel ahead of you in view, even on a narrow phone.

**1.7.1 · A breath in the bay** — Catch a wave at speed and listen for the water to go quiet, then watch the spray on landing. After securing both channel markers, pack the board in Shell Cove and close your backpack. Look out over open water for a visitor.

**1.7.0 · When the crossing opens** — Meet Nori on the jetty after lighting Shellsong. Follow the Tide Lantern’s glint out to the bay. Tap or lift the fin and mast on the folding sailboard, then wade in and launch with the hand control or E. Right both leaning markers and return to Nori for a lead on the next stretch of coast.

**1.6.0 · The light at Shellsong** — Help Nori bring the lighthouse back to life. Pull the saltbound rings on three crates, turn the hoist wheel and follow the cargo up the spiral stair. Open the oil feed and strike a spark to see the light sweep across Shell Cove. On a keyboard, use E to operate each part. Existing expeditions keep their progress.

**1.5.3 · Up for lift** — Push up on the stick or hold W or ↑ for lift. Press down, S or ↓ to dive. Stay on up to run straight ahead after landing, even when the camera is turned. Dive and bank inputs still release on touchdown.

**1.5.2 · A softer landing** — Hold back for lift without turning around on touchdown. Release, recenter or steer in a new direction to move again. On touch, push to the gold rim to sprint or swim faster. Jump, wing and interact stay in reach.

**1.5.1 · A place by the lamp** — Pitch your tent in the clearing at dusk. Watch the poles rise and the explorer lay Rowan’s pinecone beside the lantern. Listen for the sea beyond the canvas.

**1.5.0 · A sail above the flowers** — Work the reef winch, tend the rows at Clover Fields and take the controls on the flight deck. Hold Space or Brake to flare the wing before landing. At dusk, pitch your tent and look for a trace of Rowan beside the lantern.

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

## Game size

The full playable download has a **150 MB soft cap** (150,000,000 bytes). Running `node catalog.mjs` reports the shipped code, artwork and sound, along with remaining space. It warns at 90% and flags overages without blocking a build. The separate startup target stays at **10 MB through Play**. Larger assets should load when needed. Browser storage overhead, authoring files and Git history are outside the game download.

## License

Little World is released under the [MIT License](LICENSE). Third-party components retain their original licenses.

See [asset credits](LICENSES.txt), [Three.js](vendor/THREE-LICENSE.txt) and [meshoptimizer](vendor/MESHOPT-LICENSE.txt) for third-party notices.
