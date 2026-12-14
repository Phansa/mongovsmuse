// Campaign cutscenes. Fictional characters only.
// Each beat: { who, text, sting?, set?: { actorName: { x, show, form } } }.
// sting: an emotion from stings.js that plays a short sound when the line appears (most lines have none).
// Actors: mongo, architect (form "gardener" | "overseer"), scout1, scout2.
// x is in stage pixels (stage is 960 wide); "who" names the speaker.

export const NAMES = {
  mongo: "Mongo Leaf", architect: "The Architect", overseer: "Muse Overseer",
  scout: "Muse Scout", narrator: "", auditor: "Licence Auditor", tusker: "Tusker", belcher: "Smog Belcher", drone: "Lock Drone",
};

// Act II cutscenes are drained of colour as the smog spreads (cutscenes only, not gameplay):
// 25% grey at level 6, getting worse each level, full black and white for the last one.
export const CUTSCENE_GRAY = {
  smog: 0.25, // level 6
  river: 0.45, lockin: 0.6, serverfarm: 0.8, // levels 7-9 (planned)
  oracle: 1, oracleEnd: 1, // level 10 (planned)
};

// Act II cutscenes are set in the daytime, under a sky the smog chokes a little more
// each level: 0 = clear blue, 1 = brown-grey murk with the sun barely showing.
// A new Act II scene adds its id here.
export const CUTSCENE_SKY = {
  smog: 0.2, // level 6
  river: 0.4, lockin: 0.6, serverfarm: 0.8, // levels 7-9
  oracle: 1, oracleEnd: 1, // level 10
};

