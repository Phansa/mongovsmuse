// Magenta's pink tint must not drop back to green for a moment in Act III or Magenta mode
// (bug: after the demos, or on a restart, the "Start!" splash showed the level in green).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { magentaTintOn, act3PanelOn } from "../src/game/magentaTint.js";

test("Act III levels stay pink through the demos, the Start! splash and play", () => {
  for (const intro of [null, "start"]) {
    assert.equal(magentaTintOn({ mode: "campaign", act3: true, intro }), true, `tint on with intro=${intro}`);
    assert.equal(act3PanelOn({ mode: "campaign", act3: true, intro }), true, `orders panel on with intro=${intro}`);
  }
});

test("Magenta mode is pink from its Start! splash on", () => {
  for (const intro of [null, "start"]) assert.equal(magentaTintOn({ mode: "magenta", act3: false, intro }), true);
});

test("screens with their own look stay untinted, and Acts I and II are never pink", () => {
  for (const intro of ["begin", "map", "scene", "grove", "finale"]) assert.equal(magentaTintOn({ mode: "campaign", act3: true, intro }), false, intro);
  for (const intro of [null, "start"]) assert.equal(magentaTintOn({ mode: "campaign", act3: false, intro }), false);
  assert.equal(magentaTintOn({ mode: "classic", act3: false, intro: null }), false);
  assert.equal(magentaTintOn({ mode: "magenta", act3: false, intro: null, timeStop: true }), false, "Root Access plays untinted");
});

test("App.jsx uses these rules for the tint and the Act III panel", () => {
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /magentaTintOn\(\{[^}]*\}\) && <div className=\{`magenta-tint/);
  assert.match(app, /act3PanelOn\(\{[^}]*\}\) && <MagentaPanel/);
  assert.doesNotMatch(app, /snap\.act3 && !intro/, "no older rule that hides Act III's look during Start!");
});
