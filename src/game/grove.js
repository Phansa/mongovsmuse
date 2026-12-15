// The Grove: Mossgate Village, where Kero the toad runs a noodle counter.
// Every Muse (or Tusker) you defeat earns 1 Atlas credit; Kero trades credits for
// power-ups (bowls) that you can switch on or off. Power-ups apply when a level starts.
import { CAMPAIGN, devMode } from "./levels.js";

export const CREDITS_PER_FOE = 1;

// Kero's menu. `dew` adds starting dew; `autoCollect` makes dew and Watt sparks fly in by themselves.
export const POWERUPS = {
  broth: {
    name: "Morning Dew Broth", icon: "🍜", cost: 10, dew: 25,
    info: "+25 starting dew in every level.",
    starter: true, // Kero's starter bowl: beating Day One always earns enough for it (tests/grove.test.mjs)
  },
  ladle: {
    name: "Second Ladle", icon: "🥢", cost: 100, dew: 25, needs: "broth",
    info: "Another +25 starting dew (stacks with the broth).",
  },
  tide: {
    name: "Tide Noodles", icon: "🌊", cost: 100, autoCollect: true,
    info: "Auto-collect: dew drops and Watt sparks fly to you by themselves.",
  },
  // Sprout Dumplings: each plate starts every level with one more Brace Sprout in the far left column
  dumpling1: {
    name: "Sprout Dumplings ×1", icon: "🥟", cost: 100, braces: 1,
    info: "Start each level with a Brace Sprout already planted in the far left column.",
  },
  dumpling2: {
    name: "Sprout Dumplings ×2", icon: "🥟", cost: 100, braces: 1, needs: "dumpling1",
    info: "A second free Brace Sprout at the start (2 in all).",
  },
  dumpling3: {
    name: "Sprout Dumplings ×3", icon: "🥟", cost: 100, braces: 1, needs: "dumpling2",
    info: "A third free Brace Sprout at the start (3 in all).",
  },
  // Hard mode: bought here, then switched on or off like any bowl
  hard: {
    name: "Ghost Pepper Ramen", icon: "🌶️", cost: 100, hard: true,
    info: "Hard mode: every enemy is bigger and has 60% more health. Earns double Atlas credits.",
  },
  // Golden skins: a gilded look for one plant, in every level and mode. They stay gold through
  // the smog and under Magenta's pink tint (see skins.js). Switched on or off like a bowl.
  goldLeaf: {
    name: "Golden Mongo Leaf", icon: "✨", cost: 500, skin: "leaf",
    info: "A gold skin for Mongo Leaf. Always gold, even in the smog and in Magenta mode.",
  },
  goldBrace: {
    name: "Golden Brace Sprout", icon: "✨", cost: 1000, skin: "brace",
    info: "A gold skin for Brace Sprout. Always gold, even in the smog and in Magenta mode.",
  },
};
// The plant types whose golden skin is owned and switched on.
export const goldSkinsOn = (s = groveSave()) => Object.entries(POWERUPS).filter(([id, p]) => p.skin && isOn(id, s)).map(([, p]) => p.skin);
// Which rows the free Brace Sprouts go in, by how many plates are on.
export const BRACE_ROWS = { 1: [2], 2: [1, 3], 3: [0, 2, 4] };
export const HARD_CREDITS = 2;

// Developer mode gets its own pretend wallet (bowls bought there stay there), so the real save is untouched.
const KEY = () => (devMode() ? "mvm-grove-dev" : "mvm-grove");
// The developer wallet never runs dry: it is topped back up to DEV_CREDITS every time it is read.
export const DEV_CREDITS = 9999;
const fresh = () => ({ credits: 0, earned: 0, defeated: 0, owned: [], off: [], gift: false });

function load() {
  let s;
  try { s = JSON.parse(localStorage.getItem(KEY()) || "null"); } catch { s = null; }
  const base = fresh();
  if (!s || typeof s !== "object") s = base;
  s = { ...base, ...s, owned: Array.isArray(s.owned) ? s.owned : [], off: Array.isArray(s.off) ? s.off : [] };
  if (devMode()) s.credits = DEV_CREDITS;
  return s;
}
export const groveSave = load;
function write(s) { localStorage.setItem(KEY(), JSON.stringify(s)); }

