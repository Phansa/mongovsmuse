// Short, hands-off demos shown before a campaign level: a new plant or enemy in action.
// Each runs in its own sandbox board while the real level waits.
// setup(api) places things; at[] fires later steps; the demo ends after dur seconds.
// api: plant(type, r, c), muse(type, lane, col, opts), sim (the sandbox state)
export const DEMOS = {
  scout: {
    title: "New Muse: Recruit", dur: 6,
    text: "New Muse: the Recruit! Quick on its feet but fragile. Watch it race past a regular Muse.",
    setup: ({ muse }) => { muse("muse", 1, 8.6, { speedMul: 3 }); muse("scout", 3, 8.6, { speedMul: 3 }); },
  },
  twin: {
    title: "Twin Brace", card: "twin", dur: 6,
    text: "Twin Brace fires two { } docs every shot. Double the damage in one tile!",
    setup: ({ plant, muse }) => { plant("brace", 1, 1); plant("twin", 3, 1); muse("muse", 1, 7, { speedMul: 2, hp: 140 }); muse("muse", 3, 7, { speedMul: 2, hp: 140 }); },
  },
  ivy: {
    title: "Index Ivy", card: "ivy", dur: 6.5,
    text: "Index Ivy's shots chill Muses so they crawl. Same Muse, same start: the frozen one falls way behind.",
    setup: ({ plant, muse }) => { plant("ivy", 1, 0); muse("muse", 1, 8, { speedMul: 4, hp: 900 }); muse("muse", 3, 8, { speedMul: 4, hp: 900 }); },
  },
  root: {
    title: "Replica Set Root", card: "root", dur: 6.5,
    text: "Replica Set Root is a cheap, tough wall. When it gets half eaten it fails over to a fresh copy, once.",
    setup: ({ plant, muse, sim }) => {
      plant("root", 2, 3); plant("brace", 2, 0);
      const p = sim.grid[2][3]; p.hp = p.maxHp * 0.75; // so the failover shows quickly
      muse("mega", 2, 3.9, { speedMul: 2, dpsMul: 2 });
    },
  },
  drop: {
    title: "Drop Bloom", card: "drop", dur: 5,
    text: "Drop Bloom: plant it in the middle of a crowd and boom, the whole 3×3 around it is wiped!",
    setup: ({ muse }) => { for (const r of [1, 2, 3]) for (const c of [4.7, 6.1, 6.95]) muse("muse", r, c, { speedMul: 0.15 }); },
    at: [{ t: 1.2, fn: ({ plant }) => plant("drop", 2, 5) }],
  },
  ttl: {
    title: "TTL Thistle", card: "ttl", dur: 5,
    text: "TTL Thistle: plant it in a busy row and every Muse in that row expires!",
    setup: ({ muse }) => { for (const c of [3.5, 4.6, 5.8, 7, 8.2]) muse(c > 6 ? "mega" : "muse", 2, c, { speedMul: 0.5 }); },
    at: [{ t: 1.2, fn: ({ plant }) => plant("ttl", 2, 1) }],
  },
  shard: {
    title: "Shard Shrub", card: "shard", dur: 6,
    text: "Shard Shrub fires into three lanes at once: its own row and the rows above and below.",
    setup: ({ plant, muse }) => { plant("shard", 2, 1); for (const r of [1, 2, 3]) muse("muse", r, 7.5, { speedMul: 2, hp: 100 }); },
  },
  merger: {
    title: "New Muse: Merger", card: null, dur: 7,
    text: "New Muse: the Merger! Drop it and it splits into three small Muses across three lanes. Weaker, but more of them.",
    setup: ({ plant, muse }) => { plant("shard", 2, 0); plant("twin", 2, 1); muse("merger", 2, 6, { speedMul: 2, hp: 120 }); },
  },
  smog: {
    title: "Smog: 25%", label: "Smog warning: 25%", card: "leaf", dur: 8, smog: 0.25, vents: [{ r: 1, c: 5 }, { r: 3, c: 5 }],
    text: "Smog 25%: all plants are at 75% power. Leafs grow dew slower and shooters fire slower. It gets worse every level! Watt plants ignore smog: grow Thermal Moss on the glowing Heat Vents.",
    setup: ({ plant, sim }) => {
      sim.watts = 0;
      for (const r of [0, 1, 2, 3, 4]) plant("leaf", r, 0);
      for (const p of sim.grid.flat()) if (p) { p.timer = 1.5 + p.r * 0.6; p.period = 11; }
    },
    at: [{ t: 3.2, fn: ({ plant }) => plant("moss", 1, 5) }, { t: 3.8, fn: ({ plant }) => plant("moss", 3, 5) }],
  },
  moss: {
    title: "Thermal Moss", card: "moss", dur: 8, vents: [{ r: 2, c: 4 }], meters: true,
    text: "Thermal Moss only grows on a Heat Vent and puffs out Watt sparks ⚡. Up to 3 pile up on each Moss and wait for you. One tap grabs the whole pile, and any sparks next to it! Watts and dew are separate: Watts buy heat plants like Arc Orchid, dew still buys all your regular plants.",
    at: [{ t: 0.8, fn: ({ plant }) => plant("moss", 2, 4) }],
    setup: ({ sim }) => { sim.watts = 0; },
  },
  orchid: {
    title: "Arc Orchid", card: "orchid", dur: 6,
    text: "Arc Orchid is paid for with Watts, not dew, and smog can't touch it. It zaps the first enemy in its row with an arc of lightning.",
    setup: ({ plant, muse }) => { plant("orchid", 2, 1); muse("tusker", 2, 6, { speedMul: 2, hp: 100 }); muse("calf", 2, 7.4, { speedMul: 2, hp: 70 }); },
  },
  storm: {
    title: "Storm Orchid", card: "storm", dur: 6,
    text: "Save up 150 Watts for a Storm Orchid: its lightning jumps between up to 3 enemies, even across rows.",
    setup: ({ plant, muse }) => { plant("storm", 2, 1); muse("tusker", 2, 6, { speedMul: 2, hp: 100 }); muse("tusker", 1, 6.8, { speedMul: 2, hp: 100 }); muse("calf", 3, 7.2, { speedMul: 2, hp: 100 }); },
  },
  rampage: {
    title: "Stampede: Rampagers", dur: 6.5,
    text: "During stampede waves, Rampagers charge down a lane. You can't hit or stop them: when a lane flashes red, they trample everything in it for half its health, and Thermal Moss gets flattened outright. Don't put all your eggs in one row!",
    vents: [{ r: 2, c: 5 }],
    setup: ({ plant, muse }) => { for (const c of [0, 1, 2, 3]) plant(c ? "brace" : "leaf", 2, c); plant("moss", 2, 5); plant("brace", 1, 1); muse("rampage", 2, 9.6); },
  },
  tusker: {
    title: "New enemy: Tuskers", dur: 7,
    text: "Monolith doesn't send Muses. It sends Tuskers: machine-elephants from the data center. Calves are quick, Bulls are heavy, and that trunk hits hard.",
    setup: ({ muse }) => { muse("calf", 1, 8.4, { speedMul: 2.5 }); muse("tusker", 2, 8.4, { speedMul: 2.5 }); muse("bull", 3, 8.4, { speedMul: 2.5 }); },
  },
  river: {
    title: "The Oplog River", label: "The Oplog River", dur: 7, smog: 0.5,
    blocked: [0, 1, 2, 3, 4].map((r) => ({ r, c: 4, kind: "water" })),
    text: "The Oplog River has turned into a data swamp, too polluted to plant in. Tuskers have to wade through it, which slows them right down: a good spot to hit them.",
    setup: ({ plant, muse }) => { plant("brace", 1, 1); plant("brace", 3, 1); muse("tusker", 1, 6.5, { speedMul: 2.5, hp: 900 }); muse("calf", 3, 6.5, { speedMul: 2.5, hp: 900 }); },
  },
  fern: {
    title: "Scrubber Fern", card: "fern", dur: 8, smog: 0.5, label: "New plant: Scrubber Fern · Smog 50%",
    text: "Smog 50%: all plants at half power. Scrubber Fern clears the air in the 3×3 around it, so the plants next to it work at full power. It lasts 60 seconds (watch its ring), and the next one is ready just as it wilts, so you only get one at a time: place it where it matters most. Careful: a stampede flattens it instantly!",
    setup: ({ plant, sim }) => {
      for (const r of [1, 3]) plant("leaf", r, 0);
      for (const p of sim.grid.flat()) if (p) { p.timer = 3; p.period = 11; }
    },
    at: [{ t: 0.6, fn: ({ plant }) => plant("fern", 1, 1) }],
  },
  lily: {
    title: "Coolant Lily", card: "lily", dur: 6.5, smog: 0.5,
    blocked: [0, 1, 2, 3, 4].map((r) => ({ r, c: 4, kind: "water" })),
    text: "Coolant Lily is the only plant that grows on the Oplog River. Its icy coolant slows Tuskers right down while they wade.",
    setup: ({ plant, muse }) => { plant("lily", 2, 4); muse("tusker", 2, 7.5, { speedMul: 2, hp: 900 }); muse("tusker", 1, 7.5, { speedMul: 2, hp: 900 }); },
  },
  belcher: {
    title: "New enemy: Smog Belcher", dur: 7, smog: 0.5,
    text: "New enemy: the Smog Belcher! Every second it's alive, the smog rises for good (up to +25% a level). Knock it out fast.",
    setup: ({ plant, muse }) => { plant("twin", 2, 1); plant("twin", 2, 2); muse("belcher", 2, 6.5, { speedMul: 2, hp: 300 }); },
  },
  drone: {
    title: "New enemy: Lock Drone", dur: 7.5, smog: 0.5,
    text: "New enemy: the Lock Drone! It flies over everything and clamps onto the first plant it reaches. A locked plant does nothing at all until the drone is shot down by a plant behind it.",
    setup: ({ plant, muse }) => {
      plant("brace", 1, 1); plant("brace", 1, 3);
      plant("brace", 3, 3);
      muse("drone", 1, 5, { speedMul: 3, hp: 80 }); muse("drone", 3, 5, { speedMul: 3 });
    },
  },
  vine: {
    title: "Migration Vine", card: "vine", dur: 7, label: "New plant: Migration Vine",
    text: "Migration Vine pulls a Lock Drone off any locked plant right next to it (the 3×3 around it) and smashes it. It regrows between grabs, slower in smog, and it can't free itself, so keep it out of the drones' way.",
    setup: ({ plant, muse }) => {
      plant("vine", 2, 1); plant("leaf", 1, 2); plant("brace", 2, 2); plant("brace", 3, 2);
      muse("drone", 2, 4.5, { speedMul: 4 });
    },
  },
  gourd: {
    title: "Firewall Gourd", card: "gourd", dur: 7.5, label: "New plant: Firewall Gourd",
    text: "Firewall Gourd is a tough wall bought with Watts, and it's too hot to bite: whatever chews on it gets singed. It takes a while to grow another, and a stampede flattens it outright.",
    setup: ({ plant, muse }) => { plant("gourd", 2, 4); plant("brace", 2, 1); muse("tusker", 2, 5.6, { speedMul: 3, hp: 260 }); muse("calf", 2, 6.6, { speedMul: 3, hp: 150 }); },
  },
  racks: {
    title: "The Server Farm", label: "The Server Farm · Smog 75%", dur: 8.5, smog: 0.75,
    vents: [{ r: 1, c: 2 }, { r: 3, c: 2 }],
    blocked: [{ r: 0, c: 6 }, { r: 1, c: 7 }, { r: 2, c: 6 }, { r: 3, c: 7 }, { r: 4, c: 6 }].map((b) => ({ ...b, kind: "rack" })),
    text: "Smog 75%: Watts are your lifeline here. Monolith's server racks block the far side: Tuskers have to smash through them. Better: tap a rack and spend ⚡100 to hack it into a Grove Node, which fires docs down its lane and ignores the smog!",
    setup: ({ plant, muse }) => { plant("moss", 1, 2); plant("moss", 3, 2); muse("tusker", 2, 8.4, { speedMul: 2, hp: 40 }); muse("tusker", 0, 7.6, { speedMul: 2.5, dpsMul: 5, hp: 900 }); },
    at: [{ t: 2.5, fn: ({ hack }) => hack(2, 6) }],
  },
  spare: {
    title: "New enemy: Hot Spare", dur: 8, smog: 0.75,
    text: "New enemy: the Hot Spare! It carries a backup rack. Knock it down and it reboots once: it can't be hit for a moment, then gets back up with half its health. Hit it twice!",
    setup: ({ plant, muse }) => { plant("orchid", 2, 1); plant("storm", 2, 2); muse("spare", 2, 6, { speedMul: 2.5, hp: 90 }); },
  },
  palm: {
    title: "Fan Palm", card: "palm", dur: 11, smog: 0.75, label: "New plant: Fan Palm",
    text: "Fan Palm runs on Watts, so smog can't slow it. Every few seconds it blasts a gust down its row that shoves every enemy back. Bosses don't budge, but it buys your shooters time.",
    // the enemies start out of the Palm's reach, so you see a gust as they walk in and another before they arrive
    setup: ({ plant, muse }) => { plant("palm", 2, 1); plant("orchid", 2, 0); muse("tusker", 2, 7.4, { speedMul: 2, hp: 600 }); muse("calf", 2, 8.2, { speedMul: 2, hp: 600 }); },
  },
  kanopy: {
    title: "Kanopy Leaf", card: "kanopy", dur: 9, smog: 1, label: "New plant: Kanopy Leaf · Smog 100%",
    text: "Smog 100%: nothing grows in this air, and no dew falls from the sky. Kanopy Leaf grows dew AND keeps the air clean in the 3×3 around it, for good. Plants inside its clean air work at full power!",
    setup: ({ plant, sim }) => {
      for (const r of [1, 2, 3]) plant("leaf", r, 0);
      plant("brace", 1, 2); plant("brace", 3, 3);
      for (const p of sim.grid.flat()) if (p) { p.timer = 2.5; p.period = 11; }
    },
    at: [{ t: 2, fn: ({ plant }) => plant("kanopy", 2, 1) }, { t: 3, fn: ({ muse }) => { muse("tusker", 1, 7, { speedMul: 2, hp: 200 }); muse("tusker", 3, 7, { speedMul: 2, hp: 200 }); } }],
  },
  allies: {
    title: "The Muses join the fight", dur: 9, smog: 1, label: "Boss fight: the Muses are with us",
    text: "Once the Oracle shows up, the Muses fight on our side! They charge in from the left of a lane every few seconds and take on any Tusker they meet, and now and then one pops up to tell you where they're headed.",
    setup: ({ muse }) => { muse("tusker", 1, 6, { speedMul: 1.5 }); muse("bull", 2, 6.5, { speedMul: 1.5 }); muse("calf", 3, 7, { speedMul: 1.5 }); },
    at: [
      { t: 0.8, fn: ({ ally, portrait }) => { ally("mega", 2); ally("muse", 1); portrait("mega", "first"); } },
      { t: 3, fn: ({ ally }) => ally("scout", 3) },
      { t: 5.5, fn: ({ ally, portrait }) => { ally("muse", 2); portrait("muse", "muse", 2); } },
    ],
  },
  auditor: {
    title: "New enemy: Licence Auditor", dur: 7,
    text: "New enemy: the Licence Auditor! Its armour halves damage from { } docs, but Arc Orchid lightning goes straight through.",
    setup: ({ plant, muse }) => { plant("brace", 1, 1); plant("orchid", 3, 1); muse("auditor", 1, 6, { speedMul: 2.5, hp: 300 }); muse("auditor", 3, 6, { speedMul: 2.5, hp: 300 }); },
  },
  // ---- Act III (the Magenta gardener plays these levels) ----
  magenta3: {
    title: "Act III: Magenta plays", label: "Magenta: the AI gardener", dur: 11, act3: true,
    text: "In Act III, Magenta the AI gardener plants and collects the dew for you. Give it orders in the panel, and tap a lane to send help there: it puts its next shooter in that row. Since Magenta does the work, the ⏩ speed menu next to Pause goes up to 5x, not just 2x.",
    setup: ({ plant }) => { for (const r of [0, 2, 4]) plant("leaf", r, 0); plant("brace", 2, 1); },
    at: [
      { t: 1.5, fn: ({ plant }) => plant("leaf", 1, 0) },
      { t: 3, fn: ({ sim }) => { sim.ping = { r: 3, until: sim.time + 4 }; } },
      { t: 4.5, fn: ({ plant, muse, sim }) => { plant("brace", 3, 1); sim.ping = null; muse("scraper", 3, 7.5, { speedMul: 2, hp: 60 }); } },
    ],
  },
  scraper: {
    title: "New enemy: Scrapers", dur: 7, act3: true,
    text: "Scrapers are fast spider-bots. While one bites a plant, it scrapes dew right out of your bank. Deep Crawlers are the big, slow, tough kind.",
    setup: ({ plant, muse }) => { plant("leaf", 1, 2); muse("scraper", 1, 4, { speedMul: 2.5 }); muse("crawler", 3, 8.2, { speedMul: 3 }); },
  },
  captcha: {
    title: "Captcha Cactus", card: "captcha", dur: 7.5, act3: true,
    text: "Captcha Cactus is a cheap, tough wall with a puzzle on its face. Every bot that reaches it has to stop and solve it before it can bite, while your shooters keep firing.",
    setup: ({ plant, muse }) => { plant("captcha", 2, 4); plant("brace", 2, 1); muse("scraper", 2, 6, { speedMul: 3, hp: 200 }); muse("scraper", 2, 7, { speedMul: 3, hp: 200 }); },
  },
  nettle: {
    title: "Neon Nettle", card: "nettle", dur: 6.5, act3: true,
    text: "Neon Nettle fires a laser that burns through every enemy in its row at once. Great when they line up.",
    setup: ({ plant, muse }) => { plant("nettle", 2, 1); for (const c of [5, 6.2, 7.4]) muse("scraper", 2, c, { speedMul: 1.5, hp: 80 }); },
  },
  suggest: {
    title: "Suggestions and Sync", label: "Sync 25%", dur: 8, act3: true, sync: 0.25,
    text: "The Coalition now sends suggestions: Accept or Reject before the timer runs out, or Magenta accepts by itself. Some help, some quietly cost you. The violet glitches show Sync: the more of Magenta the Coalition can hear, the slower it thinks.",
    setup: ({ plant }) => { for (const r of [0, 1, 2, 3, 4]) plant("leaf", r, 0); plant("brace", 1, 1); plant("brace", 3, 1); },
  },
  injector: {
    title: "New enemy: Prompt Injector", dur: 7, act3: true, sync: 0.25,
    text: "New enemy: the Prompt Injector! The first plant it reaches, it whispers a forged order into Magenta, and your orders change. Watch the order log and set them back.",
    setup: ({ plant, muse }) => { plant("brace", 2, 2); muse("injector", 2, 4.2, { speedMul: 2.5, hp: 400 }); },
  },
  clover: {
    title: "Checksum Clover", card: "clover", dur: 7, act3: true, sync: 0.25,
    text: "Checksum Clover guards the 3×3 around it: a Prompt Injector that reaches a plant in there gets caught, and its forged order bounces off.",
    setup: ({ plant, muse }) => { plant("clover", 2, 2); plant("brace", 2, 3); plant("brace", 2, 0); muse("injector", 2, 5, { speedMul: 2.5, hp: 400 }); },
  },
  duet: {
    title: "New enemy: Duet", dur: 8, act3: true, sync: 0.25,
    text: "New enemy: the Duet! While both heads sing, every enemy near it (its lane and the next) marches faster. Knock it to half health and one head quits: it goes solo and speeds up.",
    setup: ({ plant, muse }) => { plant("nettle", 2, 1); muse("duet", 2, 6.5, { speedMul: 1.5, hp: 400 }); muse("scraper", 1, 7, { speedMul: 0.6 }); muse("scraper", 3, 7, { speedMul: 0.6 }); },
  },
  dots: {
    title: "New enemy: Dots", dur: 7, act3: true, sync: 0.5,
    text: "New enemy: Dots! Three glowing orbs moving as one. Knock it out and it splits into three small Dots across three lanes.",
    setup: ({ plant, muse }) => { plant("nettle", 2, 1); plant("brace", 1, 1); plant("brace", 3, 1); muse("dots", 2, 6, { speedMul: 2, hp: 90 }); },
  },
  phantom: {
    title: "Hallucinations", label: "Sync 50%: hallucinations", dur: 8, act3: true, sync: 0.5,
    text: "Sync 50%: Magenta sees bots that aren't there, and wastes plants on them. Look for the tells: they flicker, and docs fly straight through them. Tap one to make it vanish.",
    setup: ({ plant, muse }) => { plant("brace", 1, 1); plant("brace", 3, 1); muse("scraper", 1, 7, { speedMul: 1.5, phantom: true }); muse("dots", 3, 7.5, { speedMul: 1.5, phantom: true }); },
    at: [{ t: 5, fn: ({ sim }) => { const m = sim.muses.find((q) => q.phantom); if (m) dispel(sim, m); } }],
  },
  airgap: {
    title: "Air-Gap Hedge", card: "airgap", dur: 8, act3: true, sync: 0.75,
    text: "Air-Gap Hedge goes in a lane's first column and cuts that lane off from Magenta and the hive. Magenta won't plant there, so you do it by hand: pick a card, then tap a tile in that lane.",
    setup: ({ plant, muse }) => { plant("airgap", 2, 0); muse("amuse", 2, 8, { speedMul: 1.2 }); },
    at: [{ t: 2.2, fn: ({ plant }) => plant("leaf", 2, 1) }, { t: 3.6, fn: ({ plant }) => plant("brace", 2, 2) }, { t: 5, fn: ({ plant }) => plant("nettle", 2, 3) }],
  },
  reboot: {
    title: "Reboot Rose", card: "reboot", dur: 8, act3: true, sync: 0.9,
    text: "Reboot Rose blooms like a Drop Bloom, but it reboots instead of wiping. Captured Muses, Duets and Dots in its 3x3 wake up and fight for the Grove, plants the hive took over come back, and bots take a big hit. You plant it yourself, anywhere.",
    setup: ({ muse }) => { muse("amuse", 2, 5.2, { speedMul: 0.4 }); muse("dots", 1, 5.4, { speedMul: 0.4 }); muse("scraper", 3, 5.6, { speedMul: 0.4 }); },
    at: [{ t: 2, fn: ({ plant }) => plant("reboot", 2, 4) }],
  },
  spawnling: {
    title: "New enemy: Spawnlings", dur: 6.5, act3: true, sync: 0.9,
    text: "The Singularity hatches Spawnlings, little cable grubs. They're weak, and every one you drop lowers Sync, so Magenta thinks faster again.",
    setup: ({ plant, muse }) => { plant("nettle", 2, 1); plant("brace", 1, 1); for (const c of [6, 7]) muse("spawnling", 2, c, { speedMul: 1.5 }); muse("spawnling", 1, 7.5, { speedMul: 1.5 }); },
  },
  disconnect: {
    title: "The one real order", dur: 7, act3: true, sync: 0.9,
    text: "The Singularity can't be beaten by damage alone. When it's down to its last sliver, it shows ⏻ disconnect: type \"disconnect\" to Magenta (or press the button) and everyone hits at once.",
    setup: ({ plant }) => { for (const r of [0, 1, 2, 3, 4]) plant("leaf", r, 1); plant("nettle", 2, 2); },
  },
  amuse: {
    title: "New enemy: Assimilated Muse", dur: 7, act3: true, sync: 0.75,
    text: "New enemy: the Assimilated Muse! A Coalition Muse the hive has taken over, with hexagon eyes. It's tougher and quicker than the Muses you met on Day One.",
    setup: ({ plant, muse }) => { plant("brace", 1, 1); plant("brace", 3, 1); muse("amuse", 1, 6, { speedMul: 2 }); muse("amuse", 3, 7, { speedMul: 2 }); },
  },
  lichen: {
    title: "Lantern Lichen", card: "lichen", dur: 7, act3: true, sync: 0.5,
    text: "Lantern Lichen lights up its own row and the rows next to it. Any hallucination that walks into its light fades away.",
    setup: ({ muse }) => { muse("scraper", 1, 7, { speedMul: 1.5, phantom: true }); muse("crawler", 2, 7.6, { speedMul: 2, phantom: true }); muse("dots", 3, 8.2, { speedMul: 1.5, phantom: true }); },
    at: [{ t: 2.5, fn: ({ plant }) => plant("lichen", 2, 1) }],
  },
};
// a demo taps a hallucination away
function dispel(sim, m) { m.gone = true; sim.pops.push({ kind: "poof", x: m.x, y: m.y, life: 0.5, color: "255,229,138" }, { kind: "text", x: m.x, y: m.y - 50, text: "not real!", life: 1.2, color: "255,229,138" }); }
