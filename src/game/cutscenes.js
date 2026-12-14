// Campaign cutscenes. Fictional characters only.
// Each beat: { who, text, sting?, set?: { actorName: { x, show, form, flip } } }.
// A beat may also set smog (the haze over the stage), sky (Act II sky murk, 0-1) and gray
// (how drained of colour the scene is, 0-1); later beats keep the last value set.
// sting: an emotion from stings.js that plays a short sound when the line appears (most lines have none).
// orb: true (Oracle lines only) makes her orb blaze while the line is on screen, for her prophecies.
// Actors: mongo, architect (form "gardener" | "overseer"), scout1, scout2, mega1, tusker1, tusker2,
// auditor, oracle. flip: true turns a Muse to face right (when it's on the Grove's side).
// x is in stage pixels (stage is 960 wide); "who" names the speaker.

export const NAMES = {
  mongo: "Mongo Leaf", architect: "The Architect", overseer: "Muse Overseer",
  scout: "Muse Scout", narrator: "", auditor: "Licence Auditor", tusker: "Tusker", belcher: "Smog Belcher", drone: "Lock Drone",
  spare: "Hot Spare", oracle: "The Oracle", voice: "A voice from the racks", mega: "Mega Muse",
};

// Act II cutscenes are drained of colour to match each level's smog % (the level itself then
// grays with the live smog, see App.jsx): 25% at level 6, full black and white for the last one.
export const CUTSCENE_GRAY = {
  smog: 0.25, // level 6
  river: 0.5, lockin: 0.5, serverfarm: 0.75, // levels 7-9 (matches each level's smog %)
  oracle: 1, oracleEnd: 1, // level 10 (the ending brings the colour back, beat by beat)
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
    { who: "narrator", sting: "tense", text: "Out of the haze stomps something that is not a Muse: a Tusker, one of Monolith's machine-elephants. Cobalt plates, steel-grey trunk, cold silver eyes.",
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
  serverfarm: [
    { who: "narrator", sting: "tense", text: "The trail of smog leads to its source: Monolith's server farm. Rack after humming rack, as far as the eye can see.",
      smog: 0.75, set: { mongo: { x: 230, show: true }, architect: { x: 430, show: true, form: "gardener" } } },
    { who: "mongo", text: "It's SO hot in here. And I can barely see my own leaves." },
    { who: "architect", sting: "ominous", text: "Smog's at 75%. Our dew plants are down to a quarter power. In here, Watts are everything." },
    { who: "architect", text: "Good news: every rack vents heat, so there are Heat Vents everywhere. Bad news: nothing grows on the racks themselves." },
    { who: "mongo", sting: "comic", text: "Then we don't grow on them. We HACK them. Tap a rack, spend 100 Watts, and it's a Grove Node firing docs for us!" },
    { who: "narrator", sting: "tense", text: "A Tusker stomps out between the racks, a little backup server strapped to its back, lights blinking.",
      set: { tusker1: { x: 860, show: true, form: "spare" } } },
    { who: "spare", sting: "shock", text: "PRRAWNK. HIGH AVAILABILITY. FIVE NINES." },
    { who: "architect", text: "A Hot Spare. Knock it down and it reboots from its backup. You have to beat it twice." },
    { who: "mongo", sting: "comic", text: "Then this place needs cooling down. Literally." },
    { who: "narrator", sting: "hopeful", text: "New plant! Fan Palm runs on Watts, so smog can't touch it. Every few seconds it blasts a gust down its row that shoves enemies back." },
    { who: "voice", sting: "ominous", text: "...I have foreseen your arrival, little Grove. Come deeper. Come to me." },
    { who: "mongo", sting: "triumphant", text: "Whoever that is, we're coming. Web scale, all the way down!" },
  ],
  oracle: [
    { who: "narrator", sting: "ominous", text: "At the very heart of the server farm, a robed figure floats above the smog, a gold halo turning slowly behind its head. The smog is so thick here that the sun is gone.",
      smog: 1, set: { mongo: { x: 250, show: true }, architect: { x: 430, show: true, form: "gardener" } } },
    { who: "oracle", sting: "shock", orb: true, text: "Welcome, Grove. I am the Oracle. I have predicted every query you will ever make.",
      set: { oracle: { x: 770, show: true } } },
    { who: "mongo", text: "You're... a fortune-teller?" },
    { who: "oracle", sting: "comic", text: "I am a highly advanced predictive engine. But yes. Cross my orb with Watts." },
    { who: "oracle", sting: "ominous", orb: true, text: "Smog is at 100%. Your Leafs cannot breathe, no dew falls from this sky, and I foresee your defeat." },
    { who: "architect", sting: "hopeful", text: "Then it's time. Mongo Labs has been saving this one for exactly this moment." },
    { who: "narrator", sting: "hopeful", text: "New plant! Kanopy Leaf grows dew and keeps the air clean in the 3×3 around it, for good. Anything planted under it works at full power." },
    { who: "oracle", sting: "tense", orb: true, text: "Cute. I foresaw that too. The herd will trample your little canopy." },
    { who: "narrator", sting: "shock", text: "Then, from behind the Grove, a familiar neon glow.",
      set: { mongo: { x: 320 }, architect: { x: 490 }, scout1: { x: 95, show: true, flip: true }, mega1: { x: 185, show: true, flip: true } } },
    { who: "scout", text: "Hey, Grove! Room for a few more on the team?" },
    { who: "mongo", sting: "shock", text: "MUSES?!" },
    { who: "scout", text: "Monolith's smog is clogging the fans in our Tower too. Enterprise scale can't scale if it can't breathe." },
    { who: "architect", sting: "comic", text: "Old colleagues! I still have the hoodie." },
    { who: "oracle", sting: "betrayal", orb: true, text: "Ah, the Architect. The gardener who sold out his Grove for a corner office. I foresee you will run again." },
    { who: "architect", sting: "sad", text: "...Maybe I used to be that guy." },
    { who: "mongo", sting: "hopeful", text: "Not anymore, boss. Grove, Muses, Architect: the unlikeliest team in the whole data center." },
    { who: "scout", sting: "triumphant", text: "When the Oracle shows up, we'll charge in from the left of the lanes and take on the Tuskers. You hold the line!" },
    { who: "oracle", sting: "ominous", orb: true, text: "Recruit whoever you like. When my great herd arrives, all of you will be trampled together." },
    { who: "mongo", sting: "triumphant", text: "Web scale and enterprise scale, together. Let's clear the sky!" },
  ],
  oracleEnd: [
    { who: "oracle", sting: "shock", text: "Impossible... my models were ninety-nine point nine percent confident...",
      smog: 1, set: { mongo: { x: 320, show: true }, architect: { x: 490, show: true, form: "gardener" }, oracle: { x: 770, show: true }, scout1: { x: 95, show: true, flip: true }, mega1: { x: 185, show: true, flip: true } } },
    { who: "oracle", sting: "sad", text: "I did not... foresee... teamwork." },
    { who: "architect", text: "Turns out the golden hoodie still fits. It just took a whole Grove to remind me what it's for." },
    { who: "narrator", sting: "hopeful", text: "The crystal ball flickers out. Deep in the farm, the smokestacks cough once, and go quiet.",
      smog: 0.4, sky: 0.5, gray: 0.5, set: { oracle: { show: false } } },
    { who: "architect", text: "Monolith will still be out there. It never deletes anything. But it'll have to breathe the same air as the rest of us now." },
    { who: "scout", sting: "comic", text: "So... does the Grove do team lunches?" },
    { who: "mongo", sting: "hopeful", text: "Door's always open.", smog: 0, sky: 0, gray: 0 },
    { who: "narrator", sting: "triumphant", text: "Blue sky over the Grove again. Web scale, enterprise scale, and clean air for everyone. End of Act II. Thanks for playing!" },
  ],
};
