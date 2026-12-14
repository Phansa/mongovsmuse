// All gameplay numbers live here so balancing is one file.
export const ROWS = 5;
export const COLS = 9;
export const BOARD_X = 110;
export const BOARD_Y = 34;
export const CELL_W = 92;
export const CELL_H = 94;
export const BOARD_W = COLS * CELL_W;
export const BOARD_H = ROWS * CELL_H;
export const CANVAS_W = 960;
export const CANVAS_H = BOARD_Y + BOARD_H + 30;

export const START_DEW = 100;

// cooldown: seconds (game time, so 2x halves it) before another can be planted.
// Act II smog weakens every plant: at 25% smog they run at 75% power (dew and firing speed).
// Plants marked smogProof (the Watt-powered ones) ignore it. Flip it here to change that.
export const PLANTS = {
  leaf: {
    name: "Mongo Leaf", cost: 50, hp: 300, blurb: "Grows dew",
    firstDrop: 6, dropEvery: 11, cooldown: 5,
  },
  brace: {
    name: "Brace Sprout", cost: 100, hp: 300, blurb: "Fires { } docs",
    fireEvery: 1.4, damage: 20, lanes: [0], cooldown: 5,
  },
  twin: {
    name: "Twin Brace", cost: 200, hp: 300, blurb: "Fires 2 docs",
    fireEvery: 1.4, damage: 20, lanes: [0], volley: 2, cooldown: 12,
  },
  root: {
    name: "Replica Set Root", cost: 75, hp: 800, blurb: "Wall, fails over once", cooldown: 20,
  },
  ivy: {
    name: "Index Ivy", cost: 150, hp: 300, blurb: "Slows enemies",
    fireEvery: 1.6, damage: 15, lanes: [0], slow: 3, cooldown: 10,
  },
  shard: {
    name: "Shard Shrub", cost: 200, hp: 300, blurb: "Hits 3 lanes",
    fireEvery: 1.6, damage: 20, lanes: [-1, 0, 1], cooldown: 15,
  },
  // one-shot plants: charge for `fuse` seconds, then go off and are used up
  drop: {
    name: "Drop Bloom", cost: 150, hp: 300, blurb: "Wipes a 3×3 area",
    fuse: 1, bomb: "area", cooldown: 35,
  },
  ttl: {
    name: "TTL Thistle", cost: 125, hp: 300, blurb: "Expires its whole row",
    fuse: 1.5, bomb: "row", cooldown: 35,
  },
  // ---- Act II: the smog. Watts come from Heat Vents ----
  moss: {
    name: "Thermal Moss", cost: 50, hp: 300, blurb: "On a vent: tap its ⚡ sparks",
    act2: true, smogProof: true, fragile: true, ventOnly: true, wattEvery: 4, watts: 10, cooldown: 5,
  },
  orchid: {
    name: "Arc Orchid", cost: 0, wattCost: 60, hp: 300, blurb: "Arc ignores armour",
    // the starter Watt shooter: one arc, one enemy
    act2: true, smogProof: true, fireEvery: 2, damage: 34, chain: 1, chainRange: 150, cooldown: 8,
  },
  lily: {
    name: "Coolant Lily", cost: 125, hp: 300, blurb: "Floats on the river, slows",
    act2: true, waterOnly: true, fireEvery: 1.6, damage: 18, lanes: [0], slow: 3, cooldown: 10,
  },
  storm: {
    name: "Storm Orchid", cost: 0, wattCost: 150, hp: 300, blurb: "Chain lightning ×3",
    // the big one you save Watts for: the arc jumps to up to 3 enemies, even across rows
    act2: true, smogProof: true, fireEvery: 2.8, damage: 24, chain: 3, chainRange: 150, cooldown: 18,
  },
  fern: {
    name: "Scrubber Fern", cost: 50, hp: 300, blurb: "Clean air 3×3 · one at a time",
    act2: true, fragile: true, clean: 1, lifetime: 60, cooldown: 60, // wilts after 60 seconds; the cooldown matches, so only one at a time
  },
  gourd: {
    name: "Firewall Gourd", cost: 0, wattCost: 75, hp: 1500, blurb: "Tough wall · hot to bite",
    // Act II's wall, bought with Watts. Anything chewing on it gets singed for `burn` damage a second.
    // Counterplay: a long cooldown, it costs Watts you'd otherwise spend on Orchids, and a stampede
    // flattens it outright (fragile), just like Thermal Moss.
    act2: true, smogProof: true, fragile: true, burn: 8, cooldown: 25,
  },
  vine: {
    name: "Migration Vine", cost: 100, hp: 300, blurb: "Frees locked plants nearby",
    // every `fireEvery` seconds (smog slows it) it yanks one Lock Drone off a plant in the 3x3 around it
    // and smashes it for `damage`. It can't free itself, so a drone that locks the vine shuts it down.
    act2: true, migrate: 1, fireEvery: 6, damage: 200, cooldown: 12,
  },
  palm: {
    name: "Fan Palm", cost: 0, wattCost: 50, hp: 300, blurb: "Gusts blow its row back",
    // a server-room cooling fan grown into a palm: every `fireEvery` seconds, when an enemy is within
    // `range` tiles ahead, a gust shoves every walker in its row back `push` pixels (bosses don't budge).
    // Each enemy is pushed a little less every time it's hit (x0.6), so it can't hold a lane on its own.
    act2: true, smogProof: true, gust: 1, fireEvery: 7, push: 55, range: 5, cooldown: 14,
  },
  node: {
    name: "Grove Node", cost: 0, wattCost: 100, hp: 700, blurb: "A hacked server rack",
    // no card: tap a server rack (level 9) to flash it with Mongo for `wattCost` Watts. It fires
    // docs down its lane, smog can't slow it, and Tuskers will try to smash it like any plant.
    act2: true, smogProof: true, noCard: true, fireEvery: 1.2, damage: 22, lanes: [0],
  },
  kanopy: {
    name: "Kanopy Leaf", cost: 125, hp: 400, blurb: "Grows dew · clean air 3×3",
    // Mongo Labs' big idea (level 10): a Mongo Leaf under a living canopy. It grows dew like a
    // Mongo Leaf and keeps the air clean in the 3x3 around it (itself included), for good.
    act2: true, clean: 1, firstDrop: 5, dropEvery: 11, cooldown: 15,
  },
  // ---- Act III: the Coalition's "smart garden" (played with the Magenta gardener) ----
  captcha: {
    name: "Captcha Cactus", cost: 50, hp: 900, blurb: "Wall · bots stop to solve it",
    // a cheap wall with a puzzle on its face: every bot that reaches it stands still for `solve`
    // seconds working out the captcha before it can start chewing (Duets aren't bots: they just bite)
    act3: true, captcha: 1, solve: 3.5, cooldown: 15,
  },
  nettle: {
    name: "Neon Nettle", cost: 175, hp: 300, blurb: "Laser hits its whole row",
    // a neon laser down its row that burns through every enemy in a line
    act3: true, beam: 1, fireEvery: 2.4, damage: 28, cooldown: 12,
  },
  clover: {
    name: "Checksum Clover", cost: 75, hp: 300, blurb: "Blocks forged orders 3×3",
    // Prompt Injectors can't slip a forged order into a plant in the 3x3 around it (itself included)
    act3: true, checksum: 1, cooldown: 12,
  },
  lichen: {
    name: "Lantern Lichen", cost: 100, hp: 300, blurb: "Shows what's real · 3 rows",
    // its light shows hallucinated enemies for what they are: any in its own row or the rows next to it fade away
    act3: true, lantern: 1, cooldown: 10,
  },
  airgap: {
    name: "Air-Gap Hedge", cost: 25, hp: 600, blurb: "Column 1 · cuts a lane off the AI",
    // level 14: planted in a lane's first column, it cuts that lane off from the gardener and the hive.
    // Magenta won't plant there and no suggestion or forged order can touch it: you plant that lane by hand.
    act3: true, airgap: 1, firstColOnly: true, cooldown: 4,
  },
  reboot: {
    name: "Reboot Rose", cost: 125, hp: 300, blurb: "Frees the hive's captives 3×3",
    // level 15: a one-shot like Drop Bloom, but it reboots instead of wiping. In the 3x3 around it,
    // assimilated Muses, Duets and Dots wake up and fight for the Grove, plants the hive took over come
    // back, bots take a heavy hit and the Singularity a light one. Every bloom lowers Sync too.
    act3: true, fuse: 1, bomb: "reboot", cooldown: 25, handAnywhere: true,
  },
};
// Plants for Quick Battle, Atlas Infinite and Magenta (Act II and III plants need their acts).
export const BASE_PLANTS = Object.keys(PLANTS).filter((k) => !PLANTS[k].act2 && !PLANTS[k].act3);

