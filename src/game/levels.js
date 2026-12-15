// Campaign levels. Each returns the same shape as level1():
// { spawns: [{ t, type }], checkpoint: { t, warn, length }, plants, startDew }.
import { level1 } from "./level1.js";
import { endlessWave } from "./engine.js";

function waves(build) {
  const s = [];
  const add = (t, type, n = 1, gap = 0.9) => {
    for (let i = 0; i < n; i++) s.push({ t: t + i * gap, type });
  };
  build(add);
  return s.sort((a, b) => a.t - b.t);
}

export const CAMPAIGN = [
  {
    id: "day-one", title: "Day One", blurb: "A few Muses come scouting.",
    plants: ["leaf", "brace"], startDew: 150,
    intro: "prologue", outro: "defection", tutorial: true,
    build: () => ({
      spawns: waves((add) => {
        add(20, "muse"); add(38, "muse"); add(52, "muse", 2, 5); add(64, "muse");
        add(78, "muse", 4, 1.2); // a little checkpoint push
        add(100, "muse", 2, 4); add(115, "muse", 3, 2.5);
      }),
      checkpoint: { t: 78, warn: 5, length: 12 },
    }),
  },
  {
    id: "recruiting", title: "The Recruiting Drive", blurb: "Fast recruits. Twin Brace and Index Ivy join.",
    plants: ["leaf", "brace", "twin", "ivy"], startDew: 150,
    intro: "recruiting", unlocks: ["twin", "ivy"], demos: ["scout", "twin", "ivy"],
    build: () => ({
      spawns: waves((add) => {
        add(20, "muse"); add(34, "scout"); add(46, "muse", 2, 4); add(58, "scout", 2, 3);
        add(80, "scout", 5, 0.8); add(83, "muse", 3, 1.2);
        add(105, "scout", 3, 2); add(118, "muse", 3, 2); add(132, "scout", 6, 0.7); add(136, "mega");
      }),
      checkpoint: { t: 80, warn: 5, length: 14 },
    }),
  },
  {
    id: "takeover", title: "The Hostile Takeover", blurb: "The first huge surge. Replica Set Root and Drop Bloom join.",
    plants: ["leaf", "brace", "twin", "ivy", "root", "drop"], startDew: 175,
    intro: "takeover", unlocks: ["root", "drop"], demos: ["root", "drop"],
    build: () => {
      const lvl = level1();
      // the classic level, with recruits mixed in and a meaner surge
      lvl.spawns.push(...waves((add) => { add(86, "mega", 2, 1.5); add(60, "scout", 3, 3); add(150, "scout", 4, 1); }));
      lvl.spawns.sort((a, b) => a.t - b.t);
      return lvl;
    },
  },
  {
    id: "merger", title: "The Merger", blurb: "Muses that split across lanes. Shard Shrub joins.",
    plants: ["leaf", "brace", "twin", "ivy", "root", "shard", "drop"], startDew: 175,
    intro: "merger", unlocks: ["shard"], demos: ["shard", "merger"],
    build: () => ({
      spawns: waves((add) => {
        add(20, "muse"); add(36, "merger"); add(52, "muse", 2, 3); add(66, "merger", 2, 5);
        add(90, "merger", 3, 1.5); add(92, "scout", 6, 0.6); add(96, "mega");
        add(120, "merger", 2, 4); add(135, "mega", 2, 5); add(155, "merger", 4, 1.2); add(158, "muse", 6, 0.8);
      }),
      checkpoint: { t: 90, warn: 5, length: 15 },
    }),
  },
  {
    id: "enterprise", title: "Enterprise Scale", blurb: "Boss fight: the Muse Overseer. TTL Thistle joins.",
    plants: ["leaf", "brace", "twin", "ivy", "root", "shard", "drop", "ttl"], startDew: 400,
    intro: "boss", unlocks: ["ttl"], demos: ["ttl"], outro: "ending", goldenBoss: true, finale: true,
    build: () => ({
      spawns: waves((add) => {
        add(18, "muse"); add(30, "scout", 2, 3); add(44, "merger"); add(56, "muse", 3, 2);
        add(72, "overseer");
        add(76, "scout", 4, 1); add(110, "merger", 2, 3); add(130, "mega", 2, 4);
      }),
      checkpoint: { t: 72, warn: 6, length: 15 },
    }),
  },
  // ---- Act II: The Smog of Monolith ----
  {
    id: "smoke", act: 2, title: "Smoke on the Horizon", blurb: "A new menace: smog drifts in from a data center upriver.",
    // Act II only carries over Mongo Leaf and Brace Sprout; everything else is new
    plants: ["leaf", "brace", "moss", "orchid", "storm"], startDew: 275,
    intro: "smog", unlocks: ["moss", "orchid", "storm"], demos: ["tusker", "smog", "moss", "orchid", "storm", "auditor", "rampage"],
    smog: 0.25, vents: [{ r: 0, c: 5 }, { r: 2, c: 6 }, { r: 4, c: 5 }],
    build: () => ({
      spawns: waves((add) => {
        add(22, "tusker"); add(36, "auditor"); add(50, "tusker", 2, 3); add(62, "calf", 2, 2);
        add(78, "auditor"); add(84, "tusker", 2, 3);
        add(100, "bull"); add(104, "calf", 4, 0.7); add(108, "auditor", 2, 2.5); add(112, "tusker", 4, 1); // checkpoint surge
        add(135, "auditor"); add(140, "bull"); add(150, "bull", 2, 4);
        add(168, "auditor", 2, 3); add(172, "calf", 4, 0.8); add(176, "tusker", 4, 1.2);
      }),
      checkpoint: { t: 100, warn: 5, length: 15 },
    }),
  },
  {
    id: "river", act: 2, title: "The Oplog River", blurb: "Monolith's runoff has turned the Oplog River into a data swamp.",
    plants: ["leaf", "brace", "moss", "orchid", "storm", "fern", "lily"], startDew: 500,
    intro: "river", unlocks: ["fern", "lily"], demos: ["river", "fern", "lily", "belcher"],
    smog: 0.5, vents: [{ r: 0, c: 3 }, { r: 2, c: 6 }, { r: 4, c: 3 }],
    blocked: [0, 1, 2, 3, 4].map((r) => ({ r, c: 4, kind: "water" })),
    build: () => ({
      spawns: waves((add) => {
        add(30, "tusker"); add(46, "calf"); add(58, "belcher"); add(70, "tusker");
        add(84, "auditor"); add(92, "calf", 2, 1.5);
        add(104, "belcher"); add(106, "tusker", 3, 1.5); add(112, "calf", 3, 0.8); // checkpoint surge
        add(138, "auditor"); add(144, "belcher"); add(152, "bull"); add(160, "tusker", 2, 3);
        add(176, "belcher"); add(182, "calf", 4, 0.8); add(186, "tusker", 2, 2);
      }),
      checkpoint: { t: 104, warn: 5, length: 15 },
    }),
  },
  {
    id: "lockin", act: 2, title: "Vendor Lock-In", blurb: "Monolith's sales drones come to sign the Grove to a lifetime contract.",
    // no river here, so no Coolant Lily; Migration Vine is the answer to Lock Drones
    plants: ["leaf", "brace", "moss", "orchid", "storm", "fern", "vine", "gourd"], startDew: 450,
    intro: "lockin", unlocks: ["vine", "gourd"], demos: ["drone", "vine", "gourd"],
    smog: 0.5, vents: [{ r: 1, c: 4 }, { r: 3, c: 4 }, { r: 2, c: 7 }],
    build: () => ({
      spawns: waves((add) => {
        add(24, "tusker"); add(36, "drone"); add(46, "calf", 2, 2); add(56, "tusker", 2, 4); add(62, "drone", 2, 3);
        add(74, "auditor"); add(80, "belcher"); add(86, "tusker", 2, 2); add(92, "drone", 2, 2);
        add(104, "bull"); add(106, "drone", 3, 1.2); add(108, "tusker", 4, 1.2); add(114, "calf", 4, 0.7); add(118, "auditor"); // checkpoint surge
        add(138, "belcher"); add(144, "drone", 2, 3); add(150, "bull"); add(158, "auditor", 2, 4); add(166, "tusker", 3, 2); add(170, "drone", 2, 2);
        add(190, "bull", 2, 3); add(192, "drone", 4, 1); add(195, "auditor", 2, 2); add(198, "tusker", 4, 1.5); add(205, "calf", 4, 0.8); add(208, "belcher"); // final wave
      }),
      checkpoint: { t: 104, warn: 5, length: 15 },
      finalWave: { t: 190, warn: 6, length: 18 },
    }),
  },
  {
    id: "serverfarm", act: 2, title: "The Server Farm", blurb: "Deep in Monolith's server halls, where the air is thick and the racks never sleep.",
    // racks fill the far side and Heat Vents are everywhere: at 75% smog, Watts carry the day
    plants: ["leaf", "brace", "moss", "orchid", "storm", "fern", "gourd", "palm"], startDew: 650,
    intro: "serverfarm", unlocks: ["palm"], demos: ["racks", "spare", "palm"],
    smog: 0.75, vents: [{ r: 0, c: 2 }, { r: 1, c: 4 }, { r: 2, c: 2 }, { r: 3, c: 4 }, { r: 4, c: 2 }],
    blocked: [{ r: 0, c: 6 }, { r: 1, c: 7 }, { r: 2, c: 6 }, { r: 3, c: 7 }, { r: 4, c: 6 }].map((b) => ({ ...b, kind: "rack" })),
    build: () => ({
      spawns: waves((add) => {
        add(26, "tusker"); add(40, "spare"); add(52, "calf", 2, 2); add(64, "tusker", 2, 4);
        add(76, "auditor"); add(84, "spare", 2, 3); add(92, "tusker");
        add(104, "bull"); add(106, "spare", 2, 1.5); add(110, "tusker", 3, 1.2); add(116, "calf", 4, 0.7); // checkpoint surge
        add(138, "auditor"); add(144, "spare", 2, 3); add(152, "bull"); add(160, "belcher"); add(166, "tusker", 2, 2);
        add(190, "bull", 2, 3); add(193, "spare", 3, 1.5); add(197, "auditor"); add(200, "tusker", 3, 1.5); add(206, "calf", 4, 0.8); // final wave
      }),
      checkpoint: { t: 104, warn: 5, length: 15 },
      finalWave: { t: 190, warn: 6, length: 18 },
    }),
  },
  {
    id: "oracle", act: 2, title: "The Oracle", blurb: "Boss fight: Monolith's fortune-teller, and some unexpected friends.",
    // smog at 100%: only clean air (Kanopy Leaf, Scrubber Fern) and Watt plants work at all
    plants: ["leaf", "brace", "kanopy", "moss", "orchid", "storm", "fern", "gourd", "palm"], startDew: 450,
    intro: "oracle", outro: "oracleEnd", unlocks: ["kanopy"], demos: ["kanopy", "allies"], winTitle: "The sky is clear!",
    finale: true, // after the ending cutscene: the Act II victory dance and credits (credits.js)
    smog: 1, vents: [{ r: 0, c: 3 }, { r: 1, c: 5 }, { r: 2, c: 3 }, { r: 3, c: 5 }, { r: 4, c: 3 }],
    allies: { every: 9, portraitGap: 12 },
    // at the gold flag, a huge herd marches in and the Architect goes golden to wipe it out
    goldenEvent: { t: 142 },
    build: () => ({
      spawns: waves((add) => {
        add(22, "tusker"); add(34, "calf", 2, 2); add(46, "spare"); add(56, "tusker", 2, 3); add(64, "auditor");
        add(76, "oracle");
        add(78, "tusker", 3, 1.5); add(84, "calf", 3, 0.8); // the stampede when the Oracle arrives
        add(108, "spare", 2, 3); add(124, "bull"); add(138, "auditor"); add(150, "tusker", 3, 2); add(168, "bull", 2, 4); add(186, "spare", 3, 2);
      }),
      checkpoint: { t: 76, warn: 6, length: 15 },
    }),
  },
  // ---- Act III: Always Connected (played with the Magenta gardener) ----
  // The Coalition (the Muses, Duet and Dots) gives the Grove an AI gardener. You give it orders,
  // tap a lane to send help there, and answer the Coalition's "suggestions". Sync is how much of
  // the gardener the hive can hear: forged orders and bad suggestions push it up.
  {
    id: "smartgarden", act: 3, title: "Smart Garden", blurb: "The Coalition brings a gift: an AI gardener that never sleeps.",
    plants: ["leaf", "brace", "captcha", "nettle"], startDew: 250,
    intro: "smartgarden", unlocks: ["captcha", "nettle"], demos: ["magenta3", "scraper", "captcha", "nettle"],
    magenta: true, sync: 0,
    build: () => ({
      spawns: waves((add) => {
        add(24, "scraper"); add(38, "scraper"); add(50, "scraper", 2, 4); add(62, "crawler");
        add(76, "scraper", 2, 2); add(86, "scraper");
        add(100, "crawler"); add(102, "scraper", 5, 1.1); add(110, "scraper", 3, 1.5); // checkpoint surge
        add(122, "scraper", 2, 2); add(132, "crawler"); add(140, "scraper", 3, 2); add(146, "crawler"); add(152, "crawler", 2, 5); add(162, "scraper", 5, 1); add(166, "crawler");
      }),
      checkpoint: { t: 100, warn: 5, length: 15 },
    }),
  },
  {
    id: "terms", act: 3, title: "Terms of Service", blurb: "The Coalition has a few suggestions. Read the fine print.",
    plants: ["leaf", "brace", "captcha", "nettle", "clover"], startDew: 275,
    intro: "terms", unlocks: ["clover"], demos: ["suggest", "injector", "clover", "duet"],
    magenta: true, sync: 0.25, suggest: { first: 34, every: 24, window: 8, goodChance: 0.6 },
    build: () => ({
      spawns: waves((add) => {
        add(24, "scraper"); add(36, "injector"); add(48, "scraper", 2, 3); add(60, "duet");
        add(72, "injector"); add(80, "scraper", 2, 2); add(90, "crawler");
        add(104, "duet"); add(106, "scraper", 4, 1); add(110, "injector", 2, 2); add(114, "crawler"); // checkpoint surge
        add(128, "crawler"); add(136, "injector"); add(142, "duet"); add(146, "scraper", 2, 2); add(150, "scraper", 3, 1.5); add(156, "duet"); add(160, "crawler", 2, 3); add(168, "injector", 2, 3); add(172, "duet"); add(174, "scraper", 4, 1); add(178, "crawler");
      }),
      checkpoint: { t: 104, warn: 5, length: 15 },
    }),
  },
  {
    id: "hallucination", act: 3, title: "Hallucination", blurb: "Not everything on the board is really there.",
    plants: ["leaf", "brace", "captcha", "nettle", "clover", "lichen"], startDew: 300,
    intro: "hallucination", outro: "reveal", unlocks: ["lichen"], demos: ["dots", "phantom", "lichen"],
    magenta: true, sync: 0.5, suggest: { first: 40, every: 20, window: 6, goodChance: 0.45 }, phantoms: { first: 30, every: 12 },
    build: () => ({
      spawns: waves((add) => {
        add(24, "scraper"); add(36, "dots"); add(48, "injector"); add(58, "scraper", 2, 3); add(66, "dots");
        add(78, "duet"); add(86, "crawler"); add(94, "injector");
        add(106, "dots", 2, 2); add(108, "scraper", 4, 1); add(112, "duet"); add(116, "injector"); // checkpoint surge
        add(138, "crawler"); add(144, "dots"); add(150, "injector", 2, 3); add(158, "duet"); add(166, "dots", 2, 3);
        add(186, "crawler", 2, 3); add(189, "dots", 2, 2); add(192, "scraper", 4, 1); add(196, "duet"); add(200, "injector", 2, 2); // final wave
      }),
      checkpoint: { t: 106, warn: 5, length: 15 },
      finalWave: { t: 186, warn: 6, length: 18 },
    }),
  },
  {
    // Level 14: Sync 75%. Suggestions are decisions now (veto them in time), Assimilated Muses march
    // with the bots, and Air-Gap Hedges cut lanes off from Magenta so you can run them by hand.
    // Halfway through, Magenta "takes a meeting" (the Architect's Act I line) and plants nothing for a while.
    id: "consensus", act: 3, title: "Consensus", blurb: "Choose which lanes to trust to the AI.",
    plants: ["leaf", "brace", "captcha", "nettle", "clover", "lichen", "airgap"], startDew: 350,
    intro: "consensus", outro: "consensusEnd", unlocks: ["airgap"], demos: ["airgap", "amuse"],
    magenta: true, handPlant: true, sync: 0.75, suggest: { first: 30, every: 18, window: 5, goodChance: 0.3, veto: true },
    phantoms: { first: 26, every: 13 }, meeting: { t: 96, length: 12 },
    build: () => ({
      spawns: waves((add) => {
        add(24, "amuse"); add(36, "scraper"); add(46, "amuse"); add(56, "injector"); add(66, "dots"); add(74, "amuse", 2, 4);
        add(86, "duet"); add(94, "scraper");
        add(100, "amuse"); add(106, "scraper", 2, 2); // the meeting: Magenta is away
        add(120, "amuse", 2, 3); add(124, "dots"); add(128, "scraper", 2, 1); add(132, "duet"); // checkpoint surge
        add(150, "amuse", 2, 4); add(160, "injector"); add(168, "crawler"); add(176, "dots");
        add(196, "amuse", 3, 2); add(200, "crawler"); add(204, "dots", 2, 2); add(208, "scraper", 3, 1); // final wave
      }),
      checkpoint: { t: 120, warn: 5, length: 15 },
      finalWave: { t: 196, warn: 6, length: 18 },
    }),
  },
  {
    // Level 15, the end of Act III: the Singularity. Sync starts at 90%, so Magenta is slow and sees
    // things; you plant by hand (Air-Gap lanes, and Reboot Roses anywhere). Reboot Roses free the
    // hive's captives, who then fight for the Grove; Spawnlings dropped lower Sync. At the gold flag
    // the Architect comes in golden. The Singularity can't be beaten by damage alone: at its last
    // sliver you type the one real order, "disconnect".
    id: "singularity", act: 3, title: "The Singularity", blurb: "Boss fight: bring Magenta home.",
    plants: ["leaf", "brace", "captcha", "nettle", "clover", "lichen", "airgap", "reboot"], startDew: 400,
    intro: "singularity", outro: "singularityEnd", unlocks: ["reboot"], demos: ["reboot", "spawnling", "disconnect"],
    magenta: true, handPlant: true, sync: 0.9, phantoms: { first: 40, every: 16 }, architectAt: 150,
    winTitle: "Disconnected!",
    finale: true, // after the ending cutscene: the Act III victory dance and credits (credits.js)
    build: () => ({
      spawns: waves((add) => {
        add(22, "amuse"); add(32, "scraper", 2, 2); add(42, "duet"); add(52, "amuse", 2, 3); add(60, "dots");
        add(72, "singularity");
        add(76, "amuse", 2, 2); add(90, "scraper", 2, 2); add(104, "duet"); add(116, "dots"); add(128, "amuse", 2, 3);
        add(150, "amuse", 3, 2); add(156, "crawler"); add(164, "duet"); add(176, "dots", 2, 3); add(190, "amuse", 2, 2);
      }),
      checkpoint: { t: 72, warn: 6, length: 15 },
    }),
  },
];
// Levels still to come (shown locked on the map).
export const ACT2_SOON = [];
export const ACT3_SOON = [];
export const ACT2_START = CAMPAIGN.findIndex((l) => l.act === 2);
export const ACT3_START = CAMPAIGN.findIndex((l) => l.act === 3);