export const CUTSCENES = {
  prologue: [
    { who: "narrator", sting: "hopeful", text: "The Grove of Mongo: a happy garden of documents, where every schema is free to grow.",
      set: { mongo: { x: 250, show: true }, architect: { x: 420, show: true, form: "gardener" } } },
    { who: "architect", text: "Morning, team! Another beautiful day of flexible schemas." },
    { who: "mongo", text: "Web scale, boss! The dew's fresh and the docs are flowing." },
    { who: "scout", sting: "tense", text: "Psst. Gardener. The Muse Tower has a corner office with your name on it.",
      set: { scout1: { x: 760, show: true } } },
    { who: "architect", sting: "comic", text: "A corner office? With a view of the river?" },
    { who: "mongo", text: "Boss? They're just scouts. Right?" },
    { who: "architect", sting: "ominous", text: "Hold the line today, team. I... need to take a meeting.",
      set: { architect: { x: 600 } } },
  ],
  defection: [
    { who: "narrator", sting: "ominous", text: "That evening, the Head Gardener walked across the river to the gleaming Muse Tower.",
      set: { mongo: { x: 250, show: true }, architect: { x: 640, show: true, form: "gardener" }, scout1: { x: 800, show: true } } },
    { who: "scout", sting: "comic", text: "Welcome aboard! Here's your hoodie. It's enterprise grade." },
    { who: "architect", text: "Well... it IS very cozy...", set: { architect: { form: "overseer" } } },
    { who: "overseer", sting: "betrayal", text: "I am the Muse Overseer now. The Grove will be absorbed into the Muse network." },
    { who: "mongo", sting: "sad", text: "Wait... is that our old badge?" },
    { who: "overseer", text: "All your Grove are belong to us." },
    { who: "overseer", text: "Synergy, Mongo. You'll understand when you're enterprise scale.",
      set: { architect: { x: 760 }, scout2: { x: 860, show: true } } },
    { who: "mongo", sting: "triumphant", text: "Then we'll hold the Grove without you. Plants, we're web scale!" },
  ],
  recruiting: [
    { who: "overseer", sting: "tense", text: "Welcome to the Recruiting Drive! Our new hires are FAST. Ask about our benefits.",
      set: { mongo: { x: 250, show: true }, architect: { x: 740, show: true, form: "overseer" }, scout1: { x: 600, show: true }, scout2: { x: 860, show: true } } },
    { who: "mongo", text: "Fast? Then we bring two of everything." },
    { who: "narrator", sting: "hopeful", text: "New plants! Twin Brace fires two docs at once. Index Ivy slows Muses down." },
  ],
  takeover: [
    { who: "overseer", sting: "ominous", text: "I've prepared an offer you can't refuse. Also, a very large wave.",
      set: { mongo: { x: 250, show: true }, architect: { x: 740, show: true, form: "overseer" }, scout1: { x: 620, show: true }, scout2: { x: 860, show: true } } },
    { who: "mongo", text: "Replica Set Root, you're with me. If one of us falls, another takes over." },
    { who: "narrator", sting: "hopeful", text: "New plants! Replica Set Root is a wall that fails over to a fresh copy once. Drop Bloom charges for a second, then wipes every Muse in a 3×3 area." },
  ],
  merger: [
    { who: "overseer", sting: "tense", text: "Synergy! Our Muses now merge... and when you drop one, it splits into three across the lanes.",
      set: { mongo: { x: 250, show: true }, architect: { x: 740, show: true, form: "overseer" }, scout1: { x: 620, show: true }, scout2: { x: 860, show: true } } },
    { who: "mongo", text: "Then we shard too. Shard Shrub, cover three lanes!" },
    { who: "narrator", sting: "hopeful", text: "New plant! Shard Shrub fires into its own lane and both lanes next to it. Handy when Muses split, and so is a Drop Bloom dropped right where they burst!" },
  ],
  boss: [
    { who: "overseer", sting: "ominous", text: "I built this Grove. Now it scales with ME.",
      set: { mongo: { x: 250, show: true }, architect: { x: 700, show: true, form: "overseer" } } },
    { who: "mongo", text: "We're web scale. We were ALWAYS web scale." },
    { who: "overseer", sting: "tense", text: "Web scale? Hah. Let me show you... ENTERPRISE... SCALE!", set: { architect: { form: "golden" } } },
    { who: "mongo", sting: "shock", text: "He's... glowing?!" },
    { who: "overseer", text: "Maximum headcount! Infinite budget! I'll be onboarding recruits the whole time." },
    { who: "mongo", sting: "triumphant", text: "We'll need extra firepower to face him. Meet our newest recruit: TTL Thistle!" },
    { who: "narrator", sting: "hopeful", text: "New plant! TTL Thistle counts down, then expires every Muse in its row. Save it and your Drop Blooms for the Overseer!" },
    { who: "narrator", text: "Boss fight! The Overseer is huge and tough. A Rollback, Drop Bloom or TTL Thistle only knocks a chunk off him." },
  ],
  ending: [
    { who: "overseer", sting: "shock", text: "Impossible... the Grove... out-scaled me?",
      set: { mongo: { x: 250, show: true }, architect: { x: 620, show: true, form: "golden" } } },
    { who: "overseer", sting: "sad", text: "My budget... it's been... cut...", set: { architect: { form: "overseer" } } },
    { who: "architect", text: "Honestly? The corner office had no plants in it.", set: { architect: { form: "gardener", x: 520 } } },
    { who: "mongo", sting: "hopeful", text: "Door's always open, boss." },
    { who: "architect", text: "Maybe I'll visit. As a consultant." },
    { who: "narrator", sting: "triumphant", text: "The Grove of Mongo stays web scale. Thanks for playing! The End." },
  ],
  // ---- Act II: The Smog of Monolith ----
  smog: [
    { who: "narrator", text: "A season later, the Grove is thriving again. The Architect is back on the team, the dew is flowing... and then a grey haze rolls down the river.",
      smog: 0.15, set: { mongo: { x: 230, show: true }, architect: { x: 420, show: true, form: "gardener" } } },
    { who: "mongo", text: "Boss? Why does the dew taste like burnt toner?" },
    { who: "architect", text: "That smell... I know it. That's legacy infrastructure.", smog: 0.35 },
    { who: "narrator", sting: "ominous", text: "Upriver hums Monolith: an ancient relational empire and its endless data center. Its smokestacks pour waste heat and smog into the sky, day and night.", smog: 0.6 },
    { who: "architect", text: "Monolith never deletes anything. It just builds another server hall and vents the heat downstream." },
    { who: "narrator", sting: "tense", text: "Out of the haze stomps something that is not a Muse: a Tusker, one of Monolith's machine-elephants. Gunmetal plates. Red eyes.",
      set: { tusker1: { x: 870, show: true } } },
    { who: "mongo", sting: "comic", text: "That's... an elephant. A very large, very angry, very legacy elephant." },
    { who: "tusker", sting: "shock", text: "PRRRAAAWWNNK. ROW. LOCKED." },
    { who: "mongo", sting: "sad", text: "Everyone's coughing! Smog is at 25%, so every plant is down to 75% power. Slower dew, slower shots." },
    { who: "auditor", sting: "comic", text: "Greetings. This Grove is running unlicensed photosynthesis. Please stand by for an audit.",
      set: { auditor: { x: 720, show: true } } },
    { who: "architect", text: "Licence Auditors. Slow, armoured, and they never, ever leave." },
    { who: "architect", text: "But all that waste heat comes out of Heat Vents. Mongo Labs grew something for exactly this." },
    { who: "narrator", sting: "hopeful", text: "New plants! Thermal Moss grows only on Heat Vents and puffs out Watt sparks ⚡: tap them to collect, like dew. Arc Orchid spends Watts on a lightning arc that ignores armour, and Storm Orchid saves up for chain lightning that jumps between three." },
    { who: "architect", sting: "tense", text: "One more thing. When the Tuskers stampede, Rampagers charge straight down a lane. Nothing stops them: they trample every plant in the way, and they flatten Thermal Moss completely." },
    { who: "mongo", sting: "triumphant", text: "Smog or not, we're still web scale. Let's clear the air!" },
  ],
  river: [
    { who: "narrator", sting: "sad", text: "Downstream of Monolith runs the Oplog River, which once carried every new idea to the Grove. Now it crawls along, slow and grey.",
      smog: 0.5, set: { mongo: { x: 230, show: true }, architect: { x: 430, show: true, form: "gardener" } } },
    { who: "mongo", text: "The Oplog River! It used to tell us everything that changed upstream. Now it smells like a server room that hasn't been dusted since 1998." },
    { who: "architect", text: "Monolith's runoff. Keep dumping data and never cleaning it, and any lake becomes a data swamp." },
    { who: "architect", sting: "ominous", text: "Smog's at 50% now. Every plant we've got is running at half power." },
    { who: "narrator", sting: "tense", text: "Something wades out of the haze, coughing black soot from a smokestack on its back.",
      set: { tusker1: { x: 860, show: true, form: "belcher" } } },
    { who: "belcher", sting: "shock", text: "PRRAWNK. COMPACTING... EMISSIONS... NOW." },
    { who: "architect", text: "A Smog Belcher. The longer one lives, the thicker the smog gets, and it never clears. Take them down first!" },
    { who: "mongo", text: "But how do we fight with half our power?" },
    { who: "architect", text: "Mongo Labs has been growing something in the back greenhouse. A fern that scrubs the air clean." },
    { who: "narrator", sting: "hopeful", text: "New plants! Scrubber Fern clears the smog in the 3×3 around it for 60 seconds, then wilts. You can only grow one at a time, and a stampede flattens it instantly. Coolant Lily floats on the stream, the only thing that grows there, and slows Tuskers as they wade." },
    { who: "mongo", sting: "triumphant", text: "Clean air, full power, web scale. Let's go!" },
  ],
  lockin: [
    { who: "narrator", sting: "tense", text: "Past the river, the Grove's edge is quiet. Too quiet. A glossy brochure flutters down out of the smog.",
      smog: 0.6, set: { mongo: { x: 230, show: true }, architect: { x: 430, show: true, form: "gardener" } } },
    { who: "mongo", text: "\"Monolith Premium: one easy lifetime contract. Cancel anytime*.\" What's the little star for?" },
    { who: "architect", sting: "comic", text: "Read the fine print. \"*Cancellation available in the year 2999, in person, by fax.\"" },
    { who: "narrator", text: "Something buzzes in over the hedges: a drone with a heavy padlock swinging under it.",
      set: { tusker2: { x: 780, show: true, form: "drone" } } },
    { who: "drone", text: "BZZT. Congratulations! Your plant has been selected for an exclusive partnership." },
    { who: "architect", text: "Lock Drones. They fly right over the front line and clamp onto the first plant they reach. A locked plant does nothing at all: no dew, no shots." },
    { who: "drone", sting: "ominous", text: "Switching providers incurs an early exit fee. The fee is your Grove." },
    { who: "mongo", text: "Then we shoot it off! Anything behind a locked plant can still hit the drone." },
    { who: "architect", text: "And when nothing's behind it, we migrate. Mongo Labs grew a vine that pulls a drone off any plant right next to it." },
    { who: "narrator", sting: "hopeful", text: "New plant! Migration Vine rips a Lock Drone off a locked plant in the 3×3 around it and smashes it. It needs a few seconds to grow back between grabs, slower in smog, and it can't free itself, so keep the drones off it!" },
    { who: "architect", text: "And since the Replica Set Root went back to the greenhouse, Mongo Labs baked us a new wall. It runs on Watts, and it runs HOT." },
    { who: "narrator", sting: "hopeful", text: "New plant! Firewall Gourd is a tough wall paid for with Watts. Anything that bites it gets singed. It takes a while to regrow, and a stampede flattens it, so place it where it counts." },
    { who: "mongo", sting: "triumphant", text: "No contracts, no lock-in. We're web scale, and we're free to move!" },
  ],
};