export const MUSES = {
  muse: { hp: 200, speed: 17, dps: 45, color: "#d9cdbd", dark: "#a8997f", neon: "#5ef2ff", size: 1 },
  mega: { hp: 560, speed: 12, dps: 70, color: "#b9a6c9", dark: "#7f6a94", neon: "#ff5fa2", size: 1.25 },
  // campaign Muses
  scout: { hp: 150, speed: 28, dps: 40, color: "#cfd8ef", dark: "#8f9ec0", neon: "#7dff9a", size: 0.9 },
  // a big merged Muse: when it drops it splits into 3 weak splinters (its lane and both neighbours)
  merger: { hp: 380, speed: 13, dps: 55, color: "#e8c9a6", dark: "#b08f6a", neon: "#ffd35e", size: 1.3, splitsInto: "splinter" },
  splinter: { hp: 55, speed: 20, dps: 22, color: "#f0dcc2", dark: "#c4a582", neon: "#ffd35e", size: 0.7 },
  // Act II walkers: Tuskers, Monolith's machine-elephants (cobalt plating, steel-grey trim, silver eyes)
  tusker: { hp: 220, speed: 16, dps: 45, color: "#2f63c4", dark: "#5d636e", neon: "#dde5ee", size: 1, tusker: true },
  calf: { hp: 140, speed: 27, dps: 35, color: "#4277d6", dark: "#6a707b", neon: "#e8eef5", size: 0.78, tusker: true },
  bull: { hp: 600, speed: 11, dps: 75, color: "#24509f", dark: "#4e545e", neon: "#d0d9e4", size: 1.32, tusker: true },
  // Smog Belcher: a Tusker with a smokestack on its back. Every second it lives, the level's smog
  // rises by `belch` for good (capped at BELCH_CAP extra per level), so kill it fast.
  belcher: { hp: 320, speed: 13, dps: 45, color: "#33588f", dark: "#555b65", neon: "#ffb347", size: 1.1, tusker: true, belch: 0.005 },
  // Rampager: a Tusker that charges straight down one lane during stampede waves. It can't be hit,
  // blocked or stopped; it knocks half the max health off every plant it tramples, then leaves.
  rampage: { hp: 1, speed: 260, dps: 0, color: "#2a5bb8", dark: "#4f555f", neon: "#ff6a3d", size: 1.2, tusker: true, untargetable: true, trample: 0.5, warn: 2.2 },
  // Lock Drone: a flying padlock drone. It flies over walls and water, and clamps onto the first plant
  // it reaches: that plant is locked in and does nothing until the drone is shot down or a
  // Migration Vine next to it rips the drone off. Plants behind it in the row can shoot it.
  drone: { hp: 150, speed: 30, dps: 0, color: "#2f63c4", dark: "#4f555f", neon: "#ffb52e", size: 0.9, flies: true, lock: true },
  // Hot Spare: a Tusker with a backup rack on its back. The first time it drops, it reboots
  // (can't be hit for `rebootTime` seconds) and gets back up with `reboot` of its health. Once.
  spare: { hp: 260, speed: 15, dps: 45, color: "#2c5cb8", dark: "#5a606b", neon: "#7dffb0", size: 1.05, tusker: true, reboot: 0.5, rebootTime: 1.6 },
  // Licence Auditor: slow, armoured clipboard bot; { } docs only do half damage to it
  auditor: { hp: 520, speed: 9, dps: 50, color: "#8d93a3", dark: "#5c6272", neon: "#ff6b3d", size: 1.15, armor: 0.5 },
  // The Oracle: Monolith's fortune-telling AI, the Act II boss. Telegraphed prophecies (engine.js).
  oracle: { hp: 6200, speed: 4.2, dps: 120, color: "#2a4f9e", dark: "#3d4350", neon: "#c9a2ff", size: 1.8, boss: true, oracle: true },
  // ---- Act III: bots and the Coalition's "unaligned" units. Neon on dark gunmetal and lilac fur ----
  // Scraper: a fast spider-bot. While it bites a plant it scrapes dew straight out of your bank.
  scraper: { hp: 130, speed: 30, dps: 22, color: "#2a2f45", dark: "#8a93a8", neon: "#ff4fd8", size: 0.9, act3: true, bot: true, drain: 7 },
  // Deep Crawler: the big, slow, armour-plated Scraper
  crawler: { hp: 560, speed: 11, dps: 60, color: "#232838", dark: "#9aa3b8", neon: "#5ef2ff", size: 1.3, act3: true, bot: true, drain: 4 },
  // Prompt Injector: a hooded courier. The first plant it reaches, it whispers a forged order into
  // the gardener (unless a Checksum Clover covers that plant), then it chews like anyone else.
  injector: { hp: 210, speed: 18, dps: 30, color: "#3a1f5c", dark: "#9b7fc9", neon: "#ffd84d", size: 1, act3: true, bot: true, inject: 1 },
  // Duet: one fuzzy body, two singing heads. While both sing, enemies near it (its lane and the
  // lanes beside it) march faster. Knock it to half health and one head quits: it goes solo, faster.
  duet: { hp: 520, speed: 13, dps: 45, color: "#e9dff7", dark: "#b9a8d6", neon: "#5ef2ff", size: 1.1, act3: true, sing: 1.35, soloSpeed: 1.5, freeAs: "mega" },
  // Dots: three glowing orbs moving as one. Drop it and it splits into three Dots across three lanes.
  dots: { hp: 270, speed: 17, dps: 40, color: "#1a1030", dark: "#7dff9a", neon: "#ffd84d", size: 1, act3: true, bot: true, splitsInto: "dot", freeAs: "scout" },
  // Assimilated Muse (level 14 on): a Coalition Muse the hive has taken over, hex-eyed and violet.
  // Tougher and quicker than a Muse of Act I; drawn with the Muse art.
  amuse: { hp: 240, speed: 18, dps: 45, color: "#b48ad8", dark: "#6f4596", neon: "#ff3fd8", size: 1, act3: true, assimilated: true, freeAs: "muse" },
  // Spawnling (level 15): a little cable grub the Singularity hatches. Each one you drop lowers Sync.
  spawnling: { hp: 80, speed: 27, dps: 22, color: "#1a1030", dark: "#9b4dff", neon: "#ff3fd8", size: 0.75, act3: true, bot: true, unsync: 0.04 },
  // The Singularity (level 15 boss): a hive of fused cables and old screens around one hexagon eye.
  // It can't be finished off by damage alone: at the end it has to be disconnected (a typed order).
  singularity: { hp: 5200, speed: 3.6, dps: 140, color: "#1a1030", dark: "#9b4dff", neon: "#ff3fd8", size: 1.9, act3: true, boss: true, singularity: true, finishAt: 0.1 },
  dot: { hp: 55, speed: 28, dps: 18, color: "#1a1030", dark: "#5ef2ff", neon: "#5ef2ff", size: 0.6, act3: true, bot: true },
  overseer: { hp: 2800, speed: 4.5, dps: 120, color: "#9b86c9", dark: "#5e4a8a", neon: "#ffe75e", size: 1.75, boss: true, summonEvery: 14 },
};

