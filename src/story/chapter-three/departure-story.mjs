// Player-facing earned evidence; no concealed premise or author-only material.
export const DEPARTURE_STORY=[
  {
    "id": "C3-01",
    "title": "A shore to build from",
    "investigation": {
      "question": "Who ran this hoist after Rowan vanished?",
      "encounter": "The Crown strip matches the hoist log for 20 Rainmoot. The flap lifts over an old Builder hull plan.",
      "earned": "Someone ran this hoist on 20 Rainmoot—the day after Rowan vanished from the orrery. Under the blueprint flap sits an old Builder design for a sealed cabin that can ride out of Aven’s air. Rook has the spare drive core, Mira has resin-fibre seals, and Iona knows the old flooded yards. If Rowan found a way up there, we’re going to build one too.",
      "unknown": "The strip has a date, but no signature.",
      "next": "The yard is awake. Refit the sealed hull and take a first clean reading above the ridge.",
      "journal": "The yard is awake. Refit the sealed hull and take a first clean reading above the ridge."
    },
    "dialogue": {
      "speaker": "Rook",
      "text": "Hold on. That’s the morning after Rowan left Eira at Northlight. Someone came down here, woke this recorder, and pulled an empty hull out of the lower rack. There’s a spare ceramic drive core still crated in the back bay. We don’t have to build the whole journey today—let’s see if the frame holds and whether the first hop comes back in one piece."
    }
  },
  {
    "id": "C3-02",
    "title": "First fire, first hop",
    "investigation": {
      "question": "Can we hold a quiet bearing before the drive overheats?",
      "encounter": "Kill the drive on the first hop. The bearing clears, but the drive runs hot.",
      "earned": "The instant I killed thrust at the top of the climb, the receiver cleared. While the engine burns, we’re deaf; when we coast, the signal locks sharp—pulling out beyond the headland. One hop proved she flies. Now we keep her cool long enough to climb.",
      "unknown": "The drive ran hot even on that short climb.",
      "next": "Recover the Builder condenser from the Flooded Works below the coast.",
      "journal": "Recover the Builder condenser from the Flooded Works below the coast."
    },
    "dialogue": {
      "speaker": "Rook",
      "text": "Cleared the ridge on the first live fire. Suppose I’ll have to stop calling it a workbench. Only problem is that drive ran hot in ten seconds flat—if you want to push past the coast, you’re going to need a proper cooling loop. Talk to Iona. The old flooded sub-yard below Shell Cove still has a Builder condenser sitting on the bottom."
    }
  },
  {
    "id": "C3-03",
    "title": "Water for the journey",
    "investigation": {
      "question": "Who cleared a path through the flooded works?",
      "encounter": "Follow the relocated lamp bracket and the salvage sketch to recover the condenser.",
      "earned": "Cooling loop held steady all the way past the headland, and Iona’s closed air-mantle is almost ready. The deeper question won’t let go: whoever cleared that flooded doorway was salvaging parts just like us. Was it Rowan—or did Rowan find someone else’s hull already waiting?",
      "unknown": "We can carry our own air. Whose hand moved the lamp bracket?",
      "next": "Stabilize the nose against upper-ridge crosswinds and build a thruster pack for thin air.",
      "journal": "Stabilize the nose against upper-ridge crosswinds and build a thruster pack for thin air."
    },
    "dialogue": {
      "speaker": "Iona",
      "text": "Saw your sketch from the vault wall. Smart design—runs closed-circuit off the cabin tank. Remember what I told you about the reef siphon? It’s useless if Aster’s air is thin. This mantle carries your own sky on your back. Someone moved that bracket inside the flooded works to clear a heavy load—recently enough that barnacles haven’t grown over the bolt holes. A mark tells you where someone worked. It still doesn’t tell us how anyone got past the sky without a yard full of friends."
    }
  },
  {
    "id": "C3-04",
    "title": "A steadier hull, a smaller pair of wings",
    "investigation": {
      "question": "Could a wing fly in that thin sky?",
      "encounter": "Prove the trim under both winds and release the Trailjet catch.",
      "earned": "Steady nose, clear glass—and for the first time, land on Aster. A dark rocky shore framed by surf, under a skin of air so thin you can barely call it a sky. A glider won’t catch there. And if gravity’s half what it is at home, one careless jump could carry me straight over a cliff.",
      "unknown": "Jun’s Trailjet brings its own thrust. Can we carry enough air too?",
      "next": "Run a ground test on the breathing mantle and Trailjet before pushing into the upper air.",
      "journal": "Run a ground test on the breathing mantle and Trailjet before pushing into the upper air."
    },
    "dialogue": {
      "speaker": "Jun",
      "text": "My old canopy loves thick, generous air. If Aster’s sky is half as thin as Safa says, fabric’s just dead weight up there—you’ll need something that makes its own push. Just promise me you won’t burn your eyebrows off on the first hop, all right?"
    }
  },
  {
    "id": "C3-05",
    "title": "Higher than the old wings",
    "investigation": {
      "question": "What happens if we send the harbour call once and wait?",
      "encounter": "Five beats, three seconds, then two short flashes.",
      "earned": "Above the air, the signal stopped sounding like a machine. Behind the five-beat relay came two crisp pulses—short, short. Mira recognized it before I could even point. Whatever is waiting on Aster knows the greeting Rowan learned on Mira’s porch.",
      "unknown": "Who else knows the greeting?",
      "next": "Run one final staging rehearsal to lock the exact landing zone on Aster.",
      "journal": "Run one final staging rehearsal to lock the exact landing zone on Aster."
    },
    "dialogue": {
      "speaker": "Safa",
      "text": "Somebody on that shore knows Fernwood’s moth code. Which means we aren’t guessing anymore."
    }
  },
  {
    "id": "C3-06",
    "title": "Choose a departure",
    "investigation": {
      "question": "Where can we land and still get back?",
      "encounter": "Choose a course. Seven friends gather at the cradle.",
      "earned": "The bearing crosses the dark gap in Aster’s coastal shelf. Nori drew a return curve to Aven on the back of her tide card. “Mark the way back as carefully as the way out.” I tucked Mira’s cedar sprig beside Rowan’s pinecone.",
      "unknown": "I can trace the way home with my thumb.",
      "next": "Take Wayfarer to Aster. Leave room to brake.",
      "journal": "Take Wayfarer to Aster. Leave room to brake."
    },
    "dialogue": {
      "speaker": "Eira",
      "text": "The chart can carry you to the shore. Nothing on paper can promise what you’ll find past the surf."
    }
  },
  {
    "id": "C3-07",
    "title": "Another shore ahead",
    "investigation": {
      "question": "Did Rowan reach this stone?",
      "encounter": "Seat the Tide Lantern in the hollow and lift out the fern-stamped bail.",
      "earned": "Above the tide line, someone cut a flat seat for a lamp—and wedged under the rock lip was the brass bail off Mira’s spare lantern. Rowan didn’t stop at Northlight. He made it all the way to this shore. How he crossed without Wayfarer, I still don’t know—but the receiver is pulling straight inland.",
      "unknown": "Who is on the ridge?",
      "next": "Explore the arrival shelf, then return to Wayfarer before the light fails.",
      "journal": "Explore the arrival shelf, then return to Wayfarer before the light fails."
    },
    "dialogue": {
      "speaker": "Explorer’s journal",
      "text": "It wasn’t a machine. Someone inland just answered Mira’s lantern—and they’re waiting for us to come up the ridge."
    }
  }
];
export const DAWNWELL=[["Mira", "Wait. Look at those last two dashes. Short, short."], ["Safa", "That’s not a Builder calibration tone. And an automated relay doesn’t improvise new cadence out of thin air."], ["Mira", "It’s my window moth’s hello. Rowan spent an entire morning in the conservatory learning how to flash it back on his palm."], ["Rook", "You heard it shifting before the needle even settled. Well—looks like Safa finally got her proof."], ["Safa", "Somebody on that shore knows Fernwood’s moth code. Which means we aren’t guessing anymore."]];
export const FAREWELL=[["Mira", "Bring Rowan home if he’s standing on that rock. If he’s being stubborn—tell him his coffee tin is officially empty."], ["Jun", "Remember—thin air, light boots. Don’t try to look graceful on your first jump."], ["Iona", "Two slow breaths before you crack the hatch. Let the seals tell you they’re holding."], ["Safa", "Measure twice before you decide what anything means. Write everything down—especially the parts that refuse to fit."], ["Nori", "Shellsong stays burning till your struts touch back down on this stone. Don’t make me waste lamp oil."], ["Eira", "The chart can carry you to the shore. Nothing on paper can promise who is waiting past the surf."], ["Rook", "She’s sound. Don’t bend my landing struts, kid."]];
export const FIRST_YARD="So Eira wasn’t exaggerating. Rowan really did point you at the sky. You’re not reaching that on a canvas wing. Come on—there’s an old pre-settlement service yard cut into the canyon below the station. Same builders who dug Iona’s reef channels and my resonator. Folks up here haven’t touched it in fifty years. Before we dream about leaving the ground, let’s see if the old gantry can still lift dead weight without snapping.";
export const WRIST_TEST="Good. Hate to watch you jam yourself halfway out your own door on another planet.";
