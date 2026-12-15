// Thermal Moss Watt sparks. Run with: npm test
// Sparks pile up on their Moss (up to 3) and wait there instead of fizzling,
// and one tap collects the whole pile plus any sparks next to it.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const { PLANTS } = await import("../src/game/config.js");
const DT = 1 / 30;

function board(vents) {
  const st = E.createState({ spawns: [{ t: 1e9, type: "muse" }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, startWatts: 0, plants: ["moss"], vents });
  for (const v of vents) { st.readyAt = {}; assert.ok(E.plant(st, "moss", v.r, v.c)); }
  return st;
}
const run = (st, secs) => { for (let t = 0; t < secs && st.status === "playing"; t += DT) E.update(st, DT); };
const waiting = (st) => st.drops.filter((d) => d.kind === "watt" && !d.collecting);

test("a Thermal Moss stacks up to 3 sparks, and they never fizzle while it lives", () => {
  const st = board([{ r: 2, c: 4 }]);
  run(st, PLANTS.moss.wattEvery * 8 + 1);
  assert.equal(waiting(st).length, E.WATT_STACK);
  assert.equal(st.watts, 0);
});

test("one tap collects the whole stack", () => {
  const st = board([{ r: 2, c: 4 }]);
  run(st, PLANTS.moss.wattEvery * 4);
  const [d] = waiting(st);
  assert.ok(E.collectAt(st, d.x, d.y));
  run(st, 2);
  assert.equal(st.watts, E.WATT_STACK * PLANTS.moss.watts);
});

test("one tap also pulls in a neighbouring Moss's sparks", () => {
  const st = board([{ r: 1, c: 4 }, { r: 2, c: 4 }]);
  run(st, PLANTS.moss.wattEvery + 0.5);
  assert.equal(waiting(st).length, 2);
  const [d] = waiting(st);
  E.collectAt(st, d.x, d.y);
  run(st, 2);
  assert.equal(st.watts, 2 * PLANTS.moss.watts);
});

test("sparks fizzle once their Moss is gone", () => {
  const st = board([{ r: 2, c: 4 }]);
  run(st, PLANTS.moss.wattEvery + 0.5);
  st.grid[2][4] = null;
  run(st, 10);
  assert.equal(waiting(st).length, 0);
  assert.equal(st.watts, 0);
});
