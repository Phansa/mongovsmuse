// Act II levels 9 "The Server Farm" and 10 "The Oracle". Run with: npm test
// Hot Spares reboot once, Fan Palms blow enemies back, Kanopy Leaf grows dew in 100% smog,
// the Oracle's Prophecy strikes marked plants, allied Muses arrive with the boss, and a fair
// player (real dew and Watts, real cooldowns) can win both levels.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");
const DT = 1 / 30;

function sandbox(type, lane, plants, extra = {}) {
  const st = E.createState({ spawns: [{ t: 0, type }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, startWatts: 1e5, plants, ...extra });
  E.update(st, DT);
  const m = st.muses[0];
  m.lane = lane; m.y = E.cellCenter(lane, 0).y;
  return { st, m };
}
const run = (st, secs, each = () => {}) => { for (let t = 0; t < secs && st.status === "playing"; t += DT) { each(); E.update(st, DT); } };

test("a Hot Spare reboots once, then drops for good", () => {
  const { st, m } = sandbox("spare", 2, []);
  m.hp = 0;
  run(st, DT * 2);
  assert.ok(st.muses.includes(m), "it rebooted instead of dropping");
  assert.ok(m.rebooting > 0 && !E.targetable(m), "it can't be hit while rebooting");
  run(st, 2);
  assert.ok(E.targetable(m) && Math.abs(m.hp - m.maxHp / 2) < 1, "back with half its health");
  m.hp = 0;
  run(st, DT * 2);
  assert.ok(!st.muses.includes(m), "the second time it's gone");
});

test("a Rollback wipes a Hot Spare without a reboot", () => {
  const { st, m } = sandbox("spare", 2, []);
  m.x = 130;
  run(st, 4);
  assert.ok(!st.muses.includes(m));
});

test("a Fan Palm costs Watts and blows a Tusker back down its row", () => {
  const { st, m } = sandbox("tusker", 2, ["palm"], { smog: 0.75 });
  E.plant(st, "palm", 2, 2);
  assert.equal(st.watts, 1e5 - 50);
  m.x = E.cellCenter(2, 5).x;
  const before = m.x;
  run(st, 0.8); // the first gust comes quickly (and smog doesn't slow it)
  assert.ok(m.x > before + 30, `pushed back (${Math.round(before)} -> ${Math.round(m.x)})`);
});

test("Kanopy Leaf grows dew at 100% smog and cleans the air around it", () => {
  const st = E.createState({ spawns: [{ t: 1e9, type: "tusker" }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1000, smog: 1, plants: ["leaf", "kanopy"] });
  E.plant(st, "kanopy", 2, 1); E.plant(st, "leaf", 2, 0); st.readyAt = {}; E.plant(st, "leaf", 4, 0);
  assert.ok(E.cleanAir(st, 2, 0) && E.cleanAir(st, 2, 1) && !E.cleanAir(st, 4, 0));
  run(st, 13);
  assert.ok(st.drops.length >= 2, "the Kanopy and the Leaf beside it both made dew");
  assert.ok(st.grid[4][0].timer > PLANTS_LEAF_FIRST - 0.01, "the Leaf in the smog made nothing");
});
const PLANTS_LEAF_FIRST = 6;

test("the Oracle's Prophecy marks three plants, then strikes them", () => {
  const { st, m } = sandbox("oracle", 2, ["brace"]);
  m.x = 900;
  for (const r of [0, 1, 3, 4]) { st.readyAt = {}; E.plant(st, "brace", r, 0); }
  m.abil = { next: 0, last: null };
  // force the Prophecy
  const rnd = Math.random; let k = 0;
  Math.random = () => { k++; return k === 1 ? 0 : rnd(); };
  try { run(st, DT); } finally { Math.random = rnd; }
  assert.equal(st.bossCast.id, "prophecy");
  const marked = st.grid.flat().filter((p) => p?.doom);
  assert.equal(marked.length, 3);
  run(st, 3);
  assert.equal(st.grid.flat().filter((p) => p?.doom).length, 0);
  for (const p of marked) assert.ok(!st.grid[p.r][p.c] || st.grid[p.r][p.c].hp < 300, "struck");
});

test("allied Muses arrive with the Oracle, fight Tuskers, and a portrait pops up", () => {
  const i = L.CAMPAIGN.findIndex((l) => l.id === "oracle");
  const st = E.createState(L.campaignLevel(i));
  run(st, 70);
  assert.equal(st.allies.length, 0, "no allies before the boss");
  run(st, 8);
  assert.ok(st.muses.some((m) => m.type === "oracle"), "the Oracle is out");
  assert.ok(st.allies.length >= 3, "the Muses charged in");
  assert.ok(st.portrait && st.portrait.text, "a Muse portrait says hello");
  assert.ok(st.allies.every((a) => a.x < E.cellCenter(0, 4).x), "they come in from the left");
  // an ally in front of a Tusker hurts it
  const { st: s2, m } = sandbox("tusker", 1, []);
  m.x = 400;
  const a = E.spawnAlly(s2, "muse", 1);
  a.x = 370;
  run(s2, 1);
  assert.ok(m.hp < m.maxHp, "the ally hit the Tusker");
  assert.ok(a.hp < a.maxHp, "and the Tusker fought back");
});

// The game uses Math.random for spawns; a fixed seed makes each simulated game the same every run.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// A fair player: taps every drop, follows a simple plan, pays real costs and waits for cooldowns.
function fairPlay(id, plan, seed) {
  const realRandom = Math.random;
  Math.random = seeded(seed);
  try { return playOut(id, plan); } finally { Math.random = realRandom; }
}
function playOut(id, plan) {
  const st = E.createState(L.campaignLevel(L.CAMPAIGN.findIndex((l) => l.id === id)));
  const P = (type, r, c) => E.canPlant(st, type, r, c) && E.plant(st, type, r, c);
  let t = 0;
  run(st, 500, () => {
    for (const d of st.drops) if (!d.collecting) E.collectAt(st, d.x, d.y);
    if ((t += DT) > 0.5) { t = 0; plan(st, P); }
  });
  return st;
}
const rows = [2, 1, 3, 0, 4];

test("level 9 can be won by a fair player", () => {
  let wins = 0;
  for (let k = 0; k < 5; k++) {
    const st = fairPlay("serverfarm", (st, P) => {
      for (const r of rows) if (P("leaf", r, 0)) return;
      for (const v of st.vents) if (P("moss", v.r, v.c)) return;
      if (P("fern", 2, 1)) return;
      for (const r of rows) if (P("orchid", r, 1)) return;
      for (const r of rows) if (P("gourd", r, 5)) return;
      for (const r of rows) if (P("palm", r, 3)) return;
      for (const r of rows) if (P("storm", r, 3)) return;
      for (const r of rows) if (P("orchid", r, 3)) return;
      for (const r of rows) if (P("brace", r, 1)) return;
    }, 100 + k);
    if (st.status === "won") wins++;
  }
  assert.ok(wins >= 3, `won ${wins} of 5`);
});

test("level 10 can be won by a fair player", () => {
  let wins = 0;
  for (let k = 0; k < 5; k++) {
    const st = fairPlay("oracle", (st, P) => {
      for (const r of [1, 3]) if (P("kanopy", r, 1)) return;
      for (const r of rows) if (P("leaf", r, 0)) return;
      for (const v of st.vents) if (P("moss", v.r, v.c)) return;
      for (const r of rows) if (P("brace", r, 2)) return;
      for (const r of rows) if (P("orchid", r, 1)) return;
      for (const r of rows) if (P("gourd", r, 6)) return;
      for (const r of rows) if (P("storm", r, 4)) return;
      for (const r of rows) if (P("palm", r, 4)) return;
    }, 200 + k);
    if (st.status === "won") wins++;
  }
  assert.ok(wins >= 3, `won ${wins} of 5`);
});

test("level 10's gold flag: a huge herd marches in, the golden Architect wipes it out and stays to fight", () => {
  const i = L.CAMPAIGN.findIndex((l) => l.id === "oracle");
  const st = E.createState(L.campaignLevel(i));
  const ev = st.goldenEvent;
  // no plants here, so keep anything from reaching the Grove (this test is about the event)
  const hold = () => { st.muses = st.muses.filter((m) => m.x > 200 || m.horde); for (const m of st.muses) if (m.type === "oracle") m.x = Math.max(m.x, 600); };
  const run2 = (secs) => run(st, secs, hold);
  run2(ev.t - 1);
  assert.equal(ev.phase, "pending");
  run2(1.5);
  assert.equal(ev.phase, "herd");
  assert.ok(st.muses.filter((m) => m.horde).length >= E.HERD_SIZE - 2, "the herd is on the board");
  run2(E.GOLDEN_AT);
  assert.ok(ev.architect && ev.architect.golden, "the Architect is golden");
  assert.equal(st.portrait?.who, "overseer", "and says so on the left");
  const boss = st.muses.find((m) => m.type === "oracle");
  const bossHp = boss?.hp;
  run2(E.BLAST_AT - E.GOLDEN_AT + 0.2);
  assert.equal(st.muses.filter((m) => m.horde).length, 0, "the whole herd is gone");
  assert.ok(st.muses.every((m) => m.type === "oracle" || m.type === "rampage"), "only the Oracle is left standing");
  if (boss && st.muses.includes(boss)) assert.ok(boss.hp <= bossHp - E.GOLDEN_BOSS_DAMAGE + 1, "the Oracle took the blast");
  assert.ok(st.allies.includes(ev.architect), "the Architect stays to fight");
});

test("a Tusker has to smash through a server rack, and a stampede flattens one", () => {
  const rack = [{ r: 2, c: 6, kind: "rack" }];
  const { st, m } = sandbox("tusker", 2, [], { blocked: rack });
  m.x = E.cellCenter(2, 7).x;
  run(st, 8);
  assert.ok(m.attacking && m.x > E.cellCenter(2, 6).x, "stopped at the rack, chewing");
  assert.ok(st.blocked[0].hp < st.blocked[0].maxHp);
  run(st, 20);
  assert.equal(st.blocked.length, 0, "the rack is down");
  assert.ok(m.x < E.cellCenter(2, 6).x, "and it walked on");
  const { st: s2 } = sandbox("rampage", 2, [], { blocked: rack });
  run(s2, 6);
  assert.equal(s2.blocked.length, 0, "the stampede flattened it");
});

test("a server rack can be hacked for Watts into a Grove Node that shoots", () => {
  const { st, m } = sandbox("tusker", 2, [], { blocked: [{ r: 2, c: 6, kind: "rack" }] });
  st.watts = 50;
  assert.equal(E.hackRack(st, 2, 6), false, "not enough Watts");
  st.watts = 150;
  assert.equal(E.hackRack(st, 2, 6), true);
  assert.equal(st.watts, 50);
  assert.equal(st.grid[2][6].type, "node");
  assert.equal(st.blocked.length, 0);
  m.x = 900; m.hp = m.maxHp = 5000;
  run(st, 3);
  assert.ok(m.hp < 5000, "the node shot the Tusker");
});
