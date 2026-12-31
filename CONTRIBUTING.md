# Working on Little World Solo

Use Node 22. No package manager, server credentials or live expedition are required. The game runs from a generated static directory. A normal clone includes the full release history. This matters for the tag checks.

## Find the right place

- [Core](src/core/) owns the simulation and the single-player adapter. Start with [main.mjs](src/core/main.mjs) for bootstrap and the frame loop. Keep the save key and snapshot validation compatible with existing expeditions.
- [Controls](src/controls/), [movement](src/movement/), [flight](src/flight/) and [characters](src/characters/) separate input, travel, wing handling and actor poses.
- [World](src/world/) holds geography, planetary physics, terrain and settlements. [Rendering](src/rendering/) owns the renderer, streaming and quality settings. [Wildlife](src/wildlife/) has creature motion and drawing.
- [Story](src/story/) is split by chapter and location. Common interactions live in [instruments](src/instruments/). [Journal](src/journal/), [backpack](src/backpack/) and [interface](src/interface/) contain player-facing systems.
- [Public](public/) contains the launch page, installation logic, service worker and release metadata. [Styles](src/styles/) contains CSS. Artwork, sounds and third-party libraries stay under [assets](assets/), [audio](audio/) and [vendor](vendor/). Paired `*-art.mjs` modules name the streamed exports near the features that use them.

## Build and test

```sh
node tools/build.mjs
node --test tests/*.test.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

The build verifies the checked-in catalog and release stamp. Use `node tools/build.mjs --stamp` to refresh both after changing a playable file. Serve [the game](http://localhost:8000/) from `dist/`. Keep the output disposable. Edit the source files instead.

The sourceArt list in `tools/build.mjs` keeps eight painting masters and the old model fixture out of Pages and offline installs. Keep those originals in Git. If a scene needs one at runtime, remove it from the list and update the delivery test. Keep cover.png as the launch fallback.

Use normal relative paths in static imports, lazy imports and `new URL(..., import.meta.url)`. Use literal paths. Give each source module and stylesheet a unique filename. The build resolves those imports to the established public URLs, so existing browser caches and deep links keep working. Keep document-relative asset paths and CSS URLs relative to the deployed site root. Files listed in the offline catalog must work below a project subpath.

Check cold start and a returning save, touch and keyboard controls, and the changed scene. For character changes review the dressed figure in motion from the front, back, both sides and above. Check fingers against props, heel and toe contact, clothing and gaze. Repeat on a small phone layout. Test the installed game offline in a separate browser profile.

Before uploading the Pages artifact, CI runs `node tools/browser-update.mjs` in headless Chrome. To run it locally, build first and set `CHROMIUM` to your Chrome executable if it is not `google-chrome`. The test uses a temporary profile on loopback, the complete catalog, a synthetic older build and one failed request. It checks the open tab, activation and an offline restart.

For update testing with an actual save, serve the latest tag locally. Play and save, then complete the offline download. Switch the server to the candidate at the **same path, origin and service worker scope**. Trigger an update and wait for the new worker to finish installing. Verify that the two caches coexist and the original game still runs. Close all game windows and wait for activation. Disconnect before reopening, then verify the new build ID, saved expedition and journal. Repeat with an interrupted transfer and stale content. An incomplete install must leave the previous game playable. For a visitor who has never downloaded the full game, confirm only the small shell is precached.

The generated catalog includes a truncated SHA-256 digest of each deployed file. The worker only carries verified bytes forward and records a completed download in its scoped cache. Pre-marker releases are detected by their known cache sizes. Keep the marker out of the catalog. Do not change the scope or clear site storage to test the transition.

## Keep public text spoiler-free

Write for someone who has just installed the game. This applies to commit subjects and bodies, PR titles and descriptions, release titles, changelogs and screenshots. Describe the system and player benefit. Keep character reveals, locations of secrets, prerequisites, timing, solutions, counts, rewards and story outcomes in private design notes. Check filenames in public links and avoid automated commit summaries.

For example, use `Improve touch accuracy on rotating controls`. Before committing, run `node tools/public-text.mjs "Your proposed message"`. In a new clone, review [the commit hook](.githooks/commit-msg) and [the push hook](.githooks/pre-push) and run `git config --local core.hooksPath .githooks` to enable it. If you already have hooks, integrate the check with them instead. The push hook checks outgoing commits, version entries, branch names and tag messages before Git sends them. CI rechecks new commits, PR titles and descriptions, and release entries. Markdown headings are checked too. Link to the reviewed release page. Keep commit and comparison links out of public summaries, including generated changelogs. Use a plain build ID in player notes so links do not preview older commit subjects. The checker flags common instructions and names from the game catalog. The checks also review branch names on pull requests, links and continuation lines in the release history. Review the wording yourself for subtler clues before publishing. GitHub displays pull requests and pushed commits before CI runs.

The public test summary omits names, console output and assertion values. Run `node --test tests/*.test.mjs` locally to diagnose a failure. Avoid copying raw test output into a public issue.

Use the same review for edits made on GitHub. Keep automatic release summaries off. The read-only release audit compares live wording with the reviewed README on publication and edits. This catches drift after publication. It cannot prevent a visitor from seeing a direct edit. Run it locally with `gh api --paginate --slurp 'repos/shooter-git/little-world-play/releases?per_page=100' | node tools/release.mjs --audit`.

## Ship

Fetch tags with `git fetch origin --tags`. After committing, run `node tools/preflight.mjs`. With the hooks enabled, a push to main does this automatically. It builds a disposable local clone of HEAD, runs every Solo test, checks the catalog, direct references, artwork hashes and release tag, then discards the clone. Ignored or unstaged files cannot fill gaps. It does not contact GitHub. Inspect the outgoing range and replay the updated game before pushing.

CI checks the same files and verifies existing public notes before deploying. The Pages artifact also includes retired content-addressed artwork from the preceding release for open tabs. These files stay outside the new offline catalog. After deployment the release job rebuilds the checked-out commit and checks the live project URL, every file in the game catalog, service worker, licenses and retained artwork byte for byte before publishing notes. It retries transient failures for up to six attempts. If verification fails, Pages may already have changed. Check current main with `node tools/build.mjs` and `node tools/live-site.mjs --details` locally. Keep detailed output private. Retry the failed job if the expected bytes have propagated, or redeploy from current main if they have not. A mismatched deployment does not create a new tag or announce a release. New tags point to the verified main commit. On retries an existing tag stays on its original commit, which must belong to the same build on the first-parent history.

For a playable change bump the version in [release.mjs](public/release.mjs) and add a matching entry to the [release history](README.md). Run the stamp command, inspect the catalog changes and commit the source, notes and both metadata files together. After committing, rerun the checks above and `node tools/release.mjs`. Check the preview tag and target SHA. Documentation or tooling changes that leave the playable bytes unchanged retain the previous build and tag.

The workflow validates pull requests. On main, Pages receives only the generated site. The release step runs after deployment and refuses to move an existing tag. For rollback restore the known-good game sources on a new commit, increase the version and regenerate both metadata files. Keep the installed scope, save keys and identifiers stable.

Keep local profiles, credentials, private source documents and personal saves outside this repository.
