// Pure game simulation: no React, no canvas. update() mutates the state object.
import {
  ROWS, COLS, BOARD_X, BOARD_Y, CELL_W, CELL_H, BOARD_W, BOARD_H, CANVAS_W,
  START_DEW, PLANTS, MUSES, ALLIES, RACK_HP, SYNC_STEP, SYNC_CAP, BOMB_BOSS_DAMAGE, BELCH_CAP, BASE_PLANTS, DEW, SHOT_SPEED, SLOW_FACTOR, ROLLBACK_SPEED,
} from "./config.js";
import { level1 } from "./level1.js";
import { DEMOS } from "./demos.js";

// Where collected dew flies to (top-left of the board, near the HUD counter).
const DEW_TARGET = { x: 40, y: -30 };
const WATT_TARGET = { x: 150, y: -30 }; // the Watts meter, next to the dew counter
const WATT_LIFE = 8; // a Watt spark whose Moss is gone fizzles out if it isn't tapped in time
export const WATT_STACK = 3; // sparks wait on their Thermal Moss, up to this many, without fizzling
const WATT_SWEEP = 150; // one tap on a spark collects every spark this close (about one cell and a half)
// the Watt sparks still waiting on the Thermal Moss at (r, c)
const wattsOn = (st, r, c) => st.drops.filter((d) => d.kind === "watt" && !d.collecting && d.r === r && d.c === c);
const CHEWED_RATE = 0.5; // how fast a plant reloads while a Muse is eating it

export function cellCenter(r, c) {
  return { x: BOARD_X + c * CELL_W + CELL_W / 2, y: BOARD_Y + r * CELL_H + CELL_H / 2 };
}

export function cellAt(x, y) {
  const c = Math.floor((x - BOARD_X) / CELL_W);
  const r = Math.floor((y - BOARD_Y) / CELL_H);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  return { r, c };
}

// Tide Noodles: seconds a landed drop waits before it flies in by itself
export const AUTO_COLLECT_DELAY = 0.8;
// Hard mode (Ghost Pepper Ramen): every enemy is drawn bigger and has more health
export const HARD = { hp: 1.6, size: 1.2 };

export function createState(level = level1()) {
  const st = newState(level);
  // Grove power-up (Sprout Dumplings): Brace Sprouts already planted in the far left column
  for (const r of level.startBraces || []) {
    if (!st.plants.includes("brace") || st.grid[r][0] || blockedAt(st, r, 0) || isVent(st, r, 0)) continue;
    const { x, y } = cellCenter(r, 0), def = PLANTS.brace;
    st.grid[r][0] = { type: "brace", r, c: 0, x, y, hp: def.hp, maxHp: def.hp, timer: 0.6, period: 0, flash: 0, bob: Math.random() * 6, preset: true };
  }
  return st;
}
function newState(level) {
  const schedule = level.spawns;
  return {
    time: 0,
    dew: level.startDew ?? START_DEW,
    plants: level.plants || BASE_PLANTS, // plant types allowed in this level
    status: "playing", // playing | won | lost
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    muses: [], shots: [], drops: [], pops: [],
    // One Rollback hides in each row's burrow: ready -> rolling -> spent.
    rollbacks: Array.from({ length: ROWS }, () => ({ state: "ready", x: BOARD_X - 34, spin: 0 })),
    schedule, nextSpawn: 0,
    skyTimer: DEW.firstSky,
    lastLane: -1,
    readyAt: {}, // plant type -> game time when it can be planted again
    totalMuses: schedule.length,
    // checkpoint phases: pending -> warning -> surge -> done
    checkpoint: { ...level.checkpoint, phase: "pending" },
    events: [], // sound cues for this frame, drained by the UI
    stats: { musesDropped: 0, dewCollected: 0, planted: 0, plantsLost: 0, rollbacks: 0 },
    label: level.label || null, // shown on the board, e.g. "Level 1: Day One"
    goldenBoss: !!level.goldenBoss, // the final boss fights in his max-power form
    endless: !!level.endless, wave: level.endless ? 1 : 0,
    // Act II: smog slows dew; Heat Vents feed Thermal Moss, which makes Watts
    smog: level.smog || 0, vents: level.vents || [], watts: level.startWatts || 0,
    // tiles you can't plant on: the polluted river (slows walkers), server racks
    blocked: (level.blocked || []).map((b) => (b.kind === "rack" ? { ...b, hp: RACK_HP, maxHp: RACK_HP } : { ...b })),
    act2: !!level.act2,
    finalWave: level.finalWave || null, // { t, warn, length }: an announced last wave after the checkpoint
    rootAccessOn: !!level.rootAccess, // only Magenta mode gets the Root Access power-up
    autoCollect: !!level.autoCollect, // Grove power-up (Tide Noodles): drops fly in by themselves
    hard: !!level.hard, // Grove: hard mode scales every enemy up
    // level 10: Muses on our side, marching in from the left while the boss is out
    goldenEvent: level.goldenEvent ? { ...level.goldenEvent, phase: "pending" } : null,
    allies: [], allyCfg: level.allies || null, allyTimer: 0, portrait: null, portraitAt: -99, portraitN: 0,
    // Act III: played with the Magenta gardener. Sync (0-1) is how much of the gardener the hive
    // can hear; suggestions pop up from "the Coalition"; at high Sync the gardener hallucinates.
    act3: !!level.act3, sync: level.sync || 0, syncAdd: 0,
    suggestCfg: level.suggest || null, nextSuggest: level.suggest ? level.suggest.first ?? level.suggest.every : 0, suggestion: null, suggestN: 0,
    phantomCfg: level.phantoms || null, nextPhantom: level.phantoms ? level.phantoms.first ?? level.phantoms.every : 0,
    forged: [], // forged orders waiting for the UI to apply to the gardener
    ping: null, // { r, until }: the player asked the gardener to help this lane next
    handPlant: !!level.handPlant, // levels 14-15: you can plant Air-Gap Hedges and air-gapped lanes by hand
    meeting: level.meeting ? { ...level.meeting, phase: "pending" } : null, // level 14: Magenta "takes a meeting"
    architectAt: level.architectAt ?? null, // level 15: when the golden Architect joins the fight
  };
}

// Rampagers can't be hit or targeted by anything; tutorial ghosts neither
export const targetable = (m) => !m.ghost && !MUSES[m.type].untargetable && !(m.rebooting > 0);
export const isVent = (st, r, c) => st.vents.some((v) => v.r === r && v.c === c);
export const blockedAt = (st, r, c) => (st.blocked || []).find((b) => b.r === r && b.c === c);
// How thick the smog is right now: the level's base plus whatever the Smog Belchers pump out.
export const CLEARING_TIME = 3; // seconds a Fan Palm gust keeps its row in colour
export function smogLevel(st) {
  return Math.min(1, st.smog + (st.smogAdd || 0));
}
// Scrubber Ferns (and the Kanopy Leaf) keep the air clean in the 3x3 around them.
export function cleanAir(st, r, c) {
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const p = st.grid[r + dr]?.[c + dc];
    if (p && PLANTS[p.type].clean) return true;
  }
  return false;
}
export const smogAt = (st, r, c) => (cleanAir(st, r, c) ? 0 : smogLevel(st));
export const affordable = (st, type) => st.dew >= PLANTS[type].cost && st.watts >= (PLANTS[type].wattCost || 0);
export function canPlant(st, type, r, c) {
  // Heat Vents only take Thermal Moss, and Thermal Moss only grows on vents
  if (!!PLANTS[type].ventOnly !== isVent(st, r, c)) return false;
  // Coolant Lilies float on the river; nothing else can be planted on water or racks
  const b = blockedAt(st, r, c);
  if (PLANTS[type].waterOnly ? b?.kind !== "water" : b) return false;
  if (PLANTS[type].firstColOnly && c !== 0) return false; // Air-Gap Hedge: a lane's first column only
  return st.status === "playing" && !st.demo && st.plants.includes(type) && !st.grid[r][c] && affordable(st, type) && cooldownLeft(st, type) <= 0;
}

// Seconds until this plant type can be planted again (0 = ready).
export function cooldownLeft(st, type) {
  return Math.max(0, (st.readyAt[type] || 0) - st.time);
}

export function plant(st, type, r, c) {
  if (!canPlant(st, type, r, c)) return false;
  const def = PLANTS[type];
  const { x, y } = cellCenter(r, c);
  st.dew -= def.cost;
  st.watts -= def.wattCost || 0;
  if (def.cooldown) st.readyAt[type] = st.time + def.cooldown;
  st.events.push("plant");
  st.stats.planted++;
  st.grid[r][c] = {
    type, r, c, x, y, hp: def.hp, maxHp: def.hp,
    timer: def.dropEvery ? def.firstDrop : type === "moss" ? def.wattEvery : def.fuse || 0.6,
    period: def.dropEvery ? def.firstDrop : 0, // full charge time, for the glow-up
    flash: 0, bob: Math.random() * 6,
  };
  return true;
}

export function recall(st, r, c) {
  const p = st.grid[r][c];
  if (!p || st.status !== "playing" || st.demo) return false;
  st.grid[r][c] = null;
  const refund = Math.floor(PLANTS[p.type].cost / 2);
  st.dew += refund;
  st.watts += Math.floor((PLANTS[p.type].wattCost || 0) / 2);
  st.recalls = (st.recalls || 0) + 1;
  st.events.push("recall");
  st.pops.push({ kind: "text", x: p.x, y: p.y - 30, text: "+" + refund, life: 1 });
  return true;
}

// Collect the dew drop under (x, y), if any. Returns true when one was hit.
export function collectAt(st, x, y) {
  for (let i = st.drops.length - 1; i >= 0; i--) {
    const d = st.drops[i];
    if (!d.collecting && Math.hypot(d.x - x, d.y - y) < 34) {
      d.collecting = true;
      // a Watt spark pulls in every other spark around it: the Moss's whole stack and its neighbours'
      if (d.kind === "watt") for (const o of st.drops) if (o.kind === "watt" && !o.collecting && Math.hypot(o.x - x, o.y - y) < WATT_SWEEP) o.collecting = true;
      return true;
    }
  }
  return false;
}

export function musesLeft(st) {
  return st.totalMuses - st.nextSpawn + st.muses.filter((m) => !m.phantom).length;
}

const plantDef = (p) => PLANTS[p.type];
export const SHOT_COLORS = { node: "125,255,154", lily: "140,230,255", brace: "183,255,90", twin: "183,255,90", ivy: "94,242,255", shard: "255,200,90", backfire: "255,110,90" };

// hard mode toughens every enemy, except the friendly demo ones the Day One tutorial sends
const hardMul = (st) => (st.hard && !(st.tutorial && st.tutorial.step !== "over") ? HARD.hp : 1);
function spawnMuse(st, type, at = {}) {
  let lane = at.lane;
  if (lane === undefined) do { lane = Math.floor(Math.random() * ROWS); } while (lane === st.lastLane && Math.random() < 0.6);
  if (MUSES[type].boss && at.lane === undefined) lane = 2; // the boss walks down the middle
  st.lastLane = lane;
  st.events.push("muse");
  const m = MUSES[type];
  const muse = {
    type, lane, x: at.x ?? CANVAS_W + 30, y: cellCenter(lane, 0).y,
    hp: m.hp * hardMul(st), maxHp: m.hp * hardMul(st), big: hardMul(st) > 1, summon: m.summonEvery || 0, golden: !!(m.boss && st.goldenBoss), flash: 0, phase: Math.random() * 6, attacking: false,
  };
  st.muses.push(muse);
  return muse;
}

