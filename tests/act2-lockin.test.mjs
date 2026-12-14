// Act II level 8 "Vendor Lock-In" tests. Run with: npm test
// Lock Drones lock plants, Migration Vines free them, Firewall Gourds singe biters,
// and a plain, fair strategy (real dew and Watts, real cooldowns) can win the level.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");
const DT = 1 / 30;

// A sandbox board with one enemy of `type` sent down `lane`.
function sandbox(type, lane, plants) {
  const st = E.createState({ spawns: [{ t: 0, type }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, startWatts: 1e5, plants });
  E.update(st, DT); // spawns it
  const m = st.muses[0];
  m.lane = lane; m.y = E.cellCenter(lane, 0).y;
  return { st, m };
}
const run = (st, secs, each = () => {}) => { for (let t = 0; t < secs && st.status === "playing"; t += DT) { each(); E.update(st, DT); } };

test("a Lock Drone locks the first plant it reaches, and that plant stops shooting", () => {
  const { st, m } = sandbox("drone", 2, ["brace"]);
  m.hp = m.maxHp = 5000; // survive the shots on the way in
  E.plant(st, "brace", 2, 3);
  const p = st.grid[2][3];
  run(st, 40, () => {});
  assert.equal(p.lockedBy, m, "the brace should be locked by the drone");
  const shots = st.shots.length;
  run(st, 5);
  assert.ok(st.shots.length <= shots, "a locked brace fires nothing new");
});

test("a Migration Vine next to a locked plant smashes the drone and frees it", () => {
  const { st, m } = sandbox("drone", 2, ["brace", "vine"]);
  m.hp = m.maxHp = 300;
  E.plant(st, "brace", 2, 3);
  run(st, 40, () => { if (m.hp < 150) m.hp = 150; }); // keep it alive until it locks
  assert.ok(st.grid[2][3].lockedBy, "locked before the vine arrives");
  st.readyAt = {};
  E.plant(st, "vine", 1, 2);
  run(st, 3);
  assert.equal(st.grid[2][3].lockedBy, null, "the vine freed the brace");
  assert.ok(!st.muses.includes(m), "the drone was smashed");
});

test("a Firewall Gourd costs Watts, holds a Tusker and singes it", () => {
  const { st, m } = sandbox("tusker", 2, ["gourd"]);
  const watts = st.watts, dew = st.dew;
  E.plant(st, "gourd", 2, 2);
  assert.equal(st.watts, watts - 75); assert.equal(st.dew, dew);
  run(st, 60);
  const g = st.grid[2][2];
  assert.ok(g, "the gourd is still standing after a minute");
  assert.ok(m.hp < m.maxHp - 100, "the Tusker got singed");
});

test("a stampede flattens a Firewall Gourd outright", () => {
  const { st, m } = sandbox("rampage", 2, ["gourd"]);
  E.plant(st, "gourd", 2, 3);
  run(st, 8);
  assert.equal(st.grid[2][3], null);
  assert.ok(!st.muses.includes(m));
});

// A fair player: taps every drop, follows a simple plan, pays real costs and waits for cooldowns.
function fairPlay(level) {
  const st = E.createState(L.campaignLevel(level));
  const tryPlant = (type, r, c) => E.canPlant(st, type, r, c) && E.plant(st, type, r, c);
  const rows = [2, 1, 3, 0, 4];
  const plan = () => {
    for (const r of rows) if (tryPlant("leaf", r, 0)) return;
    for (const v of st.vents) if (tryPlant("moss", v.r, v.c)) return;
    for (const r of rows) if (tryPlant("brace", r, 1)) return;
    for (const r of rows) if (tryPlant("gourd", r, 5)) return;
    if (tryPlant("vine", 2, 2)) return;
    for (const r of rows) if (tryPlant("orchid", r, 3)) return;
    for (const r of rows) if (tryPlant("brace", r, 2)) return;
  };
  let t = 0;
  st.sawFinal = false;
  run(st, 400, () => {
    if (st.checkpoint.final && st.checkpoint.phase === "warning") st.sawFinal = true;
    for (const d of st.drops) if (!d.collecting) E.collectAt(st, d.x, d.y);
    if ((t += DT) > 0.5) { t = 0; plan(); }
  });
  return st;
}

test("level 8 has an announced final wave and can be won by a fair player", () => {
  const i = L.CAMPAIGN.findIndex((l) => l.id === "lockin");
  assert.ok(i >= 0);
  assert.ok(L.CAMPAIGN[i].plants.includes("gourd") && L.CAMPAIGN[i].plants.includes("vine"));
  let wins = 0;
  for (let k = 0; k < 6; k++) {
    const st = fairPlay(i);
    assert.ok(st.sawFinal || st.status === "lost", "the final wave is announced before the end");
    if (st.status === "won") wins++;
  }
  assert.ok(wins >= 3, `won ${wins} of 6`);
});
