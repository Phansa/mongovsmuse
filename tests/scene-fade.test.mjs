// The start of a campaign level: a cutscene must hand over to the board without the plain board
// flashing up first (bug: on iPhone the board showed for a moment before "Start!" or the demos).
// These tests read the page code, since the hand-over lives in the React app and its CSS.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SCENE_FADE_MS } from "../src/game/sceneFade.js";
import { CAMPAIGN } from "../src/game/levels.js";
import { CUTSCENES } from "../src/game/cutscenes.js";

const css = readFileSync(new URL("../src/App.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
const rule = (sel) => {
  const m = css.match(new RegExp(`(^|\\n)${sel.replace(".", "\\.")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `${sel} rule in App.css`);
  return m[2];
};

test("every campaign level opens with a cutscene (so each one needs the hand-over)", () => {
  for (const l of CAMPAIGN) assert.ok(CUTSCENES[l.intro], `${l.id} has an intro cutscene`);
});

test("the cover starts as dark as the cutscene and fades to nothing", () => {
  const fade = rule(".scene-fade"), scene = rule(".cutscene");
  const bg = (r) => r.match(/background:\s*([^;]+);/)[1].trim();
  assert.equal(bg(fade), bg(scene), "same background as the cutscene");
  // opacity 1 without the animation: if Safari starts the animation late, the board is still hidden
  assert.match(fade, /opacity:\s*1\b/);
  assert.match(fade, /animation:\s*scene-fade\b[^;]*forwards/);
  assert.match(fade, /pointer-events:\s*none/, "never blocks a tap on the board");
  assert.match(css, /@keyframes scene-fade\s*\{\s*from\s*\{\s*opacity:\s*1;?\s*\}\s*to\s*\{\s*opacity:\s*0;?\s*\}/);
  assert.ok(SCENE_FADE_MS >= 250 && SCENE_FADE_MS <= 800, "a short fade, not a wait");
  assert.match(fade, new RegExp(`${SCENE_FADE_MS}ms`), "CSS and SCENE_FADE_MS agree");
});

test("on phones the cover fills the screen, like the full-screen cutscene", () => {
  assert.match(css, /\.cutscene,\s*\.finale,\s*\.scene-fade\s*\{\s*position:\s*fixed;\s*inset:\s*0;\s*z-index:\s*50/);
});

test("ending a cutscene shows the cover in the same update that removes the cutscene", () => {
  const end = app.match(/const endScene = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(end, "endScene in App.jsx");
  const body = end[1];
  assert.ok(body.indexOf("setSceneFade") > -1 && body.indexOf("setSceneFade") < body.indexOf("then?.()"), "cover is set before the level starts");
  assert.match(app, /sceneFade > 0 && intro !== "scene" && <div[^>]*className="scene-fade"/);
});

test("a level's first snapshot already has its tutorial, demos and gardener", () => {
  const start = app.match(/const startLevel = [\s\S]*?\n  \};/)[0];
  const tick = start.lastIndexOf("onTick()");
  for (const step of ["startTutorial(", "startDemos(", "gardener = true"]) assert.ok(start.indexOf(step) > -1 && start.indexOf(step) < tick, `${step} before the snapshot`);
});