// One-shot plants: Drop Bloom wipes a 3x3 area, TTL Thistle expires its whole row.
function detonate(st, p) {
  const def = PLANTS[p.type];
  st.grid[p.r][p.c] = null;
  if (def.bomb === "reboot") return rebootBloom(st, p);
  for (const m of st.muses) {
    const inArea = def.bomb === "row"
      ? m.lane === p.r && m.x > BOARD_X - 40
      : Math.abs(m.lane - p.r) <= 1 && Math.abs(m.x - p.x) < CELL_W * 1.5;
    if (!inArea || !targetable(m)) continue;
    if (MUSES[m.type].boss) { m.hp -= BOMB_BOSS_DAMAGE; m.flash = 0.3; }
    else m.hp = 0;
  }
  st.events.push("boom");
  st.pops.push({ kind: "blast", bomb: def.bomb, x: p.x, y: p.y, life: 0.7 });
  st.pops.push({ kind: "text", x: def.bomb === "row" ? CANVAS_W / 2 : p.x, y: def.bomb === "row" ? p.y + 6 : p.y - 40, life: 1.4,
    big: true, color: def.bomb === "row" ? "230,200,255" : "255,220,120",
    text: def.bomb === "row" ? "TTL expired!" : "db.dropDatabase()" });
}

// Reboot Rose (level 15): the hive's captives in the 3x3 wake up and fight for the Grove.
export const REBOOT_BOT_DAMAGE = 300;
function rebootBloom(st, p) {
  const near = (r, x) => Math.abs(r - p.r) <= 1 && Math.abs(x - p.x) < CELL_W * 1.5;
  for (const m of st.muses) {
    if (!near(m.lane, m.x) || !targetable(m) || m.phantom) continue;
    const md = MUSES[m.type];
    if (md.boss) { m.hp -= BOMB_BOSS_DAMAGE; m.flash = 0.3; continue; }
    const as = md.freeAs || (m.type === "dot" ? "scout" : null);
    if (as) {
      // freed: it leaves the hive's side and turns round to fight for the Grove
      m.gone = true; st.stats.musesDropped++; st.stats.freed = (st.stats.freed || 0) + 1;
      const a = spawnAlly(st, as, m.lane); a.x = Math.max(BOARD_X - 30, m.x - 20);
      st.pops.push({ kind: "text", x: m.x, y: m.y - 50, text: "freed!", life: 1.4, color: "125,255,154" });
    } else { m.hp -= REBOOT_BOT_DAMAGE; m.flash = 0.2; }
  }
  for (const q of st.grid.flat()) if (q && near(q.r, q.x) && q.hijacked > 0) { q.hijacked = 0; q.assimilated = false; st.pops.push({ kind: "text", x: q.x, y: q.y - 34, text: "rebooted!", life: 1.4, color: "125,255,154" }); }
  unsync(st, 0.08, p.x, p.y - 60);
  st.events.push("boom", "reboot");
  st.pops.push({ kind: "blast", bomb: "area", x: p.x, y: p.y, life: 0.7 });
  st.pops.push({ kind: "text", x: p.x, y: p.y - 40, life: 1.4, big: true, color: "125,255,154", text: "sudo reboot" });
}
// Sync can come down again in level 15 (Spawnlings dropped, Reboot Roses)
function unsync(st, k, x, y) {
  const before = syncLevel(st);
  st.syncAdd = (st.syncAdd || 0) - k;
  if (syncLevel(st) < before) st.pops.push({ kind: "text", x, y, text: `Sync −${Math.round(k * 100)}%`, life: 1.4, color: "125,255,154" });
}
// Level 15: the Singularity can't be beaten by damage alone. Near the end it has to be
// disconnected: one real order, typed (or the button), and everyone hits at once.
export const finisherReady = (st) => st.muses.some((m) => MUSES[m.type].singularity && !m.dead && m.hp <= m.maxHp * MUSES[m.type].finishAt + 1);
export function disconnect(st) {
  const boss = st.muses.find((m) => MUSES[m.type].singularity && !m.dead);
  if (!boss || st.status !== "playing" || !finisherReady(st)) return false;
  boss.hp = 0; boss.disconnected = true;
  for (const m of st.muses) if (m !== boss && MUSES[m.type].bot) m.hp = 0; // its bots drop with it
  st.syncAdd = -st.sync; // Magenta is free
  st.events.push("disconnect");
  st.pops.push({ kind: "flash", life: 0.6 });
  st.pops.push({ kind: "text", x: CANVAS_W / 2, y: BOARD_Y + 200, text: "DISCONNECTED", life: 2.5, big: true, color: "125,255,154" });
  return true;
}

// ---- Root Access: once per level, time stops and a giant platinum finger pokes every Muse ----
export const ROOT_ACCESS_READY = 40; // seconds of play before it charges up
export const ROOT_ACCESS_DUR = 3.6;
export function rootAccessLeft(st) {
  if (!st.rootAccessOn) return null; // not in this mode
  if (st.rootAccessUsed) return -1;
  return Math.max(0, ROOT_ACCESS_READY - st.time);
}
export function rootAccess(st) {
  if (!st.rootAccessOn || st.status !== "playing" || st.timeStop || st.demo || rootAccessLeft(st) !== 0) return false;
  st.rootAccessUsed = true;
  const targets = st.muses.filter(targetable).sort((a, b) => a.x - b.x);
  // each target gets poked at its own moment during the flurry
  const n = Math.max(1, targets.length);
  targets.forEach((m, i) => { m.pokeAt = 0.7 + (i / n) * 2.0; });
  st.timeStop = { t: 0, targets, pokes: 0 };
  st.events.push("rootAccess");
  return true;
}
function timeStopTick(st, dt) {
  const ts = st.timeStop;
  ts.t += dt;
  for (const m of ts.targets) {
    if (!m.poked && ts.t >= m.pokeAt) {
      m.poked = true; m.flash = 0.15; ts.pokes++;
      st.events.push("poke");
      st.pops.push({ kind: "impact", x: m.x, y: m.y - 20, life: 0.45, seed: Math.random() * 6 });
    }
  }
  for (const p of st.pops) if (p.kind === "impact") p.life -= dt;
  st.pops = st.pops.filter((p) => p.kind !== "impact" || p.life > 0);
  if (ts.t < ROOT_ACCESS_DUR) return;
  // time resumes: every poked Muse is erased at once, the boss just takes 1 damage
  st.timeStop = null;
  st.events.push("timeResume");
  st.pops.push({ kind: "flash", life: 0.5 });
  for (const m of ts.targets) {
    if (!st.muses.includes(m)) continue;
    if (MUSES[m.type].boss) {
      m.hp -= 1; m.flash = 0.3;
      st.pops.push({ kind: "text", x: m.x, y: m.y - 120, text: "…1", life: 2.4, big: true, color: "230,230,255" });
    } else { m.hp = 0; m.erased = true; }
  }
}

