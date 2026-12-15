// The Overseer's Hostile Takeover (level 5): his two front shooters turn around for 4 seconds and
// fire at the Grove; each doc explodes on the first plant behind them. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const DT = 1 / 30;
const run = (st, secs) => { for (let t = 0; t < secs && st.status === "playing"; t += DT) E.update(st, DT); };

function boss() {
  const st = E.createState({ spawns: [{ t: 0, type: "overseer" }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, plants: ["leaf", "brace", "twin", "root"] });
  E.update(st, DT);
  const m = st.muses[0];
  m.lane = 4; m.y = E.cellCenter(4, 0).y;
  return { st, m };
}
// plant with no cooldown in the way
const put = (st, type, r, c) => { st.readyAt[type] = 0; assert.ok(E.plant(st, type, r, c), `planted ${type}`); return st.grid[r][c]; };
const cast = (st, m) => { m.abil = { next: 99, last: null, casting: { id: "takeover", left: DT / 2 } }; E.update(st, DT); };

test("Hostile Takeover: shooters fire backwards for 4 seconds and their docs blow up the first plant behind", () => {
  const { st, m } = boss();
  const leaf = put(st, "leaf", 2, 0), root = put(st, "root", 2, 1), brace = put(st, "brace", 2, 3);
  const leaf0 = put(st, "leaf", 0, 0), twin = put(st, "twin", 0, 2);
  cast(st, m);
  assert.ok(brace.backfire > 3.9 && twin.backfire > 3.9, "both shooters are taken over for 4 seconds");
  assert.equal(E.BOSS_ABILITIES.takeover.info.includes("backwards"), true);
  run(st, 4);
  assert.ok(root.hp < root.maxHp, "the Replica Set Root right behind the Brace Sprout took the blasts");
  assert.equal(leaf.hp, leaf.maxHp, "the Mongo Leaf behind the Root was shielded");
  assert.ok(leaf0.hp <= leaf0.maxHp - 2 * E.BACKFIRE_DAMAGE || !st.grid[0][0], "the Twin Brace blew up its row's Mongo Leaf");
  assert.equal((root.maxHp - root.hp) % E.BACKFIRE_DAMAGE, 0, "each doc does the explosion's damage");
  assert.ok(brace.hp === brace.maxHp && twin.hp === twin.maxHp, "a shooter never hits itself");
  run(st, 1);
  assert.equal(brace.backfire, 0, "after 4 seconds it's over");
  assert.ok(!st.shots.some((s) => s.back), "no backwards docs left");
  // back to normal: with the boss's lane in range it fires forward again, never at the Grove
  const hpRoot = root.hp;
  m.lane = 2; m.y = E.cellCenter(2, 0).y;
  run(st, 3);
  assert.equal(root.hp, hpRoot, "no more friendly fire");
  assert.ok(st.shots.some((s) => !s.back && s.lane === 2) || m.hp < m.maxHp, "the Brace Sprout shoots at the Overseer again");
});

test("a backwards doc with no plant behind just flies off the board", () => {
  const { st, m } = boss();
  const brace = put(st, "brace", 1, 0);
  cast(st, m);
  let fired = false;
  for (let t = 0; t < 5; t += DT) { E.update(st, DT); fired ||= st.shots.some((s) => s.back); }
  assert.ok(fired, "it did fire backwards");
  assert.equal(brace.hp, brace.maxHp);
  assert.ok(!st.shots.some((s) => s.back), "the docs left the board");
  assert.equal(st.stats.plantsLost, 0);
});