// Endless mode: every plant, waves forever. The engine adds waves as it goes.
export function endlessLevel() {
  return {
    endless: true, startDew: 200,
    spawns: endlessWave(1), checkpoint: { t: 18 + 4 * 28 + 8, warn: 5, length: 15 },
  };
}
export const endlessBest = () => parseInt(localStorage.getItem("mvm-endless-best") || "0", 10) || 0;
export function saveEndlessBest(wave) { if (wave > endlessBest()) localStorage.setItem("mvm-endless-best", String(wave)); }

export const magentaBest = () => parseInt(localStorage.getItem("mvm-magenta-best") || "0", 10) || 0;
export function saveMagentaBest(wave) { if (wave > magentaBest()) localStorage.setItem("mvm-magenta-best", String(wave)); }
// Every Magenta run, oldest first (the last 50): { wave, stopped, secs, at (ms since 1970) }.
export function magentaRuns() { try { const r = JSON.parse(localStorage.getItem("mvm-magenta-runs") || "[]"); return Array.isArray(r) ? r : []; } catch { return []; } }
export function saveMagentaRun(run) {
  localStorage.setItem("mvm-magenta-runs", JSON.stringify([...magentaRuns(), run].slice(-50)));
  saveMagentaBest(run.wave);
}

// Best leaf rating per campaign level.
export function levelStars() { try { return JSON.parse(localStorage.getItem("mvm-stars") || "{}"); } catch { return {}; } }
export function saveStars(id, n) { if (devMode()) return; const s = levelStars(); if (n > (s[id] || 0)) { s[id] = n; localStorage.setItem("mvm-stars", JSON.stringify(s)); } }
// 1 leaf for winning, +1 for no Rollbacks used, +1 for no plants lost.
export const starsFor = (stats) => 1 + (stats.rollbacks === 0 ? 1 : 0) + (stats.plantsLost === 0 ? 1 : 0);