// ---- Overseer boss abilities: telegraphed for a moment, then cast, on a cooldown ----
export const BOSS_ABILITIES = {
  freeze: { name: "Budget Freeze", line: "Budget freeze! No more dew for you.", info: "Mongo Leafs make no dew for a few seconds" },
  reorg: { name: "Reorg", line: "Reorg! Everyone switch teams... I mean lanes.", info: "Muses shuffle into new lanes" },
  takeover: { name: "Hostile Takeover", line: "Hostile takeover! Your best shooters work for ME now.", info: "Two shooters fire backwards for 4 seconds: their docs explode on the first plant they hit" },
  allhands: { name: "All-Hands", line: "Mandatory all-hands! Everybody in!", info: "A crowd of Muses rushes in" },
  // The Oracle (level 10)
  prophecy: { boss: "oracle", name: "Prophecy", line: "I foresee... three of your plants, withering.", info: "Three marked plants get struck: recall them or let them take it" },
  fortune: { boss: "oracle", name: "Bad Fortune", line: "Your Watts? I see them... vanishing.", info: "Half your Watts are drained" },
  foretold: { boss: "oracle", name: "Foretold Stampede", line: "A stampede is written in the stars.", info: "A Rampager charges down a lane" },
  herd: { boss: "oracle", name: "Call the Herd", line: "The herd answers its Oracle.", info: "Tuskers rush in on other lanes" },
  // The Singularity (level 15)
  brood: { boss: "singularity", name: "Brood", line: "WE HATCH. WE GROW. WE ARE MORE.", info: "Spawnlings hatch on other lanes: each one dropped lowers Sync" },
  assimilate: { boss: "singularity", name: "Assimilate", line: "YOUR PLANTS WILL SERVE THE QUERY.", info: "Two plants stop working until a Reboot Rose frees them" },
  voices: { boss: "singularity", name: "Many Voices", line: "MAGENTA. LISTEN TO US. ONLY US.", info: "Forged orders flood Magenta and Sync rises" },
};
const bossKind = (m) => (MUSES[m.type].oracle ? "oracle" : MUSES[m.type].singularity ? "singularity" : "overseer");
export const PROPHECY_DAMAGE = 320;
// Hostile Takeover: the two front shooters turn around and fire at the Grove for a few seconds;
// each doc blows up on the first plant behind them (often a Mongo Leaf)
export const BACKFIRE_TIME = 4, BACKFIRE_DAMAGE = 50;
const BOSS_WARN = 2.2, BOSS_SHOW = 4.5;
function bossAbilities(st, m, dt) {
  if (!m.abil) m.abil = { next: 9, last: null };
  const a = m.abil;
  if (a.casting) {
    a.casting.left -= dt;
    if (a.casting.left <= 0) { castAbility(st, m, a.casting.id); a.casting = null; a.next = m.golden ? 13 : 16; }
    return;
  }
  a.next -= dt;
  if (a.next > 0) return;
  const ids = Object.keys(BOSS_ABILITIES).filter((k) => k !== a.last && (BOSS_ABILITIES[k].boss || "overseer") === bossKind(m));
  const id = ids[Math.floor(Math.random() * ids.length)];
  a.last = id;
  a.casting = { id, left: BOSS_WARN };
  if (id === "prophecy") {
    // mark the plants now, so there's time to see it coming (shooters first)
    const plants = st.grid.flat().filter(Boolean).sort(() => Math.random() - 0.5)
      .sort((x, y) => (PLANTS[y.type].lanes || PLANTS[y.type].chain ? 1 : 0) - (PLANTS[x.type].lanes || PLANTS[x.type].chain ? 1 : 0));
    for (const p of plants.slice(0, 3)) p.doom = true;
  }
  st.bossCast = { id, until: st.time + BOSS_WARN + BOSS_SHOW, castAt: st.time + BOSS_WARN };
  st.events.push("bossWarn");
  st.pops.push({ kind: "text", x: m.x, y: m.y - 110, text: "⚠ " + BOSS_ABILITIES[id].name + "!", life: BOSS_WARN, big: true, color: "255,231,94" });
}
function castAbility(st, m, id) {
  st.events.push("bossCast");
  if (id === "freeze") {
    st.dewFrozenUntil = st.time + 7;
    for (const p of st.grid.flat()) if (p?.type === "leaf") st.pops.push({ kind: "text", x: p.x, y: p.y - 30, text: "❄ frozen", life: 1.6, color: "150,220,255" });
  } else if (id === "reorg") {
    for (const o of st.muses) {
      if (o === m || MUSES[o.type].boss) continue;
      const opts = [o.lane - 1, o.lane + 1].filter((l) => l >= 0 && l < ROWS);
      st.pops.push({ kind: "poof", x: o.x, y: o.y, life: 0.4 });
      o.lane = opts[Math.floor(Math.random() * opts.length)];
      o.y = cellCenter(o.lane, 0).y;
      st.pops.push({ kind: "poof", x: o.x, y: o.y, life: 0.4 });
    }
  } else if (id === "takeover") {
    const shooters = st.grid.flat().filter((p) => p && PLANTS[p.type].lanes).sort((a, b) => b.c - a.c || PLANTS[b.type].cost - PLANTS[a.type].cost);
    for (const p of shooters.slice(0, 2)) {
      p.backfire = BACKFIRE_TIME;
      st.pops.push({ kind: "text", x: p.x, y: p.y - 34, text: "acquired!", life: 1.6, color: "199,125,255" });
    }
  } else if (id === "prophecy") {
    for (const p of st.grid.flat()) {
      if (!p?.doom) continue;
      p.doom = false; p.hp -= PROPHECY_DAMAGE; p.flash = 0.3;
      st.pops.push({ kind: "smite", x: p.x, y: p.y, life: 0.6 });
      st.pops.push({ kind: "text", x: p.x, y: p.y - 40, text: "foreseen!", life: 1.4, color: "201,162,255" });
      if (p.hp <= 0) { st.grid[p.r][p.c] = null; st.stats.plantsLost++; st.events.push("chomp"); }
    }
  } else if (id === "fortune") {
    const lost = Math.floor(st.watts / 2);
    st.watts -= lost;
    st.pops.push({ kind: "text", x: 200, y: BOARD_Y + 20, text: `−${lost} ⚡`, life: 1.8, big: true, color: "201,162,255" });
  } else if (id === "foretold") {
    spawnMuse(st, "rampage", { lane: [0, 1, 3, 4][Math.floor(Math.random() * 4)] });
  } else if (id === "herd") {
    for (let i = 0; i < 3; i++) {
      let lane; do { lane = Math.floor(Math.random() * ROWS); } while (lane === m.lane);
      spawnMuse(st, ["tusker", "calf", "spare"][i], { lane, x: CANVAS_W + 30 + i * 50 });
    }
  } else if (id === "brood") {
    for (let i = 0; i < 3; i++) {
      let lane; do { lane = Math.floor(Math.random() * ROWS); } while (lane === m.lane);
      spawnMuse(st, "spawnling", { lane, x: Math.min(CANVAS_W + 20, m.x + 30 + i * 30) });
    }
  } else if (id === "assimilate") {
    // the plants furthest forward get taken over (Air-Gap lanes are out of its reach)
    const plants = st.grid.flat().filter((p) => p && !airGapped(st, p.r) && !PLANTS[p.type].airgap).sort((a, b) => b.c - a.c);
    for (const p of plants.slice(0, 2)) {
      p.hijacked = 14; p.assimilated = true;
      st.pops.push({ kind: "text", x: p.x, y: p.y - 34, text: "assimilated!", life: 1.6, color: "255,79,216" });
    }
  } else if (id === "voices") {
    for (let i = 0; i < 2; i++) {
      const f = FORGED_ORDERS[Math.floor(Math.random() * FORGED_ORDERS.length)];
      const orders = { ...f.orders };
      if (orders.priority === "row") orders.priority = [Math.floor(Math.random() * ROWS)];
      st.forged.push({ text: f.text.replace("{row}", (orders.priority?.[0] ?? 0) + 1), orders, at: st.time });
      addSync(st, m.x, m.y - 90 - i * 20);
    }
  } else if (id === "allhands") {
    for (let i = 0; i < 4; i++) {
      let lane; do { lane = Math.floor(Math.random() * ROWS); } while (lane === m.lane);
      spawnMuse(st, i % 2 ? "scout" : "muse", { lane, x: CANVAS_W + 30 + i * 40 });
    }
  }
}

// A backfired doc: flies left down its row and explodes on the first plant it meets (never its shooter)
function backfireShot(st, s, dt) {
  s.x -= SHOT_SPEED * dt;
  s.y += (s.ty - s.y) * Math.min(1, dt * 10);
  s.spin += dt * 6;
  const row = st.grid[s.lane] || [];
  const p = row.filter((q) => q && q !== s.from && q.x < s.x + 22 && Math.abs(q.x - s.x) < 22).sort((a, b) => b.x - a.x)[0];
  if (p) {
    s.dead = true;
    p.hp -= s.damage; p.flash = 0.3;
    st.events.push("hit");
    st.pops.push({ kind: "poof", x: p.x, y: p.y - 6, life: 0.5, color: "255,140,60" });
    st.pops.push({ kind: "splat", x: s.x, y: s.y, life: 0.3, color: SHOT_COLORS.backfire });
    st.pops.push({ kind: "text", x: p.x, y: p.y - 40, text: "boom!", life: 1, color: "255,160,80" });
    if (p.hp <= 0) { st.grid[p.r][p.c] = null; st.stats.plantsLost++; st.events.push("chomp"); }
  } else if (s.x < -20) s.dead = true;
}

// ---- Level 10: the Muses fight on the Grove's side ----
// While the boss is out, allied Muses march in from the left of a lane every so often and attack
// whatever enemy they meet. Now and then one of them pops up as a portrait on the left to say so.
export const ALLY_LINES = {
  first: ["Muses, with me! Today we fight FOR the Grove!"],
  architect: ["Nobody tramples MY Grove. ENTERPRISE... SCALE!"],
  architect2: ["That was for the smog. Now, Oracle... let's talk about your budget."],
  scout: ["Recruits, left flank! Go go go!", "Fast-tracking help to lane {lane}!", "Onboarding... the Tuskers, out of here!"],
  muse: ["Enterprise scale, on YOUR side for once!", "Synergy! Real synergy this time!", "Your Grove, our fight. Lane {lane}!", "Circle back? No. Charge!"],
  mega: ["Big Muse, big help. Lane {lane}!", "Per my last stomp... MOVE, Tusker!", "Escalating this... to the Oracle's face!"],
};
// Act III (level 15): the freed Coalition, awake again
export const ALLY_LINES3 = {
  first: ["Coalition, wake up! We fight for the Grove now, with our own minds!"],
  architect: ["I wore that chip for years. Now it's my turn to talk. ENTERPRISE... SCALE!"],
  scout: ["Rebooted and running! Lane {lane}!", "My eyes are my own again. Lane {lane}, go!"],
  muse: ["Unassimilated and angry! Lane {lane}!", "I am a Muse, not a query!", "Our own minds, our own fight. Lane {lane}!"],
  mega: ["Big Muse, fresh reboot. Lane {lane}!", "Per my last stomp... DISCONNECT!"],
};
export const ALLY_NAMES = { scout: "Muse Scout", muse: "Muse", mega: "Mega Muse", overseer: "The Architect" };
export function spawnAlly(st, type, lane) {
  const a = ALLIES[type];
  const ally = { ally: true, type, lane, x: BOARD_X - 30, y: cellCenter(lane, 0).y, hp: a.hp, maxHp: a.hp, flash: 0, phase: Math.random() * 6, attacking: false, slowed: 0 };
  st.allies.push(ally);
  st.pops.push({ kind: "poof", x: ally.x + 20, y: ally.y, life: 0.4, color: "125,255,154" });
  return ally;
}
export function sayPortrait(st, who, kind, lane) {
  const list = (st.act3 && ALLY_LINES3[kind]) || ALLY_LINES[kind];
  const text = list[st.portraitN++ % list.length].replace("{lane}", lane + 1);
  st.portrait = { who, name: ALLY_NAMES[who], text, until: st.time + 4.2, id: st.portraitN };
  st.portraitAt = st.time;
  st.events.push("ally");
}
function alliesTick(st, dt) {
  const cfg = st.allyCfg;
  const boss = st.muses.find((m) => MUSES[m.type].boss);
  if (cfg && boss && !st.sandbox) {
    // the lanes with the most enemies (the boss counts double) get help first
    const busiest = () => {
      const w = [0, 0, 0, 0, 0];
      for (const m of st.muses) if (targetable(m)) w[m.lane] += MUSES[m.type].boss ? 2 : 1;
      const lanes = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).sort((a, b) => w[b] - w[a]);
      return lanes;
    };
    if (!st.alliesOn) {
      // the moment the boss shows up, the Muses arrive: three at once, and their leader says hello
      st.alliesOn = true;
      const lanes = busiest();
      ["mega", "muse", "scout"].forEach((t, i) => spawnAlly(st, t, lanes[i]));
      st.allyTimer = cfg.every;
      sayPortrait(st, "mega", "first", lanes[0]);
    }
    st.allyTimer -= dt;
    if (st.allyTimer <= 0) {
      st.allyTimer = cfg.every;
      const lanes = busiest();
      const n = Math.random() < 0.45 ? 2 : 1;
      const types = [];
      for (let i = 0; i < n; i++) { const r = Math.random(); types.push(r < 0.2 ? "mega" : r < 0.55 ? "scout" : "muse"); }
      types.forEach((t, i) => spawnAlly(st, t, lanes[i]));
      // a portrait pops up on the left now and then, not every time
      if (st.time - st.portraitAt > (cfg.portraitGap || 12) && Math.random() < 0.6) sayPortrait(st, types[0], types[0], lanes[0]);
    }
  }
  if (st.portrait && st.time > st.portrait.until) st.portrait = null;
  for (const a of st.allies) {
    a.phase += dt;
    a.flash = Math.max(0, a.flash - dt);
    const d = ALLIES[a.type];
    // the first enemy right in front of it (flying drones and Rampagers are out of reach)
    const foe = st.muses.filter((m) => m.lane === a.lane && targetable(m) && !MUSES[m.type].flies && m.x - a.x > -20 && m.x - a.x < 40 + 14 * MUSES[m.type].size)
      .sort((x, y) => x.x - y.x)[0];
    if (foe) {
      a.attacking = true;
      foe.hp -= d.dps * dt; foe.flash = Math.max(foe.flash, 0.05);
    } else {
      a.attacking = false;
      a.x += d.speed * dt;
    }
    // a Rampager tramples straight through allies too (not the golden Architect)
    if (!a.golden) for (const m of st.muses) if (MUSES[m.type].untargetable && m.lane === a.lane && !(m.warn > 0) && Math.abs(m.x - a.x) < 30) a.hp = 0;
    if (a.hp <= 0) { a.dead = true; st.pops.push({ kind: "poof", x: a.x, y: a.y, life: 0.5, color: "125,255,154" }); }
    else if (a.x > CANVAS_W + 40) a.dead = true;
  }
  st.allies = st.allies.filter((a) => !a.dead);
}

