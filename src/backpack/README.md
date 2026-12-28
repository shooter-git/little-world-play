# Backpack and camp

[backpack.mjs](backpack.mjs) describes items and ownership. [backpack-view.mjs](backpack-view.mjs) renders them. [backpack-flow.mjs](backpack-flow.mjs) coordinates animation, dispatch and acknowledgement.

Keep rejected actions visible inside the open pack. Check rapid taps, cancellation during animation and a delayed response. Only the simulation should change item state.

For camp, separate rules in [campsite.mjs](campsite.mjs), interface in [campsite-ui.mjs](campsite-ui.mjs) and scenery in [kindling.mjs](kindling.mjs).