export function campaignLevel(i) {
  const def = CAMPAIGN[i];
  return { ...def.build(), plants: def.plants, startDew: def.startDew, goldenBoss: !!def.goldenBoss, label: `Level ${i + 1}: ${def.title}`, levelId: def.id,
    smog: def.smog || 0, vents: def.vents || [], blocked: def.blocked || [], act2: def.act === 2, allies: def.allies || null, goldenEvent: def.goldenEvent || null,
    // Act III: the Magenta gardener plays, with Root Access, Sync, suggestions and hallucinations
    act3: def.act === 3, magenta: !!def.magenta, rootAccess: !!def.magenta, sync: def.sync || 0, suggest: def.suggest || null, phantoms: def.phantoms || null,
    handPlant: !!def.handPlant, meeting: def.meeting || null, architectAt: def.architectAt ?? null };
}

// Developer mode: every campaign level is open for testing. It is its own flag, so the
// real saved progress (and stars) stay as they were and come back when it is turned off.
export const devMode = () => localStorage.getItem("mvm-dev") === "1";
export function setDevMode(on) { if (on) localStorage.setItem("mvm-dev", "1"); else localStorage.removeItem("mvm-dev"); }

// Saved progress: how many levels are unlocked (at least 1), ignoring developer mode.
export function savedProgress() {
  const n = parseInt(localStorage.getItem("mvm-campaign") || "1", 10);
  return Math.max(1, Math.min(CAMPAIGN.length + 1, Number.isFinite(n) ? n : 1));
}
// What the game lets you play: everything in developer mode, else the saved progress.
export const campaignProgress = () => (devMode() ? CAMPAIGN.length + 1 : savedProgress());
export function unlockLevel(n) {
  if (devMode()) return; // wins in developer mode don't touch the real save
  if (n > savedProgress()) localStorage.setItem("mvm-campaign", String(n));
}