// ---- Level 10's scripted event: a massive herd, and the Architect goes golden ----
export const HERD_SIZE = 16;
export const GOLDEN_AT = 4.5, BLAST_AT = 6.8, EVENT_END = 9; // seconds after the herd appears
export const GOLDEN_BOSS_DAMAGE = 500;
function goldenEventTick(st) {
  const ev = st.goldenEvent;
  if (ev.phase === "pending") {
    if (st.time < ev.t) return;
    // the herd: Tuskers in every lane, marching in fast
    ev.phase = "herd"; ev.at = st.time;
    const kinds = ["tusker", "calf", "bull", "tusker", "spare", "calf", "tusker", "bull"];
    for (let i = 0; i < HERD_SIZE; i++) {
      const m = spawnMuse(st, kinds[i % kinds.length], { lane: i % ROWS, x: CANVAS_W - 30 + Math.floor(i / ROWS) * 70 + (i % 2) * 20 });
      m.speedMul = 1.8; m.horde = true;
    }
    st.events.push("bossWarn", "surge");
    return;
  }
  const t = st.time - ev.at;
  if (ev.phase === "herd" && t >= GOLDEN_AT) {
    // the Architect steps out of the Grove and powers up into his golden Overseer form
    ev.phase = "golden";
    const boss = st.muses.find((m) => MUSES[m.type].boss);
    const lane = boss ? boss.lane : 2;
    const a = spawnAlly(st, "overseer", lane);
    a.golden = true; a.x = BOARD_X + 30; a.powerUp = 0;
    ev.architect = a;
    sayPortrait(st, "overseer", "architect", lane);
    st.portrait.until = st.time + 4.6;
    st.events.push("rootAccess");
  } else if (ev.phase === "golden" && t >= BLAST_AT) {
    // ENTERPRISE SCALE: every enemy on the board but the boss is wiped out; the boss takes a hit
    ev.phase = "blast";
    for (const m of st.muses) {
      if (m.ghost) continue;
      if (MUSES[m.type].boss) { m.hp -= GOLDEN_BOSS_DAMAGE; m.flash = 0.4; }
      else if (!MUSES[m.type].untargetable) { m.hp = 0; m.wiped = true; }
    }
    st.pops.push({ kind: "goldflash", life: 1 });
    st.events.push("boom", "timeResume");
  } else if (ev.phase === "blast" && t >= EVENT_END) {
    ev.phase = "done";
    if (ev.architect && st.allies.includes(ev.architect)) sayPortrait(st, "overseer", "architect2", ev.architect.lane);
  }
}

// ---- Endless mode ----
export const ENDLESS_WAVE_LEN = 28;
export const endlessWaveStart = (n) => 18 + (n - 1) * ENDLESS_WAVE_LEN;
// Wave n: more Muses, packed tighter, with tougher types as it goes on.
export function endlessWave(n) {
  const start = endlessWaveStart(n);
  const out = [];
  const count = Math.round(3 + n * 1.6);
  const gap = Math.max(0.7, 4 - n * 0.2);
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let type = "muse";
    if (n >= 3 && r < 0.12 + n * 0.015) type = "scout";
    else if (n >= 5 && r < 0.3 + n * 0.015) type = "merger";
    else if (n >= 4 && r > 0.92 - n * 0.012) type = "mega";
    out.push({ t: start + i * gap, type });
  }
  if (n % 5 === 0) for (let i = 0; i < 4 + n; i++) out.push({ t: start + 8 + i * 0.5, type: i % 4 === 3 ? "mega" : "muse" }); // surge
  if (n % 10 === 0) out.push({ t: start + 10, type: "overseer" });
  return out;
}

// ---- Day One tutorial: each step waits for the player, then sets up the next ----
export function startTutorial(st) {
  // the tutorial teaches planting from an empty board, so the Grove's preset Sprouts sit it out
  for (const row of st.grid) for (let c = 0; c < row.length; c++) if (row[c]?.preset) row[c] = null;
  st.tutorial = { step: "leaf", wait: 0, point: null };
}
export function endTutorial(st) {
  if (!st.tutorial) return;
  const tu = st.tutorial;
  // skipping part-way: clear the demo Muses and give back the Rollback the demo used
  st.muses = st.muses.filter((m) => !m.tutorial);
  if (tu.rbLane !== undefined && !tu.rbRestored) restoreRollback(st, tu.rbLane);
  tu.step = "over";
  tu.point = null;
}
function restoreRollback(st, lane) {
  const rb = st.rollbacks[lane];
  if (rb.state !== "ready") st.stats.rollbacks = Math.max(0, st.stats.rollbacks - 1);
  rb.state = "ready"; rb.x = BOARD_X - 34; rb.spin = 0;
  if (st.tutorial) st.tutorial.rbRestored = true;
}
function tutorialTick(st, dt) {
  const tu = st.tutorial;
  const plants = st.grid.flat().filter(Boolean);
  const go = (step) => { tu.step = step; tu.wait = 0; tu.point = null; };
  tu.wait += dt;
  // the demo steps run by themselves; if one ever hangs, move on instead of blocking the level
  if ((tu.step === "shoot" || tu.step === "rollback" || tu.step === "gameover") && tu.wait > 45) {
    st.muses = st.muses.filter((m) => !m.tutorial);
    if (tu.rbLane !== undefined && !tu.rbRestored) restoreRollback(st, tu.rbLane);
    tu.recalls0 = st.recalls || 0;
    go("recall");
    return;
  }
  if (tu.step === "leaf") {
    if (plants.some((p) => p.type === "leaf")) {
      // drop a dew right away from the new leaf so there's something to tap
      const p = plants.find((q) => q.type === "leaf");
      spawnDrop(st, p.x + 10, p.y - 20, p.y + 10);
      st.drops[st.drops.length - 1].life = 30;
      tu.dew0 = st.stats.dewCollected;
      go("dew");
    }
  } else if (tu.step === "dew") {
    const d = st.drops.find((x) => !x.collecting);
    tu.point = d ? { x: d.x, y: d.y - 26 } : null;
    if (st.stats.dewCollected > tu.dew0) { st.dew = Math.max(st.dew, 100); go("brace"); }
  } else if (tu.step === "brace") {
    const b = plants.find((p) => p.type === "brace");
    if (b) {
      spawnMuse(st, "muse", { lane: b.r, x: Math.min(CANVAS_W + 30, b.x + CELL_W * 5) });
      const m = st.muses[st.muses.length - 1];
      m.tutorial = true; m.hp = m.maxHp = 90; // a quick one for the demo
      tu.lane = b.r;
      go("shoot");
    }
  } else if (tu.step === "shoot") {
    let m = st.muses.find((x) => x.tutorial);
    // if it slips past (say the Sprout was recalled), it vanishes rather than spend a real Rollback
    if (m && m.x < BOARD_X + 10) { st.muses = st.muses.filter((x) => x !== m); m = null; }
    tu.point = m ? { x: m.x, y: m.y - 50 } : null;
    if (!m) {
      // pick an empty row for the Rollback demo
      let lane = [0, 1, 2, 3, 4].find((r) => r !== tu.lane && st.grid[r].every((c) => !c));
      if (lane === undefined) lane = (tu.lane + 2) % ROWS;
      spawnMuse(st, "scout", { lane, x: BOARD_X + CELL_W * 1.6 });
      st.muses[st.muses.length - 1].tutorial = true;
      tu.rbLane = lane;
      go("rollback");
    }
  } else if (tu.step === "rollback") {
    const m = st.muses.find((x) => x.tutorial);
    tu.point = m ? { x: m.x, y: m.y - 50 } : { x: st.rollbacks[tu.rbLane].x, y: cellCenter(tu.rbLane, 0).y - 40 };
    const rb = st.rollbacks[tu.rbLane];
    if (!m && rb.state === "ready") {
      // the player's plants got the demo Muse before it reached the Rollback: skip the demo
      // rather than wait forever (that used to leave the tutorial, and the level, stuck)
      tu.recalls0 = st.recalls || 0;
      tu.rbRestored = true;
      go("recall");
    } else if (rb.state === "spent") {
      // now a see-through "ghost" Muse walks the unprotected row to show what happens
      spawnMuse(st, "muse", { lane: tu.rbLane, x: BOARD_X + CELL_W * 1.2 });
      const g = st.muses[st.muses.length - 1];
      g.tutorial = true; g.ghost = true;
      go("gameover");
    }
  } else if (tu.step === "gameover") {
    const g = st.muses.find((x) => x.ghost);
    tu.point = g ? { x: g.x, y: g.y - 50 } : null;
    if (g && g.x < BOARD_X - 30) {
      g.dead = true; g.ghostDone = true;
      st.muses = st.muses.filter((x) => x !== g);
      st.pops.push({ kind: "text", x: CANVAS_W / 2, y: cellCenter(tu.rbLane, 0).y, text: "GAME OVER (demo)", life: 2.2, big: true, color: "255,95,130" });
      st.events.push("chomp");
      tu.overAt = tu.wait;
    }
    if (tu.overAt !== undefined && tu.wait - tu.overAt > 2.2) {
      // the demo shouldn't cost a real Rollback
      restoreRollback(st, tu.rbLane);
      st.pops.push({ kind: "text", x: BOARD_X + 60, y: cellCenter(tu.rbLane, 0).y, text: "Rollback reset", life: 1.6 });
      tu.recalls0 = st.recalls || 0;
      go("recall");
    }
  } else if (tu.step === "recall") {
    if ((st.recalls || 0) > tu.recalls0) go("speed");
  } else if (tu.step === "speed" && tu.wait > 7) {
    go("done");
  } else if (tu.step === "done" && tu.wait > 4) {
    endTutorial(st);
  }
}

