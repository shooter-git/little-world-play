# Game loop and saves

[main.mjs](main.mjs) starts the browser client, connects input and UI, and advances the frame. [simulation.mjs](simulation.mjs) owns state changes. Keep rules there so that replaying the same input does not depend on the display refresh rate.

[solo.mjs](solo.mjs) adapts local play and persists the current and previous journeys together. Preserve the explorer identity and storage format. [remote-motion.mjs](remote-motion.mjs) smooths movement between snapshots.

Run the [save tests](../../tests/solo.test.mjs) after a build. Verify a returning save in an isolated profile before shipping changes.
