// Magenta mode: typed orders, and the gardener following a "focus <plant>" order. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { interpretOrders } = await import("../src/game/orders.js");
const { DEFAULT_ORDERS, gardenerTick } = await import("../src/game/gardener.js");
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");

const read = (text) => interpretOrders(text, DEFAULT_ORDERS).orders;

test("focus <plant> is understood, with short names, synonyms and typos", () => {
  assert.equal(read("focus shard shrub").favor, "shard");
  assert.equal(read("Focus Shard").favor, "shard");
  assert.equal(read("prioritize shrubs").favor, "shard");
  assert.equal(read("focus shrd").favor, "shard");
  assert.equal(read("spam twins").favor, "twin");
  assert.equal(read("mostly ivy please").favor, "ivy");
  assert.equal(read("more sprouts").favor, "brace");
  assert.equal(read("stop the focus").favor, null);
});

test("other orders still work alongside it", () => {
  const o = read("focus shard shrub and save bombs for the boss, protect row 3");
  assert.equal(o.favor, "shard");
  assert.equal(o.bombs, "save");
  assert.deepEqual(o.priority, [2]);
  assert.equal(read("focus on the weakest lane").favor ?? null, null);
  assert.equal(read("more leaves").economy, "greedy");
});

// The game uses Math.random for spawns; a fixed seed makes this simulation the same every run.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test("the gardener builds mostly the focused plant and keeps its dew income", () => {
  const realRandom = Math.random;
  Math.random = seeded(4);
  const st = E.createState({ ...L.endlessLevel(), label: "Magenta" });
  const orders = { ...DEFAULT_ORDERS, favor: "shard" };
  try {
    for (let k = 0; k < 30 * 150 && st.status === "playing"; k++) { gardenerTick(st, orders, 1 / 30); E.update(st, 1 / 30); }
  } finally { Math.random = realRandom; }
  const count = (t) => st.grid.flat().filter((p) => p?.type === t).length;
  const shooters = ["brace", "twin", "ivy", "shard"].map(count);
  assert.ok(count("shard") >= 3, `expected several Shard Shrubs, got ${count("shard")}`);
  assert.ok(count("shard") >= Math.max(...shooters), `Shard Shrub should be the most planted shooter (${shooters})`);
  assert.ok(count("leaf") >= 3, "it should still grow Mongo Leafs for dew");
});