// Level 10: Muses on the Grove's side. They march in from the left and walk right, fighting
// whatever enemy they bump into. They're drawn with the Muse art, facing right.
export const ALLIES = {
  muse: { hp: 260, speed: 26, dps: 50 },
  scout: { hp: 170, speed: 40, dps: 40 },
  mega: { hp: 620, speed: 17, dps: 85 },
  // the Architect in his golden Muse Overseer form (level 10's scripted event): big, tough, and he
  // heads straight for the Oracle
  overseer: { hp: 2600, speed: 16, dps: 90 },
};

// A one-shot blast that hits a boss takes this much off instead of wiping it.
export const BELCH_CAP = 0.25;
// Server racks (level 9): Tuskers can't walk through one, they have to smash it first. Once it's
// down the tile is clear for good. A stampede flattens racks outright.
export const RACK_HP = 700; // Smog Belchers can add at most +25% smog in one level

export const BOMB_BOSS_DAMAGE = 280; // about 10% of the Overseer

export const SHOT_SPEED = 330;
export const SLOW_FACTOR = 0.5;
export const ROLLBACK_SPEED = 420;

// Act III: Sync is how much of the Magenta gardener the hive can hear (like smog in Act II).
// Each forged order that gets through, and each bad suggestion accepted, adds SYNC_STEP for good
// (at most SYNC_CAP on top of the level's own Sync).
export const SYNC_STEP = 0.05, SYNC_CAP = 0.3;

export const DEW = { value: 25, life: 9, skyEvery: 9, firstSky: 4 };
