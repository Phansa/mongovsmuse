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
    id: "smoke", act: 2, title: "Smoke on the Horizon", blurb: "25% smog. Heat Vents, Thermal Moss, Arc Orchid, and Licence Auditors.",
    plants: ["leaf", "brace", "twin", "ivy", "root", "shard", "drop", "ttl", "moss", "orchid"], startDew: 225,
    intro: "smog", unlocks: ["moss", "orchid"], demos: ["smog", "moss", "orchid", "auditor"],
    smog: 0.25, vents: [{ r: 0, c: 5 }, { r: 2, c: 6 }, { r: 4, c: 5 }],
    build: () => ({
      spawns: waves((add) => {
        add(22, "muse"); add(36, "auditor"); add(50, "muse", 2, 3); add(62, "scout", 2, 2);
        add(78, "auditor"); add(84, "muse", 2, 3);
        add(100, "merger"); add(104, "scout", 4, 0.7); add(108, "auditor", 2, 2.5); add(112, "muse", 4, 1); // checkpoint surge
        add(135, "auditor"); add(140, "mega"); add(150, "merger", 2, 4);
        add(168, "auditor", 2, 3); add(172, "scout", 4, 0.8); add(176, "muse", 4, 1.2);
      }),
      checkpoint: { t: 100, warn: 5, length: 15 },
    }),
  },
];
// Act II levels still to come (shown locked on the map).
export const ACT2_SOON = ["The Dying River", "Vendor Lock-In", "The Server Farm", "The Oracle"];
export const ACT2_START = CAMPAIGN.findIndex((l) => l.act === 2);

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

// Best leaf rating per campaign level.
export function levelStars() { try { return JSON.parse(localStorage.getItem("mvm-stars") || "{}"); } catch { return {}; } }
export function saveStars(id, n) { const s = levelStars(); if (n > (s[id] || 0)) { s[id] = n; localStorage.setItem("mvm-stars", JSON.stringify(s)); } }
// 1 leaf for winning, +1 for no Rollbacks used, +1 for no plants lost.
export const starsFor = (stats) => 1 + (stats.rollbacks === 0 ? 1 : 0) + (stats.plantsLost === 0 ? 1 : 0);

export function campaignLevel(i) {
  const def = CAMPAIGN[i];
  return { ...def.build(), plants: def.plants, startDew: def.startDew, goldenBoss: !!def.goldenBoss, label: `Level ${i + 1}: ${def.title}`,
    smog: def.smog || 0, vents: def.vents || [], act2: def.act === 2 };
}

// Saved progress: how many levels are unlocked (at least 1).
export function campaignProgress() {
  const n = parseInt(localStorage.getItem("mvm-campaign") || "1", 10);
  return Math.max(1, Math.min(CAMPAIGN.length + 1, Number.isFinite(n) ? n : 1));
}
export function unlockLevel(n) {
  if (n > campaignProgress()) localStorage.setItem("mvm-campaign", String(n));
}
