// End-of-act finales (victory dance, credits, post-credits tag). Run with: npm test
// Act I ends after level 5, Act II after level 10: each has a finale, its credits name real
// plants and characters, and the Act II dance only uses Act II plants that the renderer can draw.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { FINALES, creditNames } = await import("../src/game/credits.js");
const { PLANTS } = await import("../src/game/config.js");
const { NAMES } = await import("../src/game/cutscenes.js");
const L = await import("../src/game/levels.js");
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const PLANT_NAMES = new Set(Object.values(PLANTS).map((p) => p.name));
const CHARACTERS = new Set(Object.values(NAMES).filter(Boolean));
// headings and lines that are not a plant or a character
const NOT_A_NAME = /^(MONGO vs MUSE|Starring|The Grove|From Monolith|The Muses|Game design|Music|Built with|Made with|Clean air by|No .* harmed\.)$/;

test("the last level of Act I and of Act II each end in a finale", () => {
  const finales = L.CAMPAIGN.filter((lv) => lv.finale);
  assert.deepEqual(finales.map((lv) => lv.id), ["enterprise", "oracle"]);
  for (const lv of finales) {
    const act = lv.act || 1;
    assert.ok(FINALES[act], `act ${act} has a finale`);
    assert.ok(lv.outro, `${lv.id}: the ending cutscene plays before the dance`);
    const next = L.CAMPAIGN[L.CAMPAIGN.indexOf(lv) + 1];
    assert.ok(!next || (next.act || 1) !== act, `${lv.id} is the last level of its act`);
  }
});

test("every name in the credits is a real plant or character", () => {
  for (const act of Object.keys(FINALES)) {
    for (const name of creditNames(act)) {
      if (NOT_A_NAME.test(name)) continue;
      assert.ok(PLANT_NAMES.has(name) || CHARACTERS.has(name), `act ${act} credits: "${name}" is not a plant or character in the game`);
    }
  }
});

test("the Act II credits star every Act II plant", () => {
  const names = new Set(creditNames(2));
  for (const p of Object.values(PLANTS).filter((p) => p.act2)) assert.ok(names.has(p.name), `${p.name} is in the Act II credits`);
});

test("the Act II dancers are Act II plants the renderer can draw", () => {
  const render = src("game/render.js");
  for (const type of FINALES[2].dancers) {
    assert.ok(PLANTS[type]?.act2, `${type} is an Act II plant`);
    assert.match(render, new RegExp(`\\b${type}: draw`), `drawPlant knows ${type}`);
  }
});

test("the finale is told which act it ends, and the Act II tag leads on to Act III", () => {
  const app = src("App.jsx");
  assert.match(app, /<Finale act=\{CAMPAIGN\[levelIdx\]\?\.act \|\| 1\}/);
  assert.ok(FINALES[2].tag.next && FINALES[2].tag.tv);
  assert.equal(L.CAMPAIGN.find((lv) => lv.id === "oracle").winTitle, "The sky is clear!");
});
