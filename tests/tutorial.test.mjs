// Day One (Campaign Act I, level 1) tutorial tests. Run with: npm test
// They drive the game engine directly (no browser): play the tutorial, or skip it at
// every step, then check the board is clean and the level can still be won.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");

const DT = 1 / 30;
const STEPS = ["leaf", "dew", "brace", "shoot", "rollback", "gameover", "recall", "speed", "done"];

// What a player does at each tutorial step.
function act(st) {
  const tu = st.tutorial;
  if (tu.step === "leaf") E.plant(st, "leaf", 0, 0);
  if (tu.step === "dew") { const d = st.drops.find((x) => !x.collecting); if (d) E.collectAt(st, d.x, d.y); }
  if (tu.step === "brace") E.plant(st, "brace", 0, 1);
  if (tu.step === "recall") E.recall(st, 0, 0);
}

function newDayOne() {
  const st = E.createState(L.campaignLevel(0));
  E.startTutorial(st);
  return st;
}

// Play until the tutorial is over (optionally skipping at a step), up to a time limit.
function runTutorial(st, skipAt = null, extra = () => {}) {
  for (let k = 0; k < 30 * 300; k++) {
    const tu = st.tutorial;
    if (tu.step === "over") return k * DT;
    if (skipAt && tu.step === skipAt && tu.wait > 0.5) E.endTutorial(st);
    else act(st);
    extra(st);
    E.update(st, DT);
    assert.equal(st.status, "playing", `the tutorial lost the game at step ${tu.step}`);
  }
  assert.fail(`tutorial never finished (stuck at "${st.tutorial.step}")`);
}

function assertCleanBoard(st) {
  assert.equal(st.muses.filter((m) => m.tutorial).length, 0, "a tutorial Muse was left on the board");
  assert.deepEqual(st.rollbacks.map((r) => r.state), ["ready", "ready", "ready", "ready", "ready"], "every row should have its Rollback");
  assert.equal(st.stats.rollbacks, 0, "the demo should not count as a used Rollback");
}

// Defend every row and play the real level through to the end.
function playToEnd(st) {
  for (let k = 0; k < 30 * 900 && st.status === "playing"; k++) {
    st.dew = Math.max(st.dew, 1000);
    if (k % 15 === 0) {
      st.readyAt = {};
      for (let r = 0; r < 5; r++) for (const [type, c] of [["leaf", 0], ["brace", 1], ["brace", 2], ["brace", 3], ["root", 5]]) E.plant(st, type, r, c);
    }
    E.update(st, DT);
  }
  return st.status;
}

test("Day One tutorial plays through, leaves a clean board, and the level can be won", () => {
  const st = newDayOne();
  runTutorial(st);
  assertCleanBoard(st);
  assert.equal(playToEnd(st), "won");
});

for (const step of STEPS) {
  test(`skipping the tutorial at "${step}" leaves a clean board and the level can be won`, () => {
    const st = newDayOne();
    runTutorial(st, step);
    assertCleanBoard(st);
    assert.equal(playToEnd(st), "won");
  });
}

test("if the player's plants kill the Rollback demo Muse first, the tutorial still moves on", () => {
  const st = newDayOne();
  runTutorial(st, null, (s) => {
    // the moment the Rollback demo starts, the player's shots finish off its Muse
    if (s.tutorial.step === "rollback" && !s.tutorial.guarded) {
      s.tutorial.guarded = true;
      for (const m of s.muses) if (m.tutorial) m.hp = 0;
    }
  });
  assertCleanBoard(st);
  assert.equal(playToEnd(st), "won");
});

test("the win check ignores leftover tutorial Muses", () => {
  const st = newDayOne();
  runTutorial(st, "leaf");
  st.muses.push({ type: "muse", lane: 0, x: 900, y: 100, hp: 1, maxHp: 1, tutorial: true, ghost: true, flash: 0, phase: 0 });
  assert.equal(playToEnd(st), "won");
});