// Bank a finished (or abandoned) run: `n` foes defeated. Returns the credits earned.
export function bankCredits(n, mul = 1) {
  n = Math.max(0, Math.floor(n || 0));
  if (!n) return 0;
  const s = groveSave();
  const got = n * CREDITS_PER_FOE * mul;
  s.credits += got; s.earned += got; s.defeated += n;
  write(s);
  return got;
}

// A run's defeated foes become Atlas credits once: when it ends, or when you leave it early.
// Magenta runs (the AI gardener plays) earn nothing; hard mode pays double. Returns credits earned.
export function bankRun(st) {
  if (!st || st.banked || st.gardener || st.sandbox || st.time <= 0) return 0;
  st.banked = true;
  return bankCredits(st.stats.musesDropped, st.hard ? HARD_CREDITS : 1);
}

// Beating Day One the first time: Kero hops in to introduce the Grove (only once).
// True if he should introduce himself now.
export function keroIntro() {
  if (devMode()) return false;
  const s = load();
  if (s.gift) return false; // (the save calls this flag "gift")
  s.gift = true;
  write(s);
  return true;
}
export const giftLevelId = CAMPAIGN[0].id;

export function canBuy(id, s = groveSave()) {
  const p = POWERUPS[id];
  return !!p && !s.owned.includes(id) && s.credits >= p.cost && (!p.needs || s.owned.includes(p.needs));
}
export function buy(id) {
  const s = groveSave();
  if (!canBuy(id, s)) return false;
  s.credits -= POWERUPS[id].cost;
  s.owned.push(id);
  s.off = s.off.filter((x) => x !== id);
  write(s);
  return true;
}
export function setPowerUp(id, on) {
  const s = groveSave();
  if (!s.owned.includes(id)) return;
  s.off = on ? s.off.filter((x) => x !== id) : [...new Set([...s.off, id])];
  write(s);
}
export const isOn = (id, s = groveSave()) => s.owned.includes(id) && !s.off.includes(id);

// The power-ups that are owned and switched on, folded into a level definition.
export function withPowerUps(level, s = groveSave()) {
  let dew = 0, autoCollect = false, braces = 0, hard = false;
  for (const [id, p] of Object.entries(POWERUPS)) {
    if (!isOn(id, s)) continue;
    dew += p.dew || 0;
    braces += p.braces || 0;
    autoCollect = autoCollect || !!p.autoCollect;
    hard = hard || !!p.hard;
  }
  if (!dew && !autoCollect && !braces && !hard) return level;
  const label = hard ? `${level.label || (level.endless ? "Atlas Infinite" : "Quick Battle")} · 🌶️ Hard mode` : level.label;
  return { ...level, label, startDew: (level.startDew ?? 100) + dew, autoCollect, hard, startBraces: BRACE_ROWS[Math.min(3, braces)] || [] };
}

// What Kero says at the counter.
export const KERO_LINES = {
  hello: [
    "Welcome to Mossgate, traveller. Sit, sit. The broth's been simmering since the first commit.",
    "Ah, a Grove defender! Every Muse or Tusker you drop earns an Atlas credit. Spend them here, ribbit.",
    "My bowls are schema-less. Toppings? Totally flexible.",
  ],
  broke: [
    "Hmm, not enough Atlas credits yet. Defeat a few more foes and come back hungry.",
    "100 credits a bowl, friend. Even toads have to pay for noodles.",
  ],
  bought: [
    "One bowl, coming right up! It'll kick in from the start of your next level.",
    "Slurp that down. You'll feel it at the start of your next level.",
  ],
  toggled: ["Saving that bowl for later? Smart.", "Back on the menu! Next level, it's yours."],
  skinBroke: ["Real gold leaf isn't cheap, friend. Save up a few more Atlas credits."],
  skinBought: [
    "Gilded by hand! Watch it shine on the board, smog or no smog.",
    "Pure gold. Not even the smog can dull that shine, ribbit.",
  ],
  gift: ["You held the Grove on Day One! Your first bowl is only 10 credits: tap the Morning Dew Broth for +25 starting dew."],
};
