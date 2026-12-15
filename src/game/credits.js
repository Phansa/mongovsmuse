// The end-of-act finales: a victory dance, a credits roll, then a post-credits tag.
// Act I ends after the Muse Overseer (level 5), Act II after the Oracle (level 10).
// Each credit is [name, role]. A name in `plants` / `foes` must match the game's own names
// (tests/finale.test.mjs checks them against PLANTS and the cutscene NAMES).

export const FINALES = {
  1: {
    cheer: "THE GROVE IS WEB SCALE!",
    small: "🎉 Hooray! Hooray! Hooray! 🎉",
    rollSecs: 26,
    credits: [
      ["MONGO vs MUSE", ""],
      ["Starring", ""],
      ["Mongo Leaf", "as itself"],
      ["The Architect", "as the Head Gardener, briefly the Muse Overseer"],
      ["Brace Sprout · Twin Brace", "as the front line"],
      ["Index Ivy", "as the slowdown"],
      ["Replica Set Root", "as the wall (and its replica)"],
      ["Shard Shrub", "as three lanes at once"],
      ["Drop Bloom · TTL Thistle", "as the big red buttons"],
      ["The Muses", "as themselves, at enterprise scale"],
      ["", ""],
      ["Game design", "Phansa"],
      ["Music", "Original breakcore, played live by your browser"],
      ["Built with", "React, Vite and a lot of dew"],
      ["Made with", "Claude"],
      ["", ""],
      ["No Muses were permanently harmed.", "They were rolled back."],
    ],
    tag: {
      line: "Meanwhile, across the river…",
      quote: "“The Muse Tower is hiring again. All your Grove are belong to… next quarter.”",
      end: "The End?",
    },
  },
  2: {
    cheer: "THE SKY IS CLEAR!",
    small: "🎉 The Grove, the Muses and the Architect, together! 🎉",
    rollSecs: 40,
    credits: [
      ["MONGO vs MUSE", "Act II · The Smog of Monolith"],
      ["Starring", ""],
      ["Mongo Leaf", "as itself, breathing easier"],
      ["The Architect", "as the Head Gardener, golden hoodie and all"],
      ["The Muses", "as the Grove's unlikeliest teammates"],
      ["", ""],
      ["The Grove", ""],
      ["Kanopy Leaf", "as the clean-air canopy"],
      ["Scrubber Fern", "as the air filter"],
      ["Thermal Moss", "as the spark collector"],
      ["Arc Orchid · Storm Orchid", "as the lightning"],
      ["Coolant Lily", "as the river guard"],
      ["Firewall Gourd", "as the hot wall"],
      ["Migration Vine", "as the lock pick"],
      ["Fan Palm", "as the breeze"],
      ["Grove Node", "as the rack that switched sides"],
      ["", ""],
      ["From Monolith", ""],
      ["Tusker", "as the herd"],
      ["Smog Belcher", "as the smokestack"],
      ["Lock Drone", "as the sales team"],
      ["Hot Spare", "as the backup plan"],
      ["Licence Auditor", "as the paperwork"],
      ["The Oracle", "as the one who didn't foresee teamwork"],
      ["", ""],
      ["Game design", "Phansa"],
      ["Music", "Foundry breakcore, played live by your browser"],
      ["Clean air by", "Everyone, working together"],
      ["Made with", "Claude"],
      ["", ""],
      ["No Tuskers were permanently harmed.", "Monolith never deletes anything."],
    ],
    tag: {
      line: "Meanwhile, in a neon city upriver…",
      quote: "“Hello, Gardener. The Coalition has a gift for your Grove. I never sleep.”",
      end: "Act III: Always Connected",
      tv: true, // Magenta's TV switches on (and, for a frame or two, something else looks out)
      next: "Play Act III ▶",
    },
    // who dances in the back row (Act II plants) and the front row, arm in arm
    dancers: ["kanopy", "fern", "moss", "orchid", "lily", "vine", "gourd", "palm", "storm"],
  },
};

// Plant names in the credits (for the test): every credit name that is a plant, split on " · ".
export const creditNames = (act) => FINALES[act].credits.flatMap(([a]) => a.split(" · ")).filter(Boolean);