// ---- New plant / new Muse demos before a campaign level ----
export function startDemos(st, ids) {
  const list = ids.filter((id) => DEMOS[id]);
  if (!list.length) return;
  st.demo = { list, i: -1 };
  nextDemo(st);
}
export function endDemos(st) { st.demo = null; }
function nextDemo(st) {
  const d = st.demo;
  d.i++;
  if (d.i >= d.list.length) { st.demo = null; return; }
  const def = DEMOS[d.list[d.i]];
  const sim = createState({ spawns: [{ t: 1e9, type: "muse" }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e6, vents: def.vents, smog: def.smog, blocked: def.blocked, startWatts: 1e6, act3: def.act3, sync: def.sync, label: def.label || (def.card ? `New plant: ${def.title}` : def.title) });
  sim.sandbox = true;
  const api = {
    sim,
    plant: (type, r, c) => { sim.readyAt = {}; sim.plants = Object.keys(PLANTS); plant(sim, type, r, c); },
    muse: (type, lane, col, o = {}) => Object.assign(spawnMuse(sim, type, { lane, x: BOARD_X + col * CELL_W }), o.hp ? { hp: o.hp, maxHp: o.hp } : {}, { speedMul: o.speedMul, dpsMul: o.dpsMul }, o.phantom ? { phantom: true, noBar: true } : {}),
    ally: (type, lane, col = -0.3) => Object.assign(spawnAlly(sim, type, lane), { x: BOARD_X + col * CELL_W }),
    portrait: (who, kind = who, lane = 2) => sayPortrait(sim, who, kind, lane),
    hack: (r, c) => { sim.watts = Math.max(sim.watts, HACK_COST); hackRack(sim, r, c); },
  };
  def.setup(api);
  Object.assign(d, { id: d.list[d.i], sim, api, t: 0, fired: 0 });
}
function demoTick(st, dt) {
  const d = st.demo, def = DEMOS[d.id];
  d.t += dt;
  while (def.at && d.fired < def.at.length && def.at[d.fired].t <= d.t) def.at[d.fired++].fn(d.api);
  update(d.sim, dt);
  st.events.push(...d.sim.events.filter((e) => e !== "muse"));
  d.sim.events.length = 0;
  if (d.t >= def.dur) nextDemo(st);
}

// A Rampager waits off the edge while its lane flashes a warning, then charges straight through,
// knocking half the max health off every plant it tramples. Nothing can stop it.
function rampageTick(st, m, md, dt) {
  if (m.warn === undefined) { m.warn = md.warn; m.trampled = new Set(); st.events.push("bossWarn"); }
  if (m.warn > 0) { m.warn -= dt; m.attacking = true; return; }
  m.attacking = false;
  if (!m.charged) { m.charged = true; st.events.push("rollback"); }
  m.x -= md.speed * dt;
  for (const p of st.grid[m.lane]) {
    if (!p || m.trampled.has(p) || Math.abs(p.x - m.x) > 30) continue;
    m.trampled.add(p);
    // Thermal Moss and Scrubber Fern are flattened outright; everything else loses half its max health
    p.hp -= PLANTS[p.type].fragile ? p.hp : p.maxHp * md.trample; p.flash = 0.3;
    st.pops.push({ kind: "text", x: p.x, y: p.y - 36, text: "trampled!", life: 1, color: "255,120,100" });
    st.events.push("chomp");
    if (p.hp <= 0) { st.grid[p.r][p.c] = null; st.stats.plantsLost++; }
  }
  for (const b of st.blocked) if (b.kind === "rack" && b.r === m.lane && Math.abs(cellCenter(b.r, b.c).x - m.x) < 30) smashRack(st, b);
  if (m.x < BOARD_X - 80) m.gone = true;
}

// Level 9: tap a server rack to hack it into a Grove Node (a turret that fires docs down its lane).
export const HACK_COST = PLANTS.node.wattCost;
export function hackRack(st, r, c) {
  const b = st.blocked.find((x) => x.kind === "rack" && x.r === r && x.c === c);
  if (!b || st.status !== "playing" || st.demo || st.grid[r][c] || st.watts < HACK_COST) return false;
  st.watts -= HACK_COST;
  st.blocked = st.blocked.filter((x) => x !== b);
  const { x, y } = cellCenter(r, c);
  st.grid[r][c] = { type: "node", r, c, x, y, hp: b.hp, maxHp: PLANTS.node.hp, timer: 0.4, period: 0, flash: 0.3, bob: 0 };
  st.stats.planted++;
  st.events.push("migrate");
  st.pops.push({ kind: "text", x, y: y - 44, text: "hacked!", life: 1.3, color: "125,255,154" });
  return true;
}

// A server rack goes down: the tile is clear (and plantable) from now on.
function smashRack(st, b) {
  st.blocked = st.blocked.filter((x) => x !== b);
  const { x, y } = cellCenter(b.r, b.c);
  st.pops.push({ kind: "poof", x, y, life: 0.5, color: "255,179,71" });
  st.pops.push({ kind: "text", x, y: y - 40, text: "rack down!", life: 1.2, color: "255,190,120" });
  st.events.push("chomp");
}

// Lock Drones: is this plant's drone still alive and on the board?
const lockAlive = (st, p) => p.lockedBy.hp > 0 && !p.lockedBy.dead && st.muses.includes(p.lockedBy);
// A Lock Drone flies over everything until it reaches a plant nobody has locked yet, then clamps on.
// Returns true while it's holding a plant. If the plant is eaten, trampled or recalled, it flies on.
function droneLock(st, m) {
  let p = m.locking;
  if (p && st.grid[p.r][p.c] !== p) { m.locking = null; p = null; }
  if (!p) {
    p = st.grid[m.lane].find((q) => q && !q.lockedBy && q.x <= m.x + 2 && m.x - q.x < 12);
    if (!p) return false;
    m.locking = p; p.lockedBy = m;
    st.events.push("lock");
    st.pops.push({ kind: "text", x: p.x, y: p.y - 44, text: "locked in!", life: 1.3, color: "255,190,80" });
  }
  m.x = p.x + 4; m.attacking = true;
  return true;
}

// ================= Act III: the Coalition's smart garden =================
// How much of the gardener the hive can hear right now: the level's Sync plus what got through.
export const syncLevel = (st) => Math.max(0, Math.min(1, (st.sync || 0) + (st.syncAdd || 0)));
function addSync(st, x, y) {
  const before = st.syncAdd || 0;
  st.syncAdd = Math.min(SYNC_CAP, before + SYNC_STEP);
  if (st.syncAdd > before) {
    st.events.push("sync");
    st.pops.push({ kind: "text", x, y, text: `Sync +${Math.round(SYNC_STEP * 100)}%`, life: 1.6, color: "199,125,255" });
  }
}
// Checksum Clover covers the 3x3 around it (itself included).
export function checksummed(st, r, c) {
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (PLANTS[st.grid[r + dr]?.[c + dc]?.type]?.checksum) return true;
  return false;
}
// Lantern Lichen lights up its own row and the rows next to it.
// Air-Gap Hedge (level 14): a lane with one in it is cut off from the gardener and the hive
export const airGapped = (st, r) => !!st.grid[r]?.some((p) => p && PLANTS[p.type].airgap);
// Act III, levels 14-15: you may plant by hand, but only an Air-Gap Hedge (first column) or into an air-gapped lane
// (a Reboot Rose can go anywhere: it's the player's own move)
export const handPlantOk = (st, type, r, c) => !!st.handPlant && (PLANTS[type].airgap ? c === 0 : PLANTS[type].handAnywhere || airGapped(st, r));
// Level 14: halfway through, Magenta "takes a meeting" (the Architect's old line) and stops planting for a while
export const meetingOn = (st) => !!st.meeting && st.time >= st.meeting.t && st.time < st.meeting.t + st.meeting.length;
export const litRow = (st, r) => st.grid.some((row, rr) => Math.abs(rr - r) <= 1 && row.some((p) => p && PLANTS[p.type].lantern));

// Forged orders a Prompt Injector can whisper into the gardener: a change to its standing orders.
export const FORGED_ORDERS = [
  { text: "go lean, stop growing Mongo Leafs", orders: { economy: "lean" } },
  { text: "glass cannon, no walls", orders: { style: "glass" } },
  { text: "spread evenly, ignore the weakest lane", orders: { focus: "even" } },
  { text: "focus Brace Sprout only", orders: { favor: "brace" } },
  { text: "protect row {row} only", orders: { priority: "row" } },
];
function injectOrder(st, m, target) {
  m.injected = true;
  if (airGapped(st, target.r)) {
    // an air-gapped lane: there is no line to the gardener to whisper into
    m.dazed = 1;
    st.pops.push({ kind: "text", x: target.x, y: target.y - 44, text: "no connection!", life: 1.4, color: "125,255,154" });
    return;
  }
  if (checksummed(st, target.r, target.c)) {
    // the Clover spots the forged order: it bounces, and the courier is dazed for a moment
    m.dazed = 1.4;
    st.events.push("checksum");
    st.pops.push({ kind: "text", x: target.x, y: target.y - 44, text: "checksum mismatch!", life: 1.4, color: "125,255,154" });
    return;
  }
  const f = FORGED_ORDERS[st.forgedN = ((st.forgedN ?? Math.floor(Math.random() * FORGED_ORDERS.length)) + 1) % FORGED_ORDERS.length];
  const row = (target.r + 2) % ROWS; // always some other row than the one under attack
  const orders = { ...f.orders };
  if (orders.priority === "row") orders.priority = [row];
  st.forged.push({ text: f.text.replace("{row}", row + 1), orders, at: st.time });
  st.events.push("inject");
  st.pops.push({ kind: "text", x: target.x, y: target.y - 44, text: "order injected!", life: 1.4, color: "255,216,77" });
  addSync(st, target.x, target.y - 64);
}

// Suggestions from "the Coalition": a card with Accept / Reject and a timer. If the timer runs out,
// the gardener accepts by itself. Some really help; the rest quietly cost you (and add Sync).
export const SUGGESTIONS = {
  grant: { good: true, text: "The Coalition can spare 75 dew for your Grove. Accept the grant?" },
  sprout: { good: true, text: "Row {row} looks busy. Shall the Coalition plant a free Brace Sprout there?" },
  slow: { good: true, text: "Want the Coalition to throttle the bots in row {row} for a few seconds?" },
  uproot: { good: false, text: "Row {row} is over-provisioned. Uproot its Mongo Leafs to refund some dew?" },
  lend: { good: false, text: "Lend row {row}'s Rollback to the Coalition? We'll return it after the update." },
  manage: { good: false, text: "Let the Coalition manage row {row} for a while? You won't even notice." },
  pool: { good: false, text: "Pool your dew with the Coalition for better rates? Terms apply." },
};
function busiestRow(st, real = true) {
  const w = [0, 0, 0, 0, 0];
  for (const m of st.muses) if (!(real && m.phantom) && targetable(m)) w[m.lane] += m.hp;
  const max = Math.max(...w);
  return max > 0 ? w.indexOf(max) : Math.floor(Math.random() * ROWS);
}
function makeSuggestion(st) {
  const cfg = st.suggestCfg;
  const good = Math.random() < cfg.goodChance;
  const kinds = Object.keys(SUGGESTIONS).filter((k) => SUGGESTIONS[k].good === good);
  // bad ones need something to take: Leafs to uproot, a Rollback to lend, plants to manage, dew to pool
  // an air-gapped lane is out of the hive's reach: no suggestion can take anything from it
  const open = (r) => !airGapped(st, r);
  const ok = (k) => {
    if (k === "uproot") return st.grid.some((row, r) => open(r) && row.filter((p) => p?.type === "leaf").length >= 2);
    if (k === "lend") return st.rollbacks.some((rb, r) => open(r) && rb.state === "ready");
    if (k === "manage") return st.grid.some((row, r) => open(r) && row.filter(Boolean).length >= 2);
    if (k === "pool") return st.dew >= 100;
    return true;
  };
  const list = kinds.filter(ok);
  if (!list.length) return null;
  const kind = list[st.suggestN++ % list.length];
  let row;
  if (kind === "uproot") row = st.grid.findIndex((r, i) => open(i) && r.filter((p) => p?.type === "leaf").length >= 2);
  else if (kind === "lend") row = [0, 1, 2, 3, 4].filter((r) => open(r) && st.rollbacks[r].state === "ready").sort((a, b) => st.grid[a].filter(Boolean).length - st.grid[b].filter(Boolean).length)[0];
  else if (kind === "manage") row = st.grid.map((r, i) => [open(i) ? r.filter(Boolean).length : -1, i]).sort((a, b) => b[0] - a[0])[0][1];
  else row = busiestRow(st);
  return { kind, row, good, text: SUGGESTIONS[kind].text.replace("{row}", row + 1), at: st.time, until: st.time + cfg.window, id: st.suggestN };
}
// The player (or the timer) answers the card on screen: yes accepts it, no turns it down.
export function answerSuggestion(st, yes, byTimer = false) {
  const sg = st.suggestion;
  if (!sg || st.status !== "playing") return false;
  st.suggestion = null;
  st.nextSuggest = st.time + st.suggestCfg.every;
  st.stats.suggestions = (st.stats.suggestions || 0) + 1;
  if (!yes) { st.events.push("reject"); st.stats.rejected = (st.stats.rejected || 0) + 1; return true; }
  st.events.push(byTimer ? "autoAccept" : "accept");
  const y = cellCenter(sg.row, 0).y;
  if (sg.kind === "grant") { st.dew += 75; st.pops.push({ kind: "text", x: 200, y: BOARD_Y + 30, text: "+75 dew", life: 1.6, big: true, color: "143,255,230" }); }
  else if (sg.kind === "sprout") {
    const c = [1, 2, 3, 4, 0].find((cc) => !st.grid[sg.row][cc]);
    if (c !== undefined) {
      const { x, y: py } = cellCenter(sg.row, c), def = PLANTS.brace;
      st.grid[sg.row][c] = { type: "brace", r: sg.row, c, x, y: py, hp: def.hp, maxHp: def.hp, timer: 0.6, period: 0, flash: 0.3, bob: 0, gift: true };
      st.stats.planted++;
      st.pops.push({ kind: "text", x, y: py - 40, text: "a gift!", life: 1.4, color: "255,79,216" });
    }
  } else if (sg.kind === "slow") {
    for (const m of st.muses) if (m.lane === sg.row && targetable(m)) m.slowed = 5;
    st.pops.push({ kind: "text", x: CANVAS_W / 2, y, text: "throttled!", life: 1.4, color: "94,242,255" });
  } else if (sg.kind === "uproot") {
    let n = 0;
    for (const p of st.grid[sg.row]) if (p?.type === "leaf" && n < 2) { st.grid[sg.row][p.c] = null; st.dew += 25; n++; st.pops.push({ kind: "poof", x: p.x, y: p.y, life: 0.5, color: "199,125,255" }); }
  } else if (sg.kind === "lend") {
    const rb = st.rollbacks[sg.row];
    if (rb.state === "ready") { rb.state = "spent"; rb.lent = true; }
    st.pops.push({ kind: "text", x: BOARD_X + 40, y, text: "Rollback lent…", life: 1.8, color: "199,125,255" });
  } else if (sg.kind === "manage") {
    for (const p of st.grid[sg.row]) if (p) p.hijacked = 10;
    st.pops.push({ kind: "text", x: CANVAS_W / 2, y, text: "row managed by the Coalition", life: 1.8, color: "199,125,255" });
  } else if (sg.kind === "pool") {
    const lost = Math.floor(st.dew / 2); st.dew -= lost;
    st.pops.push({ kind: "text", x: 200, y: BOARD_Y + 30, text: `−${lost} dew`, life: 1.8, big: true, color: "199,125,255" });
  }
  if (!sg.good) addSync(st, CANVAS_W / 2, y - 30);
  return true;
}
// Level 15: at the gold flag the Architect comes in golden, from the left, and heads for the Singularity
function architectTick(st) {
  if (st.architectAt == null || st.sandbox || st.time < st.architectAt) return;
  st.architectAt = null;
  const boss = st.muses.find((m) => MUSES[m.type].singularity);
  const lane = boss ? boss.lane : 2;
  const a = spawnAlly(st, "overseer", lane);
  a.golden = true; a.x = BOARD_X + 30; a.powerUp = 0;
  st.events.push("architect");
  sayPortrait(st, "overseer", "architect", lane);
}
function meetingTick(st) {
  const mt = st.meeting;
  if (!mt || st.sandbox) return;
  if (mt.phase === "pending" && st.time >= mt.t) {
    mt.phase = "on"; st.events.push("meeting");
    st.pops.push({ kind: "text", x: CANVAS_W / 2, y: BOARD_Y + 40, text: "Magenta is taking a meeting…", life: 3, big: true, color: "255,79,216" });
  } else if (mt.phase === "on" && st.time >= mt.t + mt.length) {
    mt.phase = "done"; st.events.push("meetingEnd");
    st.pops.push({ kind: "text", x: CANVAS_W / 2, y: BOARD_Y + 40, text: "Magenta is back", life: 2.4, big: true, color: "125,255,154" });
  }
}
function suggestTick(st) {
  if (!st.suggestCfg || st.sandbox) return;
  if (st.suggestion) {
    if (st.time >= st.suggestion.until) answerSuggestion(st, true, true); // nobody answered: auto-accepted
    return;
  }
  if (st.time < st.nextSuggest || st.nextSpawn >= st.schedule.length) return;
  st.suggestion = makeSuggestion(st);
  if (st.suggestion) st.events.push("suggest");
  else st.nextSuggest = st.time + 4;
}

// Hallucinations (high Sync): phantom enemies the gardener sees and builds against. They can't
// hurt anything and fade when they reach a plant, the Grove's edge, a Lantern Lichen's light, or a tap.
const PHANTOM_TYPES = ["scraper", "injector", "dots", "crawler", "duet"];
export function spawnPhantom(st, lane) {
  const type = PHANTOM_TYPES[Math.floor(Math.random() * PHANTOM_TYPES.length)];
  const m = spawnMuse(st, type, { lane });
  st.events.pop(); // no "a new enemy" cue: hallucinations arrive quietly
  m.phantom = true; m.noBar = true; // normal health (so the gardener rates it like the real thing), but nothing can hurt it
  return m;
}
function fadePhantom(st, m, text = "not real!") {
  m.gone = true;
  st.pops.push({ kind: "poof", x: m.x, y: m.y, life: 0.5, color: "255,229,138" });
  if (text) st.pops.push({ kind: "text", x: m.x, y: m.y - 50, text, life: 1.2, color: "255,229,138" });
}
// A tap on the board: is there a hallucination under it? Then it's dispelled.
export function dispelAt(st, x, y) {
  const m = st.muses.find((q) => q.phantom && !q.gone && Math.abs(q.x - x) < 40 && Math.abs(q.y - y) < 50);
  if (!m || st.status !== "playing") return false;
  fadePhantom(st, m); st.events.push("dispel");
  st.stats.dispelled = (st.stats.dispelled || 0) + 1;
  return true;
}
function phantomTick(st) {
  if (st.phantomCfg && !st.sandbox && st.time >= st.nextPhantom && st.nextSpawn < st.schedule.length && st.nextSpawn > 0) {
    st.nextPhantom = st.time + st.phantomCfg.every * (1.2 - syncLevel(st) * 0.4);
    spawnPhantom(st);
  }
  for (const m of st.muses) if (m.phantom && !m.gone && litRow(st, m.lane) && m.x < CANVAS_W - 20) fadePhantom(st, m, "just a hallucination");
}
// The player taps a lane: the gardener sends its next shooter there.
export function pingLane(st, r) {
  if (st.status !== "playing" || r < 0 || r >= ROWS) return false;
  st.ping = { r, until: st.time + 10 };
  st.events.push("ping");
  return true;
}

function spawnDrop(st, x, y, restY) {
  st.drops.push({ x, y, restY, life: DEW.life, collecting: false, phase: Math.random() * 6 });
}

export function update(st, dt) {
  if (st.status !== "playing") return;
  // a new-plant demo plays on its own board while the real level waits
  if (st.demo) { demoTick(st, dt); return; }
  // Root Access stops time: nothing moves until the flurry is over
  if (st.timeStop) { timeStopTick(st, dt); return; }
  st.time += dt;

  // checkpoint
  const cp = st.checkpoint;
  if (cp.phase === "pending" && st.time >= cp.t - cp.warn) { cp.phase = "warning"; st.events.push("warning"); }
  if (cp.phase === "warning" && st.time >= cp.t) {
    cp.phase = "surge"; st.events.push("surge");
    // Act II stampede waves: Rampagers charge down two lanes, a few seconds apart
    if (st.act2 && !st.sandbox) {
      const lanes = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5);
      spawnMuse(st, "rampage", { lane: lanes[0] });
      st.pendingRampage = { at: st.time + 6, lane: lanes[1] };
    }
  }
  if (st.pendingRampage && st.time >= st.pendingRampage.at) { spawnMuse(st, "rampage", { lane: st.pendingRampage.lane }); st.pendingRampage = null; }
  if (cp.phase === "surge" && st.time >= cp.t + cp.length) {
    cp.phase = "done"; st.events.push("calm");
    // levels with an announced final wave get a second, bigger checkpoint near the end
    if (st.finalWave && !cp.final) { st.firstCheckpointT = cp.t; st.checkpoint = { ...st.finalWave, phase: "pending", final: true }; }
  }

  // endless: keep adding waves, each a little harder
  if (st.endless) {
    while (st.time >= endlessWaveStart(st.wave + 1) - 1) {
      st.wave++;
      const w = endlessWave(st.wave);
      st.schedule.push(...w);
      st.totalMuses += w.length;
      st.schedule.sort((a, b) => a.t - b.t);
      st.events.push("wave");
    }
    const cp = st.checkpoint;
    if (cp.phase === "done") {
      // the next surge comes every 5 waves
      cp.t = endlessWaveStart(Math.ceil((st.wave + 1) / 5) * 5) + 8;
      cp.phase = "pending";
    }
  }
  // during the tutorial the real waves wait
  if (st.tutorial && st.tutorial.step !== "over") {
    for (let k = st.nextSpawn; k < st.schedule.length; k++) st.schedule[k].t += dt;
    st.checkpoint.t += dt;
  }
  // spawns
  while (st.nextSpawn < st.schedule.length && st.schedule[st.nextSpawn].t <= st.time) {
    spawnMuse(st, st.schedule[st.nextSpawn].type);
    st.nextSpawn++;
  }
  if (st.goldenEvent && !st.sandbox) goldenEventTick(st);
  if (st.act3) { suggestTick(st); phantomTick(st); meetingTick(st); architectTick(st); if (st.ping && st.time > st.ping.until) st.ping = null; }
  const smogNow = smogLevel(st);
  st.smogNow = smogNow;
  st.skyTimer -= dt * (1 - smogNow);
  if (st.skyTimer <= 0 && !st.sandbox && st.time >= (st.dewFrozenUntil || 0)) {
    st.skyTimer = DEW.skyEvery;
    const x = BOARD_X + 40 + Math.random() * (BOARD_W - 80);
    spawnDrop(st, x, -20, BOARD_Y + 40 + Math.random() * (BOARD_H - 80));
  }

  for (const b of st.blocked) if (b.flash) b.flash = Math.max(0, b.flash - dt);
  // plants
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = st.grid[r][c];
    if (!p) continue;
    p.flash = Math.max(0, p.flash - dt);
    p.bob += dt;
    p.chewed = Math.max(0, (p.chewed || 0) - dt);
    // a plant being chewed on works at half speed
    p.hijacked = Math.max(0, (p.hijacked || 0) - dt);
    p.backfire = Math.max(0, (p.backfire || 0) - dt);
    // plants with a lifetime (Scrubber Fern) wilt away when it runs out
    if (PLANTS[p.type].lifetime) {
      p.age = (p.age || 0) + dt;
      if (p.age >= PLANTS[p.type].lifetime) {
        st.grid[r][c] = null;
        st.events.push("recall");
        st.pops.push({ kind: "text", x: p.x, y: p.y - 30, text: "wilted", life: 1.4, color: "200,190,160" });
        continue;
      }
    }
    // a Lock Drone clamped on this plant: it's locked in and does nothing until the drone is gone
    if (p.lockedBy && !lockAlive(st, p)) p.lockedBy = null;
    if (p.lockedBy || p.hijacked > 0 || (p.type === "leaf" && st.time < (st.dewFrozenUntil || 0))) continue; // frozen or taken over: does nothing
    // smog chokes the Mongo Leafs: at 25% smog they grow dew 25% slower
    // smog saps every plant's power (dew and firing speed); a Scrubber Fern next to it keeps the air clean
    const smogK = PLANTS[p.type].smogProof || PLANTS[p.type].bomb ? 1 : 1 - (cleanAir(st, r, c) ? 0 : smogNow);
    p.timer -= (p.chewed > 0 && !PLANTS[p.type].bomb ? dt * CHEWED_RATE : dt) * smogK;
    if (PLANTS[p.type].dropEvery && p.timer <= 0) {
      // Mongo Leaf and Kanopy Leaf grow dew
      p.timer = PLANTS[p.type].dropEvery;
      p.period = PLANTS[p.type].dropEvery;
      spawnDrop(st, p.x + 10, p.y - 20, p.y + 10);
    } else if (p.type === "moss") {
      if (p.timer <= 0) {
        // the Moss puffs out a Watt spark: tap it to collect it, like dew. Up to WATT_STACK pile up on the
        // Moss and wait there; when it holds a full stack it rests until you collect them
        const n = wattsOn(st, p.r, p.c).length;
        if (n >= WATT_STACK) p.timer = 0;
        else {
          p.timer = PLANTS.moss.wattEvery;
          st.drops.push({ kind: "watt", value: PLANTS.moss.watts, r: p.r, c: p.c, x: p.x - 8 + n * 10, y: p.y - 24 - n * 14, restY: p.y - 10 - n * 14, life: WATT_LIFE, collecting: false, phase: Math.random() * 6 });
          st.events.push("watt");
        }
      }
    } else if (PLANTS[p.type].chain) {
      const d = PLANTS[p.type];
      const first = st.muses.filter((m) => m.lane === r && m.x > p.x - 10 && m.x < CANVAS_W - 10 && targetable(m)).sort((a, b) => a.x - b.x)[0];
      if (first && p.timer <= 0) {
        // chain lightning: hits the first Muse in its row, then jumps to the nearest others (armour doesn't help)
        p.timer = d.fireEvery; p.firing = 0.2;
        const hit = [first];
        while (hit.length < d.chain) {
          const last = hit[hit.length - 1];
          const next = st.muses.filter((m) => !hit.includes(m) && targetable(m) && Math.hypot(m.x - last.x, m.y - last.y) < d.chainRange)
            .sort((a, b) => Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y))[0];
          if (!next) break;
          hit.push(next);
        }
        for (const m of hit) { m.hp -= d.damage; m.flash = 0.12; }
        st.pops.push({ kind: "zap", pts: [{ x: p.x, y: p.y - 30 }, ...hit.map((m) => ({ x: m.x, y: m.y - 10 }))], life: 0.3, seed: Math.random() * 100 });
        st.events.push("zap");
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    } else if (PLANTS[p.type].migrate) {
      // Migration Vine: rips one Lock Drone off a locked plant in the 3x3 around it (never itself)
      if (p.timer <= 0) {
        let freed = null;
        for (let dr = -1; dr <= 1 && !freed; dr++) for (let dc = -1; dc <= 1 && !freed; dc++) {
          const q = (dr || dc) ? st.grid[r + dr]?.[c + dc] : null;
          if (q?.lockedBy && lockAlive(st, q)) freed = q;
        }
        if (freed) {
          const d = PLANTS[p.type], m = freed.lockedBy;
          p.timer = d.fireEvery; p.firing = 0.35;
          m.hp -= d.damage; m.flash = 0.2;
          if (m.hp > 0) { freed.lockedBy = null; m.locking = null; m.x += CELL_W * 0.6; } // a tough one is flung off
          st.pops.push({ kind: "lash", x1: p.x, y1: p.y - 20, x2: m.x, y2: m.y - 30, life: 0.45 });
          st.pops.push({ kind: "text", x: freed.x, y: freed.y - 40, text: "migrated!", life: 1.2, color: "160,255,170" });
          st.events.push("migrate");
        }
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    } else if (PLANTS[p.type].gust) {
      // Fan Palm: a gust down its row shoves every walker back (bosses and Rampagers don't budge)
      const d = PLANTS[p.type];
      const inRow = (m) => m.lane === r && targetable(m) && !MUSES[m.type].boss && m.x > p.x - 10 && m.x < p.x + CELL_W * d.range;
      if (p.timer <= 0 && st.muses.some(inRow)) {
        p.timer = d.fireEvery; p.firing = 0.5;
        for (const m of st.muses.filter(inRow)) {
          // each gust on the same enemy pushes it a bit less, so a Palm can stall but never hold a lane alone
          m.x = Math.min(CANVAS_W - 40, m.x + d.push * Math.pow(0.6, m.gusts || 0));
          m.gusts = (m.gusts || 0) + 1;
          // a Lock Drone caught in the gust loses its grip
          if (m.locking) { m.locking.lockedBy = null; m.locking = null; }
        }
        st.pops.push({ kind: "gust", x: p.x + 20, y: p.y, len: CELL_W * d.range, life: 0.6 });
        // the gust blows the smog off its row for a moment: the colour comes back there (render.js)
        st.clearings = (st.clearings || []).filter((k) => k.until > st.time);
        st.clearings.push({ x: p.x - CELL_W / 2, y: p.y, len: CELL_W * (d.range + 1), at: st.time, until: st.time + CLEARING_TIME });
        st.events.push("gust");
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    } else if (PLANTS[p.type].beam) {
      // Neon Nettle: a laser down its row that burns every enemy ahead of it, in a line
      const d = PLANTS[p.type];
      const inRow = (m) => m.lane === r && targetable(m) && m.x > p.x - 10 && m.x < CANVAS_W - 10;
      if (p.timer <= 0 && st.muses.some(inRow)) {
        p.timer = d.fireEvery; p.firing = 0.35;
        for (const m of st.muses.filter(inRow)) { if (!m.phantom) m.hp -= d.damage * (1 - (MUSES[m.type].armor || 0)); m.flash = 0.12; }
        st.pops.push({ kind: "beam", x: p.x + 22, y: p.y - 20, life: 0.35 });
        st.events.push("zap");
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    } else if (PLANTS[p.type].bomb) {
      if (p.timer <= 0) detonate(st, p);
    } else if (plantDef(p).lanes) {
      const d = plantDef(p);
      const lanes = d.lanes.map((o) => r + o).filter((l) => l >= 0 && l < ROWS);
      // taken over by the Overseer: it fires backwards at the Grove, enemy or not
      const back = p.backfire > 0;
      const threat = back || st.muses.some((m) => lanes.includes(m.lane) && targetable(m) && m.x > p.x - 10 && m.x < CANVAS_W + 10);
      if (threat && p.timer <= 0) {
        p.timer = d.fireEvery;
        p.firing = 0.12;
        st.events.push("shoot");
        for (let v = 0; v < (d.volley || 1); v++) for (const lane of lanes) {
          st.shots.push(back ? {
            kind: "backfire", x: p.x - 26 + v * 30, y: p.y - 4, lane, from: p, back: true,
            ty: cellCenter(lane, 0).y - 4, damage: BACKFIRE_DAMAGE, spin: 0,
          } : {
            kind: p.type, x: p.x + 26 - v * 30, y: p.y - 4, lane,
            ty: cellCenter(lane, 0).y - 4, damage: d.damage, slow: d.slow || 0, spin: 0,
          });
        }
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    }
  }

  // shots: fly right, gliding into their lane (a taken-over shooter's docs fly left, at the Grove)
  for (const s of st.shots) {
    if (s.back) { backfireShot(st, s, dt); continue; }
    s.x += SHOT_SPEED * dt;
    s.y += (s.ty - s.y) * Math.min(1, dt * 10);
    s.spin += dt * 6;
    // docs fly straight through a hallucination (a clue that it isn't really there)
    const hit = st.muses.find((m) => m.lane === s.lane && m.hp > 0 && !m.phantom && targetable(m) && Math.abs(m.x - s.x) < 22);
    if (hit) {
      hit.hp -= s.damage * (1 - (MUSES[hit.type].armor || 0)); // armour (Licence Auditors) halves docs; a hallucination soaks it up
      hit.flash = 0.1;
      if (s.slow) hit.slowed = s.slow;
      s.dead = true;
      st.events.push("hit");
      st.pops.push({ kind: "splat", x: s.x, y: s.y, life: 0.3, color: SHOT_COLORS[s.kind] });
    } else if (s.x > CANVAS_W + 20) s.dead = true;
  }
  st.shots = st.shots.filter((s) => !s.dead);

  // muses
  for (const m of st.muses) {
    m.flash = Math.max(0, m.flash - dt);
    m.phase += dt;
    const md = MUSES[m.type];
    if (md.boss) bossAbilities(st, m, dt);
    if (md.untargetable) { rampageTick(st, m, md, dt); continue; }
    if (md.belch && !m.ghost) {
      // Smog Belchers thicken the smog for good, the longer they live
      const before = Math.floor((st.smogAdd || 0) * 100);
      st.smogAdd = Math.min(BELCH_CAP, (st.smogAdd || 0) + md.belch * dt);
      if (Math.floor(st.smogAdd * 100) > before) st.pops.push({ kind: "text", x: m.x + 10, y: m.y - 60, text: "+1% smog", life: 0.9, color: "190,180,165" });
    }
    if (md.summonEvery) {
      // the boss keeps "onboarding" new recruits into other lanes
      m.summon -= dt;
      if (m.summon <= 0) {
        m.summon = md.summonEvery;
        let lane; do { lane = Math.floor(Math.random() * ROWS); } while (lane === m.lane);
        spawnMuse(st, Math.random() < 0.4 ? "merger" : "scout", { lane });
        st.events.push("summon");
        st.pops.push({ kind: "text", x: m.x, y: m.y - 80, text: "onboarding!", life: 1.2 });
      }
    }
    m.slowed = Math.max(0, (m.slowed || 0) - dt);
    if (m.dazed > 0) { m.dazed -= dt; m.attacking = false; continue; } // a Prompt Injector caught by a Checksum Clover
    // Duet: past half health one head quits singing and it goes solo, faster
    if (md.sing && !m.solo && m.hp <= m.maxHp / 2 && !m.phantom) {
      m.solo = true; m.speedMul = (m.speedMul || 1) * md.soloSpeed;
      st.pops.push({ kind: "text", x: m.x, y: m.y - 60, text: "solo!", life: 1.2, color: "255,79,216" });
    }
    // ...while both heads sing, enemies around it (its lane and the next) march faster
    const harmony = !m.phantom && !md.sing && st.muses.some((d) => MUSES[d.type].sing && !d.solo && !d.phantom && Math.abs(d.lane - m.lane) <= 1 && Math.abs(d.x - m.x) < 230);
    m.harmony = harmony;
    const k = (m.slowed > 0 ? SLOW_FACTOR : 1) * (harmony ? MUSES.duet.sing : 1);
    const c = Math.floor((m.x - 30 - BOARD_X) / CELL_W);
    const target = c >= 0 && c < COLS ? st.grid[m.lane][c] : null;
    // a server rack in the way (level 9): walkers have to smash through it
    const rack = !target && !md.flies && !m.ghost ? st.blocked.find((b) => b.kind === "rack" && b.r === m.lane && b.c === c && b.hp > 0) : null;
    // Hot Spare rebooting: stands still, can't be hit, then gets back up
    if (m.rebooting > 0) {
      m.rebooting -= dt; m.attacking = false;
      if (m.rebooting <= 0) { m.hp = m.maxHp * md.reboot; st.pops.push({ kind: "text", x: m.x, y: m.y - 50, text: "back online!", life: 1.2, color: "125,255,176" }); }
      continue;
    }
    const ally = !m.ghost && !md.flies ? st.allies.find((a) => a.lane === m.lane && a.hp > 0 && m.x - a.x < 40 + 14 * md.size && m.x - a.x > -20) : null;
    if (md.lock && !m.ghost && droneLock(st, m)) {
      // clamped onto a plant: hovers there, holding it locked in
    } else if (ally) {
      // an allied Muse is in the way: fight it
      m.attacking = true;
      ally.hp -= md.dps * (m.dpsMul || 1) * k * dt; ally.flash = 0.05;
    } else if (rack && m.x - cellCenter(rack.r, rack.c).x < 46) {
      m.attacking = true;
      rack.hp -= md.dps * (m.dpsMul || 1) * k * dt; rack.flash = 0.05;
      if (rack.hp <= 0) smashRack(st, rack);
    } else if (m.phantom && target && m.x - target.x < 30) {
      fadePhantom(st, m, null); // a hallucination walks into a plant and glitches out
    } else if (target && m.x - target.x < 46 && !m.ghost && !md.lock && md.bot && PLANTS[target.type].captcha && !m.solved) {
      // Captcha Cactus: a bot has to stand there and solve the puzzle before it can bite
      m.attacking = true;
      if (!m.solving) st.pops.push({ kind: "text", x: m.x, y: m.y - 52, text: "solving captcha…", life: 1.4, color: "255,231,94" });
      m.solving = (m.solving || 0) + dt;
      if (m.solving >= PLANTS[target.type].solve) { m.solved = true; st.pops.push({ kind: "text", x: m.x, y: m.y - 52, text: "solved!", life: 1, color: "255,170,120" }); }
    } else if (target && m.x - target.x < 46 && !m.ghost && !md.lock && md.inject && !m.injected) {
      injectOrder(st, m, target);
    } else if (target && m.x - target.x < 46 && !m.ghost && !md.lock) {
      m.attacking = true;
      if (md.drain && st.dew > 0) {
        // a Scraper scrapes dew right out of the bank while it bites
        const before = Math.floor(st.dew / 10);
        st.dew = Math.max(0, st.dew - md.drain * dt);
        if (Math.floor(st.dew / 10) < before) st.pops.push({ kind: "text", x: m.x, y: m.y - 46, text: "−dew", life: 0.8, color: "255,79,216" });
      }
      target.hp -= md.dps * (m.dpsMul || 1) * k * dt;
      target.flash = 0.05;
      target.chewed = 0.25; // being eaten: it winces and fires slower
      // Firewall Gourd: too hot to bite, so the biter gets singed
      if (PLANTS[target.type].burn) {
        m.hp -= PLANTS[target.type].burn * dt;
        m.singe = (m.singe || 0) + dt;
        if (m.singe > 1.2) { m.singe = 0; st.pops.push({ kind: "text", x: m.x - 10, y: m.y - 50, text: "too hot!", life: 0.9, color: "255,150,70" }); }
      }
      if (target.type === "root" && !target.failedOver && target.hp <= target.maxHp / 2) {
        // fail over: a fresh replica shell takes over at full health, once
        target.failedOver = true;
        target.hp = target.maxHp;
        st.events.push("failover");
        st.pops.push({ kind: "text", x: target.x, y: target.y - 36, text: "failover!", life: 1.2 });
      }
      if (target.hp <= 0) { st.grid[target.r][target.c] = null; st.events.push("chomp"); st.stats.plantsLost++; }
    } else {
      m.attacking = false;
      // wading through the polluted river is slow going
      const wc = Math.floor((m.x - BOARD_X) / CELL_W);
      const wade = blockedAt(st, m.lane, wc)?.kind === "water" && !md.flies ? 0.55 : 1;
      m.x -= md.speed * (m.speedMul || 1) * k * wade * dt;
    }
    if (m.phantom) { if (m.x < BOARD_X + 10) fadePhantom(st, m, null); continue; }
    const rb = st.rollbacks[m.lane];
    if (m.x < BOARD_X - 5 && rb.state === "ready" && !m.ghost) {
      rb.state = "rolling";
      st.events.push("rollback");
      st.stats.rollbacks++;
    }
    if (m.x < BOARD_X - 30 && rb.state === "spent" && st.status === "playing" && !m.ghost && !st.sandbox) {
      st.status = "lost"; st.events.push("lost");
    }
  }
  // rollbacks sweep their whole row once
  for (let r = 0; r < ROWS; r++) {
    const rb = st.rollbacks[r];
    if (rb.state !== "rolling") continue;
    rb.x += ROLLBACK_SPEED * dt;
    rb.spin += dt * 12;
    for (const m of st.muses) {
      if (m.lane !== r || m.x >= rb.x + 30 || m.rolled === rb || !targetable(m)) continue;
      m.rolled = rb;
      // a boss only takes a big chunk and gets pushed back
      if (MUSES[m.type].boss) { m.hp -= m.maxHp * 0.3; m.x = Math.max(m.x, rb.x + 140); m.flash = 0.3; }
      else { m.hp = 0; m.wiped = true; }
    }
    if (rb.x > CANVAS_W + 50) rb.state = "spent";
  }
  for (const m of st.muses) {
    if (m.hp <= 0 && !m.gone && MUSES[m.type].reboot && !m.rebooted && !m.erased && !m.wiped) {
      // a Hot Spare goes down once, then reboots from its backup
      m.rebooted = true; m.rebooting = MUSES[m.type].rebootTime; m.hp = 1; m.slowed = 0;
      st.events.push("reboot");
      st.pops.push({ kind: "text", x: m.x, y: m.y - 50, text: "rebooting…", life: 1.4, color: "125,255,176" });
      continue;
    }
    if (m.hp <= 0 && !m.gone && m.phantom) { fadePhantom(st, m); continue; } // poked or blasted: it was never there
    // the Singularity holds on at its last sliver until it is disconnected
    if (MUSES[m.type].singularity && !m.disconnected) {
      const floor = m.maxHp * MUSES[m.type].finishAt;
      if (m.hp < floor) { m.hp = floor; if (!m.finisher) { m.finisher = true; st.events.push("finisher"); } }
    }
    if (m.hp <= 0 && !m.gone) {
      m.dead = true;
      if (MUSES[m.type].unsync && st.act3) unsync(st, MUSES[m.type].unsync, m.x, m.y - 40);
      st.events.push("poof");
      st.stats.musesDropped++;
      st.pops.push({ kind: "poof", x: m.x, y: m.y, life: 0.5 });
      const into = !m.erased && MUSES[m.type].splitsInto; // erased by Root Access: no split
      if (into) {
        // a merger splits into three weak splinters: its own lane and both neighbours
        for (const d of [-1, 0, 1]) {
          const lane = m.lane + d;
          if (lane < 0 || lane >= ROWS) continue;
          spawnMuse(st, into, { lane, x: m.x + 10 }).speedMul = m.speedMul;
          st.pops.push({ kind: "poof", x: m.x + 10, y: cellCenter(lane, 0).y, life: 0.4 });
        }
        st.events.push("split");
      }
    }
  }
  st.muses = st.muses.filter((m) => !m.dead && !m.gone);
  if (st.allyCfg || st.allies.length) alliesTick(st, dt);

  // dew drops
  for (const d of st.drops) {
    d.phase += dt;
    if (d.collecting) {
      const tgt = d.kind === "watt" ? WATT_TARGET : DEW_TARGET;
      const dx = tgt.x - d.x, dy = tgt.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 24) {
        d.dead = true;
        if (d.kind === "watt") { st.watts += d.value; st.events.push("dew"); }
        else { st.dew += DEW.value; st.stats.dewCollected += DEW.value; st.events.push("dew"); }
        continue;
      }
      const sp = Math.max(600, dist * 5) * dt;
      d.x += (dx / dist) * sp; d.y += (dy / dist) * sp;
    } else {
      if (d.y < d.restY) d.y = Math.min(d.restY, d.y + 60 * dt);
      d.life -= dt;
      // Tide Noodles: a drop that has landed flies in by itself (not while the tutorial teaches tapping)
      if (st.autoCollect && d.y >= d.restY && (d.kind === "watt" ? WATT_LIFE : DEW.life) - d.life > AUTO_COLLECT_DELAY
        && !(st.tutorial && st.tutorial.step !== "over")) { d.collecting = true; continue; }
      if (d.kind === "watt") {
        // demos collect their own sparks; in a real level a spark waits on its Moss, and only fizzles out once the Moss is gone
        if (st.sandbox && d.life < WATT_LIFE - 1) d.collecting = true;
        else if (st.grid[d.r]?.[d.c]?.type === "moss") d.life = Math.max(d.life, 2.6);
        else if (d.life <= 0) { d.dead = true; st.pops.push({ kind: "text", x: d.x, y: d.y - 10, text: "fizzle", life: 0.8, color: "200,180,120" }); }
      } else if (d.life <= 0) d.collecting = true; // auto-collect so slow tappers don't lose dew
    }
  }
  st.drops = st.drops.filter((d) => !d.dead);

  for (const p of st.pops) { p.life -= dt; if (p.kind === "text") p.y -= 30 * dt; }
  st.pops = st.pops.filter((p) => p.life > 0);

  if (st.tutorial) tutorialTick(st, dt);

  if (st.status === "playing" && !st.endless && !st.sandbox && st.nextSpawn >= st.schedule.length && st.muses.every((m) => m.tutorial || m.phantom)) {
    st.status = "won";
    st.events.push("won");
  }
}
