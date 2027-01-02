# Little World · The Living Wilds

**[Play Little World](https://shooter-git.github.io/little-world-play/)**

![Aven from the overlook](assets/cover-landscape.webp)

Explore Aven on foot, in the air and beneath the waves. Keep a field journal and get to know the people along the way. This is the single-player browser edition of Part One.

For spoiler-free updates, read the [release notes](#solo-release-history). Older commit messages, source files and assets can give away story details and puzzle answers.

## Finding the code

Edit modules in [src](src/) and the browser shell in [public](public/). The [build](tools/build.mjs) assembles the playable site in `dist/`. The [Pages workflow](.github/workflows/solo-release.yml) publishes that directory. A clone includes exported game art, music and effects. The editable Blender projects and multiplayer host live separately.

| Area | Start here |
| --- | --- |
| Launch and game loop | [Page](public/index.html) · [Entry point](src/core/main.mjs) · [Renderer](src/rendering/render.mjs) |
| Expedition and saves | [Solo storage](src/core/solo.mjs) · [Simulation](src/core/simulation.mjs) · [World](src/world/) |
| Movement | [Input](src/controls/input.mjs) · [Explorer](src/characters/) · [Traversal](src/movement/) · [Flight](src/flight/) |
| Story | [Chapter 1](src/story/chapter-one/) · [Chapter 2](src/story/chapter-two/) · [Chapter 3](src/story/chapter-three/) |
| Interface | [HUD](src/interface/) · [Journal](src/journal/) · [Backpack](src/backpack/) · [Styles](src/styles/) |
| Presentation | [Wildlife](src/wildlife/) · [Artwork](assets/) · [Audio](audio/) · [Libraries](vendor/) |
| Installation and updates | [Manifest](public/little-world.manifest.json) · [Installer](public/install.mjs) · [Offline cache](public/sw.js) |
| Releases | [Version](public/release.mjs) · [Tests](tests/) · [Release tools](tools/) · [Publishing guide](CONTRIBUTING.md) |

## Play

Open the link in a browser with WebGL 2 enabled. On touchscreens, push the left stick gently to walk or to the rim to sprint and drag the view to look around. With a wing open, push up for lift and down to dive. On landing, holding up carries you forward. Release a held dive or bank to steer on foot again. Tap the compass for your journal. On a keyboard, walk with WASD, hold Shift to run, use W or ↑ for lift and S or ↓ to dive in flight, look by dragging, press E to interact, Space to jump, B for the backpack, M for the map and Escape for the menu.

## Install

- **iPhone or iPad** — Open the game in Safari. Tap Share → Add to Home Screen. Enable Open as Web App if offered. Launch from the new icon before starting your expedition.
- **Android** — Open in Chrome. Choose Install game when offered, or open the browser menu and choose Install app or Add to Home screen.
- **Desktop** — Use the install icon in Chrome or Edge. Fullscreen is requested when launched as an app. System bars and window behavior depend on the device.

For offline play, open the expedition menu, choose **Download for offline play** and wait for **Ready to play offline**. Allow about 121 MB plus browser storage overhead. Updates to a fully downloaded game need temporary space for a second copy. Keep the game online while the update downloads, then close all game windows and reopen. If the download is interrupted, reconnect to retry. Keep your site data to preserve your save.

## Check your build

The title screen and Settings show the solo version and an eight-character build ID. This identifies the installed code even when offline. The full build ID matches the version in `public/catalog.js`. To pick up a new build, reconnect and close all game windows before reopening. Keep your site data so your save stays on the device.

### Solo release history

These notes cover changes to play, presentation and stability without giving away the story.

**1.8.14 · Among the grasses** — Curved blades and golden seed heads fill out woodland clearings. Tufts shift more gradually as you walk past.

**1.8.13 · Feet first** — The explorer tips into a long fall, swings his boots underneath him and takes the landing through bent knees. A shoulder roll carries him back into his stride.

**1.8.12 · Catching the air** — Longer descents have a new sense of weight and rhythm. Small creatures have finer markings and livelier animation.

**1.8.11 · Finding his footing** — The character now reaches for balance in the air and braces for landing.

**1.8.10 · In the golden fields** — Fuller grass and curved ears of grain catch the light as you move through the fields.

**1.8.9 · Underfoot** — Nearby grass and ferns appear sooner.

**1.8.8 · Along the forest floor** — Ferns keep their shape farther down the trail, and the meadow grass has finer, lighter blades.

**1.8.7 · Among the branches** — Oak crowns now hold their shape as you approach on foot or fly overhead.

**1.8.6 · Hillside landings** — A more grounded shoulder roll on slopes and a clearer view of the explorer near rocks.

**1.8.5 · Under the oaks** — New root shapes, woodland plants and smoother grass streaming.

**1.8.4 · Over the shoulder** — The explorer tucks his arms into a lower roll and gets a boot back under him sooner on hard landings.

**1.8.3 · In the air** — More natural movement during a fall, clearer boot contact and a smoother recovery into your next stride.

**1.8.2 · Finding balance** — More expressive freefall, steadier camera movement during steep drops and new village stonework.

**1.8.1 · Coming in for a landing** — The explorer now catches the air as he falls, braces for impact and rolls into his next stride. Reduced Motion keeps him upright. Look up through the spring canopy or glide over the copper leaves. Each region now has its own painted oak foliage and fuller branches.

**1.8.0 · Room to soar** — Aven has wider valleys, longer flights and more room to explore. Coastal palms and meadow flowers have new detail. Your saved journey travels with you.

**1.7.194 · Beneath the waves** — Sea creatures are visible in motion again. Reef silhouettes hold their detail from farther away, and the swim camera gives nearby fish more room.

**1.7.193 · A salt breeze** — New seashells, wildflowers and painted stone paths along the coast.

**1.7.192 · Carved from the ridge** — An alpine instrument gets a carved stone crest, burnished brass and a hand-tooled grip.

**1.7.191 · Sand and stone** — New surface artwork brings fine ripples and weathered stone to the desert.

**1.7.190 · On the skyline** — Carved wings, painted enamel and windblown pennants give the high country a new silhouette.

**1.7.189 · Brass and walnut** — A rebuilt wind instrument brings a new silhouette and clearer moving parts to the highlands.

**1.7.188 · In the breeze** — Embroidered cloth moves with the wind above the glasshouse. New enamel petals catch the afternoon light.

**1.7.187 · Stone and tide** — Painted limestone, moss and coral give the heights and shallows a more distinct character. The shared artwork also downloads faster.

**1.7.186 · Carved in the highlands** — A hand-carved instrument brings new detail to the highlands, with clearer moving parts on small screens.

**1.7.185 · Along the ridge** — Hand-painted limestone, trailing plants and finer detail on the hillside.

**1.7.184 · Close at hand** — Illustrated prompts, larger touch targets and clearer keyboard hints.

**1.7.183 · Mountain music** — An alpine instrument takes shape in carved walnut, leather and copper, with a new response to your touch.

**1.7.182 · Mountain craft** — Rebuilt a workshop instrument with aged copper, clearer moving parts and a more precise touch target.

**1.7.181 · By the campfire** — Choose when to rest on a painted horizon at the tent or in your pack.

**1.7.180 · Mountain air** — Rebuilt a workshop instrument in copper and carved wood, with clearer moving parts and a better fit for touch controls.

**1.7.179 · From shore to summit** — A hand-carved mountain instrument, clearer movement at the workbench and new coral, seagrass and shells along the coast.

**1.7.178 · Pocket atlas** — Painted woodland symbols, clearer coastlines and a more legible compass while travelling.

**1.7.177 · In the glasshouse** — New stained glass, hand-worked brass and windblown flowers.

**1.7.176 · Light on water** — New enamel and brass work, clearer reflections and more responsive instrument controls.

**1.7.175 · In bloom** — Watch branches spread, leaves unfurl and golden bells open in the starting gardens.

**1.7.174 · By hand** — Rebuilt a mountain instrument with hand-shaped metalwork. New coastal illustrations, easier navigation and visual playback in the field journal.

**1.7.173 · Life on the strand** — Hermit crabs scurry through flowering dunes and peek out when the shore falls quiet.

**1.7.172 · The water gardens** — Painted tiles, flowing water and windblown garden beds along a desert walk.

**1.7.171 · The workshop** — Handcrafted timberwork, painted instruments and clearer approaches in the high country.

**1.7.170 · A light to follow** — Hand-finished field equipment with a clearer silhouette and steadier footing on slopes.

**1.7.169 · A steadier view** — Handcrafted workshop details and smoother framing on steep descents.

**1.7.168 · In the wildflowers** — Carved timber, windblown poppies and a softer landing in the meadow.

**1.7.167 · Under your thumb** — Brass and enamel touch controls with distinct marks for travel, conversation and diving.

**1.7.166 · Made for the trail** — Hand-stitched boots with laced leather panels, enamel details and a lighter model.

**1.7.165 · Below the waves** — Handcrafted seabed detail and gentler framing when swimming in close.

**1.7.164 · Winter sky** — Folded curtains of light, smoother twilight and a steady sky option with reduced motion.

**1.7.163 · In motion** — Distinct visual cues for power, braking and coasting.

**1.7.162 · Smoother turns** — Wildlife now banks more naturally on tight turns.

**1.7.161 · On the wing** — New highland wildlife models and smoother flight and landing animations.

**1.7.160 · Mountain craftsmanship** — Refined workshop models, framing and sound feedback on touch and desktop.

**1.7.159 · Cast in iron** — Rebuilt workshop instruments with detailed ironwork and smoother controls.

**1.7.158 · A closer listen** — Added an expressive character performance and refined metalwork in the highlands.

**1.7.157 · Workshop craft** — New hand-built details and more expressive sound and motion when using instruments.

**1.7.156 · Workshop audio** — Improved sound timing for instrument interactions.

**1.7.155 · Workshop details** — More responsive instruments, clearer feedback and improved touch controls.

**1.7.154 · Mountain craftsmanship** — Richer stonework, timber frames and moving details in the high country.

**1.7.153 · The living reef** — Rebuilt underwater instruments, richer marine scenery and more natural movement.

**1.7.152 · Tideworn stone** — New underwater scenery, natural materials and finer moving details.

**1.7.151 · Below the waves** — Richer underwater scenery and clearer movement around working instruments.

**1.7.150 · At the water’s edge** — New coastal details, tactile controls and clearer underwater feedback.

**1.7.149 · The coastal shelter** — Hand-painted details and a new way to interact with the world on the coast.

**1.7.148 · Brass and slate** — Carved wood, inlaid brass and a more responsive touch interaction in the snow.

**1.7.147 · Winter lights** — Snow-covered eaves, hand-carved timber and glowing windows in the north.

**1.7.146 · Fox on the ridge** — A carved fox, copper fittings and clearer floors in the high country.

**1.7.145 · Mother of pearl** — New roof carvings and pearl fringes that stir in the breeze.

**1.7.144 · Sea breezes** — New coastal rooflines, carved waves and hand-painted floats.

**1.7.143 · Painted eaves** — New rooflines, glazed ceramics, carved screens and a woven canopy.

**1.7.142 · Through the glass** — Handcrafted cockpit instruments, new sky paintings and touch controls for a closer look in flight.

**1.7.141 · Sunlit brass** — Finer architectural details and cleaner close views along a familiar path.

**1.7.140 · Under the stars** — A handcrafted observatory bench, new brass fittings and more responsive instrument controls.

**1.7.139 · A closer look** — New brass detailing, direct touch controls and a matching pack illustration for a field instrument.

**1.7.138 · In the wind** — Wind and timber respond to your touch. Footing is steadier on a high crossing.

**1.7.137 · From the trail** — New rooflines and window shades distinguish the orchard buildings.

**1.7.136 · A lighter download** — The offline game now takes up less space.

**1.7.135 · In the meadow** — Pink clover bends under your boots. Painted earth and folded leaves soften the edges of the mill road.

**1.7.134 · A painted globe** — The world map has richer terrain, clearer labels and smoother controls.

**1.7.133 · Among the branches** — Young maples and snow-dusted spruces have layered branches and painted leaf clusters, with a smaller download.

**1.7.132 · A closer horizon** — Distant cliffs and snowcaps hold their shape as you approach. Touch down on a ridge or explore the coast from the water.

**1.7.131 · Woodland sounds** — Birdsong drifts across the woods in stereo. Soft rain and evening crickets add variety to the forest ambience.

**1.7.130 · Hanging gardens** — Flowering ivy and ferns spill over new folds of weathered stone. The woodland banks keep their shape from farther away and load with less data.

**1.7.129 · Stone and snow** — Ice-worn ridges, broken basalt, mossy slabs and rounded coastal stones give each landscape its own silhouette. Regional models and workshop controls load as you approach.

**1.7.128 · A breeze along the coast** — Coastal palms have new arched fronds, fluted trunks and ripe fruit. Snowy boughs now taper towards their tips.

**1.7.127 · Under the desert sun** — Wind-carved sandstone, broad shelves and paired spires give the desert a new silhouette from the trail and the air.

**1.7.126 · A turn of the brim** — A reshaped travelling hat catches the wind, with softer felt, hand-finished feathers and a tiny brass compass.

**1.7.125 · A closer fit** — New handcrafted parts respond to touch and keyboard controls. Earlier choices now change what appears on the workbench.

**1.7.124 · Passing showers** — Rain splashes on the trail, seeds turn in the breeze and snow drifts across the hills. Each region has its own weather in motion.

**1.7.123 · From hand to hand** — More expressive gestures, consistent artwork and easier touch controls on small screens.

**1.7.122 · A window seat** — New cabin artwork, hands-on details and better continuity for personal items.

**1.7.121 · On the drawing board** — Hand-painted details, new touch and keyboard gestures, and clearer travel feedback.

**1.7.120 · Clear skies** — Smoother flight interactions, clearer guidance and new recovery animations.

**1.7.119 · In the cockpit** — A hand-built flight instrument with direct touch and keyboard controls. Flight notes now keep a visual record.

**1.7.118 · Fieldwork** — More responsive controls on foot, clearer instruments and new hand-built scenery.

**1.7.117 · Copperwork** — New workshop fittings, moving gauges and more precise tool handling.

**1.7.116 · Caliper** — New mechanical artwork, independent controls and clearer feedback under load.

**1.7.115 · Undertow** — Guide small parts by hand and hear them settle. Improved touch and keyboard controls for a field instrument.

**1.7.114 · Mementos** — New field illustrations, a closer look at collected memories and hands-on instrument controls.

**1.7.113 · In the pack** — New painted illustrations, clearer supply counts and a shortcut to the compass.

**1.7.112 · Mountain light** — Weathered slate and layered stonework give the mountains more depth.

**1.7.111 · Cut stone** — New mineral formations catch the light at different angles. More scenery loads only when needed.

**1.7.110 · Winter light** — Snow now curls over sculpted blue ice. Nearby outcrops keep their detail on smaller screens.

**1.7.109 · Distant shores** — New cliffs, mesas and snowy peaks give the horizon a more distinct silhouette. The game loads less scenery data at startup.

**1.7.108 · Honeybell** — Flowering rosettes have curved leaves and golden bells. Nearby plants keep their finer details on phones.

**1.7.107 · Wind sculpture** — Snowdrifts and sand ripples have new shapes and finer detail. Small tufts of grass bend in the breeze.

**1.7.106 · Wintergreen** — Snow settles on new pine boughs and around their roots. The first visit downloads less scenery code.

**1.7.105 · High country** — Rebuilt alpine scenery with windswept flowers, weathered stone and a clearer view on steep climbs.

**1.7.104 · Fieldwork** — Refined equipment artwork, motion and contact on uneven ground.

**1.7.103 · In motion** — Refined travel animations, equipment artwork and landing poses.

**1.7.102 · Silk and sea** — Preview how your gear unfolds and explore a more lively reef.

**1.7.101 · In the blue** — Marine wildlife has new silhouettes, finer markings and smoother motion.

**1.7.100 · A better fit** — Folded travel gear has clearer shapes and closer-fitting straps. Landing rolls now account for what you carry.

**1.7.99 · In the breeze** — New decorative models match their illustrations and sit naturally on uneven ground.

**1.7.98 · Little details** — New illustrations show how travel gear folds away. Flowering vines curl around carved stone along the paths.

**1.7.97 · A steadier step** — Boots flex more naturally on the trail and sit snugly on the board. Landings feel more grounded. Softer expressions and finer costume details bring portraits to life.

**1.7.96 · On the wind** — Your first pack pairs travel gear with a painted landscape. New illustrations match the items you carry, and the controls fit smaller screens.

**1.7.95 · Ready for the breeze** — Clearer equipment silhouettes, smoother takeoffs and a refreshed backpack preview.

**1.7.94 · Familiar faces** — New character portraits and lighter background rendering for the menu and journal.

**1.7.93 · Silk in motion** — A new folded silhouette and moving buckles make flight gear easier to recognize. Preview the unfolding motion in your pack.

**1.7.92 · Canvas and cord** — Travel gear has a clearer silhouette and an optional close-up. The pack is easier to inspect on small landscape screens.

**1.7.91 · A face in the wind** — The explorer squints into the wind, catches his breath and looks up as he lifts his pack.

**1.7.90 · Under the flap** — The travel pack has new handcrafted details and optional close-ups with touch and keyboard support.

**1.7.89 · Silk and brass** — Folded sails show their curved edges and brass fastenings as you travel. Inspect the stitching up close in your pack.

**1.7.88 · Under canvas** — See how a rolled shelter opens into a campsite. Sewn edges, leather straps and brass fittings carry through from the trail to your pack.

**1.7.87 · Unfolding** — Embroidered travel gear opens in the wind. Replay the motion in your pack, with a still view for reduced motion.

**1.7.86 · Salt and cedar** — New sculpted details and hand-painted finishes stay consistent as you explore the coast.

**1.7.85 · Sea breeze** — More consistent silhouettes and finer detail for distant scenery and foliage.

**1.7.84 · A steady hand** — Refined character gestures with shaped fingertips, tooled leather and brighter embroidery.

**1.7.83 · Wind and silk** — Embroidered folds and carved wood bring travel gear closer to its illustrations. Smoother motion makes each takeoff easier to follow.

**1.7.82 · Hand-painted portraits** — Softer skin tones and more expressive eyes bring conversations closer. A folded scarf and swept curls give a familiar face a more natural silhouette.

**1.7.81 · A closer look at your gear** — Travel gear sits more naturally on the pack. A closer camera view brings the handwork into focus, and the equipment illustrations match what you carry.

**1.7.80 · A familiar face** — The forest keeper has a new sweep of curls and softer expressions. Her eyebrows now sit closer to the skin as she moves.

**1.7.79 · Trail details** — A brighter red cord makes folded flight gear easier to spot. Quilted shoulders move with your stride, and the forest floor has new curls of fern and mossy bark.

**1.7.78 · A closer look** — Compare folded and open flight gear in the backpack. New stitching, glove details and hand poses bring close-up gestures to life.

**1.7.77 · Ready to travel** — Your pack now shows which flight gear you’re wearing. Watch it unfold as you take off and fold away on landing.

**1.7.76 · Packed for the trail** — A closer view of your travel gear keeps both faces in frame. New stitching and clearer descriptions help you tell what’s strapped where.

**1.7.75 · A place to rest** — The blanket on your pack has a stitched hem and a rolled wool edge. At camp, your explorer sets the pack down and spreads the blanket by the lantern.

**1.7.74 · Cut from the coast** — New jacket silhouettes make travellers easier to recognise from behind. Underwater, carved stone and the gentle movement of marine life bring more detail to a sheltered stretch of reef.

**1.7.73 · In good company** — Characters move more naturally in conversation. Tailored boots and clothing bring out each traveller’s style.

**1.7.72 · A closer look** — A new camera angle brings small gestures into view. Clothing and travel gear have more natural folds and stitching.

**1.7.71 · Fine details** — Character accessories have clearer shapes and softer shading in close-up views.

**1.7.70 · Familiar faces** — Two of the guides have more expressive eyes, softer beards and more natural smiles during conversation.

**1.7.69 · Woven by hand** — More detailed hats and fabric folds, with improved conversation framing on wider screens.

**1.7.68 · Garden stitch** — Softer sleeve folds, a better-fitting apron and more natural hand movements in conversation.

**1.7.67 · Gambeson** — A quilted travelling coat, a clearer pack silhouette and a scarf that tucks away under the straps.

**1.7.66 · Russet** — A more expressive explorer, softer hair movement and a smaller character download.

**1.7.65 · Cadence** — More expressive greetings, clearer conversation framing and improved recovery for installed games.

**1.7.63 · Instep** — More natural stances and softer clothing folds.

**1.7.62 · Lilt** — More expressive gestures and softer scarf movement.

**1.7.61 · Brocade** — Softer shoulder lines and individually folded scarves.

**1.7.60 · Marzipan** — A more expressive face and hand-shaped leather gloves for the explorer.

**1.7.59 · Tempo** — More natural arm swings and individual finger movement as you run, jump and land.

**1.7.58 · Dahlia** — More expressive faces, softer curls and finer leatherwork in close-up views.

**1.7.57 · Zephyr** — Windblown leaves and curling wisps make rising air easier to see as you fly.

**1.7.56 · Swift** — The explorer’s scarf responds to wind and water, and his hand meets the brim more closely.

**1.7.55 · Spruce** — Reshaped the explorer’s hat, curls and feather movement.

**1.7.54 · Thimble** — Refined work boots, cloth folds and kneeling movements.

**1.7.53 · Myrtle** — More natural curls and less work drawing distant water.

**1.7.52 · Chestnut** — Softer curls and a touch of movement in the breeze.

**1.7.51 · In a blink** — More natural blinks and expressions for the explorer and guides.

**1.7.50 · A familiar smile** — Refined portraits, hair and eye movement in close-up conversations.

**1.7.49 · A softer touch** — Smoother waves and more natural hand movements during conversations and close-up scenes.

**1.7.48 · Familiar faces** — More expressive greetings and conversations, with finer details in sleeves, pockets and boots.

**1.7.47 · Along the trail** — More expressive faces, better-fitting clothes and richer details in mountain meadows and underwater gardens.

**1.7.46 · First impressions** — Refined character models and a smoother first meeting when scenery is still loading.

**1.7.45 · Light on the water** — Richer underwater scenery, more natural hand gestures and new details along the trail.

**1.7.44 · Familiar faces** — More expressive conversations, hand-carved cottages and a lighter first download.

**1.7.43 · Out on the trail** — A more expressive explorer, clearer camera framing, new woodland plants and livelier sea creatures.

**1.7.42 · A closer look** — More expressive faces, updated portraits and richer details in the forest and sea.

**1.7.41 · In a new light** — More natural character poses, tailored outfits and changing light beneath the waves.

**1.7.40 · Still waters** — New reef scenery, more natural wildlife movement and clearer action controls.

**1.7.39 · Beneath the waves** — Refined underwater scenery, sound and touch interactions. Less scenery loads before Play.

**1.7.38 · Setting out** — Refined controls and dialogue.

**1.7.37 · A steadier journey** — Downloaded games keep their offline copy during updates. New coastal animations and sound give clearer feedback on touchscreens and keyboards.

**1.7.36 · A closer look** — An illustrated conversation brings the field journal into your hands. Revisiting your notes is easier on touchscreens and keyboards.

**1.7.35 · Details in motion** — New illustrations, gestures and sounds bring conversations to life. Richer scenery and flowing water make the landscape easier to read. New hand animations make interactions easier to follow on touchscreens and keyboards. Key progress saves sooner. The opening screen downloads less data.

**1.7.26 · In fine detail** — Rebuilt equipment responds to your touch with smoother motion, clearer markings and new sound effects. Compact controls leave more room for the view.

**1.7.25 · Offline play** — Offline setup retries interrupted downloads and lets you try again if the browser takes too long to prepare storage. Shared links keep story details private.

**1.7.24 · In the air** — Flight controls now let you conserve power while gliding. Equipment animation and sound respond to the controls, with gentler motion available in settings.

**1.7.23 · A personal touch** — A new close-up lets you handle equipment directly with touch, mouse or keyboard. Revised hand poses and short mechanical sounds follow your movements.

**1.7.22 · A change of perspective** — New equipment models, a painted landscape and a subtle vocal reaction give conversations more expression. Close-ups fit narrow screens more comfortably.

**1.7.21 · Finer motion** — More detailed machinery responds directly to touch, mouse and keyboard. The follow camera keeps the explorer in view around narrow supports.

**1.7.20 · Working hands** — New hand animation, detailed tools and a short sound effect bring a conversation to life. The camera now shows both characters reacting to each other.

**1.7.19 · Mountain light** — New layered rock formations sit more naturally on steep slopes. Distant scenery blends into the landscape more smoothly, with a smaller scenery download.

**1.7.18 · A better grip** — Rotating controls now follow your hand more closely. Rebuilt equipment has clearer markings, responsive sound and movement, and simpler keyboard controls.

**1.7.17 · A clearer view** — Night scenes have new artwork and a clearer view on small screens. The field journal now keeps illustrated records of your observations.

**1.7.16 · A steadier start** — The game can retry interrupted downloads during startup and offline installation.

**1.7.15 · A closer look** — New close-up animation brings more expression to a conversation. Small details stay legible on narrow screens.

**1.7.14 · Moving parts** — A rebuilt mechanism responds to touch, mouse and keyboard with clearer movement and sound.

**1.7.13 · Personal touches** — New hand gestures and reaction shots make conversations feel more natural.

**1.7.12 · In the sunlight** — Reflections and flowing water respond to your movements. Direct manipulation now works alongside the simpler controls.

**1.7.11 · Along the shore** — New coastal scenery and responsive machinery give the shoreline more character.

**1.7.10 · On the page** — A journal illustration now appears in a conversation, with new page animation and lighting.

**1.7.9 · After dark** — Better contrast and spatial sound make night travel easier to follow.

**1.7.8 · Beneath the surface** — New underwater wildlife animation and a field illustration reward exploration.

**1.7.7 · At the waterline** — Underwater transitions have new sound and animation. The camera keeps your swim stroke in view.

**1.7.6 · Small gestures** — Reworked hand placement and character animation make close interactions more convincing.

**1.7.5 · A helping hand** — New character poses and a detailed equipment model bring a conversation to life.

**1.7.4 · Coastal craft** — New materials and lighting make a coastal landmark more expressive.

**1.7.3 · Hands at work** — Underwater equipment now responds directly to touch, with clearer feedback and optional assistance.

**1.7.2 · Through the waves** — Coastal rock formations have more detail and the sailing view fits narrow screens better.

**1.7.1 · Sea air** — Sailing has new movement, ambient sound and water effects.

**1.7.0 · On the water** — New animation, lighting and responsive controls improve the transition into sailing.

**1.6.0 · By the sea** — A coastal location has been rebuilt with new scenery, character animation and interactive equipment.

**1.5.3 · Flight controls** — Up or W now maintains lift. Down or S descends. Holding forward during landing continues your movement on foot.

**1.5.2 · Smoother landings** — Landing handles held inputs more predictably. The outer edge of the touch stick controls sprinting and faster swimming.

**1.5.1 · A quiet evening** — New campsite scenery, lighting and animation make rest stops feel more personal.

**1.5.0 · Hands-on exploration** — More activities respond to direct input, with updates to flight, character movement and environmental detail.

**1.4.0 · Living waters** — Underwater habitats respond to your approach with new movement and colour.

**1.3.0 · In motion** — Aquatic wildlife has individual swimming rhythms and a quieter reduced-motion setting.

**1.2.0 · Familiar faces** — Characters have more expressive faces, individual greetings and new portraits.

**1.1.0 · Illustrated map** — New regional artwork, clearer waypoints and a more useful travel list make the map easier to read.

The build ID distinguishes the earliest updates. The hosted multiplayer game has its own version history.

## Saves

The game saves automatically in this browser on this device. The installed app and a regular browser tab may have separate saves. Clearing site data or using a private window can remove progress. Use one game window at a time. Starting a new expedition retains one previous expedition as a backup. Switch between them in the menu.

This edition uses no account or multiplayer server. It cannot access shared expeditions or move an existing online save.

## Run locally

With Node 22 and Python 3 installed, run these commands from a fresh clone. No package installation is needed.

```sh
node tools/build.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://localhost:8000/). See the [development guide](CONTRIBUTING.md) for changing the game, testing, and publishing.

## Game size

The full playable download has a **150 MB soft cap** (150,000,000 bytes). Running `node tools/build.mjs` reports the shipped code, artwork and sound, along with remaining space. It warns at 90% and flags overages without blocking a build. The separate startup target stays at **10 MB through Play**. Larger assets should load when needed. Browser storage overhead, authoring files and Git history are outside the game download.

## License

Little World is released under the [MIT License](LICENSE). Third-party components retain their original licenses.

See [asset credits](LICENSES.txt), [Three.js](vendor/THREE-LICENSE.txt) and [meshoptimizer](vendor/MESHOPT-LICENSE.txt) for third-party notices.
