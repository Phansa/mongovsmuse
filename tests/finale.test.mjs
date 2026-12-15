// End-of-act finales (victory dance, credits, post-credits tag). Run with: npm test
// Act I ends after level 5, Act II after level 10, Act III after level 15: each has a finale, its
// credits name real plants, characters and enemies, and each act's dance uses that act's plants.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { FINALES, creditNames } = await import("../src/game/credits.js");
const { PLANTS } = await import("../src/game/config.js");
const { NAMES } = await import("../src/game/cutscenes.js");
const L = await import("../src/game/levels.js");
const { DEMOS } = await import("../src/game/demos.js");
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const PLANT_NAMES = new Set(Object.values(PLANTS).map((p) => p.name));
const CHARACTERS = new Set(Object.values(NAMES).filter(Boolean));
// enemies are named in their "New enemy" demos
const DEMO_TEXT = Object.values(DEMOS).map((d) => `${d.title} ${d.text}`).join(" ");
// headings and lines that are not a plant or a character
const NOT_A_NAME = /^(MONGO vs MUSE|Starring|The Grove|From Monolith|From the hive|The Coalition|The Muses|Game design|Music|Built with|Made with|Clean air by|Connections|No .* (harmed|assimilated)\.)$/;

test("the last level of Act I and of Act II each end in a finale", () => {
  const finales = L.CAMPAIGN.filter((lv) => lv.finale);
  assert.deepEqual(finales.map((lv) => lv.id), ["enterprise", "oracle", "singularity"]);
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
      assert.ok(PLANT_NAMES.has(name) || CHARACTERS.has(name) || DEMO_TEXT.includes(name), `act ${act} credits: "${name}" is not a plant, character or enemy in the game`);
    }
  }
});

for (const act of [2, 3]) {
  const key = `act${act}`;
  test(`the Act ${act} credits star every Act ${act} plant, and its dancers are Act ${act} plants`, () => {
    const names = new Set(creditNames(act));
    for (const p of Object.values(PLANTS).filter((p) => p[key])) assert.ok(names.has(p.name), `${p.name} is in the Act ${act} credits`);
    const render = src("game/render.js");
    for (const type of FINALES[act].dancers) {
      assert.ok(PLANTS[type]?.[key], `${type} is an Act ${act} plant`);
      assert.match(render, new RegExp(`\\b${type}: draw`), `drawPlant knows ${type}`);
    }
  });
}

test("the finale is told which act it ends, and the Act II tag leads on to Act III", () => {
  const app = src("App.jsx");
  assert.match(app, /<Finale act=\{CAMPAIGN\[levelIdx\]\?\.act \|\| 1\}/);
  assert.ok(FINALES[2].tag.next && FINALES[2].tag.who === "magenta");
  assert.ok(!FINALES[3].tag.next, "Act III is the last act: its tag only goes home");
  for (const act of [1, 2, 3]) assert.ok(["overseer", "magenta", "oracle"].includes(FINALES[act].tag.who));
  assert.equal(L.CAMPAIGN.find((lv) => lv.id === "oracle").winTitle, "The sky is clear!");
  assert.equal(L.CAMPAIGN.find((lv) => lv.id === "singularity").winTitle, "Disconnected!");
});
